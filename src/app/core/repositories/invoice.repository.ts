import { inject, Injectable } from '@angular/core';
import { Invoice, activePayment, validateDetails, payee } from '../models/invoice';
import { Claim, cleared, line, transition, totals, settlement } from '../models/ledger';
import { WorkflowRepository } from './workflow.repository';
import { Command } from '../models/ledger';
@Injectable({ providedIn: 'root' })
export class InvoiceRepository {
  private store = inject(WorkflowRepository);
  private get rows() {
    return this.store.invoices;
  }
  async load(reset = false) {
    if (reset) await this.store.resetFinance();
    return (await this.rows.toArray()).filter((r) => !r.lines || (r.posted && r.amountCents > 0));
  }
  async snapshot() {
    return this.store.db.transaction('r', this.rows, this.store.records, async () => ({
      invoices: (await this.rows.toArray()).filter((r) => r.lines && !r.deleted),
      claims: (await this.store.records.toArray()).filter((c): c is Claim => c.payee !== undefined),
    }));
  }
  private async check(row: Invoice) {
    const current = await this.rows.get(row.id);
    if ((current?.revision ?? 0) !== row.revision)
      throw Error('Vouchers changed. Refresh and review the selection.');
    return current;
  }
  async commit(rows: Invoice[]) {
    const records = this.store.records;
    await this.store.db.transaction('rw', this.rows, records, async () => {
      for (const row of rows) {
        const old = await this.check(row);
        let next = row;
        if (old?.lines) {
          if (
            !old.posted ||
            old.amountCents <= 0 ||
            row.deleted ||
            row.amountCents !== old.amountCents ||
            row.voucherTypeId !== old.voucherTypeId ||
            row.payeeId !== old.payeeId
          )
            throw Error('Invalid claim voucher change.');
          const before = activePayment(old),
            after = activePayment(row);
          next = { ...old, batchId: row.batchId, payments: row.payments };
          if (!!before !== !!after) {
            const date = (after?.issuedAt ??
              row.payments.find((p) => p.id === before?.id)?.voidedAt)!.slice(0, 10);
            const result = settlement(
              next,
              (await records.bulkGet(old.lines.map((l) => l.id))) as Claim[],
              date,
              (after ?? before)!.id,
              !!before,
            );
            await records.bulkPut(result.claims);
            next = result.invoice;
          }
        } else validateDetails(row);
        await this.rows.put({ ...next, revision: row.revision + 1 });
      }
    });
    return this.load();
  }
  async execute({ op, rows, claims }: Command) {
    const { db, records } = this.store,
      meta = db.table('metadata');
    const date = new Date().toISOString().slice(0, 10);
    await db.transaction('rw', this.rows, records, meta, async () => {
      const chosen: Claim[] = [];
      for (const c of claims) {
        const item = await records.get(c.id);
        if (
          !item?.payee ||
          JSON.stringify(item) !== JSON.stringify(c) ||
          chosen.some((x) => x.id === c.id)
        )
          throw Error('Claims changed. Refresh before continuing.');
        chosen.push(item);
      }
      const work: Invoice[] = [];
      if (op === 'create') {
        let number = (await meta.get('sequence'))?.value ?? 0;
        for (const payeeId of new Set(chosen.map((c) => c.payeeId!))) {
          let id: string;
          do {
            id = 'INV-' + String(++number).padStart(6, '0');
          } while (await this.rows.get(id));
          work.push({
            id,
            payeeId,
            voucherTypeId: 'claims',
            description: 'Claims · ' + payee(payeeId).name,
            lines: [],
            amountCents: 0,
            revision: 0,
            deleted: false,
            payments: [],
          });
        }
        await meta.put({ key: 'sequence', value: number });
      } else
        for (const row of rows) {
          const current = await this.check(row);
          if (
            !current?.lines ||
            current.deleted ||
            current.batchId ||
            current.paid ||
            !!current.posted !== (op === 'unpost')
          )
            throw Error('Voucher unavailable.');
          work.push(current);
        }
      if (!work.length) throw Error('Select claims or vouchers first.');
      for (let row of work) {
        let lines = row.lines!;
        if (op === 'add' || op === 'create') {
          const group = chosen.filter((c) => c.payeeId === row.payeeId);
          if (!group.length || (op === 'add' && group.length !== chosen.length))
            throw Error('Select claims for the same payee.');
          lines = lines.concat(group.map(line));
          for (const c of group)
            await records.put({ ...c, ledger: { ...c.ledger!, reserved: row.id } });
        } else {
          const members = (await records.bulkGet(lines.map((l) => l.id))) as Claim[];
          if (members.some((c) => c?.ledger?.reserved !== row.id))
            throw Error('Claim reservation changed.');
          if (op === 'delete' || op === 'remove') {
            for (const c of members.filter(
              (c) => op === 'delete' || chosen.some((x) => x.id === c.id),
            )) {
              await records.put({ ...c, ledger: { ...c.ledger!, reserved: undefined } });
              lines = lines.filter((l) => l.id !== c.id);
            }
            row.deleted = !lines.length;
          } else if (op === 'unpost') {
            await records.bulkPut(
              members.map((c, i) => ({
                ...transition(c, lines[i].prior, row.id, date),
                days: lines[i].days,
              })),
            );
            row.posted = undefined;
          } else {
            row.posted = date;
            const posted = members.map((c) => transition(c, cleared, row.id, date));
            if (row.amountCents <= 0) {
              const result = settlement(row, posted, date);
              row = result.invoice;
              await records.bulkPut(result.claims);
            } else await records.bulkPut(posted);
          }
        }
        await this.rows.put({
          ...row,
          lines,
          amountCents: totals(lines.map((l) => l.amount)).net,
          revision: row.revision + 1,
        });
      }
    });
  }
}
