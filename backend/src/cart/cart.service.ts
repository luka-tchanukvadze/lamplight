import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  type ProductResponse,
  toProductResponse,
} from '../products/product.response';
import { type CartLine, mergeLines } from './cart-lines';
import {
  calculateTotals,
  freeShippingGap,
  lineTotal,
  type Totals,
} from './pricing';

export interface QuoteLine {
  product: ProductResponse;
  quantity: number;
  lineTotalCents: number;
  hasEnoughStock: boolean;
}

export interface Quote extends Totals {
  freeShippingGapCents: number;
  lines: QuoteLine[];
  // Ids that no longer match a product. The cart lives in the browser and can
  // outlive the catalog, so this is a normal case and not an error
  missingProductIds: string[];
  canCheckout: boolean;
}

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  // Read only and reserves nothing. Stock can change after this answer, so the
  // order checks it again when it matters
  async quote(items: CartLine[]): Promise<Quote> {
    const requested = mergeLines(items);

    const products = await this.prisma.product.findMany({
      where: { id: { in: requested.map((line) => line.productId) } },
    });
    const byId = new Map(products.map((product) => [product.id, product]));

    const lines: QuoteLine[] = [];
    const missingProductIds: string[] = [];

    for (const { productId, quantity } of requested) {
      const product = byId.get(productId);

      if (!product) {
        missingProductIds.push(productId);
        continue;
      }

      lines.push({
        product: toProductResponse(product),
        quantity,
        lineTotalCents: lineTotal({
          unitPriceCents: product.priceCents,
          quantity,
        }),
        hasEnoughStock: product.stock >= quantity,
      });
    }

    const totals = calculateTotals(
      lines.map((line) => ({
        unitPriceCents: line.product.priceCents,
        quantity: line.quantity,
      })),
    );

    return {
      ...totals,
      freeShippingGapCents: freeShippingGap(totals),
      lines,
      missingProductIds,
      canCheckout:
        lines.length > 0 &&
        missingProductIds.length === 0 &&
        lines.every((line) => line.hasEnoughStock),
    };
  }
}
