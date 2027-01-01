import { materialTable } from './material-table';
import { MatNoDataRow } from '@angular/material/table';
import { VoucherAnalytics } from './voucher-analytics';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Component, computed, inject, signal } from "@angular/core";
import { CurrencyPipe, DatePipe } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatButton } from "@angular/material/button";
import { InvoiceService } from "./core/services/invoice.service";
import {
  Invoice,
  Payment,
  activePayment,
  payee,
  payees,
  manualTypes,
  voucherType,
} from "./core/models/invoice";

@Component({
  selector: "app-payment-processing",
  imports: [
    ...materialTable,
    MatNoDataRow,
    VoucherAnalytics,
    RouterLink,
    FormsModule,
    MatButton,
    CurrencyPipe,
    DatePipe,
  ],
  templateUrl: "./payment-processing.html",
  styleUrl: "./payment-processing.scss",
})
export class PaymentProcessing {
  readonly service = inject(InvoiceService);

  readonly manualTypes = manualTypes;
  readonly voucherType = voucherType;
  voucherTypeId = "other";
  readonly payees = payees;
  readonly payee = payee;
  readonly active = activePayment;
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, {requireSync:true});
  readonly stage = computed(() => {
    const step = this.params().get('step');
    return step === 'pending' || step === 'issued' ? step : 'open';
  });
  readonly current = computed(() => this.service.invoices().filter(row => !row.deleted));
  readonly open = computed(() => this.current().filter(row => !row.batchId && !activePayment(row)));
  readonly issued = computed(() => this.current().filter(row => activePayment(row)));
  readonly visible = computed(() => this.stage() === 'issued' ? this.issued() : this.open());
  readonly releases = signal(new Set<string>());
  readonly groups = computed(() => this.service.batches().map(group => ({
    ...group, marked: group.rows.filter(row => this.releases().has(row.id)).length
  })));
  readonly selected = signal(new Set<string>());
  readonly batch = computed(() =>
    this.open().filter(
      (row) =>
        this.selected().has(row.id) && !row.batchId && !activePayment(row) && !row.deleted,
    ),
  );
  readonly total = computed(() =>
    this.batch().reduce((sum, row) => sum + row.amountCents, 0),
  );
  readonly busy = signal(false);
  readonly ready = signal(false);
  readonly message = signal("");
  // Re-evaluate the Material detail row predicate when the expanded ID changes.
  readonly voucherRows = computed(() => {
    const rows = this.visible();
    return this.history() ? [...rows] : rows;
  });
  readonly showHistory = (_: number, row: Invoice) => row.id === this.history();

  readonly history = signal("");
  readonly editor = signal<Invoice | null | undefined>(undefined);
  description = "";
  payeeId = "";
  amount = "";
  constructor() {
    void this.run(async () => {
      await this.service.load();
      this.ready.set(true);
    });
  }
  async run(work: () => Promise<void>, success = "") {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await work();
      this.message.set(success);
    } catch (error) {
      this.message.set(
        error instanceof Error ? error.message : "Could not save browser data.",
      );
    } finally {
      this.busy.set(false);
    }
  }
  select(rows: Invoice[], checked: boolean, pending = false) {
    const target = pending ? this.releases : this.selected;
    const ids = new Set(target());
    for (const row of rows) {
      if (checked) ids.add(row.id);
      else ids.delete(row.id);
    }
    target.set(ids);
  }
  release(id: string, rows: Invoice[]) {
    void this.run(async () => {
      await this.service.release(id, this.releases());
      this.select(rows, false, true);
    }, 'Released vouchers are available in Posted Vouchers.');
  }
  edit(row?: Invoice) {
    this.description = row?.description ?? "";
    this.voucherTypeId = row?.voucherTypeId ?? "other";
    this.payeeId = row?.payeeId ?? payees[0].id;
    this.amount = row ? (row.amountCents / 100).toFixed(2) : "";
    this.editor.set(row ?? null);
  }
  save() {
    return this.run(async () => {
      if (!/^\d+(\.\d{1,2})?$/.test(this.amount))
        throw new Error("Enter dollars with up to two decimal places.");
      const [whole, fraction = ""] = this.amount.split(".");
      await this.service.save(
        {
          description: this.description.trim(),
          voucherTypeId: this.voucherTypeId,
          payeeId: this.payeeId,
          amountCents: Number(whole) * 100 + Number(fraction.padEnd(2, "0")),
        },
        this.editor() ?? undefined,
      );
      this.editor.set(undefined);
    }, "Voucher saved.");
  }
  createBatch() {
    const rows = this.batch();
    if (rows.length)
      void this.run(async () => {
        await this.service.createBatch(rows);
        this.selected.set(new Set());
      }, "Batch created. Review it in Pending batches.");
  }
  payBatch(id: string) {
    void this.run(() => this.service.issue(id), "Batch paid. Downloads are available in Issued payments.");
  }
  deleteBatch(id: string) {
    if (confirm("Delete this batch and release all its vouchers for selection?"))
      void this.run(() => this.service.deleteBatch(id), "Batch deleted. Vouchers are available for selection.");
  }
  remove(row: Invoice) {
    if (
      confirm(
        row.lines
          ? "Delete the posting for " + row.id + "? The voucher will return to Finance Ledger > Draft Vouchers with its claims still reserved."
          : "Delete this voucher? It will disappear from Voucher Processing.",
      )
    )
      void this.run(async () => {
        await this.service.remove(row);
        if (this.selected().has(row.id)) this.select([row], false);
        if (this.editor()?.id === row.id) this.editor.set(undefined);
        if (this.history() === row.id) this.history.set("");
      }, row.lines ? "Voucher returned to Finance Ledger drafts." : "Voucher deleted.");
  }
  confirmVoid(row: Invoice) {
    if (
      confirm(
        "Void this payment and return the voucher to Posted Vouchers?",
      )
    )
      void this.run(
        () => this.service.voidPayment(row),
        "Payment voided. Voucher returned to Posted Vouchers.",
      );
  }
  reset() {
    if (
      confirm(
        "Reset all demo claims, ledger, vouchers, batches, and payments?",
      )
    )
      void this.run(async () => {
        await this.service.load(true);
        this.ready.set(true);
        this.selected.set(new Set());
        this.editor.set(undefined);
        this.history.set("");
        this.releases.set(new Set());
      }, "Sample vouchers restored.");
  }
  download(row: Invoice, p: Payment) {
    const amount = (p.amountCents / 100).toFixed(2);
    const isCheck = p.method === "Check";
    const contents = isCheck
      ? [
          "SAMPLE CHECK - NON-NEGOTIABLE",
          "Issued by: Demo Finance Management",
          "Pay to the order of: " + p.recipient,
          "Amount: USD " + amount,
          "Date: " + p.issuedAt,
          "Check reference: " + p.id,
          "Voucher: " + row.id,
          "Memo: " + p.description,
        ].join("\r\n")
      : "Record type,Payment reference,Voucher,Payee,Amount USD,Issued at\r\n" +
        [
          "SIMULATED ACH CREDIT",
          p.id,
          row.id,
          p.recipient,
          amount,
          p.issuedAt,
        ].join(",");
    const url = URL.createObjectURL(
      new Blob([contents], { type: isCheck ? "text/plain" : "text/csv" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = p.method + "-" + p.id + (isCheck ? ".txt" : ".csv");
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
