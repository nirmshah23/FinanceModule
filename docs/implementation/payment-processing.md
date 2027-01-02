# Voucher Processing

Use the three links within Voucher Processing to move between stages. The counts show posted vouchers, pending batches and active payments respectively.

1. **Posted Vouchers** supports creation, editing and deletion of manual vouchers. Positive [claim vouchers](finance-ledger.md) appear after posting. Delete returns a posted claim voucher to Finance Ledger drafts with its claims reserved. Delete hides a manual voucher after confirmation. Choose a [voucher type](#voucher-types) and fictional payee and enter a description and positive USD amount with up to two decimal places. Amounts are stored in integer cents. Select individual vouchers or use Select all to check or clear the entire list. Create batch reserves the selection across reloads and removes it from the Posted Vouchers list.
2. **Pending batches** shows each batch with its members, count and total. Mark individual vouchers or use Select all for release to check or clear the entire batch. Release selected returns those vouchers to Posted Vouchers and removes an empty batch. Delete batch releases all members after confirmation. Clear release selections before paying. Pay batch issues one simulated payment per voucher in a single transaction using each payee's fixed Check or ACH preference.
3. **Issued payments** offers a non-negotiable text check or simulated ACH credit CSV for each payment. Void payment returns the voucher to Posted Vouchers. A subsequent payment receives a new reference.

History on posted and paid vouchers retains the amount, recipient, method, payment reference, batch reference when available and local issue and void times. Vouchers and activity persist in this browser profile. Use the [top-bar reset](workflow.md#storage-and-reset) to restore all demo data.

## Check Run

The step indicator keeps all steps numbered as you move forward or return to an earlier step.

Choose **Start Check Run** on the [Draft Vouchers dashboard](workflow.md#draft-vouchers). Next saves draft creation, posting and batch creation immediately in this browser. Only Issue Payments asks for confirmation. Back and Exit preserve completed work. Skip any of the first three steps to continue earlier work. Leaving or reloading clears unsaved selections and starts a new run summary.

1. **Create Drafts** shows available claims grouped by payee. Expand a payee to review claims. Next creates one ledger draft per selected payee and reserves the listed claims.
2. **Post Vouchers** includes new and existing drafts with all claims received by the cut-off. It follows the [ledger posting rules](finance-ledger.md#posting-and-settlement). Expand a voucher to review claims. Select drafts and choose Next to post them and apply any automatic settlements.
3. **Create Batch** lists all available posted vouchers, including manual vouchers. Newly posted vouchers are marked. Select [Analytics](#payee-analytics) on any row to review that voucher without changing your selection. Choose Next to combine the selection into one pending batch.
4. **Issue Payments** lists all pending batches. Expand a batch to inspect its members. Confirm to issue one simulated check or ACH payment per voucher using the payee preference. All selected batches share a transaction. If another tab changes a batch, refresh and review the selection again.

The completion screen counts drafts created, vouchers posted and batches created in this run and reports payments by method for the selected batches. View Issued Payments opens the payment downloads.

## Voucher types

The demo uses five illustrative purposes from public/data/voucher-types.json. Finance Ledger assigns Claims automatically. Manual vouchers default to Other services. The three sample vouchers show Care coordination, Transportation and Laboratory. Edit a manual voucher in Posted Vouchers to change its type. Type has no effect on totals, batching or payment method.

Posted vouchers, pending batches and issued payments show the type alongside the voucher ID. Each payment retains its type at issue, even after a void and a later voucher edit. Dataset 9 assigns Claims to existing ledger vouchers and matches manual vouchers and payments by sample ID and description. Other manual records receive Other services. The upgrade preserves saved edits.

## Payee analytics

Select Analytics on a posted voucher in Voucher Processing, Finance Ledger or the Create Batch step of Check Run. The report compares its signed net amount with all other paid vouchers for the same Payee ID across voucher types. It shows payment dates, voucher IDs, types, methods, amounts and assessments. Select Outliers only to narrow the history without recalculating the range.

The demo assumes a normal distribution. It computes the mean and population standard deviation across the full comparison history, including historical outliers. Amounts strictly below the mean minus three standard deviations or above the mean plus three standard deviations are flagged. The calculations use cents and round only for currency display. Without at least two distinct payments the assessment is Unrated. Flags do not block payment.

The read-only archive in public/data/paid-vouchers.json contains 26 fictional payments per seeded payee from June through November 2026. Archive payments use the listed payment method and stay outside the live payment queues. Each time the report opens it adds active local payments using their UTC issue dates. Voids, deleted vouchers, settlements without disbursement and the selected voucher are excluded. Reset clears local payments and leaves the archive intact.

On a fresh demo, INV-1001 is high, INV-1002 is low and INV-1003 is within range. Each sample history includes one high and one low outlier.
