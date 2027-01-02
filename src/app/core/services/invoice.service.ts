import { CLAIM_INVOICES } from './ledger.service';
import {WorkflowService} from './workflow.service';
import { Injectable, computed, inject, signal } from "@angular/core";
import { InvoiceRepository } from "../repositories/invoice.repository";
import {
  Invoice,
  InvoiceDetails,
  activePayment,
  payee,
} from "../models/invoice";

@Injectable({ providedIn: "root" })
export class InvoiceService {
  private workflow=inject(WorkflowService);
  private readonly claims = inject(CLAIM_INVOICES);
  private repo = inject(InvoiceRepository);
  readonly invoices = signal<Invoice[]>([]);
  async load(reset = false) {
    await this.workflow.requireStorage();
    this.invoices.set(await this.repo.load(reset));
    if(reset)await this.workflow.load();
  }
  private async commit(rows: Invoice[]) {
    await this.workflow.requireStorage();
    this.invoices.set(await this.repo.commit(rows));
    if(rows.some(row=>row.lines))await this.workflow.load();
  }
  private requireOpen(row: Invoice) {
    if (row.batchId || row.deleted || activePayment(row))
      throw new Error("This voucher is unavailable for payment or editing.");
  }
  save(details: InvoiceDetails, row?: Invoice) {
    if(row?.lines) throw Error('Manage this voucher in Finance Ledger.');
    if (row) this.requireOpen(row);
    return this.commit([
      {
        ...(row ?? {
          id: "INV-" + crypto.randomUUID(),
          revision: 0,
          deleted: false,
          payments: [],
        }),
        ...details,
      },
    ]);
  }
  async remove(row: Invoice) {
    this.requireOpen(row);
    if (row.lines) {
      await this.claims.execute({ op: 'unpost', rows: [row], claims: [] });
      return this.load();
    }
    return this.commit([{ ...row, deleted: true }]);
  }
  readonly batches = computed(() => {
    const groups = new Map<string, Invoice[]>();
    for (const row of this.invoices()) {
      if (!row.batchId) continue;
      const members = groups.get(row.batchId) ?? [];
      members.push(row);
      groups.set(row.batchId, members);
    }
    return Array.from(groups, ([id, rows]) => ({
      id, rows, totalCents: rows.reduce((sum, row) => sum + row.amountCents, 0)
    }));
  });
  createBatch(rows: Invoice[]) {
    const batchId = crypto.randomUUID();
    return this.commit(rows.map(row => {
      this.requireOpen(row);
      return {...row, batchId};
    }));
  }
  private members(id: string) {
    const batch = this.batches().find(batch => batch.id === id);
    if (!batch) throw new Error("This batch is no longer available.");
    return batch.rows;
  }
  release(id: string, selected: ReadonlySet<string>) {
    // Advance every member's revision so stale sessions cannot pay an old batch.
    return this.commit(this.members(id).map(row =>
      selected.has(row.id) ? {...row, batchId: undefined} : row
    ));
  }
  deleteBatch(id: string) {
    return this.commit(this.members(id).map(row => ({...row, batchId: undefined})));
  }
  issue(batchId: string) {
    return this.issueBatches([batchId]);
  }
  async issueBatches(batchIds: string[]) {
    if (!batchIds.length || new Set(batchIds).size !== batchIds.length)
      throw Error('Select one or more distinct pending batches.');
    const rows = batchIds.flatMap(id => this.members(id));
    const issuedAt = new Date().toISOString();
    return this.commit(
      rows.map((row) => {
        if (row.deleted || activePayment(row)) throw Error('Voucher unavailable for payment.');
        const recipient = payee(row.payeeId);
        const payment = {
          id: crypto.randomUUID(),
          issuedAt,
          batchId: row.batchId,
          method: recipient.method,
          recipient: recipient.name,
          payeeId: row.payeeId,
          amountCents: row.amountCents,
          voucherTypeId: row.voucherTypeId,
          description: row.description,
        };
        return { ...row, batchId: undefined, payments: [...row.payments, payment] };
      }),
    );
  }
  voidPayment(row: Invoice) {
    const current = activePayment(row);
    if (!current) throw new Error("This payment has already been voided.");
    return this.commit([
      {
        ...row,
        payments: row.payments.map((p) =>
          p.id === current.id
            ? { ...p, voidedAt: new Date().toISOString() }
            : p,
        ),
      },
    ]);
  }
}
