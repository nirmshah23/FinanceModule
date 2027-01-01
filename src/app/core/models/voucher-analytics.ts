import { Invoice, activePayment, payee, voucherType } from './invoice';
import archive from '../../../../public/data/paid-vouchers.json';

export interface PaidVoucher {
  id: string;
  date: string;
  amountCents: number;
  type: string;
  method: string;
}

export function paidHistory(selected: Invoice, invoices: Invoice[]): PaidVoucher[] {
  const recipient = payee(selected.payeeId);
  const history = archive.filter(group => group.payeeId === selected.payeeId)
    .flatMap(group => group.payments.map(payment => ({
      ...payment, type: voucherType(group.voucherTypeId).name, method: recipient.method,
    })));
  for (const row of invoices) {
    const payment = activePayment(row);
    if (row.deleted || row.id === selected.id || payment?.payeeId !== selected.payeeId) continue;
    history.push({
      id: row.id, date: payment.issuedAt.slice(0, 10), amountCents: payment.amountCents,
      type: voucherType(payment.voucherTypeId).name, method: payment.method,
    });
  }
  return history.sort((a,b) => b.date.localeCompare(a.date));
}

export function analyze(amountCents: number, history: PaidVoucher[]) {
  const count = history.length;
  const mean = count ? history.reduce((sum, p) => sum + p.amountCents, 0) / count : 0;
  const deviation = count
    ? Math.sqrt(history.reduce((sum, p) => sum + (p.amountCents - mean) ** 2, 0) / count)
    : 0;
  const low = mean - 3 * deviation;
  const high = mean + 3 * deviation;
  const flag = (amount: number) => {
    if (!deviation) return 'Unrated';
    if (amount > high) return 'High outlier';
    if (amount < low) return 'Low outlier';
    return 'Within range';
  };
  const rows = history.map(p => ({...p, status: flag(p.amountCents)}));
  const outliers = rows.filter(p => p.amountCents > high || p.amountCents < low);
  return {mean, deviation, low, high, rows, outliers, status: flag(amountCents)};
}
