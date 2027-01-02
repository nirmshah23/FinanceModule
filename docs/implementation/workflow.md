# Finance workflow overview

The Angular app opens at / with Claims and Revenue and uses a fictional December 30, 2026 reporting date. Workflow and listing links use hash routes that also work in the [optional reviewer preview](README.md#optional-reviewer-preview).

Claims, Revenue, Draft Vouchers and Task use the same 18 px title style from the [dashboard UI standards](../standards/workflow-dashboard.md).

## Draft Vouchers

Draft Vouchers and Task share the second row when the content area exceeds 1190 px. They stack on narrower screens.

The Workflow card previews [Finance Ledger](finance-ledger.md#selection-and-drafts) Available Claims grouped by Payee ID across plans. It uses the same unreserved outstanding balances as the ledger and applies its own inclusive Received Date cut-off before grouping. The cut-off defaults to 45 calendar days before the browser's local date, independent of the simulated reporting date. Reset Cut-off Date restores that default.

The footer counts payees and claims and sums outstanding balances in integer cents, including negative recoveries. Creating a draft removes reserved claims from both views. Releasing them restores eligible balances. Start Check Run opens the [Check Run wizard](payment-processing.md#check-run) with the selected cut-off, including when no claims qualify.

On first load, upgrade or demo reset, seven fictional claims populate four drafts. The latest claims are 74, 59, 45 and 22 days old at seeding, so three drafts initially qualify for a combined $2,928.75. Stored dates stay fixed across reloads.

## Interactions

- Select T→W, T→M, T→Q or T→Y to compare with one week, month, quarter or year earlier. A sparkline opens eight dated snapshots.
- The left navigation has text-only links for Workflow, Organization chart, Claims, Finance Ledger, Revenue and Voucher Processing. The Workflow page shows totals for both workflows. Use the header menu button to collapse or expand the pane. At widths up to 960 px the pane opens over the page and closes after selection. Select Workflow to return to the current comparison.
- Select a severity count to see matching records across both workflows, a workflow total for all its records, or a category count for that age range. Total includes all ages. Zero counts open an empty list.
- The Claims listing shows Claim Number, Health Plan and Payee. Revenue lists Member ID, Health Plan and Member. Severity lists combine both sets of identifiers and names. Search in a listing or the Items drawer matches any of these values or a category name without regard to case. The search input and Clear search button share a row beneath the field label. Clear search clears the text and any age filter within the current listing. Aging Analysis groups counts by health plan.
- Category listings offer Goals and Tasks. All-age category listings also offer Aging Analysis and Trend Analysis. Right-click an age count on the Workflow page for goals or a row total for aging. Escape closes the drawer.
- Save a nonnegative whole-number goal for a metric and age bucket, including Total. Choose Higher is better to meet the goal at or above the target, or Lower is better to meet it at or below the target. Ready categories default to Higher is better and other categories to Lower is better, including for saved goals without a direction. Save goal updates the target and direction together. To clear both, select Remove goal and confirm. This affects only the selected category and age bucket. Total has its own goal. The drawer compares the saved goal with the full count for that bucket. Goal direction does not change historical trend indicators.
- Refresh adds one new zero-to-one-day payment hold or unmatched capitation receipt in the selected workflow. CSV export downloads current counts. Sharing simulates sending with no delivery. Reload resets the comparison. Goals, tasks and new arrivals persist locally.

## Category tasks

The Task table shows open tasks by assignee across Claims and Revenue. Each row shows the employee's team and counts by task due date. Overdue covers dates before December 30, 2026. Due today covers that date. The remaining columns cover 1 to 7, 8 to 30 and more than 30 calendar days after that date. Each open task contributes to exactly one date range. Category age and the comparison period do not affect these counts.

Filter by workflow or assignee to update the rows and totals. Assignees with overdue tasks appear first, followed by those with tasks due today, future tasks and no open tasks. Red indicates overdue, amber indicates due today and green indicates future work. Each nonzero Total chip uses the most urgent due range in its row.

Select Open Tasks in the header or any table count, including zero or a total, to open the matching tasks in due date order. Select a title to open its category and age bucket. Mark as done removes the task from all dashboard counts and keeps it in the category history. Task creation is available in the category drawer only.

The Task header offers simulated sharing for the filtered count and CSV export of the visible assignee, team and due-date counts. Refresh rereads saved tasks from local browser storage while keeping both filters. It creates no tasks and leaves temporary changes in place if storage is unavailable.

Open Tasks beside Goals for a category and age bucket, including Total. Each selection has its own task list. The read-only title captures the category, age, full count, saved target and Met or Not Met result when the task is added. The comparison uses the same direction as Goals. Without a saved target, the title shows `Goal: Not configured` and omits the result. The preview, saved titles and Task dashboard links use green for Met, red for Not Met and gray for unconfigured goals. Later changes to counts or goals leave saved titles intact.

Enter a description, due date and employee. Reports To displays the employee's direct manager or No manager for the director. Select Add task to save locally. Task assignments are local to the browser. Open tasks appear first, ordered by due date. Mark as done keeps the task visible as Done.

## Organization chart and assignments

Open Organization chart to see the finance director, two team managers and their direct reports. Employee list searches names, roles, reporting entities (teams) and direct managers. The nine fictional employees come from the read-only public/data/employees.json roster.

Employee assignment applies only to tasks. The chart and employee list show the number of open tasks assigned directly to each employee across both workflows.

## Payment details

Select Edit beside a claim number or member ID in any listing or Items drawer. The ID stays fixed. Change the name, health plan, category within the workflow, whole days in category and payment details. Save changes updates that entry locally. Cancel or Escape discards the draft. Category and age changes update current counts and can move the entry out of the current view. The [Finance Ledger](finance-ledger.md) controls Cleared and settlement transitions. Reserved and settled claims protect payee, plan, Received Date, payment amount, payment and transfer dates and category in both editors. Payment Due Date remains independent. Reset demo data also discards entry edits.

For bulk edits, select rows in a listing or Items drawer. The header checkbox selects all matching entries. Changing the search clears the selection. Choose Bulk edit, check the fields to change and apply the same values to the selected entries. Unchecked fields retain their individual values. Checking Payment Date or Fund Transfer Date and leaving it blank clears that date. A selection spanning both workflows offers only Health Plan, Days in category and Payment Due Date. The app validates the whole batch before applying it and saves it in one transaction when browser storage is available.

A fund transfer requires a payment date on or before the transfer date. Posted capitation entries require validation. In individual and bulk edits, enter positive, zero or negative USD amounts with up to two decimal places. The editor converts decimal digits directly to cents without rounding.

The following examples describe the original demo records. Severity listings include both workflows. A dash marks a date that has no recorded event or a field that does not apply. These are fictional examples.

- Claims show Received Date, Payment Amount, Payment Due Date, Payment Date (payment issued or automatic settlement), Fund Transfer Date (transfer attempted) and Remittance Sent (Yes or No). Negative amounts represent recoveries in this demo. CL-1-0002 shows -$121.02. A failed transfer may already have a remittance. Remittance Ready means the advice still needs to be sent.
- Capitation shows Payment Due Date and Payment Due, the expected USD amount for the member month or adjustment. Payment Received shows the USD amount recorded so far. Overdue and Ready to Accrue items show $0.00. Underpayments show a partial receipt. Unmatched receipts show the incoming amount pending reconciliation. Posted adjustments and Ready to Post receipts show the full amount, while unposted rate adjustments show $0.00. Amounts are stored as integer cents and displayed to two decimal places. Is Adjustment, Validated and Posted show Yes or No. Negative amounts represent downward adjustments. For example, CAP-14-0002 shows -$90.34 both due and received. Some posted adjustments remain under review. Ready to Post items are validated and unposted.

## Revenue

The demo treats capitation as incoming monthly payments for covered member months. Each count represents work items. Missing payments and underpayments are critical. Unmatched receipts and retroactive rate adjustments need review. Validated member months are ready for accrual and reconciled receipts are ready to post. These are fictional category assignments. The mockup does not calculate rates or post revenue.

## Counts and verification

src/app/workflow.ts groups synthetic items in mutually exclusive categories. Ages are days in the category. Each row sums the four age buckets. For example, overdue claims start at 3 + 5 + 4 + 2 = 14. Verify the Total link lists 14 records and aging by health plan reconciles to 14. Searching for an unknown ID displays an empty result.

The two initial workflow counts of 155 claims and 126 revenue items reconcile to 51 critical, 82 pending and 148 ready items, including seven claims reserved in sample drafts. Severity is illustrative and fixed by category. Historical bucket counts come from public/data/history.json and stay fixed when items arrive or change. Deltas subtract the selected earlier snapshot from today's count. Increases in ready items and decreases in other categories are treated as improvements. These assumptions model a demonstration only.

Run npm test -- --watch=false for rendering, count and refresh checks and npm run build for the production build.

## Storage and reset

WorkflowService accesses WorkflowRepository, which uses Dexie to seed the finance-management-demo IndexedDB database once from public/data/claim-payments.json, public/data/capitation-revenue.json and public/data/tasks.json. Each category item has a stable ID, health plan, payee or member name, age and category ID. The demo uses CL- IDs as claim numbers and CAP- IDs as member IDs. The items, plans and metadata stores hold the working records, goals keyed by category and age column, and dataset version 11. Version 11 adds missing [November claims](finance-ledger.md) once, preserving saved edits and voucher reservations. See [Finance Ledger storage](finance-ledger.md#storage-and-upgrades) for schema 5 and the linked voucher migration. Version 7 fills missing claim amounts from matching seed IDs or a sample from the same category for local arrivals. Existing capitation amounts stay unchanged. Reset demo data to see the new negative capitation examples on an upgraded browser. On upgrade, version 6 adds the 28 sample tasks once and preserves existing tasks, completion status and goals. Sample titles reflect the original demo counts before any local edits. Database schema version 4 removes legacy assignee IDs from payment and revenue items while preserving task assignments and other saved edits. Schema version 3 adds a tasks store keyed by task ID. Each task references the category and age column and an employee ID. The plans store retains only saved goals, including zero. Version 4 capitation records gain receipt amounts using the seed ID or the matching category and amount due for local arrivals. Versions 1 through 3 receive payment details from matching seed records or examples from the same category for local arrivals. On first load, version 1 revenue records and plans move to the corresponding capitation categories by position, preserving ages, arrivals and goals. Version 1 and 2 records receive fictional health plans and names while retaining their category assignments and saved work. Rebuild the app to include JSON changes.

Select **Reset demo data** in the shared top bar on any screen. Cancel keeps the current data and selections. Confirm restores seeded claims, revenue, tasks, ledger and vouchers, clears saved goals and local changes including batches and payments, then reloads the current route. If storage fails, a message prompts you to retry. To verify, save a goal for Payment Overdue, refresh Claims and reload. Verify 156 claims and the saved goal. Reset and reload to verify 155 claims and a blank goal field.

Browser profiles and origins have independent data. Tabs read saved changes on reload. Direct file storage depends on the browser. If storage fails or a dataset version is incompatible, a warning indicates temporary changes. Clearing site data loses local edits.
