# Keep claim invoice identity across processing stages

Assign a sequential invoice number such as INV-000001 at draft creation. Preserve it through posting, payment, voiding and unposting, and never reuse a deleted number. This lets reviewers trace a claim's settlement across Finance Ledger and Invoice Processing.

## Finance Ledger views

Place Finance Ledger between Claims and Invoice Processing. Show counts and signed net amounts on Available Claims, Draft Invoices and Posted Invoices, with separate positive and negative summaries.

Available Claims shows selection, claim number linked to settlement history, Received Date, health plan, payee, original amount, settled amount, payable amount and claim status. Sort oldest first. Filter by claim number, payee, health plan, Received Date range, payable sign and status. Select All covers filtered results. Preserve selection across filter changes until cleared.

Payment Due Date belongs to Claims alone. It does not determine ledger eligibility, invoice priority or reconciliation order.

Create one outstanding ledger entry per claim entering Ready to Pay, including claims already there at initialization. Moving an available claim out of Ready to Pay deletes its entry without retaining ledger history, even if it was previously released from a draft. Reentry creates a fresh entry with the original claim Received Date. Reserved claims cannot be withdrawn. Partially recovered claims remain Cleared and cannot be manually recategorized.

Keep settlement details accessible through claims and invoices. The ledger has no separate Ledger History tab.

For automatic settlement, use the posting date as the invoice Payment Date and the Payment Date of fully settled claims. Leave Fund Transfer Date and Payment Reference blank. There is no separate Settlement Date.

Select each claim's entire outstanding balance. Alert users to available recoveries for selected payees and offer Include Available Recoveries without selecting them automatically.

Show selected claim and payee counts, positive and negative totals and net payable alongside Create Invoices and Add to Existing Invoice. Preview one draft per payee with claim count, signed totals and settlement outcome before confirmation. Removing a claim releases it. Deleting a draft releases all its claims.

Confirm bulk posting with the count and total of invoices requiring disbursement, automatic settlement count and remaining recovery balance. Exclude ineligible invoices and explain each exclusion.

Keep paid invoices visible in Posted Invoices, including automatic settlements that bypass Invoice Processing. Show processing status, payment reference and date when applicable, recovery allocations and outstanding balances.
