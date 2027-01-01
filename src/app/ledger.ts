import { materialTable } from './material-table';
import { MatNoDataRow } from '@angular/material/table';
import { VoucherAnalytics } from './voucher-analytics';
﻿import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, formatCurrency } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Claim, totals, ready, line } from './core/models/ledger';
import { Invoice, activePayment } from './core/models/invoice';
import {
  LEDGER,
  CLAIM_INVOICES,
  PAYEES,
  SETTLEMENTS,
  LedgerSnapshot,
} from './core/services/ledger.service';
import { Operation } from './core/models/ledger';

const money = (amount: number) => formatCurrency(amount / 100, 'en-US', '$');
@Component({
  selector: 'app-ledger',
  imports: [
    ...materialTable,
    MatNoDataRow,
    VoucherAnalytics,
    MatButton,
    FormsModule,
    CurrencyPipe,
    RouterLink,
  ],
  templateUrl: './ledger.html',
  styleUrl: './ledger.scss',
})
export class Ledger {
  private ledger = inject(LEDGER);
  private invoices = inject(CLAIM_INVOICES);
  private directory = inject(PAYEES);
  private settlements = inject(SETTLEMENTS);
  private router = inject(Router);
  startAdd(row: Invoice) {
    this.filters.set({ payee: this.name(row.payeeId)! });
    this.picked.set(new Set());
    this.target = row.id;
    void this.router.navigate(['/ledger']);
  }
  private params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  tab = computed(() => {
    const key = this.params().get('tab');
    return key === 'drafts' || key === 'posted' ? key : 'available';
  });
  data = signal<LedgerSnapshot>({ claims: [], invoices: [] });
  names = new Map<string, string>();
  name = (id: string) => this.names.get(id);
  active = activePayment;
  ready = ready;
  busy = signal(false);
  message = signal('');
  empty = new Set<string>();
  picked = signal(new Set<string>());
  marked = signal(new Set<string>());
  // Re-evaluate the Material detail row predicate when the expanded ID changes.
  readonly claimRows = computed(() => {
    const rows = this.shown();
    return this.expanded() ? [...rows] : rows;
  });
  readonly isExpanded = (_: number, row: Claim | Invoice) => row.id === this.expanded();

  expanded = signal('');
  target = '';
  filters = signal<Record<string, string>>({});
  unreserved = computed(() =>
    this.data()
      .claims.filter((c) => c.ledger?.balance && !c.ledger.reserved)
      .sort((a, b) => a.receivedDate!.localeCompare(b.receivedDate!) || a.id.localeCompare(b.id)),
  );
  available = computed(() => {
    const cutoff = this.filters()['cutoff'];
    return cutoff ? this.unreserved().filter((c) => c.receivedDate! <= cutoff) : this.unreserved();
  });
  drafts = computed(() => this.data().invoices.filter((i) => !i.posted));
  posted = computed(() => this.data().invoices.filter((i) => i.posted));
  readonly voucherRows = computed(() => {
    const rows = this.tab() === 'drafts' ? this.drafts() : this.posted();
    return this.expanded() ? [...rows] : rows;
  });
  tabs = computed(() =>
    [
      {
        key: 'available',
        label: 'Available Claims',
        values: this.shown().map((c) => c.ledger!.balance),
      },
      { key: 'drafts', label: 'Draft Vouchers', values: this.drafts().map((i) => i.amountCents) },
      { key: 'posted', label: 'Posted Vouchers', values: this.posted().map((i) => i.amountCents) },
    ].map((t) => ({ ...t, ...totals(t.values) })),
  );
  shown = computed(() => {
    const f = this.filters();
    return this.available().filter(
      (c) =>
        c.id.toLowerCase().includes((f['id'] || '').toLowerCase()) &&
        c.payee.toLowerCase().includes((f['payee'] || '').toLowerCase()) &&
        (!f['plan'] || c.healthPlan === f['plan']) &&
        (!f['status'] || c.queueId === f['status']) &&
        (!f['from'] || c.receivedDate! >= f['from']) &&
        (!f['sign'] || Math.sign(c.ledger!.balance) === Number(f['sign'])),
    );
  });
  plans = computed(() => [...new Set(this.available().map((c) => c.healthPlan))].sort());
  selected = computed(() => this.available().filter((c) => this.picked().has(c.id)));
  summary = computed(() => totals(this.selected().map((c) => c.ledger!.balance)));
  groups = computed(() => [...new Set(this.selected().map((c) => c.payeeId!))]);
  matching = computed(() =>
    this.drafts().filter((d) => this.groups().length === 1 && this.groups()[0] === d.payeeId),
  );
  recoveries = computed(() =>
    this.available().filter(
      (c) =>
        c.ledger!.balance < 0 && !this.picked().has(c.id) && this.groups().includes(c.payeeId!),
    ),
  );
  postList = computed(() => this.drafts().filter((d) => this.marked().has(d.id)));
  constructor() {
    void this.run();
  }
  filter(key: string, value: string) {
    if (key === 'cutoff' && value) {
      this.select(this.selected().filter((c) => c.receivedDate! > value), false);
    }
    this.filters.update((f) => ({ ...f, [key]: value }));
  }
  toggle(id: string) {
    this.expanded.update((x) => (x === id ? '' : id));
  }
  select(rows: { id: string }[], checked: boolean, draft = false) {
    const state = draft ? this.marked : this.picked;
    state.update((ids) => {
      const copy = new Set(ids);
      for (const c of rows) checked ? copy.add(c.id) : copy.delete(c.id);
      return copy;
    });
    if (!draft && this.groups().length && !this.matching().some((d) => d.id === this.target))
      this.target = '';
  }
  all = computed(
    () => this.shown().length > 0 && this.shown().every((c) => this.picked().has(c.id)),
  );
  claim(id: string) {
    return this.data().claims.find((c) => c.id === id)!;
  }
  history(id: string) {
    return this.data().invoices.filter((i) =>
      i.settlements?.some((s) => s.lines.some((l) => l.id === id)),
    );
  }
  breakdown(i: Invoice) {
    return totals(i.lines!.map((l) => l.amount));
  }
  eligible(i: Invoice) {
    return i.lines!.some((l) => l.amount > 0);
  }
  async run(op?: Operation, rows: Invoice[] = [], claims: Claim[] = [], question = '') {
    if (this.busy() || (question && !confirm(question))) return;
    this.busy.set(true);
    this.message.set('');
    try {
      if (op) await this.invoices.execute({ op, rows, claims });
      const data = await this.ledger.load();
      this.names = new Map(
        (await this.directory.list([...new Set(data.claims.map((c) => c.payeeId!))])).map((p) => [
          p.id,
          p.name,
        ]),
      );
      this.data.set(data);
      this.picked.set(new Set());
      this.marked.set(new Set());
      this.expanded.set('');
      this.target = '';
      if (op)
        this.message.set(
          {
            create: 'Draft vouchers created.',
            add: 'Claims added.',
            remove: 'Claim released.',
            delete: 'Draft deleted.',
            post: 'Vouchers posted.',
            unpost: 'Voucher returned to drafts.',
          }[op],
        );
    } catch (e) {
      this.message.set(
        e instanceof Error ? e.message : 'Could not update ledger. Refresh and try again.',
      );
    } finally {
      this.busy.set(false);
    }
  }
  async create() {
    const claims = this.selected();
    const preview = [];
    for (const id of this.groups()) {
      const group = claims.filter((c) => c.payeeId === id);
      const t = await this.settlements.preview(group.map(line));
      preview.push(
        this.name(id) +
          ' · ' +
          group.length +
          ' claims · ' +
          money(t.positive) +
          ' / ' +
          money(t.negative) +
          ' · Net ' +
          money(t.net) +
          ' · ' +
          (!t.positive
            ? 'Needs positive claim'
            : t.net > 0
              ? 'Payment required'
              : 'Automatic settlement'),
      );
    }
    await this.run('create', [], claims, 'Create these draft vouchers?\n\n' + preview.join('\n'));
  }
  add() {
    const row = this.matching().find((i) => i.id === this.target);
    if (row) void this.run('add', [row], this.selected());
  }
  remove(i: Invoice, id: string) {
    void this.run(
      'remove',
      [i],
      [this.claim(id)],
      i.lines!.length === 1
        ? 'Remove the last claim and delete this draft?'
        : 'Remove ' + id + ' from ' + i.id + '?',
    );
  }
  post(rows: Invoice[]) {
    const valid = rows.filter((i) => this.eligible(i));
    const blocked = rows.filter((i) => !this.eligible(i));
    const t = totals(valid.map((i) => i.amountCents));
    const n = valid.filter((i) => i.amountCents > 0).length;
    const warning = blocked.length
      ? '\nExcluded because a positive claim is required: ' + blocked.map((i) => i.id).join(', ')
      : '';
    if (!valid.length) {
      this.message.set(warning);
      return;
    }
    void this.run(
      'post',
      valid,
      [],
      'Post ' +
        valid.length +
        ' vouchers?\nPayments: ' +
        n +
        ' for ' +
        money(t.positive) +
        '\nFinal automatic settlements: ' +
        (valid.length - n) +
        '\nUnrecovered: ' +
        money(-t.negative) +
        warning,
    );
  }
}
