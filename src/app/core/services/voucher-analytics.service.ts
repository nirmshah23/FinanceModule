import { Injectable, InjectionToken, inject } from '@angular/core';
import { Invoice } from '../models/invoice';
import { analyze, paidHistory } from '../models/voucher-analytics';
import { InvoiceRepository } from '../repositories/invoice.repository';

export type VoucherReport = ReturnType<typeof analyze>;
interface AnalyticsService {
  report(voucher: Invoice): Promise<VoucherReport>;
}

@Injectable({providedIn: 'root'})
class LocalAnalytics implements AnalyticsService {
  private readonly repo = inject(InvoiceRepository);

  async report(voucher: Invoice) {
    return analyze(voucher.amountCents, paidHistory(voucher, await this.repo.load()));
  }
}

export const ANALYTICS = new InjectionToken<AnalyticsService>('Voucher analytics', {
  factory: () => inject(LocalAnalytics),
});
