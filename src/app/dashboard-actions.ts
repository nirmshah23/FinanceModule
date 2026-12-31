import { Component, input, output } from '@angular/core';
import { reportingDate } from './workflow';

@Component({
  selector: 'app-dashboard-actions',
  host: { class: 'dept-actions' },
  templateUrl: './dashboard-actions.html',
})
export class DashboardActions {
  readonly name = input.required<string>();
  readonly refreshLabel = input('Refresh (simulate one arrival)');
  readonly refreshing = input(false);
  readonly share = output<void>();
  readonly download = output<void>();
  readonly refresh = output<void>();
}

export function downloadCounts(name: string, rows: (string | number)[][]) {
  const url = URL.createObjectURL(
    new Blob([rows.map((row) => row.join(',')).join('\r\n')], { type: 'text/csv' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name + ' ' + reportingDate + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
