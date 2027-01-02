import { CurrencyPipe, formatCurrency, formatDate } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { materialTable } from './material-table';
import { WorkflowService } from './core/services/workflow.service';
import { localDaysAgo } from './core/models/local-date';
import { payee } from './core/models/invoice';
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
    id: 'Invoice number', name: 'Payee', count: 'Claims',
    date: 'Latest claim received', net: 'Net amount',
  };
  readonly columns = Object.keys(this.labels) as (keyof typeof this.labels)[];
  readonly rows = computed(() => {
    return this.data.drafts()
      .map(i => ({
        id: i.id, name: payee(i.payeeId).name, count: i.lines!.length,
        received: i.lines!.reduce((latest, l) => l.received > latest ? l.received : latest, ''),
        amountCents: i.amountCents,
      }))
      .filter(row => row.received <= this.cutoff())
      .sort((a, b) => a.received.localeCompare(b.received))
      .map(row => ({
        ...row, date: formatDate(row.received, 'mediumDate', 'en-US'),
        net: formatCurrency(row.amountCents / 100, 'en-US', '$', 'USD'),
      }));
  });
  readonly net = computed(() => totals(this.rows().map(row => row.amountCents)).net);

  reset() {
    this.cutoff.set(localDaysAgo(new Date(), 45));
  }
}
