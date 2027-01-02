import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatStep, MatStepper, MatStepperIcon } from '@angular/material/stepper';
import { MAT_DIALOG_DATA, MatDialog, MatDialogClose, MatDialogTitle, MatDialogContent, MatDialogActions } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { materialTable } from './material-table';
import { VoucherAnalytics } from './voucher-analytics';
import { Invoice, activePayment, payee, voucherType } from './core/models/invoice';
import { Claim, draftGroups, draftsByCutoff, totals } from './core/models/ledger';
import { localDaysAgo } from './core/models/local-date';
import { CLAIM_INVOICES } from './core/services/ledger.service';
import { InvoiceService } from './core/services/invoice.service';
import { WorkflowService } from './core/services/workflow.service';

function breakdown(rows: Invoice[]) {
  const checks = rows.filter(i => payee(i.payeeId).method === 'Check');
  const check = totals(checks.map(i => i.amountCents)).net;
  const net = totals(rows.map(i => i.amountCents)).net;
  return { net, check, ach: net - check, checks: checks.length, achCount: rows.length - checks.length };
}

type RunRow = { id: string; rows: Invoice[]; eligible: boolean } & (
  ReturnType<typeof draftGroups>[number] | (ReturnType<typeof breakdown> & { recent: boolean })
);

@Component({
  imports: [MatButton, MatDialogClose, MatDialogTitle, MatDialogContent, MatDialogActions],
  template: `<h2 mat-dialog-title>{{ data.action }}?</h2>
    <mat-dialog-content style="white-space: pre-line">{{ data.details }}
      This simulated action will be saved in this browser.</mat-dialog-content>
    <mat-dialog-actions>
      <button matButton mat-dialog-close>Cancel</button>
      <button matButton="filled" [mat-dialog-close]="true">{{ data.action }}</button>
    </mat-dialog-actions>`,
})
class ConfirmPayments {
  readonly data = inject<{action: string; details: string}>(MAT_DIALOG_DATA);
}

@Component({
  imports: [...materialTable, RouterLink, MatButton, MatCheckbox, MatStep, MatStepper, MatStepperIcon, CurrencyPipe, DatePipe, VoucherAnalytics],
  templateUrl: './check-run.html',
  styleUrl: './check-run.scss',
})
export class CheckRun {
  private readonly workflow = inject(WorkflowService);
  private readonly claims = inject(CLAIM_INVOICES);
  private readonly service = inject(InvoiceService);
  private readonly dialog = inject(MatDialog);
  private readonly date = inject(ActivatedRoute).snapshot.queryParamMap.get('cutoff') ?? '';
  readonly cutoff = /^\d{4}-\d{2}-\d{2}$/.test(this.date) && Number.isFinite(Date.parse(this.date))
    && new Date(this.date).toISOString().startsWith(this.date) ? this.date : localDaysAgo(new Date(), 45);
  readonly titles = ['Create Drafts', 'Post Vouchers', 'Create Batch', 'Issue Payments'];
  readonly columns = [
    ['select','group','claimCount','net'],
    ['select','id','payee','claims','net'],
    ['select','id','type','payee','method','net','analytics'],
    ['select','id','count','check','ach','net'],
  ];
  readonly stage = signal(0);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly selected = signal(new Set<string>());
  readonly posted = signal<string[]>([]);
  readonly drafted = signal(0);
  readonly created = signal(0);
  readonly result = signal<ReturnType<typeof breakdown> & { batches: number } | null>(null);
  readonly rows = computed<RunRow[]>(() => {
    const stage = this.stage();
    if (stage === 0) return this.workflow.draftPreview(this.cutoff).map(group => ({
      ...group, rows: [], eligible: true,
    }));
    if (stage === 3) return this.service.batches().map(b => ({
      ...b, ...breakdown(b.rows), eligible: true, recent: false,
    }));
    const vouchers = stage === 1
      ? draftsByCutoff(this.workflow.drafts(), this.cutoff)
      : this.service.invoices().filter(i => !i.deleted && !i.batchId && !activePayment(i));
    return vouchers.map(i => ({
      id: i.id, rows: [i], ...breakdown([i]),
      eligible: stage !== 1 || i.lines!.some(l => l.amount > 0),
      recent: this.posted().includes(i.id),
    }));
  });
  readonly eligible = computed(() => this.rows().filter(r => r.eligible));
  readonly chosen = computed(() => this.eligible().filter(r => this.selected().has(r.id)));
  readonly members = computed(() => this.chosen().flatMap(r => r.rows));
  readonly selectedClaims = computed<Claim[]>(() =>
    this.chosen().flatMap(r => 'claims' in r ? r.claims : []));
  readonly selectedNet = computed(() => totals(this.chosen().map(r => r.net)).net);
  readonly summary = computed(() => breakdown(this.members()));
  readonly payee = payee;
  readonly voucherType = voucherType;

  constructor() { void this.refresh(); }

  async refresh() {
    this.busy.set(true);
    this.error.set('');
    this.selected.set(new Set());
    try {
      await this.workflow.load();
      await this.service.load();
    } catch (e) {
      this.error.set(String(e));
    } finally { this.busy.set(false); }
  }

  toggle(id: string) {
    const ids = new Set(this.selected());
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
    this.selected.set(ids);
  }

  selectAll(on: boolean) {
    this.selected.set(new Set(on ? this.eligible().map(r => r.id) : []));
  }

  change(index: number) {
    this.stage.set(index);
    this.selected.set(new Set());
  }

  advance(wizard: MatStepper) {
    if (wizard.selected) wizard.selected.completed = true;
    wizard.next();
  }

  async submit(wizard: MatStepper) {
    const stage = this.stage();
    const rows = this.members();
    if (this.busy() || !this.chosen().length) return;
    const ids = this.chosen().map(r => r.id);
    this.busy.set(true);
    try {
      if (stage === 0) {
        await this.claims.execute({op:'create', rows:[], claims:this.selectedClaims()});
        this.drafted.update(n => n + ids.length);
        await this.workflow.requireStorage();
      } else if (stage === 1) {
        await this.claims.execute({op:'post', rows, claims:[]});
        this.posted.update(previous => [...previous, ...ids]);
        await this.service.load();
      } else if (stage === 2) {
        await this.service.createBatch(rows);
        this.created.update(n => n + 1);
      } else {
        const summary = this.summary();
        const money = (c: number) => (c / 100).toLocaleString('en-US', {style:'currency', currency:'USD'});
        const details = `Pay ${ids.length} batch(es) totaling ${money(summary.net)}\nChecks: ${summary.checks} · ${money(summary.check)}\nACH: ${summary.achCount} · ${money(summary.ach)}`;
        const confirmed = await firstValueFrom(this.dialog.open(ConfirmPayments, {
          data: { action: this.titles[stage], details },
        }).afterClosed());
        if (!confirmed) return;
        await this.service.issueBatches(ids);
        this.result.set({...summary, batches: ids.length});
        return;
      }
      this.advance(wizard);
    } catch (e) {
      this.error.set(String(e));
    } finally { this.busy.set(false); }
  }
}
