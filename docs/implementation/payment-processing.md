# Voucher Processing

Use the three links within Voucher Processing to move between stages. The counts show posted vouchers, pending batches and active payments respectively.

1. **Posted Vouchers** supports creation, editing and deletion of manual vouchers. Positive [claim vouchers](finance-ledger.md) appear after posting. Manage their composition in Finance Ledger. Choose a fictional payee and enter a description and positive USD amount with up to two decimal places. Amounts are stored in integer cents. Deleted vouchers are hidden. Select individual vouchers or use Select all to check or clear the entire list. Create batch reserves the selection across reloads and removes it from the Posted Vouchers list.
2. **Pending batches** shows each batch with its members, count and total. Mark individual vouchers or use Select all for release to check or clear the entire batch. Release selected returns those vouchers to Posted Vouchers and removes an empty batch. Delete batch releases all members after confirmation. Clear release selections before paying. Pay batch issues one simulated payment per voucher in a single transaction using each payee's fixed Check or ACH preference.
3. **Issued payments** offers a non-negotiable text check or simulated ACH credit CSV for each payment. Void payment returns the voucher to Posted Vouchers. A subsequent payment receives a new reference.

History on posted and paid vouchers retains the amount, recipient, method, payment reference, batch reference when available and local issue and void times. Vouchers and activity persist in this browser profile. Reset voucher demo data requires confirmation and restores claims, ledger, vouchers, batches and payments together. Revenue, goals and tasks are preserved.
