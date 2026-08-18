import {
  ORDER_ACTIONS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
} from '../../shared/api.interface';

describe('order workflow contract', () => {
  it('includes cashier confirmation between submission and fulfillment confirmation', () => {
    expect(ORDER_STATUSES).toEqual([
      'SUBMITTED',
      'CASHIER_CONFIRMED',
      'CONFIRMED',
      'FULFILLING',
      'COMPLETED',
      'CANCELLED',
    ]);
    expect(ORDER_ACTIONS).toEqual([
      'CONFIRM',
      'CASHIER_CONFIRM',
      'START_FULFILLMENT',
      'COMPLETE',
      'CANCEL',
    ]);
  });

  it('confirms the order before the cashier confirmation step', () => {
    expect(ORDER_ACTIONS.indexOf('CONFIRM')).toBeLessThan(
      ORDER_ACTIONS.indexOf('CASHIER_CONFIRM'),
    );
  });

  it('uses the same cashier label in every client and export consumer', () => {
    expect(ORDER_STATUS_LABELS.CASHIER_CONFIRMED).toBe('出纳确认');
    expect(ORDER_STATUS_LABELS.CONFIRMED).toBe('待配货');
  });
});
