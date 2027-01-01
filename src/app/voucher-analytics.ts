import { materialTable } from './material-table';
import { MatNoDataRow } from '@angular/material/table';
import { Component, inject, input, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatButton } from '@angular/material/button';
import { Invoice, payee } from './core/models/invoice';
import { ANALYTICS, VoucherReport } from './core/services/voucher-analytics.service';

@Component({
  selector: 'app-voucher-analytics',
  imports: [
    ...materialTable,
    MatNoDataRow,
    CurrencyPipe,
    DatePipe,
    MatButton,
  ],
  templateUrl: './voucher-analytics.html',
  styleUrl: './voucher-analytics.scss',
})
export class VoucherAnalytics {
  readonly voucher = input.required<Invoice>();
  readonly payee = payee;
  readonly report = signal<VoucherReport | null>(null);
  readonly error = signal(false);
  readonly flaggedOnly = signal(false);
  private readonly analytics = inject(ANALYTICS);

  async open(dialog: HTMLDialogElement) {
    this.report.set(null);
    this.error.set(false);
    this.flaggedOnly.set(false);
    dialog.showModal();
    try {
      this.report.set(await this.analytics.report(this.voucher()));
    } catch {
      this.error.set(true);
    }
  }
}
