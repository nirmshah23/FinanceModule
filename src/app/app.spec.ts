import './test-database';
import { WorkflowRepository, seedItems, seedTasks } from './core/repositories/workflow.repository';
import { describe, it, expect } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Component, ViewEncapsulation } from '@angular/core';
import { TaskDashboard } from './task-dashboard';
import { TaskTitleColorPipe } from './task-title-color.pipe';
import { Shell } from './shell';
import { appConfig } from './app.config';
import { WorkflowService } from './core/services/workflow.service';
import { Router } from '@angular/router';
import { cents, goalMet, snapshot, sum, periods, taskDueRange, dueRanges } from './workflow';

// jsdom does not load the application's global stylesheet link.
@Component({
  imports: [Shell],
  template: '<app-root />',
  styleUrl: '../workflow.css',
  encapsulation: ViewEncapsulation.None,
})
class StyledWorkflow {}

describe('Finance workflows', () => {
  it('includes the target in both goal directions', () => {
    expect(goalMet(3, 3, 'higher')).toBe(true);
    expect(goalMet(3, 3, 'lower')).toBe(true);
    expect(goalMet(4, 3, 'higher')).toBe(true);
    expect(goalMet(4, 3, 'lower')).toBe(false);
    expect(goalMet(2, 3, 'higher')).toBe(false);
    expect(goalMet(2, 3, 'lower')).toBe(true);
  });

  it('renders every Workflow dashboard title at 18px', async () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const fixture = TestBed.createComponent(StyledWorkflow);
    fixture.detectChanges();
    await TestBed.inject(WorkflowService).ready;
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();

    const page: HTMLElement = fixture.nativeElement;
    const dashboards = page.querySelectorAll('app-workflow .dept-card');
    expect(dashboards.length).toBeGreaterThan(0);
    dashboards.forEach((dashboard, index) => {
      const label = `Workflow dashboard ${index + 1}`;
      const titles = dashboard.querySelectorAll('.dept-title');
      expect.soft(titles.length, `${label} has no title`).toBeGreaterThan(0);
      titles.forEach((title) => {
        const name = title.textContent?.trim();
        expect.soft(name, `${label} has an empty title`).toBeTruthy();
        expect.soft(getComputedStyle(title).fontSize, `${label} (${name})`).toBe('18px');
      });
    });
  });

  it('opens matching lists and returns to Workflow with the selected comparison', async () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const fixture = TestBed.createComponent(Shell);
    await TestBed.inject(WorkflowService).ready;
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelectorAll('.dept-grid .dept-card')).toHaveLength(4);
    const tasks = page.querySelector('app-task-dashboard')!;
    expect(tasks.querySelector('.dept-title')?.textContent).toBe('Task');
    expect(tasks.textContent).not.toMatch(/new task|add task/i);
    expect(page.querySelectorAll('a.chip')).toHaveLength(65);
    page.querySelectorAll('button.period-btn')[1].dispatchEvent(new MouseEvent('click'));
    await fixture.whenStable();
    const click = async (selector: string) => {
      page.querySelector<HTMLElement>(selector)!.click();
      await fixture.whenStable();
    };
    const headers = () =>
      Array.from(page.querySelectorAll('.listing th'), (th) => th.textContent?.trim());
    const findName = async () => {
      const name = page.querySelector('.listing tbody td:nth-child(3)')!.textContent!.trim();
      const search = page.querySelector<HTMLInputElement>('.listing input')!;
      search.value = name.toUpperCase();
      search.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      expect(page.querySelector('.listing tbody')?.textContent).toContain(name);
    };
    expect(Array.from(page.querySelectorAll('nav a'), (link) => link.textContent?.trim())).toEqual([
      'Workflow',
      'Organization chart',
      'Claims',
      'Finance Ledger',
      'Revenue',
      'Voucher Processing',
    ]);
    await click('.chip');
    expect(page.querySelector('.listing a')?.textContent).toContain('Workflow');
    expect(headers().slice(0, 3)).toEqual(['Claim Number', 'Health Plan', 'Payee']);
    expect(page.querySelector('.listing h2')?.textContent).toContain('Payment Overdue');
    expect(page.querySelectorAll('.listing tbody tr')).toHaveLength(3);
    await click('.listing a');
    expect(page.textContent).toContain('Today vs Last Month');
    await click('.dept-stat');
    expect(page.querySelectorAll('.listing tbody tr')).toHaveLength(143);
    await click('.listing a');
    await click('.kpi');
    expect(headers()[2]).toBe('Payee / Member');
    expect(page.querySelectorAll('.listing tbody tr')).toHaveLength(51);
    await click('nav a[href$="/capitation"]');
    expect(page.querySelector('.listing h2')?.textContent).toContain('Revenue');
    expect(page.querySelectorAll('.listing tbody tr')).toHaveLength(126);
    expect(page.querySelector('.listing tbody td')?.textContent?.trim()).toMatch(/^CAP-/);
    expect(headers().slice(0, 3)).toEqual(['Member ID', 'Health Plan', 'Member']);
    expect(headers().slice(-6)).toEqual([
      'Payment Due Date',
      'Payment Due',
      'Payment Received',
      'Is Adjustment',
      'Validated',
      'Posted',
    ]);
    expect(page.querySelector('.listing tbody td:nth-child(7)')?.textContent).toMatch(
      /^\$[0-9,]+\.\d{2}$/,
    );
    expect(page.querySelector('.listing tbody td:nth-child(8)')?.textContent).toBe('$0.00');
    await findName();
    expect(page.querySelectorAll('.listing tbody tr')).toHaveLength(1);
    await click('nav a');
    await click('a[href$="/claim-1"]');
    expect(headers().slice(-6)).toEqual([
      'Payment Due Date',
      'Received Date',
      'Payment Amount',
      'Payment Date',
      'Fund Transfer Date',
      'Remittance Sent',
    ]);
    expect(page.querySelectorAll('.listing tbody tr')).toHaveLength(14);
    const search = page.querySelector<HTMLInputElement>('.listing input')!;
    await findName();
    search.value = 'unknown';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(page.textContent).toContain('No matching items.');
  });
  it('reconciles each age, snapshot and summary', () => {
    periods.forEach((_, period) => {
      const { cards, kpis } = snapshot(period, seedItems);
      expect(cards.map((c) => c.total)).toEqual([136, 126]);
      expect(sum(kpis.map((k) => k.count))).toBe(sum(cards.map((c) => c.total)));
      for (const card of cards)
        for (const row of card.rows) {
          expect(row.history.every((h) => sum(h.slice(0, 4)) === h[4])).toBe(true);
          row.cells.forEach((c, i) => {
            expect(c.value).toBe(row.records.filter((item) => i === 4 || item.bucket === i).length);
            expect(c.delta).toBe(c.value - row.history[6][i]);
          });
        }
    });
  });
  it('adds only one new pending item per simulated refresh', () => {
    const before = snapshot(0, seedItems),
      after = snapshot(0, [
        ...seedItems,
        { ...seedItems[0], id: 'test', days: 0, queueId: 'claim-3' },
      ]);
    expect(after.cards[0].total).toBe(before.cards[0].total + 1);
    expect(after.kpis[1].count).toBe(before.kpis[1].count + 1);
    expect(after.cards[1]).toEqual(before.cards[1]);
  });
});

it('keeps saved work when converting the revenue queues', async () => {
  const repo = TestBed.inject(WorkflowRepository);
  await repo.load(true);
  const db = repo['db'];
  await db.table('items').where('queueId').startsWith('capitation-').delete();
  await db
    .table('items')
    .add({ id: 'PR-extra', queueId: 'premium-3', days: 0, group: 'Individual' });
  await repo.save('premium-3:0', { goal: 7 });
  await db.table('metadata').put({ key: 'dataset', version: 1 });
  const migrated = await repo.load();
  expect(migrated.items).toHaveLength(144);
  expect(migrated.items).toContainEqual(
    expect.objectContaining({
      id: 'CAP-extra',
      queueId: 'capitation-3',
      days: 0,
      healthPlan: 'Summit Grove EPO',
      member: expect.any(String),
      paymentDueCents: expect.any(Number),
      posted: false,
    }),
  );
  expect(migrated.plans['capitation-3:0'].goal).toBe(7);
  expect(migrated.plans['premium-3:0']).toBeUndefined();
  expect(await repo.load()).toEqual(migrated);
  await repo.load(true);
});

it('adds missing claim amounts on upgrade and preserves prior edits', async () => {
  const repo = TestBed.inject(WorkflowRepository);
  const { items } = await repo.load(true);
  const claim = items.find((item) => item.id === 'CL-1-0002')!;
  if (claim.payee === undefined) throw new Error('Expected claim');
  const { paymentAmountCents, ...old } = claim;
  const db = repo['db'];
  await db.table('items').put({ ...old, payee: 'Edited Clinic' });
  await db.table('metadata').put({ key: 'dataset', version: 6 });
  const migrated = await repo.load();
  expect(paymentAmountCents).toBe(-12102);
  expect(migrated.items).toContainEqual({ ...claim, payee: 'Edited Clinic', payeeId: 'local-edited%20clinic' });
  expect(await repo.load()).toEqual(migrated);
  await repo.load(true);
});

it('parses signed dollars without rounding fractional cents', () => {
  expect(cents('-0.01')).toBe(-1);
  expect(cents('-123.4')).toBe(-12340);
  expect(cents('-1.001')).toBeNaN();
  expect(cents('--1')).toBeNaN();
});

it('restores received amounts for version 4 records and local arrivals', async () => {
  const repo = TestBed.inject(WorkflowRepository);
  const { items } = await repo.load(true);
  const example = items.find((item) => item.queueId === 'capitation-3')!;
  if (example.member === undefined) throw new Error('Expected receipt');
  const { paymentReceivedCents, ...old } = example;
  const arrival = { ...old, id: 'CAP-local', days: 0 };
  const db = repo['db'];
  await db.table('items').bulkPut([old, arrival]);
  await db.table('metadata').put({ key: 'dataset', version: 4 });
  const migrated = await repo.load();
  expect(migrated.items).toContainEqual(example);
  expect(migrated.items).toContainEqual({ ...arrival, paymentReceivedCents });
  expect(paymentReceivedCents).toBeGreaterThan(0);
  expect(await repo.load()).toEqual(migrated);
  await repo.load(true);
});

it('removes only the selected goal, including a zero target', async () => {
  const service = TestBed.inject(WorkflowService);
  const repo = TestBed.inject(WorkflowRepository);
  await service.ready;
  await service.reset();
  await service.save('claim-1:0', { goal: 0, direction: 'higher' });
  await service.save('claim-1:4', { goal: 8, direction: 'lower' });
  await service.save('claim-2:0', { goal: 2, direction: 'higher' });
  await service.removeGoal('claim-1:0');

  expect(service.plan('claim-1:0')).toEqual({});
  expect((await repo.load()).plans).toEqual({
    'claim-1:4': { goal: 8, direction: 'lower' },
    'claim-2:0': { goal: 2, direction: 'higher' },
  });
  await service.reset();
});

it('seeds once, persists edits and restores demo data', async () => {
  const repo = TestBed.inject(WorkflowRepository);
  await repo.load(true);
  await repo.save('claim-1:4', { goal: 5, direction: 'higher' });
  await repo.add({ ...seedItems[0], id: 'extra' });
  const saved = await repo.load();
  expect(saved.items).toHaveLength(270);
  expect(saved.plans['claim-1:4']).toEqual({ goal: 5, direction: 'higher' });
  const reset = await repo.load(true);
  expect(reset.items).toHaveLength(269);
  expect(reset.plans).toEqual({});
});

it('edits individual entries, reconciles queue counts and resets saved changes', async () => {
  const service = TestBed.inject(WorkflowService);
  await service.ready;
  await service.reset();
  const [claims, revenue] = service.board().cards;
  const claim = service.item(claims.rows[0].records[0].id)!;
  const receipt = service.item(revenue.rows[0].records[0].id)!;
  if (claim.payee === undefined || receipt.member === undefined) throw new Error('Wrong workflow');
  await expect(service.update({ ...claim, queueId: receipt.queueId })).rejects.toThrow();
  await expect(service.update({ ...claim, days: -1 })).rejects.toThrow();
  await expect(service.update({ ...receipt, posted: true, validated: false })).rejects.toThrow();
  await expect(service.update({ ...receipt, paymentDueCents: 1.5 })).rejects.toThrow();

  const changed = { ...claim, payee: 'Demo Clinic', paymentAmountCents: cents('-0.01'), queueId: 'claim-3', days: 42 };
  const paid = { ...receipt, member: 'Demo Member', paymentDueCents: -12345, paymentReceivedCents: cents('-123.45') };
  await service.update(changed);
  await service.update(paid);
  const rows = service.board().cards[0].rows;
  expect(rows[0].records).toHaveLength(13);
  expect(rows[2].cells[3].value).toBe(claims.rows[2].cells[3].value + 1);
  expect(rows[2].history.slice(0, -1)).toEqual(claims.rows[2].history.slice(0, -1));
  expect(rows[2].history.at(-1)?.[4]).toBe(rows[2].records.length);
  expect(service.board().cards[0].total).toBe(claims.total);
  const saved = await TestBed.inject(WorkflowRepository).load();
  expect(saved.items).toHaveLength(269);
  expect(saved.items).toContainEqual({...changed,payeeId:'local-demo%20clinic'});
  expect(saved.items).toContainEqual(paid);
  await service.reset();
  expect(service.item(claim.id)).toEqual(claim);
  expect(service.item(receipt.id)).toEqual(receipt);
});

it('saves a batch together and rolls back missing or invalid entries', async () => {
  const service = TestBed.inject(WorkflowService);
  const repository = TestBed.inject(WorkflowRepository);
  await service.ready;
  await service.reset();
  const originals = service.board().cards.map((card) => service.item(card.rows[0].records[0].id)!);
  const updates = originals.map((item) => ({ ...item, days: 52 }));
  await expect(service.updateMany([updates[0], { ...updates[1], days: -1 }])).rejects.toThrow();
  await expect(service.updateMany([updates[0], updates[0]])).rejects.toThrow();
  expect(service.item(updates[0].id)).toEqual(originals[0]);
  await expect(
    repository.updateMany([updates[0], { ...updates[1], id: 'missing' }]),
  ).rejects.toThrow();
  expect((await repository.load()).items).toContainEqual(originals[0]);

  await service.updateMany(updates);
  const saved = await repository.load();
  for (const item of updates) {
    expect(service.item(item.id)).toEqual(item);
    expect(saved.items).toContainEqual(item);
  }
  expect(saved.items).toHaveLength(269);
  await service.reset();
});

it('counts open tasks for each employee in the organization chart', async () => {
  const service = TestBed.inject(WorkflowService);
  await service.ready;
  await service.reset();
  for (const task of seedTasks) {
    const open = seedTasks.filter((entry) => entry.assigneeId === task.assigneeId && !entry.done);
    expect(service.openTaskCounts().get(task.assigneeId) ?? 0).toBe(open.length);
  }
});

it('keeps task titles and completion scoped to the original queue and age', async () => {
  const service = TestBed.inject(WorkflowService);
  const repo = TestBed.inject(WorkflowRepository);
  await service.ready;
  await service.reset();
  const key = 'claim-1:3';
  const original = (await repo.load()).tasks;
  const details = { description: 'Review payments', dueDate: '2027-01-02', assigneeId: 'E02' };
  expect(service.taskTitle('claim-1', 3)).toContain('Goal: Not configured');
  const color = new TaskTitleColorPipe();
  expect(color.transform(service.taskTitle('claim-1', 3))).toBe('var(--muted)');
  for (const invalid of [
    { description: ' ' },
    { dueDate: '2027-02-30' },
    { assigneeId: 'unknown' },
  ]) {
    expect(() => service.addTask('claim-1', 3, { ...details, ...invalid })).toThrow();
  }
  await service.save(key, { goal: 0, direction: 'lower' });
  await service.addTask('claim-1', 3, details);
  const [task] = service.tasks(key);
  expect(task.title).toBe('Payment Overdue | >30 Days | Reading: 2 | Goal: 0 | Not Met');
  expect(service.tasks('claim-1:4')).toEqual(original.filter((entry) => entry.key === 'claim-1:4'));
  expect(service.tasks('claim-2:3')).toEqual(original.filter((entry) => entry.key === 'claim-2:3'));
  await service.save(key, { goal: 0, direction: 'higher' });
  expect(service.taskTitle('claim-1', 3)).toMatch(/Goal: 0 \| Met$/);
  expect(color.transform(service.taskTitle('claim-1', 3))).toBe('var(--green)');
  expect(color.transform(task.title)).toBe('var(--red)');
  await service.removeGoal(key);
  expect((await repo.load()).tasks).toContainEqual(task);
  await service.completeTask(task.id);
  expect((await repo.load()).tasks).toContainEqual({ ...task, done: true });
  await service.reset();
  expect((await repo.load()).tasks).toEqual(original);
});

it('assigns due dates to exclusive calendar ranges over the year boundary', () => {
  expect(
    [
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-06',
      '2027-01-07',
      '2027-01-29',
      '2027-01-30',
    ].map(taskDueRange),
  ).toEqual([
    dueRanges[0],
    dueRanges[1],
    dueRanges[2],
    dueRanges[2],
    dueRanges[3],
    dueRanges[3],
    dueRanges[4],
  ]);
});

it('refreshes saved tasks in the selected scope and opens the filtered header total', async () => {
  const service = TestBed.inject(WorkflowService);
  await service.ready;
  await service.reset();
  const fixture = TestBed.createComponent(TaskDashboard);
  const dashboard = fixture.componentInstance;
  dashboard.workflow.set('claims');
  dashboard.assignee.set('E04');
  const task = dashboard.scoped()[0];
  await TestBed.inject(WorkflowRepository).saveTask({ ...task, done: true });
  await dashboard.refresh();
  fixture.detectChanges();
  const card: HTMLElement = fixture.nativeElement;
  expect(card.querySelectorAll('.dept-actions button')).toHaveLength(3);
  expect(card.querySelector('.dept-stat-num')?.textContent).toBe('3');
  expect(card.querySelectorAll('tbody tr:first-child .c-green')).toHaveLength(1);
  card.querySelector<HTMLButtonElement>('.dept-stat')!.click();
  expect(dashboard.detail()?.tasks).toEqual(dashboard.scoped());
  expect(dashboard.scoped().some((entry) => entry.id === task.id)).toBe(false);
  await service.reset();
});

it('reconciles open task counts by assignee and due date after filtering and completion', async () => {
  const service = TestBed.inject(WorkflowService);
  await service.ready;
  await service.reset();
  const dashboard = TestBed.createComponent(TaskDashboard).componentInstance;
  const totals = () =>
    dashboard
      .rows()
      .at(-1)!
      .cells.map((cell) => cell.tasks.length);
  expect(totals()).toEqual([6, 6, 7, 5, 2, 26]);
  expect(dashboard.scoped().every((task) => !task.done)).toBe(true);
  for (const row of dashboard.rows()) {
    const counts = row.cells.map((cell) => cell.tasks.length);
    expect(sum(counts.slice(0, -1))).toBe(counts.at(-1));
  }
  dashboard.assignee.set('E04');
  expect(totals()).toEqual([2, 1, 1, 0, 0, 4]);
  dashboard.workflow.set('capitation');
  expect(totals()).toEqual([0, 0, 0, 0, 0, 0]);
  dashboard.workflow.set('claims');
  const [task] = dashboard.scoped();
  await service.completeTask(task.id);
  expect(totals()).toEqual([1, 1, 1, 0, 0, 3]);
  await service.addTask('claim-3', 4, {
    description: 'Check holds',
    dueDate: '2027-01-07',
    assigneeId: 'E04',
  });
  expect(totals()).toEqual([1, 1, 1, 1, 0, 4]);
  await service.reset();
  expect(totals()).toEqual([2, 1, 1, 0, 0, 4]);
});

it('adds sample tasks once and preserves saved tasks and goals on dataset upgrade', async () => {
  const repo = TestBed.inject(WorkflowRepository);
  await repo.load(true);
  const db = repo['db'];
  const local = { ...seedTasks[0], id: 'local', done: true };
  await db.table('tasks').clear();
  await repo.saveTask(local);
  await repo.save(local.key, { goal: 0 });
  await db.table('metadata').put({ key: 'dataset', version: 5 });
  const migrated = await repo.load();
  expect(migrated.tasks).toHaveLength(seedTasks.length + 1);
  expect(migrated.tasks).toContainEqual(local);
  expect(migrated.plans[local.key]).toEqual({ goal: 0 });
  await repo.saveTask({ ...seedTasks[0], done: true });
  const reloaded = await repo.load();
  expect(reloaded.tasks).toHaveLength(migrated.tasks.length);
  expect(reloaded.tasks).toContainEqual({ ...seedTasks[0], done: true });
  expect((await repo.load(true)).tasks).toEqual(seedTasks);
});
