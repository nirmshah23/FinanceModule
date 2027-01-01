import { inject, Injectable, InjectionToken } from '@angular/core';
import { InvoiceRepository } from '../repositories/invoice.repository';
import { WorkflowService } from './workflow.service';
import { Claim, totals, Command } from '../models/ledger';
import { Invoice, Line, payee } from '../models/invoice';
export interface LedgerSnapshot {
  claims: Claim[];
  invoices: Invoice[];
}
export interface LedgerService {
  load(): Promise<LedgerSnapshot>;
}
export interface ClaimInvoiceService {
  execute(command: Command): Promise<void>;
}
export interface PayeeService {
  list(ids: string[]): Promise<{ id: string; name: string; method: string }[]>;
}
export interface SettlementService {
  preview(lines: Line[]): Promise<ReturnType<typeof totals>>;
}
@Injectable({ providedIn: 'root' })
class FinanceService
  implements LedgerService, ClaimInvoiceService, PayeeService, SettlementService
{
  private repo = inject(InvoiceRepository);
  private workflow = inject(WorkflowService);
  async load() {
    await this.workflow.requireStorage();
    return this.repo.snapshot();
  }
  async execute(command: Command) {
    await this.workflow.requireStorage();
    await this.repo.execute(command);
    await this.workflow.load();
  }
  async list(ids: string[]) {
    return ids.map(payee);
  }
  async preview(lines: Line[]) {
    return totals(lines.map((l) => l.amount));
  }
}
const factory = () => inject(FinanceService);
export const LEDGER = new InjectionToken<LedgerService>('Ledger', { factory });
export const CLAIM_INVOICES = new InjectionToken<ClaimInvoiceService>('Claim vouchers', {
  factory,
});
export const PAYEES = new InjectionToken<PayeeService>('Payees', { factory });
export const SETTLEMENTS = new InjectionToken<SettlementService>('Settlement', { factory });
