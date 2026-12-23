import type { Order, OrderItem, Product } from '../generated/prisma/client';

export type OrderWithItems = Order & {
  items: (OrderItem & { product: Product })[];
};

export interface OrderResponse {
  id: string;
  status: Order['status'];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  createdAt: string;
  items: {
    productId: string;
    name: string;
    imageUrl: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }[];
}

export function toOrderResponse(order: OrderWithItems): OrderResponse {
  return {
    id: order.id,
    status: order.status,
    subtotalCents: order.subtotalCents,
    shippingCents: order.shippingCents,
    totalCents: order.totalCents,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      productId: item.productId,
      name: item.product.name,
      imageUrl: item.product.imageUrl,
      quantity: item.quantity,
      // From the order item and not from the product: this is the price paid
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.lineTotalCents,
    })),
  };
}
