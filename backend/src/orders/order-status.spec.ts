import { OrderStatus } from '../generated/prisma/enums';
import { canChangeStatus, statusesBefore } from './order-status';

const { PENDING, PAID, CANCELLED } = OrderStatus;

describe('order status rules', () => {
  // Every pair is listed, so a new rule has to be a decision and not an accident
  it.each([
    [PENDING, PENDING, false],
    [PENDING, PAID, true],
    [PENDING, CANCELLED, true],
    [PAID, PENDING, false],
    [PAID, PAID, false],
    [PAID, CANCELLED, true],
    [CANCELLED, PENDING, false],
    [CANCELLED, PAID, false],
    [CANCELLED, CANCELLED, false],
  ])('%s to %s is %s', (from, to, allowed) => {
    expect(canChangeStatus(from, to)).toBe(allowed);
  });

  it('lists the statuses that can lead to another one', () => {
    expect(statusesBefore(CANCELLED)).toEqual([PENDING, PAID]);
    expect(statusesBefore(PAID)).toEqual([PENDING]);
    expect(statusesBefore(PENDING)).toEqual([]);
  });
});
