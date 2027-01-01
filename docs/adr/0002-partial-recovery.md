# Preserve posted amounts through partial recovery

A paid voucher can leave a recovery outstanding, so preserve the original claim amount and each posted voucher's signed line amounts separately from the current balance. For a zero or negative net, posting settles the voucher without a check or ACH and immediately makes any remaining negative balances available again.

Within the voucher, match the oldest positive claim to the oldest negative claim across health plans for the same payee. Order each side by original Received Date and then Claim Number. Block posting an entirely negative voucher because it cannot recover anything.

For example, $150 offsets $100 of the oldest recovery and $50 of the next $80 recovery. The posted net stays at −$30 and the second claim returns with −$30 available.

## Settlement and reversal

Posting moves each claim to Cleared unless already there. A zero or negative voucher paid on posting is final and cannot be reversed. An individual zero-dollar claim bypasses voucher creation and goes directly to Remittance Ready.

For a positive voucher, keep amounts outstanding and claims reserved until payment is issued. Payment settles the claims and moves them to Remittance Ready. A void restores the balances and reopens the voucher with its claims still reserved. Retain payment and reversal history and each allocation between a positive and a negative claim.

Only a positive posted voucher outside a pending batch with no active payment can return to draft. While reserved, protect the payee, health plan, amount, Received Date, payment dates and workflow category from individual and bulk edits.

Draft creation leaves claim status unchanged. Unposting restores each claim's pre-posting status, while a payment void returns claims to Cleared. Record both the transition to Cleared and the subsequent transition to Remittance Ready when posting settles a claim immediately. A residual negative balance becomes available again in Cleared until fully recovered.
