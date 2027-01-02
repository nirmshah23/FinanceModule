# Finance Ledger

Open Finance Ledger after Claims. Available Claims, Draft Vouchers and Posted Vouchers show counts, positive and negative totals and signed net amounts. All activity is simulated in the browser.

A fresh browser profile shows 61 available claims totaling $31,834.13. A November 18, 2026 cut-off includes 12 available claims (CL-5-3001 through CL-5-3012) received November 2 through 17 across four payees, totaling $3,600.00. Reloading restores saved claims and voucher reservations from browser storage.

Draft and posted vouchers share an Angular Material table. Expanding a voucher opens a full-width detail row with its claim lines. The column headers identify the voucher number, payee and status, net amount and actions. Drafts include a selection column. Posted vouchers include a payment column.

## Selection and drafts

Ready to Pay creates one ledger entry per claim. A zero-dollar claim instead goes straight to Remittance Ready. Moving an unreserved Ready to Pay claim out of that category deletes its ledger entry. Returning it creates a fresh entry with its claim Received Date.

Cut-off Date limits Available Claims, its totals and available recoveries to claims received on or before that date. Setting it deselects later claims. Clear filters restores the full list without reselecting them.

Further filter by claim number, payee, plan, Received from, sign or status. The Available Claims card counts matching rows and totals their outstanding balances. Select all covers filtered rows. Hidden selections still contribute to the selection summary. Clear selection releases checkbox selections. Include available recoveries adds other available negatives for selected payees. Selection always uses the entire outstanding amount.

Create vouchers previews one new draft per Payee ID across plans. Each draft reserves its claims exclusively. Add claims, Post and Delete occupy aligned columns across draft rows. To extend a draft, choose Add claims, select matching claims and apply Add to existing voucher. Expand the voucher number to inspect lines or remove a claim. Removing the last claim deletes the draft. Deleting a draft releases every claim. Sequential claim voucher numbers stay the same when a voucher returns to drafts and are never reused.

## Posting and settlement

Use [Analytics](payment-processing.md#payee-analytics) on any posted voucher to compare its net amount with payments to the same payee.

Post individually or select multiple drafts. Confirmation reports disbursements, final automatic settlements and unrecovered balances. Negative-only drafts are excluded. Posting puts claims in Cleared. Posted positive vouchers enter [Voucher Processing](payment-processing.md) and settle when paid. In either Posted Vouchers list, select Delete on an unpaid, unbatched claim voucher to return it to Draft Vouchers. This restores the pre-posting claim categories and keeps the claims reserved. Delete the draft to release them.

For a zero or negative net, posting is final. Payment Date is the posting date for the voucher and fully settled claims. No payment reference, transfer date, check or ACH is generated. Dates of simulated financial actions use the UTC calendar date. Payment Due Date stays independent in Claims.

Amounts use signed integer USD cents. Match the oldest positive and negative lines by Received Date then Claim Number within the voucher. Apply the smaller absolute amount at each step. Cross-plan recovery is allowed. Fully settled claims enter Remittance Ready. Any negative remainder returns to Available Claims in Cleared. Settled amount equals original minus outstanding, preserving sign. Expand a posted voucher to see allocations and current balances. Payment void reverses the allocation, reopens the voucher and restores its reservations in Cleared.

## Review examples

On fresh data or after a confirmed reset, select these claim numbers.

- CL-5-0001 and CL-5-0008 at Elm Ridge Labs net to zero.
- CL-5-0002, CL-5-0009, CL-5-0016 and CL-5-0023 at Silver Brook Hospital apply $150 against $230 of recoveries. CL-5-0009 returns with -$80 available. Include it with another positive Silver Brook claim to continue recovery.
- CL-5-0003 produces an ACH voucher. CL-5-0005 produces a check voucher. Pay a batch, void a payment, then select Delete on the reopened voucher and post it again from drafts.

## Storage and upgrades

Schema 5 adds vouchers to finance-management-demo. Dataset 8 adds claim Received Dates, payee IDs and embedded ledger balances and reservations. Existing amounts and edits survive migration. Existing claims use matching fictional Received Dates or November 1, 2026 for unmatched arrivals. New names receive a stable local ID and a simulated Check preference. The initial import copies legacy vouchers with batch and payment history once, retaining the old database. A marker prevents repeat imports. Related balance, status and voucher writes share a transaction.

The [top-bar reset](workflow.md#storage-and-reset) preserves the claim voucher sequence.
