import payeeSeeds from "../../../../public/data/payees.json";

export const payees = payeeSeeds;
export function payee(id: string) {
  const found = payees.find((item) => item.id === id);
  if (!found) throw new Error("Choose a listed payee.");
  return found;
}

export interface InvoiceDetails {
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
  deleted: boolean;
  payments: Payment[];
}
export function activePayment(invoice: Invoice) {
  return invoice.payments.find((payment) => !payment.voidedAt);
}
export function validateDetails(details: InvoiceDetails) {
  payee(details.payeeId);
  if (
    !details.description.trim() ||
    !Number.isSafeInteger(details.amountCents) ||
    details.amountCents <= 0 ||
    details.amountCents > 99999999999
  )
    throw new Error(
      "Enter a description and a positive amount up to $999,999,999.99.",
    );
}
