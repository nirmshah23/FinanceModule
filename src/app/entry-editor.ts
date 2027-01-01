import {payees} from './core/models/invoice';
import {protectedClaim} from './core/models/ledger';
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
import { cents, definitions, healthPlans } from './workflow';

@Component({
  selector: 'app-entry-editor',
  imports: [
    FormsModule,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
  ],
  templateUrl: './entry-editor.html',
  styleUrl: './entry-editor.scss',
})
export class EntryEditor {
  private readonly dialog = inject(MatDialogRef<EntryEditor>);
  readonly service = inject(WorkflowService);
  readonly item = inject<WorkItem>(MAT_DIALOG_DATA);
  readonly workflow = definitions[this.item.payee !== undefined ? 0 : 1];
  readonly locked = this.item.payee!==undefined && protectedClaim(this.item);
  readonly providers = payees;
  readonly plans = healthPlans;
  readonly error = signal('');
  readonly saving = signal(false);
  amount = this.item.payee !== undefined ? (this.item.paymentAmountCents / 100).toFixed(2) : '';
  due = this.item.member !== undefined ? (this.item.paymentDueCents / 100).toFixed(2) : '';
  received =
    this.item.member !== undefined ? (this.item.paymentReceivedCents / 100).toFixed(2) : '';

  async save() {
    if (this.saving()) return;
    const item = { ...this.item };
    if (!(item.payee ?? item.member).trim()) return this.error.set('Enter a name.');
    if (item.payee !== undefined) {
      item.paymentAmountCents = cents(this.amount);
      if (!Number.isSafeInteger(item.paymentAmountCents))
        return this.error.set('Enter a USD amount with up to two decimal places.');
      item.payee = item.payee.trim();
      item.paymentDate ||= null;
      item.fundTransferDate ||= null;
      if (item.fundTransferDate && (!item.paymentDate || item.paymentDate > item.fundTransferDate))
        return this.error.set('Enter a payment date on or before the fund transfer date.');
    } else {
      item.member = item.member.trim();
      item.paymentDueCents = cents(this.due);
      item.paymentReceivedCents = cents(this.received);
      if (![item.paymentDueCents, item.paymentReceivedCents].every(Number.isSafeInteger))
        return this.error.set('Enter USD amounts with up to two decimal places.');
      if (item.posted && !item.validated)
        return this.error.set('Posted entries must be validated.');
    }
    this.saving.set(true);
    this.dialog.disableClose = true;
    try {
      await this.service.update(item);
      this.dialog.close(true);
    } catch {
      this.error.set(
        'Could not save this entry. Check the values and browser storage, then retry.',
      );
      this.saving.set(false);
      this.dialog.disableClose = false;
    }
  }
}
