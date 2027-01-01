import { expect, it } from 'vitest';
import { analyze, paidHistory } from './voucher-analytics';
import { Invoice, Payment } from './invoice';

const example: Invoice = {
  id: 'current', payeeId: 'juniper', voucherTypeId: 'care', description: 'Test',
  amountCents: 245000, payments: [], revision: 1, deleted: false,
};

it('uses only other active payments for the same payee', () => {
  const payment: Payment = {
    ...example, method:'ACH', issuedAt:'2026-12-27', recipient:'Juniper Care Partners',
  };
  const history = paidHistory(example, [
    {...example, payments:[payment]},
    {...example, id:'other', payments:[{...payment, payeeId:'alder'}]},
    {...example, id:'void', payments:[{...payment, voidedAt:'2026-12-28'}]},
    {...example, id:'paid', payments:[payment]},
  ]);
  expect(history).toHaveLength(27);
  expect(history[0].id).toBe('paid');
});

it('uses population deviation and strict limits without rounding', () => {
  const sample = paidHistory(example, [])[0];
  const rows = [100, 200].map(amountCents => ({...sample, amountCents}));
  expect(analyze(300, rows)).toMatchObject({mean:150, deviation:50, status:'Within range'});
  expect(analyze(301, rows).status).toBe('High outlier');
  expect(analyze(-1, rows).status).toBe('Low outlier');
  for (const history of [[], [sample], [sample, sample]])
    expect(analyze(10, history).status).toBe('Unrated');
});
