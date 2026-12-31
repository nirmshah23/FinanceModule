import { Injectable } from '@angular/core';
import Dexie from 'dexie';
import tasks from '../../../../public/data/tasks.json';
import { employeeById } from '../../employees';
import claims from '../../../../public/data/claim-payments.json';
import capitation from '../../../../public/data/capitation-revenue.json';
import { Plan, QueueTask, WorkflowState, WorkItem } from '../models/workflow';
import { ages, definitions, healthPlans, validDate, validItem } from '../../workflow';

const datasetVersion = 7;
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
  private db = new Dexie('finance-management-demo');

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
      tx.table('items').toCollection().modify((item) => {
        delete item.assigneeId;
      }),
    );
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
  private get records() {
    return this.db.table<WorkItem, string>('items');
  }
  private get plans() {
    return this.db.table<{ key: string; plan: Plan }, string>('plans');
  }
  async load(reset = false): Promise<WorkflowState> {
    const metadata = this.db.table('metadata');
    return this.db.transaction('rw', this.records, this.plans, this.tasks, metadata, async () => {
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
                  row.queueId === item.queueId && Math.abs(row.paymentDueCents) === Math.abs(item.paymentDueCents),
              );
            if (!source) throw new Error('Missing receipt example');
            item.paymentReceivedCents = item.paymentDueCents < 0
              ? -Math.abs(source.paymentReceivedCents)
              : Math.abs(source.paymentReceivedCents);
            if (!validItem(item)) throw new Error('Invalid receipt');
          });
      } else if (![5, 6].includes(version.version) && version.version !== datasetVersion)
        throw new Error('Dataset update requires reset');
      if (!reset && version && [4, 5, 6].includes(version.version)) {
        await this.records.where('queueId').startsWith('claim-').modify((item) => {
          if (item.payee === undefined) throw new Error('Invalid claim');
          const source = claims.find((row) => row.id === item.id) ??
            claims.find((row) => row.queueId === item.queueId);
          if (!source) throw new Error('Missing claim example');
          item.paymentAmountCents = source.paymentAmountCents;
        });
      }
      if (reset || version?.version !== datasetVersion) {
        validateTaskSeeds();
        const existing = new Set(await this.tasks.toCollection().primaryKeys());
        await this.tasks.bulkAdd(seedTasks.filter((task) => !existing.has(task.id)));
        await metadata.put({ key: 'dataset', version: datasetVersion });
      }
      return {
        tasks: await this.tasks.toArray(),
        items: await this.records.toArray(),
        plans: Object.fromEntries((await this.plans.toArray()).map((p) => [p.key, p.plan])),
      };
    });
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
      const count = await this.records.bulkUpdate(
        items.map((item) => ({ key: item.id, changes: item })),
      );
      if (count !== items.length) throw new Error('Missing entry');
    });
  }
  add(item: WorkItem) {
    return this.records.add(item);
  }
  removeGoal(key: string) {
    return this.plans.delete(key);
  }
  save(key: string, plan: Plan) {
    return this.plans.put({ key, plan });
  }
}
