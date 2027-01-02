import { Invoice, payee, identify, validateDetails } from '../models/invoice';
import { line, totals, prepare, protectedClaim, cleared } from '../models/ledger';
import invoices from '../../../../public/data/invoices.json';
import { Injectable } from '@angular/core';
import Dexie from 'dexie';
import tasks from '../../../../public/data/tasks.json';
import { employeeById } from '../../employees';
import claims from '../../../../public/data/claim-payments.json';
import capitation from '../../../../public/data/capitation-revenue.json';
import { Plan, QueueTask, WorkflowState, WorkItem } from '../models/workflow';
import { ages, definitions, healthPlans, validDate, validItem } from '../../workflow';

import drafts from '../../../../public/data/draft-invoices.json';
import { localDaysAgo } from '../models/local-date';

const datasetVersion = 11;

function seedInvoices(): Invoice[] {
  return invoices.map(i => {
    validateDetails(i);
    return { ...i, revision: 1, deleted: false, payments: [] };
  });
}
export const seedTasks: QueueTask[] = tasks;

function validateTaskSeeds() {
  const keys = new Set(
    definitions.flatMap((card) =>
      card.rows.flatMap((row) => ages.map((_, i) => row.queueId + ':' + i)),
    ),
  );
  if (
    new Set(seedTasks.map((task) => task.id)).size !== seedTasks.length ||
    seedTasks.some(
      (task) =>
        !task.id ||
        !keys.has(task.key) ||
        !employeeById.has(task.assigneeId) ||
        !validDate(task.dueDate) ||
        !task.title.trim() ||
        !task.description.trim() ||
        typeof task.done !== 'boolean',
    )
  )
    throw new Error('Invalid task seed');
}

export const seedItems: WorkItem[] = [...claims, ...capitation];

export function sampleDetails(queueId: string, index: number) {
  const candidates = seedItems.filter((item) => item.queueId === queueId);
  if (!candidates.length) throw new Error('Unknown queue');
  const { id, days, ...details } = candidates[index % candidates.length];
  return details;
}

@Injectable({ providedIn: 'root' })
export class WorkflowRepository {
  readonly db = new Dexie('finance-management-demo');

  constructor() {
    this.db.version(1).stores({ items: 'id,queueId', plans: 'key', metadata: 'key' });
    this.db.version(2).upgrade(async (tx) => {
      const plans = tx.table<{ key: string; plan: Plan }>('plans');
      await plans.filter(({ plan }) => plan.goal === undefined).delete();
      await plans.toCollection().modify((entry) => {
        entry.plan = { goal: entry.plan.goal };
      });
    });
    this.db.version(3).stores({ tasks: 'id' });
    this.db.version(4).upgrade((tx) =>
      tx
        .table('items')
        .toCollection()
        .modify((item) => {
          delete item.assigneeId;
        }),
    );
    this.db.version(5).stores({ invoices: 'id' });
  }
  get invoices() {
    return this.db.table<Invoice, string>('invoices');
  }
  private async seedDrafts(today: Date) {
    for (const draft of drafts) {
      if (await this.invoices.get(draft.id)) continue;
      const provider = payee(draft.payeeId);
      const items = draft.claims.map(({id, days, amountCents}, index) => prepare({
        id, queueId: 'claim-5', days, healthPlan: healthPlans[index],
        payee: provider.name, receivedDate: localDaysAgo(today, days),
        paymentDueDate: localDaysAgo(today, days - 30), paymentAmountCents: amountCents,
        paymentDate: null, fundTransferDate: null, remittanceSent: false,
      }));
      if (!draft.id || !items.length || items.some(item => !validItem(item)))
        throw Error('Invalid draft seed');
      const lines = items.map(line);
      await this.invoices.add({
        id: draft.id, payeeId: provider.id, voucherTypeId: 'claims',
        description: 'Claims ? ' + provider.name, lines,
        amountCents: totals(lines.map(item => item.amount)).net,
        revision: 1, deleted: false, payments: [],
      });
      await this.records.bulkAdd(items.map(item => ({
        ...item, ledger: { ...item.ledger!, reserved: draft.id },
      })));
    }
  }
  async resetFinance() {
    await this.db.transaction('rw', this.records, this.invoices, async () => {
      await this.records.where('queueId').startsWith('claim-').delete();
      await this.records.bulkAdd(claims.map(prepare));
      await this.invoices.clear();
      await this.invoices.bulkAdd(seedInvoices());
      await this.seedDrafts(new Date());
    });
  }
  private async legacy() {
    if (!(await Dexie.exists('finance-payment-processing'))) return;
    const db = new Dexie('finance-payment-processing');
    try {
      await db.open();
      if (await db.table('metadata').get('dataset'))
        return await db.table<Invoice>('invoices').toArray();
      return undefined;
    } finally {
      db.close();
    }
  }
  private get tasks() {
    return this.db.table<QueueTask, string>('tasks');
  }
  readTasks() {
    return this.tasks.toArray();
  }
  saveTask(task: QueueTask) {
    return this.tasks.put(task);
  }
  get records() {
    return this.db.table<WorkItem, string>('items');
  }
  private get plans() {
    return this.db.table<{ key: string; plan: Plan }, string>('plans');
  }
  async load(reset = false): Promise<WorkflowState> {
    const metadata = this.db.table('metadata');
    const previousInvoices =
      reset || (await metadata.get('linked')) ? undefined : await this.legacy();
    return this.db.transaction(
      'rw',
      [this.records, this.plans, this.tasks, metadata, this.invoices],
      async () => {
        const version = await metadata.get('dataset');
        if (reset || !version) {
          if (seedItems.some((item) => !validItem(item))) throw new Error('Invalid workflow seed');
          await this.records.clear();
          await this.plans.clear();
          await this.tasks.clear();
          await this.records.bulkAdd(seedItems);
        } else if ([1, 2, 3].includes(version.version)) {
          if (version.version === 1) await this.migrateRevenue();
          const seeds = new Map(seedItems.map((item) => [item.id, item]));
          const previous = await this.db
            .table<
              Pick<WorkItem, 'id' | 'queueId' | 'days'> & {
                group?: string;
                healthPlan?: string;
                payee?: string;
                member?: string;
              }
            >('items')
            .toArray();
          await this.records.bulkPut(
            previous.map(({ id, queueId, days, group, healthPlan, payee, member }, index) => {
              const details = seeds.get(id) ?? sampleDetails(queueId, index);
              const planIndex = ['Small Group', 'Large Group', 'Individual'].indexOf(group ?? '');
              const identity =
                details.payee !== undefined
                  ? { ...details, payee: payee ?? details.payee }
                  : { ...details, member: member ?? details.member };
              return {
                ...identity,
                id,
                queueId,
                days,
                healthPlan: healthPlan ?? healthPlans[planIndex] ?? details.healthPlan,
              };
            }),
          );
        } else if (version.version === 4) {
          // Local arrivals copied a seeded receipt's amount but have their own IDs.
          await this.records
            .where('queueId')
            .startsWith('capitation-')
            .modify((item) => {
              if (item.member === undefined) throw new Error('Invalid capitation item');
              const source =
                capitation.find((row) => row.id === item.id) ??
                capitation.find(
                  (row) =>
                    row.queueId === item.queueId &&
                    Math.abs(row.paymentDueCents) === Math.abs(item.paymentDueCents),
                );
              if (!source) throw new Error('Missing receipt example');
              item.paymentReceivedCents =
                item.paymentDueCents < 0
                  ? -Math.abs(source.paymentReceivedCents)
                  : Math.abs(source.paymentReceivedCents);
              if (!validItem(item)) throw new Error('Invalid receipt');
            });
        } else if (![5, 6, 7, 8, 9, 10].includes(version.version) && version.version !== datasetVersion)
          throw new Error('Dataset update requires reset');
        if (!reset && version && [4, 5, 6].includes(version.version)) {
          await this.records
            .where('queueId')
            .startsWith('claim-')
            .modify((item) => {
              if (item.payee === undefined) throw new Error('Invalid claim');
              const source =
                claims.find((row) => row.id === item.id) ??
                claims.find((row) => row.queueId === item.queueId);
              if (!source) throw new Error('Missing claim example');
              item.paymentAmountCents = source.paymentAmountCents;
            });
        }
        if (!reset && version && version.version < 11) {
          const additions = claims.filter(c => c.id >= 'CL-5-3001' && c.id <= 'CL-5-3012');
          if (additions.some(c => !validItem(c))) throw new Error('Invalid November claim seed');
          const existing = await this.records.bulkGet(additions.map(c => c.id));
          await this.records.bulkAdd(additions.filter((_, i) => !existing[i]).map(prepare));
        }
        const prepareRecords = reset || !version || version.version < 8;
        if (reset || version?.version !== datasetVersion) {
          if (prepareRecords) {
            validateTaskSeeds();
            const existing = new Set(await this.tasks.toCollection().primaryKeys());
            await this.tasks.bulkAdd(seedTasks.filter((task) => !existing.has(task.id)));
          }
          await metadata.put({ key: 'dataset', version: datasetVersion });
        }
        if (reset || !(await metadata.get('linked'))) {
          await this.invoices.clear();
          await this.invoices.bulkAdd(previousInvoices ?? seedInvoices());
          await metadata.put({ key: 'linked', version: 1 });
        }
        if (reset || version?.version !== datasetVersion) {
          await this.invoices.toCollection().modify(row => {
            const sample = invoices.find(i => i.id === row.id && i.description === row.description);
            row.voucherTypeId ??= row.lines ? 'claims' : sample?.voucherTypeId ?? 'other';
            for (const payment of row.payments)
              payment.voucherTypeId ??= row.lines ? 'claims' :
                payment.description === sample?.description ? sample.voucherTypeId : 'other';
          });
        }
        if (prepareRecords) {
          const records = await this.records.toArray();
          await this.records.bulkPut(
            records.map((item) =>
              item.payee === undefined
                ? item
                : prepare({
                    ...item,
                    receivedDate:
                      item.receivedDate ?? claims.find((c) => c.id === item.id)?.receivedDate,
                  }),
            ),
          );
        }
        if (reset || !version || version.version < 10) await this.seedDrafts(new Date());
        const items = await this.records.toArray();
        for (const item of items) if (item.payee !== undefined) identify(item.payee);
        // A manual invoice may outlive the claim that introduced a local payee.
        const vouchers = await this.invoices.toArray();
        for (const row of vouchers) {
          if (row.payeeId.startsWith('local-')) identify(decodeURIComponent(row.payeeId.slice(6)));
        }
        return {
          drafts: vouchers.filter(i => i.lines?.length && !i.posted && !i.deleted),
          tasks: await this.tasks.toArray(),
          items,
          plans: Object.fromEntries((await this.plans.toArray()).map((p) => [p.key, p.plan])),
        };
      },
    );
  }
  // Keep each queue's position, age buckets and saved work in the load transaction.
  private async migrateRevenue() {
    const items = await this.records.where('queueId').startsWith('premium-').toArray();
    const plans = await this.plans.where('key').startsWith('premium-').toArray();
    await this.records.bulkDelete(items.map((item) => item.id));
    await this.records.bulkAdd(
      items.map((item) => ({
        ...item,
        id: item.id.replace(/^PR-/, 'CAP-'),
        queueId: item.queueId.replace(/^premium-/, 'capitation-'),
      })),
    );
    await this.plans.bulkDelete(plans.map((entry) => entry.key));
    await this.plans.bulkAdd(
      plans.map(({ key, plan }) => ({
        key: key.replace(/^premium-/, 'capitation-'),
        plan,
      })),
    );
  }
  updateMany(items: WorkItem[]) {
    return this.db.transaction('rw', this.records, async () => {
      const updated: WorkItem[] = [];
      for (const item of items) {
        const old = await this.records.get(item.id);
        if (!old) throw Error('Missing entry');
        if (old.payee !== undefined && item.payee !== undefined) {
          if (JSON.stringify(old.ledger) !== JSON.stringify(item.ledger))
            throw Error('Claim changed. Refresh first.');
          if (item.queueId === cleared && old.queueId !== cleared)
            throw Error('Only posting can clear a claim.');
          if (protectedClaim(old)) {
            const keys = [
              'payee',
              'healthPlan',
              'receivedDate',
              'paymentAmountCents',
              'paymentDate',
              'fundTransferDate',
              'queueId',
            ] as const;
            if (keys.some((k) => old[k] !== item[k]))
              throw Error('Voucher-linked claim fields are locked.');
          }
          updated.push(prepare({ ...item, ledger: old.ledger, transitions: old.transitions }));
        } else updated.push(item);
      }
      await this.records.bulkPut(updated);
      return updated;
    });
  }
  add(item: WorkItem) {
    return this.records.add(item.payee === undefined ? item : prepare(item));
  }
  removeGoal(key: string) {
    return this.plans.delete(key);
  }
  save(key: string, plan: Plan) {
    return this.plans.put({ key, plan });
  }
}
