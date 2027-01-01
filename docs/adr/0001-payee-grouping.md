# Group claim vouchers by payee across health plans

Claims, Finance Ledger and Voucher Processing share a payee directory so that Payee ID determines who receives payment. Each creation action produces one new draft per selected Payee ID across all health plans, even when another draft exists for that payee. This allows consolidated settlement while retaining each claim's health plan.

Manual vouchers remain available in Voucher Processing. For claim vouchers the underlying claims determine the payee and amount, so users cannot override either field there.
