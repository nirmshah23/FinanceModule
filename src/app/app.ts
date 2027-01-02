import { DraftDashboard } from './draft-dashboard';
import { materialTable } from './material-table';
import {
  MatNoDataRow,
  MatFooterCell,
  MatFooterCellDef,
  MatFooterRow,
  MatFooterRowDef,
} from '@angular/material/table';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { WorkflowService } from './core/services/workflow.service';
import { Component, computed, linkedSignal, inject, signal, TemplateRef } from '@angular/core';
import { MatDialog, MatDialogClose, MatDialogContent } from '@angular/material/dialog';
import { MatButton } from '@angular/material/button';
import { MatRadioButton, MatRadioGroup } from '@angular/material/radio';
import { GoalDirection } from './core/models/workflow';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  ages,
  Card,
  goalMet,
  healthPlans,
  matchesSearch,
  Metric,
  periods,
  reportingDate,
  workList,
} from './workflow';

import { DashboardActions, downloadCounts } from './dashboard-actions';
import { TaskDashboard } from './task-dashboard';
import { QueueTasks } from './queue-tasks';
import { BulkEditor } from './bulk-editor';
import { EntryEditor } from './entry-editor';

type Tab = 'Items' | 'Goals' | 'Tasks' | 'Aging Analysis' | 'Trend Analysis';
class RowSelection {
  constructor(readonly rows: () => readonly { id: string }[]) {}

  readonly ids = linkedSignal(() => {
    this.rows();
    return new Set<string>();
  });
  readonly all = computed(() => this.ids().size > 0 && this.ids().size === this.rows().length);

  clear() {
    this.ids.set(new Set());
  }
  toggleAll() {
    this.ids.set(new Set(this.all() ? [] : this.rows().map((row) => row.id)));
  }
  toggle(id: string) {
    const next = new Set(this.ids());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.ids.set(next);
  }
}

@Component({
  selector: 'app-workflow',
  imports: [
    ...materialTable,
    MatNoDataRow,
    MatFooterCell,
    MatFooterCellDef,
    MatFooterRow,
    MatFooterRowDef,
    QueueTasks,
    DashboardActions,
    DraftDashboard,
    TaskDashboard,
    RouterLink,
    MatButton,
    MatDialogClose,
    MatDialogContent,
    MatRadioButton,
    MatRadioGroup,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);
  readonly tabs: Tab[] = ['Items', 'Goals', 'Tasks', 'Aging Analysis', 'Trend Analysis'];
  readonly ages = ages;
  readonly periods = periods;

  readonly data = inject(WorkflowService);
  readonly period = this.data.period;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly params = toSignal(this.route.paramMap, { requireSync: true });
  readonly filters = toSignal(this.route.queryParamMap, { requireSync: true });
  readonly search = linkedSignal(() => {
    this.params();
    this.filters();
    return '';
  });
  readonly listing = computed(() => {
    const id = this.params().get('id');
    if (!id) return null;
    return workList(this.board(), id, this.filters().get('age'));
  });
  readonly matches = computed(
    () => this.listing()?.items.filter(matchesSearch(this.search())) ?? [],
  );
  clearSearch() {
    this.search.set('');
    if (this.listing()?.index !== 4 && this.filters().has('age')) {
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { age: null },
        queryParamsHandling: 'merge',
      });
    }
  }
  readonly board = this.data.board;
  private selection = signal<{ queueId: string; index: number } | null>(null);
  readonly selected = computed(() => {
    const selection = this.selection();
    if (!selection) return null;
    const row = this.board()
      .cards.flatMap((card) => card.rows)
      .find((row) => row.queueId === selection.queueId);
    return row ? { row, index: selection.index } : null;
  });
  tab = signal<Tab>('Items');
  query = signal('');
  private key = signal('');
  get plan() {
    return this.data.plan(this.key());
  }
  records = computed(() => {
    const selection = this.selected();
    if (!selection) return [];
    return selection.row.records.filter(
      (item) => selection.index === 4 || item.bucket === selection.index,
    );
  });
  readonly goalDirection = computed<GoalDirection>(
    () => this.plan.direction ?? (this.selected()?.row.color === 'green' ? 'higher' : 'lower'),
  );
  readonly targetMet = computed(() => {
    const target = this.plan.goal;
    return target !== undefined && goalMet(this.records().length, target, this.goalDirection());
  });
  filtered = computed(() => this.records().filter(matchesSearch(this.query())));
  readonly listRows = new RowSelection(this.matches);
  readonly drawerRows = new RowSelection(this.filtered);

  bulkEdit(selection: RowSelection) {
    const ids = [...selection.ids()];
    if (!ids.length) return;
    const items = ids.map((id) => this.data.item(id)!);
    this.dialog
      .open(BulkEditor, { data: items, width: '580px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((saved) => {
        if (saved)
          this.notice(
            this.data.warning() ||
              'Saved changes to ' + ids.length + (ids.length === 1 ? ' entry' : ' entries'),
          );
      });
  }
  breakdown = computed(() =>
    healthPlans.map((healthPlan) => {
      const matches = this.records().filter((item) => item.healthPlan === healthPlan);
      return {
        healthPlan,
        counts: ages.map((_, i) => matches.filter((item) => i === 4 || item.bucket === i).length),
      };
    }),
  );
  date(step: number) {
    const date = new Date(reportingDate);
    const key = periods[this.period()].key;
    if (key === 'W') date.setUTCDate(date.getUTCDate() - 7 * step);
    else {
      date.setUTCDate(1);
      date.setUTCMonth(date.getUTCMonth() - step * (key === 'M' ? 1 : key === 'Q' ? 3 : 12));
      date.setUTCDate(
        Math.min(
          30,
          new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate(),
        ),
      );
    }
    return date.toLocaleDateString('en-US', {
      timeZone: 'UTC',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  open(panel: TemplateRef<unknown>, row: Metric, index: number, tab: Tab, event?: Event) {
    event?.preventDefault();
    this.selection.set({ queueId: row.queueId, index });
    this.tab.set(tab);
    this.query.set('');
    this.key.set(row.queueId + ':' + index);
    this.dialog.open(panel, {
      position: { right: '0' },
      width: '680px',
      maxWidth: '100vw',
      height: '100dvh',
      ariaLabel: row.name,
      panelClass: 'drawer',
    });
  }
  edit(id: string) {
    const item = this.data.item(id);
    if (!item) return;
    this.dialog
      .open(EntryEditor, { data: { ...item }, width: '580px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) this.notice(this.data.warning() || 'Demo entry saved');
      });
  }
  async saveGoal(goal: HTMLInputElement, direction: GoalDirection) {
    if (goal.reportValidity()) {
      await this.data.save(this.key(), { goal: goal.valueAsNumber, direction });
      this.notice(this.data.warning() || 'Goal saved');
    }
  }
  async removeGoal(goal: HTMLInputElement, direction: MatRadioGroup) {
    const selection = this.selected();
    if (!selection || this.plan.goal === undefined) return;
    const label = selection.row.name + ' (' + this.ages[selection.index] + ')';
    if (!confirm('Remove the saved goal for ' + label + '?')) return;

    const removal = this.data.removeGoal(this.key());
    direction.value = this.goalDirection();
    goal.focus();
    await removal;
    this.notice(this.data.warning() || 'Goal removed');
  }
  async reset() {
    if (
      !confirm(
        'Restore demo items, ledger, vouchers, payments and sample tasks? This removes your edits, goals, added tasks and arrivals in this browser.',
      )
    )
      return;
    await this.data.reset();
    if (!this.data.warning()) {
      this.period.set(0);
      this.notice('Demo data restored');
    }
  }
  async refresh(i: number) {
    await this.data.addArrival(i);
    this.notice(
      this.data.warning() ||
        'Simulated refresh · 1 new ' + this.board().cards[i].rows[2].name.toLowerCase() + ' item',
    );
  }
  notice(text: string) {
    this.snack.open(text, 'Dismiss', { duration: 3000 });
  }
  share(panel: TemplateRef<unknown>, name: string) {
    this.dialog.open(panel, { data: name, width: '440px', ariaLabel: 'Simulate sharing' });
  }
  download(card: Card) {
    const rows = [
      ['Metric', ...ages],
      ...card.rows.map((row) => [row.name, ...row.cells.map((c) => c.value)]),
    ];
    downloadCounts(card.name, rows);
  }
}
