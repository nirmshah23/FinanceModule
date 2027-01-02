import { CurrencyPipe, formatCurrency } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { materialTable } from './material-table';
import { WorkflowService } from './core/services/workflow.service';
import { localDaysAgo } from './core/models/local-date';
import { totals } from './core/models/ledger';

@Component({
  selector: 'app-draft-dashboard',
  imports: [...materialTable, CurrencyPipe, MatButton, RouterLink],
  templateUrl: './draft-dashboard.html',
  styleUrl: './draft-dashboard.scss',
})
export class DraftDashboard {
  readonly data = inject(WorkflowService);
  readonly cutoff = signal(localDaysAgo(new Date(), 45));
  readonly labels = {
    name: 'Payee', count: 'Claims', net: 'Net amount',
  };
  readonly columns = Object.keys(this.labels) as (keyof typeof this.labels)[];
  readonly rows = computed(() => {
    return this.data.draftPreview(this.cutoff()).map(group => ({
      name: group.name, count: group.claims.length, amountCents: group.net,
      net: formatCurrency(group.net / 100, 'en-US', '$', 'USD'),
    }));
  });
  readonly count = computed(() => this.rows().reduce((sum, row) => sum + row.count, 0));
  readonly net = computed(() => totals(this.rows().map(row => row.amountCents)).net);

  reset() {
    this.cutoff.set(localDaysAgo(new Date(), 45));
  }
}
