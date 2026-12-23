import { OrderStatus } from '../generated/prisma/enums';

// Which status may follow which. Anything not listed is refused
// CANCELLED leads nowhere, because its stock has already gone back on the shelf
const NEXT: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: [OrderStatus.PAID, OrderStatus.CANCELLED],
  PAID: [OrderStatus.CANCELLED],
  CANCELLED: [],
};

export function canChangeStatus(from: OrderStatus, to: OrderStatus): boolean {
  return NEXT[from].includes(to);
}

// The same rule asked backwards: which statuses may lead to this one
export function statusesBefore(to: OrderStatus): OrderStatus[] {
  return Object.values(OrderStatus).filter((from) => canChangeStatus(from, to));
}
