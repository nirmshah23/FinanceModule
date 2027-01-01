import { protectedClaim } from './core/models/ledger';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { WorkItem } from './core/models/workflow';
import { WorkflowService } from './core/services/workflow.service';
import { cents, definitions, healthPlans, validItem } from './workflow';

type Claim = Extract<WorkItem, { payee: string }>;
type Revenue = Extract<WorkItem, { member: string }>;
type Field = {
  key: Exclude<keyof Claim | keyof Revenue, 'id'>;
  label: string;
  kind: 'text' | 'date' | 'optionalDate' | 'money' | 'days' | 'flag' | 'plan' | 'queue';
  enabled?: boolean;
  value?: string;
};

@Component({
  selector: 'app-bulk-editor',
  imports: [
    FormsModule,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
  ],
  templateUrl: './bulk-editor.html',
  styleUrl: './entry-editor.scss',
})
export class BulkEditor {
  private readonly dialog = inject(MatDialogRef<BulkEditor>);
  readonly service = inject(WorkflowService);
  readonly items = inject<WorkItem[]>(MAT_DIALOG_DATA);
  readonly claims = this.items.every((item) => item.payee !== undefined);
  readonly revenue = this.items.every((item) => item.member !== undefined);
  readonly workflow = this.claims ? definitions[0] : this.revenue ? definitions[1] : null;
  readonly locked = this.items.some((i) => i.payee !== undefined && protectedClaim(i));
  readonly plans = healthPlans;
  readonly error = signal('');
  readonly saving = signal(false);
  readonly fields: Field[] = this.buildFields();

  private buildFields() {
    const fields: Field[] = [
      { key: 'healthPlan', label: 'Health Plan', kind: 'plan' },
      { key: 'days', label: 'Days in category', kind: 'days' },
      { key: 'paymentDueDate', label: 'Payment Due Date', kind: 'date' },
    ];
    if (this.workflow) fields.push({ key: 'queueId', label: 'Category', kind: 'queue' });
    if (this.claims)
      fields.push(
        { key: 'payee', label: 'Payee', kind: 'text' },
        { key: 'paymentAmountCents', label: 'Payment Amount (USD)', kind: 'money' },
        { key: 'paymentDate', label: 'Payment Date', kind: 'optionalDate' },
        { key: 'fundTransferDate', label: 'Fund Transfer Date', kind: 'optionalDate' },
        { key: 'remittanceSent', label: 'Remittance Sent', kind: 'flag' },
      );
    if (this.revenue)
      fields.push(
        { key: 'member', label: 'Member', kind: 'text' },
        { key: 'paymentDueCents', label: 'Payment Due (USD)', kind: 'money' },
        { key: 'paymentReceivedCents', label: 'Payment Received (USD)', kind: 'money' },
        { key: 'isAdjustment', label: 'Is Adjustment', kind: 'flag' },
        { key: 'validated', label: 'Validated', kind: 'flag' },
        { key: 'posted', label: 'Posted', kind: 'flag' },
      );
    if (this.claims) fields.push({ key: 'receivedDate', label: 'Received Date', kind: 'date' });
    return this.locked
      ? fields.filter((f) => ['days', 'paymentDueDate', 'remittanceSent'].includes(f.key))
      : fields;
  }

  async save() {
    if (this.saving()) return;
    const enabled = this.fields.filter((field) => field.enabled);
    if (!enabled.length) return this.error.set('Select at least one field to change.');
    const changes = new Map<Field['key'], string | number | boolean | null>();
    for (const field of enabled) {
      const value = String(field.value ?? '').trim();
      if (!value && field.kind !== 'optionalDate')
        return this.error.set('Enter a value for ' + field.label + '.');
      if (field.kind === 'money' && !Number.isSafeInteger(cents(value)))
        return this.error.set('Enter USD amounts with up to two decimal places.');
      switch (field.kind) {
        case 'money':
          changes.set(field.key, cents(value));
          break;
        case 'days':
          changes.set(field.key, Number(value));
          break;
        case 'flag':
          changes.set(field.key, value === 'yes');
          break;
        default:
          changes.set(field.key, value || null);
      }
    }
    const patch = Object.fromEntries(changes);
    const updated = this.items.map((item) => ({ ...item, ...patch }));
    for (const item of updated) {
      if (
        item.payee !== undefined &&
        item.fundTransferDate &&
        (!item.paymentDate || item.paymentDate > item.fundTransferDate)
      )
        return this.error.set(
          item.id + ' needs a payment date on or before the fund transfer date.',
        );
      if (item.member !== undefined && item.posted && !item.validated)
        return this.error.set(item.id + ' must be validated to be posted.');
      if (!validItem(item)) return this.error.set('Check the selected values for ' + item.id + '.');
    }
    this.saving.set(true);
    this.dialog.disableClose = true;
    try {
      await this.service.updateMany(updated);
      this.dialog.close(true);
    } catch {
      this.error.set('No changes saved. Check browser storage or reload the list and try again.');
      this.saving.set(false);
      this.dialog.disableClose = false;
    }
  }
}
