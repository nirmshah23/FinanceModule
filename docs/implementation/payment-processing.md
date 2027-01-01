# Invoice Processing

Use the three links within Invoice Processing to move between stages. The counts show open invoices, pending batches and active payments respectively.

1. **Open invoices** supports creation, editing and deletion of manual invoices. Positive [claim invoices](finance-ledger.md) appear after posting. Manage their composition in Finance Ledger. Choose a fictional payee and enter a description and positive USD amount with up to two decimal places. Amounts are stored in integer cents. Deleted invoices are hidden. Select individual invoices or use Select all to check or clear the entire list. Create batch reserves the selection across reloads and removes it from the open list.
2. **Pending batches** shows each batch with its members, count and total. Mark individual invoices or use Select all for release to check or clear the entire batch. Release selected returns those invoices to Open invoices and removes an empty batch. Delete batch releases all members after confirmation. Clear release selections before paying. Pay batch issues one simulated payment per invoice in a single transaction using each payee's fixed Check or ACH preference.
3. **Issued payments** offers a non-negotiable text check or simulated ACH credit CSV for each payment. Void payment returns the invoice to Open invoices. A subsequent payment receives a new reference.

History on open and paid invoices retains the amount, recipient, method, payment reference, batch reference when available and local issue and void times. Invoices and activity persist in this browser profile. Reset invoice demo data requires confirmation and restores claims, ledger, invoices, batches and payments together. Revenue, goals and tasks are preserved.
