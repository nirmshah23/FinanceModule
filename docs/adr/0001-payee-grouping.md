# Group claim invoices by payee across health plans

Claims, Finance Ledger and Invoice Processing share a payee directory so that Payee ID determines who receives payment. Each creation action produces one new draft per selected Payee ID across all health plans, even when another draft exists for that payee. This allows consolidated settlement while retaining each claim's health plan.

Manual invoices remain available in Invoice Processing. For claim invoices the underlying claims determine the payee and amount, so users cannot override either field there.
