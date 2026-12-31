import { Injectable } from "@angular/core";
import Dexie from "dexie";
import seeds from "../../../../public/data/invoices.json";
import { Invoice, validateDetails } from "../models/invoice";

@Injectable({ providedIn: "root" })
export class InvoiceRepository {
  private db = new Dexie("finance-payment-processing");
  constructor() {
    this.db.version(1).stores({ invoices: "id", metadata: "key" });
  }
  private get rows() {
    return this.db.table<Invoice, string>("invoices");
  }
  async load(reset = false) {
    const metadata = this.db.table("metadata");
    return this.db.transaction("rw", this.rows, metadata, async () => {
      if (reset || !(await metadata.get("dataset"))) {
        if (reset) await this.rows.clear();
        seeds.forEach(validateDetails);
        await this.rows.bulkAdd(
          seeds.map((row) => ({
            ...row,
            revision: 1,
            deleted: false,
            payments: [],
          })),
        );
        await metadata.put({ key: "dataset", version: 1 });
      }
      return this.rows.toArray();
    });
  }
  async commit(rows: Invoice[]) {
    return this.db.transaction("rw", this.rows, async () => {
      for (const row of rows) {
        validateDetails(row);
        const current = await this.rows.get(row.id);
        if ((current?.revision ?? 0) !== row.revision)
          throw new Error(
            "Invoices changed in another session. Reload and review your selection.",
          );
        await this.rows.put({ ...row, revision: row.revision + 1 });
      }
      return this.rows.toArray();
    });
  }
}
