# Finance Ledger

Open Finance Ledger after Claims. Available Claims, Draft Invoices and Posted Invoices show counts, positive and negative totals and signed net amounts. All activity is simulated in the browser.

## Selection and drafts

Ready to Pay creates one ledger entry per claim. A zero-dollar claim instead goes straight to Remittance Ready. Moving an unreserved Ready to Pay claim out of that category deletes its ledger entry. Returning it creates a fresh entry with its claim Received Date.

Filter by claim number, payee, plan, Received Date range, sign or status. Select all covers filtered rows. Hidden selections still contribute to the selection summary. Clear selection releases checkbox selections. Include available recoveries adds other available negatives for selected payees. Selection always uses the entire outstanding amount.

Create invoices previews one new draft per Payee ID across plans. Each draft reserves its claims exclusively. To extend a draft, choose Add claims, select matching claims and apply Add to existing invoice. Expand the invoice number to inspect lines or remove a claim. Removing the last claim deletes the draft. Deleting a draft releases every claim. Sequential claim invoice numbers survive unposting and are never reused.

## Posting and settlement

Post individually or select multiple drafts. Confirmation reports disbursements, final automatic settlements and unrecovered balances. Negative-only drafts are excluded. Posting puts claims in Cleared. Posted positive invoices enter [Invoice Processing](payment-processing.md) and settle when paid. Unpost an open, unbatched invoice to restore its pre-posting claim categories and draft reservation.

For a zero or negative net, posting is final. Payment Date is the posting date for the invoice and fully settled claims. No payment reference, transfer date, check or ACH is generated. Dates of simulated financial actions use the UTC calendar date. Payment Due Date stays independent in Claims.

Amounts use signed integer USD cents. Match the oldest positive and negative lines by Received Date then Claim Number within the invoice. Apply the smaller absolute amount at each step. Cross-plan recovery is allowed. Fully settled claims enter Remittance Ready. Any negative remainder returns to Available Claims in Cleared. Settled amount equals original minus outstanding, preserving sign. Expand a posted invoice to see allocations and current balances. Payment void reverses the allocation, reopens the invoice and restores its reservations in Cleared.

## Review examples

On fresh data or after a confirmed reset, select these claim numbers.

- CL-5-0001 and CL-5-0008 at Elm Ridge Labs net to zero.
- CL-5-0002, CL-5-0009, CL-5-0016 and CL-5-0023 at Silver Brook Hospital apply $150 against $230 of recoveries. CL-5-0009 returns with -$80 available. Include it with another positive Silver Brook claim to continue recovery.
- CL-5-0003 produces an ACH invoice. CL-5-0005 produces a check invoice. Pay a batch, void a payment, then unpost and repost the reopened invoice.

## Storage and upgrades

Schema 5 adds invoices to finance-management-demo. Dataset 8 adds claim Received Dates, payee IDs and embedded ledger balances and reservations. Existing amounts and edits survive migration. Existing claims use matching fictional Received Dates or November 1, 2026 for unmatched arrivals. New names receive a stable local ID and a simulated Check preference. The initial import copies legacy invoices with batch and payment history once, retaining the old database. A marker prevents repeat imports. Related balance, status and invoice writes share a transaction.

Reset invoice demo data restores claims and invoices together while preserving Revenue, goals and tasks. Workflow reset also restores those other records. Neither reset restarts the claim invoice sequence.
