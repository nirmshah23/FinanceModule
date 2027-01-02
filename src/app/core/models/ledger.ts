import { Invoice, Line, Allocation, identify } from './invoice';
import { WorkItem } from './workflow';
export type Claim = Extract<WorkItem, { payee: string }>;
export function availableClaims(items: WorkItem[], cutoff?: string): Claim[] {
  return items.filter((item): item is Claim =>
    item.payee !== undefined && !!item.ledger?.balance && !item.ledger.reserved &&
    (!cutoff || item.receivedDate! <= cutoff)
  ).sort((a, b) => a.receivedDate!.localeCompare(b.receivedDate!) || a.id.localeCompare(b.id));
}

export function draftGroups(claims: Claim[]) {
  const groups = new Map<string, Claim[]>();
  for (const claim of claims) {
    const id = claim.payeeId!;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(claim);
  }
  return Array.from(groups, ([id, members]) => ({
    id, name: members[0].payee, claims: members,
    ...totals(members.map(c => c.ledger!.balance)),
  }));
}

export function draftsByCutoff(drafts: Invoice[], cutoff: string) {
  return drafts.map(invoice => ({
    invoice,
    latest: invoice.lines!.reduce((date, line) => line.received > date ? line.received : date, ''),
  })).filter(row => row.latest <= cutoff)
    .sort((a, b) => a.latest.localeCompare(b.latest))
    .map(row => row.invoice);
}
export const ready = 'claim-5',
  cleared = 'claim-7',
  remit = 'claim-6';
export function protectedClaim(c: Claim) {
  return !!(c.ledger?.reserved || c.ledger?.settled || c.queueId === cleared);
}
export function prepare(c: Claim): Claim {
  const claim = { ...c, payeeId: identify(c.payee), receivedDate: c.receivedDate || '2026-11-01' };
  if (protectedClaim(c)) return claim;
  if (c.queueId !== ready) {
    delete claim.ledger;
    return claim;
  }
  return {
    ...claim,
    ledger: { balance: c.paymentAmountCents, settled: !c.paymentAmountCents },
    queueId: c.paymentAmountCents ? ready : remit,
  };
}
export function line(c: Claim): Line {
  if (!c.ledger?.balance || c.ledger.reserved || !c.receivedDate)
    throw Error('Claim no longer available. Refresh and retry.');
  return {
    id: c.id,
    amount: c.ledger.balance,
    received: c.receivedDate,
    plan: c.healthPlan,
    prior: c.queueId,
    days: c.days,
  };
}
export function totals(values: number[]) {
  let positive = 0,
    negative = 0;
  for (const x of values) {
    if (x > 0) positive += x;
    else negative += x;
  }
  if (![positive, negative].every(Number.isSafeInteger))
    throw Error('Amount exceeds the supported range.');
  return { positive, negative, net: positive + negative };
}
export function reconcile(lines: Line[]) {
  const sorted = [...lines].sort(
    (a, b) => a.received.localeCompare(b.received) || a.id.localeCompare(b.id),
  );
  const plus = sorted.filter((l) => l.amount > 0),
    minus = sorted.filter((l) => l.amount < 0);
  if (!plus.length) throw Error('A positive claim is required.');
  const balances = new Map(lines.map((l) => [l.id, l.amount]));
  const allocations: Allocation[] = [];
  let i = 0,
    j = 0;
  while (i < plus.length && j < minus.length) {
    const positive = plus[i].id,
      negative = minus[j].id;
    const p = balances.get(positive)!,
      n = balances.get(negative)!;
    const amount = Math.min(p, -n);
    allocations.push({ positive, negative, amount });
    balances.set(positive, p - amount);
    balances.set(negative, n + amount);
    if (p === amount) i++;
    if (-n === amount) j++;
  }
  return { allocations, balances };
}
export function transition(c: Claim, status: string, invoice: string, date: string): Claim {
  return c.queueId === status
    ? c
    : {
        ...c,
        queueId: status,
        days: 0,
        transitions: [...(c.transitions ?? []), { status, invoice, date }],
      };
}
export function settlement(
  row: Invoice,
  claims: Claim[],
  date: string,
  reference?: string,
  reverse = false,
) {
  const lines = row.lines!;
  const { allocations, balances } = reconcile(lines);
  const history = [...(row.settlements ?? [])];
  if (reverse) {
    const last = history.pop();
    if (!last || last.reversed || last.reference !== reference)
      throw Error('Settlement unavailable.');
    history.push({ ...last, reversed: date });
  } else history.push({ date, reference, allocations, lines });
  const updated = lines.map((l) => {
    const c = claims.find((x) => x.id === l.id);
    if (!c || (!reverse && (c.ledger?.reserved !== row.id || c.ledger.balance !== l.amount)))
      throw Error('Claim reservation changed.');
    const balance = reverse ? l.amount : Math.min(0, balances.get(l.id)!);
    return {
      ...transition(c, balance ? cleared : remit, row.id, date),
      ledger: { balance, reserved: reverse ? row.id : undefined, settled: !balance },
      paymentDate: balance ? null : date,
      fundTransferDate: null,
      remittanceSent: false,
    };
  });
  return {
    claims: updated,
    invoice: { ...row, paid: reverse ? undefined : date, settlements: history },
  };
}

export type Operation = 'create' | 'add' | 'remove' | 'delete' | 'post' | 'unpost';
export interface Command {
  op: Operation;
  rows: Invoice[];
  claims: Claim[];
}
