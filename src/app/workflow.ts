import { GoalDirection, WorkItem } from './core/models/workflow';
import historySeed from '../../public/data/history.json';
export const reportingDate = '2026-12-30';
export const dueRanges = [
  'Overdue',
  'Due today',
  '1–7 days',
  '8–30 days',
  '>30 days',
] as const;

export function taskDueRange(dueDate: string) {
  // Both ISO calendar dates parse at UTC midnight, independent of local daylight saving.
  const days = (Date.parse(dueDate) - Date.parse(reportingDate)) / 86_400_000;
  if (days < 0) return dueRanges[0];
  if (days === 0) return dueRanges[1];
  if (days <= 7) return dueRanges[2];
  if (days <= 30) return dueRanges[3];
  return dueRanges[4];
}

export const ages = ['0–1 Day', '2–7 Days', '8–30 Days', '>30 Days', 'Total'];
export const periods = [
  { key: 'W', name: 'Week', label: 'Wk' },
  { key: 'M', name: 'Month', label: 'Mo' },
  { key: 'Q', name: 'Quarter', label: 'Qtr' },
  { key: 'Y', name: 'Year', label: 'Yr' },
];
export const statuses = {
  red: 'Overdue / Critical',
  amber: 'Pending Action Today',
  green: 'On Track / Ready',
};
type Color = keyof typeof statuses;
export function goalMet(count: number, target: number, direction: GoalDirection) {
  return direction === 'higher' ? count >= target : count <= target;
}

function queue(queueId: string, name: string, description: string, color: Color) {
  return { name, description, color, queueId };
}
const claimColumns = ['Received Date', 'Payment Amount', 'Payment Date', 'Fund Transfer Date', 'Remittance Sent'] as const;
const capitationColumns = [
  'Payment Due',
  'Payment Received',
  'Is Adjustment',
  'Validated',
  'Posted',
] as const;
type PaymentColumn = (typeof claimColumns)[number] | (typeof capitationColumns)[number];
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const calendar = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const displayDate = (date: string | null) => (date ? calendar.format(new Date(date)) : '—');
const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

function paymentCells(item: WorkItem): Partial<Record<PaymentColumn, string>> {
  if (item.payee !== undefined) {
    return {
      'Received Date': displayDate(item.receivedDate??null),
      'Payment Amount': usd.format(item.paymentAmountCents / 100),
      'Payment Date': displayDate(item.paymentDate),
      'Fund Transfer Date': displayDate(item.fundTransferDate),
      'Remittance Sent': yesNo(item.remittanceSent),
    };
  }
  return {
    'Payment Due': usd.format(item.paymentDueCents / 100),
    'Payment Received': usd.format(item.paymentReceivedCents / 100),
    'Is Adjustment': yesNo(item.isAdjustment),
    Validated: yesNo(item.validated),
    Posted: yesNo(item.posted),
  };
}

export const definitions = [
  {
    id: 'claims',
    fields: { identifier: 'Claim Number', name: 'Payee', columns: claimColumns },
    name: 'Claims',
    icon: '🏥',
    subtitle: 'Provider claim payments',
    unit: 'Open Claims',
    accent: '#7451e5',
    rows: [
      queue('claim-1', 'Payment Overdue', 'Past payment due date', 'red'),
      queue('claim-2', 'Failed Transfers', 'Bank rejection or return', 'red'),
      queue('claim-3', 'Payment Holds', 'Pending manual review', 'amber'),
      queue('claim-4', 'Approval Needed', 'Awaiting batch sign-off', 'amber'),
      queue('claim-5', 'Ready to Pay', 'Cleared for disbursement', 'green'),
      queue('claim-7', 'Cleared', 'Posted for settlement', 'green'),
      queue('claim-6', 'Remittance Ready', 'Advice ready to send', 'green'),
    ],
  },
  {
    id: 'capitation',
    fields: { identifier: 'Member ID', name: 'Member', columns: capitationColumns },
    name: 'Revenue',
    icon: '🧾',
    subtitle: 'Monthly capitation reconciliation',
    unit: 'Open Items',
    accent: '#845260',
    rows: [
      queue('capitation-1', 'Overdue Capitation', 'Expected payment missing', 'red'),
      queue('capitation-2', 'Underpayments', 'Below contracted rate', 'red'),
      queue('capitation-3', 'Unmatched Receipts', 'Match to member months', 'amber'),
      queue('capitation-4', 'Rate Adjustments', 'Review retroactive rates', 'amber'),
      queue('capitation-5', 'Ready to Accrue', 'Member months validated', 'green'),
      queue('capitation-6', 'Ready to Post', 'Receipts reconciled', 'green'),
    ],
  },
];
export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
export const healthPlans = ['Cedar Ridge HMO', 'Harbor Point PPO', 'Summit Grove EPO'];

export function cents(value: string) {
  if (!/^-?\d+(\.\d{1,2})?$/.test(value)) return NaN;
  const [whole, fraction = ''] = value.split('.');
  return Number(whole + fraction.padEnd(2, '0'));
}

export function validDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validPayment(item: WorkItem) {
  if (!validDate(item.paymentDueDate)) return false;
  if (item.payee !== undefined) {
    return (
      (!item.receivedDate || validDate(item.receivedDate)) && Number.isSafeInteger(item.paymentAmountCents) &&
      typeof item.remittanceSent === 'boolean' &&
      (item.paymentDate === null || validDate(item.paymentDate)) &&
      (item.fundTransferDate === null ||
        (validDate(item.fundTransferDate) &&
          item.paymentDate !== null &&
          item.fundTransferDate >= item.paymentDate))
    );
  }
  return (
    Number.isSafeInteger(item.paymentDueCents) &&
    Number.isSafeInteger(item.paymentReceivedCents) &&
    [item.isAdjustment, item.validated, item.posted].every((value) => typeof value === 'boolean') &&
    (!item.posted || item.validated)
  );
}

export function validItem(item: WorkItem) {
  const workflow = definitions[item.payee !== undefined ? 0 : 1];
  return (
    !!item.id &&
    workflow.rows.some((row) => row.queueId === item.queueId) &&
    healthPlans.includes(item.healthPlan) &&
    !!(item.payee ?? item.member)?.trim() &&
    Number.isSafeInteger(item.days) &&
    item.days >= 0 &&
    validPayment(item)
  );
}

export function matchesSearch(term: string) {
  const query = term.trim().toLowerCase();
  return (item: WorkItem & { category: string }) =>
    [item.category, item.id, item.healthPlan, item.payee ?? item.member].some(
      (value) => value.toLowerCase().includes(query),
    );
}
export function snapshot(period: number, items: WorkItem[]) {
  const totals = { red: 0, amber: 0, green: 0 };
  const cards = definitions.map((card) => {
    const rows = card.rows.map((q) => {
      const records = items
        .filter((item) => item.queueId === q.queueId)
        .map((item) => ({
          ...item,
          category: q.name,
          dueDate: displayDate(item.paymentDueDate),
          payment: paymentCells(item),
          bucket: item.days <= 1 ? 0 : item.days <= 7 ? 1 : item.days <= 30 ? 2 : 3,
        }));
      const current = [0, 1, 2, 3].map((b) => records.filter((item) => item.bucket === b).length);
      totals[q.color] += records.length;
      const past = historySeed[q.queueId as keyof typeof historySeed][period];
      const history = [...past, current].map((counts) => [...counts, sum(counts)]);
      const series = history.map((h) => h[4]);
      const min = Math.min(...series),
        range = Math.max(...series) - min || 1;
      const points = series.map((v, i) => [2 + i * 6, 24 - ((v - min) * 21) / range]);
      const cells = history[7].map((value, b) => {
        const delta = value - history[6][b];
        const good = q.color === 'green' ? delta > 0 : delta < 0;
        return {
          value,
          delta,
          text: delta > 0 ? '▲+' + delta : delta < 0 ? '▼−' + Math.abs(delta) : '→',
          tone: delta === 0 ? 'flat' : good ? 'up-good' : 'up-bad',
        };
      });
      return { ...q, fields: card.fields, records, cells, history, points, line: points.join(' ') };
    });
    return { ...card, rows, total: sum(rows.map((row) => row.records.length)) };
  });
  return {
    cards,
    kpis: (Object.keys(statuses) as Color[]).map((color) => ({
      color,
      label: statuses[color],
      count: totals[color],
    })),
  };
}
export type Card = ReturnType<typeof snapshot>['cards'][number];
export type Metric = Card['rows'][number];

export function workList(board: ReturnType<typeof snapshot>, id: string, age: string | null) {
  const { cards, kpis } = board;
  const workflow = cards.find((c) => c.id === id);
  const severity = kpis.find((k) => k.color === id);
  const queues = cards.flatMap((card) => card.rows.map((row) => ({ card, row })));
  const queue = queues.find((q) => q.row.queueId === id);
  const index = queue && ['0', '1', '2', '3'].includes(age ?? '') ? Number(age) : 4;
  const items = queues
    .filter((q) => q.card === workflow || q.row.color === severity?.color || q === queue)
    .flatMap(({ row }) =>
      row.records.filter((item) => index === 4 || item.bucket === index),
    );
  return {
    fields: (queue?.card ?? workflow)?.fields ?? {
      identifier: 'Claim Number / Member ID',
      name: 'Payee / Member',
      columns: [...claimColumns, ...capitationColumns],
    },
    title: queue?.row.name ?? workflow?.name ?? severity?.label ?? 'Listing unavailable',
    queue,
    index,
    items,
  };
}
