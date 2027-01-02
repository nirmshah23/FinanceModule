import { CLAIM_INVOICES } from './core/services/ledger.service';
﻿import './test-database';
import { TestBed } from '@angular/core/testing';
import { expect, it, beforeEach } from 'vitest';
import Dexie from 'dexie';
import { Claim, line, prepare, reconcile, settlement, totals } from './core/models/ledger';
import { Invoice, Line } from './core/models/invoice';
import { WorkflowService } from './core/services/workflow.service';
import { InvoiceRepository } from './core/repositories/invoice.repository';
import { WorkflowRepository } from './core/repositories/workflow.repository';
import { availableClaims } from './core/models/ledger';

it('adds November claims once on upgrade and restores them on reset', async () => {
  const store = TestBed.inject(WorkflowRepository);
  const items = store.db.table('items');
  await items.where('id').startsWith('CL-5-3').delete();
  await items.update('CL-5-0001', { days: 9 });
  await store.db.table('metadata').put({ key: 'dataset', version: 10 });
  const upgraded = await store.load();
  const early = availableClaims(upgraded.items, '2026-11-17');
  expect(early).toHaveLength(12);
  expect(early.reduce((sum, c) => sum + c.ledger!.balance, 0)).toBe(360000);
  expect(upgraded.items.find(c => c.id === 'CL-5-0001')?.days).toBe(9);
  expect(await store.load()).toEqual(upgraded);
  expect(availableClaims((await store.load(true)).items, '2026-11-17')).toEqual(early);
});

const sample = (id: string, amount: number, received = '2026-12-01'): Line => ({
  id,
  amount,
  received,
  plan: id,
  prior: 'claim-5',
  days: 1,
});
beforeEach(async () => {
  const service = TestBed.inject(WorkflowService);
  await service.ready;
  await service.reset();
});
it('allocates integer cents oldest first on both sides, breaking ties by ID', () => {
  const lines = [
    sample('P2', 50),
    sample('P1', 100),
    sample('N2', 80 * -1),
    sample('N1', -120),
    sample('N0', -3, '2026-12-02'),
  ];
  const result = reconcile(lines);
  expect(result.allocations).toEqual([
    { positive: 'P1', negative: 'N1', amount: 100 },
    { positive: 'P2', negative: 'N1', amount: 20 },
    { positive: 'P2', negative: 'N2', amount: 30 },
  ]);
  expect(totals([...result.balances.values()]).net).toEqual(-53);
  expect(result.balances.get('N0')).toEqual(-3);
  expect(() => reconcile([sample('N', -10)])).toThrow();
});
it('withdraws an available claim and creates a fresh entry without changing its received date', async () => {
  const service = TestBed.inject(WorkflowService);
  const c = service.item('CL-5-0001') as Claim;
  await service.update({ ...c, queueId: 'claim-3' });
  const held = service.item(c.id) as Claim;
  expect(held.ledger).toBeUndefined();
  await service.update({ ...held, queueId: 'claim-5' });
  const again = service.item(c.id) as Claim;
  expect(again.receivedDate).toBe(c.receivedDate);
  expect(again.ledger?.balance).toBe(c.paymentAmountCents);
  expect(prepare({ ...again, paymentAmountCents: 0 }).queueId).toBe('claim-6');
});
it('reserves once, rejects stale edits and settles a zero voucher without payment', async () => {
  const repo = TestBed.inject(InvoiceRepository);
  const service = TestBed.inject(WorkflowService);
  const claims = ['CL-5-0001', 'CL-5-0008'].map((id) => service.item(id) as Claim);
  const command = { op: 'create' as const, rows: [], claims };
  const invoices = TestBed.inject(CLAIM_INVOICES);
  await invoices.execute(command);
  await expect(repo.execute(command)).rejects.toThrow();
  await expect(service.update({ ...claims[0], paymentAmountCents: 99 })).rejects.toThrow();
  const rows = (await repo.snapshot()).invoices.filter(i => i.lines?.some(l => l.id === claims[0].id));
  expect(rows).toHaveLength(1);
  await invoices.execute({ op: 'post', rows, claims: [] });
  const current = (await repo.snapshot()).invoices.find(i => i.id === rows[0].id)!;
  expect(current.paid).toBe(current.posted);
  expect(current.payments).toHaveLength(0);
  expect(await repo.load()).toHaveLength(3);
  for (const c of claims)
    expect(service.item(c.id)).toMatchObject({
      queueId: 'claim-6',
      paymentDate: current.paid,
      ledger: { balance: 0 },
    });
  await expect(repo.execute({ op: 'unpost', rows: [current], claims: [] })).rejects.toThrow();
});
it('restores the prior signed balances on void, including a partial recovery carried forward', () => {
  const service = TestBed.inject(WorkflowService);
  const claims = ['CL-5-0001', 'CL-5-0008'].map((id) => service.item(id) as Claim);
  claims[1] = { ...claims[1], queueId: 'claim-7', ledger: { balance: -2000 } };
  const invoice: Invoice = {
    id: 'A',
    amountCents: 23000,
    voucherTypeId: 'claims',
    description: 'claims',
    payeeId: claims[0].payeeId!,
    revision: 1,
    deleted: false,
    payments: [],
    lines: claims.map(line),
  };
  const reserved = claims.map((c) => ({ ...c, ledger: { ...c.ledger!, reserved: 'A' } }));
  const paid = settlement(invoice, reserved, '2026-12-01', 'test');
  expect(paid.claims.every((c) => c.ledger.balance === 0)).toBe(true);
  const reversed = settlement(paid.invoice, paid.claims, '2026-12-02', 'test', true);
  expect(reversed.claims.map((c) => c.ledger.balance)).toEqual([25000, -2000]);
  expect(reversed.invoice.settlements[0].reversed).toBe('2026-12-02');
});
it('imports the legacy voucher database once with revisions and batch membership intact', async () => {
  const store = TestBed.inject(WorkflowRepository);
  const legacy = new Dexie('finance-payment-processing');
  legacy.version(1).stores({ invoices: 'id', metadata: 'key' });
  try {
    const row = { ...(await store.invoices.toArray())[0], batchId: 'existing', revision: 9 };
    await legacy.table('invoices').put(row);
    await legacy.table('metadata').put({ key: 'dataset', version: 1 });
    await store.db.table('metadata').delete('linked');
    await store.load();
    expect(await store.invoices.toArray()).toEqual([row]);
    await legacy.table('invoices').clear();
    await store.load();
    expect(await store.invoices.toArray()).toEqual([row]);
  } finally {
    await legacy.delete();
    await store.load(true);
  }
});

it('rolls back bulk posting if a negative-only voucher reaches the repository', async () => {
  const repo = TestBed.inject(InvoiceRepository);
  const service = TestBed.inject(WorkflowService);
  const claims = ['CL-5-0001', 'CL-5-0009'].map((id) => service.item(id) as Claim);
  await repo.execute({ op: 'create', rows: [], claims });
  const rows = (await repo.snapshot()).invoices;
  await expect(repo.execute({ op: 'post', rows, claims: [] })).rejects.toThrow('positive claim');
  const snapshot = await repo.snapshot();
  expect(snapshot.invoices).toEqual(rows);
  expect(
    snapshot.claims.filter((c) => c.ledger?.reserved).every((c) => c.queueId === 'claim-5'),
  ).toBe(true);
});

it('upgrades saved vouchers without replacing edits and rejects invalid manual types', async () => {
  const store = TestBed.inject(WorkflowRepository);
  const repo = TestBed.inject(InvoiceRepository);
  const [row] = await repo.load();
  const {voucherTypeId, ...legacy} = row;
  expect(voucherTypeId).toBe('care');
  await store.invoices.put({...legacy, description: 'Edited'} as Invoice);
  await store.db.table('metadata').put({key:'dataset', version:8});
  await store.load();
  const [updated] = await repo.load();
  expect(updated).toEqual({...row, description:'Edited', voucherTypeId:'other'});
  for (const id of ['unknown', 'claims'])
    await expect(repo.commit([{...updated, voucherTypeId:id}])).rejects.toThrow();
  expect((await repo.load(true))[0]).toEqual(row);
});
