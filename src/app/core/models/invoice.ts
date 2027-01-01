import payeeSeeds from '../../../../public/data/payees.json';

import types from '../../../../public/data/voucher-types.json';

export interface VoucherType {
  id: string;
  name: string;
}

const byId = new Map(types.map(type => [type.id, type]));
if (byId.size !== types.length || types.some(type => !type.id.trim() || !type.name.trim()))
  throw Error('Invalid voucher types.');

export const manualTypes: readonly VoucherType[] = types.filter(type => type.id !== 'claims');

export function voucherType(id: string): VoucherType {
  const type = byId.get(id);
  if (!type) throw Error('Choose a listed voucher type.');
  return type;
}

export const payees = [...payeeSeeds];
export function identify(name: string) {
  const known = payees.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
  if (known) return known.id;
  const id = 'local-' + encodeURIComponent(name.trim().toLowerCase());
  payees.push({ id, name: name.trim(), method: 'Check' });
  return id;
}
export interface Line {
  id: string;
  amount: number;
  received: string;
  plan: string;
  prior: string;
  days: number;
}
export interface Allocation {
  positive: string;
  negative: string;
  amount: number;
}
export interface Settlement {
  date: string;
  reference?: string;
  allocations: Allocation[];
  reversed?: string;
  lines: Line[];
}

export function payee(id: string) {
  const found = payees.find((item) => item.id === id);
  if (!found) throw new Error('Choose a listed payee.');
  return found;
}

export interface InvoiceDetails {
  voucherTypeId: string;
  description: string;
  payeeId: string;
  amountCents: number;
}
export interface Payment extends InvoiceDetails {
  batchId?: string;
  id: string;
  method: string;
  recipient: string;
  issuedAt: string;
  voidedAt?: string;
}
export interface Invoice extends InvoiceDetails {
  batchId?: string;
  id: string;
  revision: number;
  lines?: Line[];
  posted?: string;
  paid?: string;
  settlements?: Settlement[];
  deleted: boolean;
  payments: Payment[];
}
export function activePayment(invoice: Invoice) {
  return invoice.payments.find((payment) => !payment.voidedAt);
}
export function validateDetails(details: InvoiceDetails) {
  if (voucherType(details.voucherTypeId).id === 'claims')
    throw Error('Create claim vouchers in Finance Ledger.');
  payee(details.payeeId);
  if (
    !details.description.trim() ||
    !Number.isSafeInteger(details.amountCents) ||
    details.amountCents <= 0 ||
    details.amountCents > 99999999999
  )
    throw new Error('Enter a description and a positive amount up to $999,999,999.99.');
}
