import { computed, inject, Injectable, signal } from '@angular/core';
import {
  WorkflowRepository,
  sampleDetails,
  seedItems,
  seedTasks,
} from '../repositories/workflow.repository';
import { Plan, TaskDetails, WorkflowState, WorkItem } from '../models/workflow';
import { availableClaims, draftGroups } from '../models/ledger';
import { employeeById, employees } from '../../employees';
import { ages, goalMet, taskDueRange, snapshot, validDate, validItem } from '../../workflow';

@Injectable({ providedIn: 'root' })
export class WorkflowService {
  private repository = inject(WorkflowRepository);
  private state = signal<WorkflowState>({ drafts: [], items: seedItems, plans: {}, tasks: seedTasks });
  readonly drafts = computed(() => this.state().drafts);
  draftPreview(cutoff: string) {
    return draftGroups(availableClaims(this.state().items, cutoff));
  }
  readonly warning = signal('');
  readonly period = signal(0);
  readonly busy = signal(true);
  readonly ready = this.load();
  async load(reset = false) {
    this.busy.set(true);
    try {
      this.state.set(await this.repository.load(reset));
      this.warning.set('');
    } catch {
      this.warning.set(
        'Browser storage unavailable or incompatible. Changes are temporary. Reset to retry.',
      );
    } finally {
      this.busy.set(false);
    }
  }
  async requireStorage(){
    await this.ready;
    if(this.warning())throw Error(this.warning());
  }
  reset() {
    return this.load(true);
  }
  readonly openTaskCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const { assigneeId, done } of this.state().tasks) {
      if (done) continue;
      counts.set(assigneeId, (counts.get(assigneeId) ?? 0) + 1);
    }
    return counts;
  });
  readonly board = computed(() => snapshot(this.period(), this.state().items));
  plan(key: string): Plan {
    return this.state().plans[key] ?? {};
  }
  private async persist(write: () => Promise<unknown>) {
    if (this.warning()) return;
    try {
      await write();
    } catch {
      this.warning.set('Could not save locally. Further changes are temporary.');
    }
  }
  save(key: string, plan: Plan) {
    this.state.update((s) => ({ ...s, plans: { ...s.plans, [key]: plan } }));
    return this.persist(() => this.repository.save(key, plan));
  }
  removeGoal(key: string) {
    this.state.update((state) => {
      const plans = { ...state.plans };
      delete plans[key];
      return { ...state, plans };
    });
    return this.persist(() => this.repository.removeGoal(key));
  }
  readonly taskRows = computed(() => {
    const queues = this.board().cards.flatMap((card) =>
      card.rows.map((row) => ({ row, workflow: card.id, workflowName: card.name })),
    );
    return this.state()
      .tasks.map((task) => {
        const [queueId, index] = task.key.split(':');
        const queue = queues.find((entry) => entry.row.queueId === queueId)!;
        const owner = employees.find((person) => person.id === task.assigneeId);
        const status = task.done ? 'Done' : taskDueRange(task.dueDate);
        return { ...task, ...queue, index: Number(index), owner, status };
      })
      .sort((a, b) => Number(a.done) - Number(b.done) || a.dueDate.localeCompare(b.dueDate));
  });
  async refreshTasks() {
    if (this.warning()) return false;
    const previous = this.state().tasks;
    const tasks = await this.repository.readTasks();
    if (this.warning() || previous !== this.state().tasks) return false;
    this.state.update((state) => ({ ...state, tasks }));
    return true;
  }
  tasks(key: string) {
    return this.state().tasks.filter((task) => task.key === key);
  }
  taskTitle(queueId: string, index: number) {
    const row = this.board()
      .cards.flatMap((card) => card.rows)
      .find((row) => row.queueId === queueId);
    if (!row || !Number.isInteger(index) || !row.cells[index])
      throw new Error('Invalid queue or age');
    const reading = row.cells[index].value;
    const { goal, direction } = this.plan(queueId + ':' + index);
    const title = [
      row.name,
      ages[index],
      'Reading: ' + reading,
      'Goal: ' + (goal ?? 'Not configured'),
    ];
    if (goal !== undefined) {
      const comparison = direction ?? (row.color === 'green' ? 'higher' : 'lower');
      title.push(goalMet(reading, goal, comparison) ? 'Met' : 'Not Met');
    }
    return title.join(' | ');
  }
  addTask(queueId: string, index: number, details: TaskDetails) {
    const description = details.description.trim();
    if (!description || !validDate(details.dueDate) || !employeeById.has(details.assigneeId))
      throw new Error('Invalid task');
    const task = {
      ...details,
      description,
      id: crypto.randomUUID(),
      key: queueId + ':' + index,
      title: this.taskTitle(queueId, index),
      done: false,
    };
    this.state.update((s) => ({ ...s, tasks: [task, ...s.tasks] }));
    return this.persist(() => this.repository.saveTask(task));
  }
  completeTask(id: string) {
    const task = this.state().tasks.find((entry) => entry.id === id);
    if (!task || task.done) return;
    const completed = { ...task, done: true };
    this.state.update((s) => ({
      ...s,
      tasks: s.tasks.map((entry) => (entry.id === id ? completed : entry)),
    }));
    return this.persist(() => this.repository.saveTask(completed));
  }
  item(id: string) {
    return this.state().items.find((item) => item.id === id);
  }
  update(item: WorkItem) {
    return this.updateMany([item]);
  }
  async updateMany(items: WorkItem[]) {
    const current = new Map(this.state().items.map((item) => [item.id, item]));
    const changes = new Map(items.map((item) => [item.id, item]));
    if (!items.length || changes.size !== items.length) throw new Error('Invalid selection');
    for (const item of items) {
      const original = current.get(item.id);
      if (
        !original ||
        (original.payee === undefined) !== (item.payee === undefined) ||
        !validItem(item)
      )
        throw new Error('Invalid entry');
    }
    if (!this.warning()) for(const item of await this.repository.updateMany(items))changes.set(item.id,item);
    this.state.update((state) => ({
      ...state,
      items: state.items.map((entry) => changes.get(entry.id) ?? entry),
    }));
  }
  addArrival(card: number) {
    const queueId = card ? 'capitation-3' : 'claim-3';
    const item = {
      id: (card ? 'CAP-' : 'CL-') + crypto.randomUUID(),
      ...sampleDetails(queueId, this.state().items.length),
      days: 0,
    };
    this.state.update((s) => ({ ...s, items: [...s.items, item] }));
    return this.persist(() => this.repository.add(item));
  }
}
