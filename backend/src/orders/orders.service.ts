import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { type CartLine, mergeLines } from '../cart/cart-lines';
import { calculateTotals, lineTotal } from '../cart/pricing';
import { OrderStatus, Prisma, type Product } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { OrderWithItems } from './order.response';
import { statusesBefore } from './order-status';

type Tx = Prisma.TransactionClient;

export interface StockShortage {
  productId: string;
  name: string;
  requested: number;
  available: number;
}

const WITH_ITEMS = {
  items: {
    include: { product: true },
    orderBy: { product: { name: 'asc' } },
  },
} satisfies Prisma.OrderInclude;

// Buyers of one popular product queue for its row, so a transaction may spend a
// while waiting. Prisma's defaults (2s and 5s) would fail some of them in a rush
const TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 15_000 };

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    items: CartLine[],
    idempotencyKey?: string,
  ): Promise<OrderWithItems> {
    const lines = mergeLines(items);

    // A quote for an empty cart is fine, an order for nothing is not
    if (lines.length === 0) {
      throw new BadRequestException({
        code: 'EMPTY_ORDER',
        message: 'Your cart is empty',
      });
    }

    // A retry of an order that already went through gets that order back
    const existing = await this.findByKey(idempotencyKey);
    if (existing) return this.assertSameItems(existing, lines);

    try {
      return await this.prisma.$transaction(
        (tx) => this.placeOrder(tx, lines, idempotencyKey),
        TRANSACTION_OPTIONS,
      );
    } catch (error) {
      // Two requests with one key at the same instant both pass the check
      // above. The unique index lets one insert through and the other lands here
      if (isUniqueViolation(error)) {
        const winner = await this.findByKey(idempotencyKey);
        if (winner) return this.assertSameItems(winner, lines);
      }

      throw error;
    }
  }

  async get(id: string): Promise<OrderWithItems> {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: WITH_ITEMS,
    });

    if (!order) {
      throw new NotFoundException({
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found',
      });
    }

    return order;
  }

  async changeStatus(id: string, to: OrderStatus): Promise<OrderWithItems> {
    await this.prisma.$transaction(async (tx) => {
      // The allowed old statuses are part of the WHERE, so the check and the
      // write are one step. Two cancels at once cannot both match, and the
      // stock cannot go back twice
      const { count } = await tx.order.updateMany({
        where: { id, status: { in: statusesBefore(to) } },
        data: { status: to },
      });

      if (count === 0) await this.refuseStatusChange(tx, id, to);
      if (to === OrderStatus.CANCELLED) await this.returnStock(tx, id);
    }, TRANSACTION_OPTIONS);

    return this.get(id);
  }

  // Everything here commits together or not at all
  private async placeOrder(
    tx: Tx,
    lines: CartLine[],
    idempotencyKey?: string,
  ): Promise<OrderWithItems> {
    const products = await this.loadProducts(tx, lines);

    const pricedLines = lines.map(({ productId, quantity }) => ({
      productId,
      quantity,
      // The only place a price comes from is the database
      unitPriceCents: products.get(productId)!.priceCents,
    }));

    // Written before the stock is touched. A duplicate request then stops at
    // the unique key, instead of failing on stock that its own twin just took
    const order = await tx.order.create({
      data: {
        ...calculateTotals(pricedLines),
        idempotencyKey,
        items: {
          create: pricedLines.map((line) => ({
            ...line,
            lineTotalCents: lineTotal(line),
          })),
        },
      },
      include: WITH_ITEMS,
    });

    await this.takeStock(tx, lines, products);

    return order;
  }

  private async loadProducts(
    tx: Tx,
    lines: CartLine[],
  ): Promise<Map<string, Product>> {
    const products = await tx.product.findMany({
      where: { id: { in: lines.map((line) => line.productId) } },
    });
    const byId = new Map(products.map((product) => [product.id, product]));

    const missing = lines
      .map((line) => line.productId)
      .filter((id) => !byId.has(id));

    if (missing.length > 0) {
      throw new BadRequestException({
        code: 'UNKNOWN_PRODUCT',
        message: 'Some products in your cart are no longer sold',
        productIds: missing,
      });
    }

    return byId;
  }

  // "Take q if there are at least q" as a single UPDATE
  //
  // Reading the stock first and writing it after would leave a gap, and two
  // buyers could both read 1. Here PostgreSQL locks the row, the second buyer
  // waits, and then their WHERE is checked again against the new stock
  private async takeStock(
    tx: Tx,
    lines: CartLine[],
    products: Map<string, Product>,
  ): Promise<void> {
    const shortages: StockShortage[] = [];

    for (const { productId, quantity } of lines) {
      const { count } = await tx.product.updateMany({
        where: { id: productId, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });

      if (count === 0) {
        const current = await tx.product.findUniqueOrThrow({
          where: { id: productId },
          select: { stock: true },
        });

        shortages.push({
          productId,
          name: products.get(productId)!.name,
          requested: quantity,
          available: current.stock,
        });
      }
    }

    // Collected first, so the buyer hears about every problem in one go
    // Throwing rolls back the order and any stock already taken above
    if (shortages.length > 0) {
      throw new ConflictException({
        code: 'INSUFFICIENT_STOCK',
        message: `Not enough stock for ${shortages.map((s) => s.name).join(', ')}`,
        shortages,
      });
    }
  }

  private async returnStock(tx: Tx, orderId: string): Promise<void> {
    // Same row order as takeStock, for the same deadlock reason
    const items = await tx.orderItem.findMany({
      where: { orderId },
      orderBy: { productId: 'asc' },
    });

    for (const { productId, quantity } of items) {
      await tx.product.update({
        where: { id: productId },
        data: { stock: { increment: quantity } },
      });
    }
  }

  private async refuseStatusChange(
    tx: Tx,
    id: string,
    to: OrderStatus,
  ): Promise<never> {
    const order = await tx.order.findUnique({
      where: { id },
      select: { status: true },
    });

    if (!order) {
      throw new NotFoundException({
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found',
      });
    }

    throw new ConflictException({
      code: 'INVALID_STATUS_CHANGE',
      message: `An order that is ${order.status} cannot become ${to}`,
    });
  }

  private async findByKey(
    idempotencyKey?: string,
  ): Promise<OrderWithItems | null> {
    if (!idempotencyKey) return null;

    return this.prisma.order.findUnique({
      where: { idempotencyKey },
      include: WITH_ITEMS,
    });
  }

  // Answering a different cart with the old order would look like success
  private assertSameItems(
    order: OrderWithItems,
    lines: CartLine[],
  ): OrderWithItems {
    const ordered = new Map(
      order.items.map((item) => [item.productId, item.quantity]),
    );
    const same =
      ordered.size === lines.length &&
      lines.every((line) => ordered.get(line.productId) === line.quantity);

    if (!same) {
      throw new UnprocessableEntityException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'This idempotency key was already used for a different cart',
      });
    }

    return order;
  }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
