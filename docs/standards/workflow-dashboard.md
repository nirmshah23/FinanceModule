# Workflow dashboard UI standards

Use the Claims Payments card as the reference for category dashboards on the Workflow screen. Reuse the [shared card template](../../src/app/app.html) and [workflow definitions](../../src/app/workflow.ts). Choose the icon, accent, title, subtitle, counting unit and categories for each workflow. Let the work determine how many categories appear.

## Screen layout

1. Use the shared header comparison control once for all cards. Show the selected week, month, quarter or year comparison in the legend alongside the severity, trend and sparkline keys.
2. Place three equal summary tiles above the cards, ordered by severity. Use red for critical work, amber for work needing attention and green for work on track or ready. Each tile links to matching items across all workflows.
3. Arrange workflow cards in two equal columns with a 12 px gap. Keep the shared Task table below the cards. Its counts use task due dates independently of category age and the comparison period.
4. Show the simulated reporting date, comparison date and a short hint about counts and sparklines in the shared footer.

## Card header

Use a white surface, subtle 1 px border and 12 px corner radius. Separate the header from the table with a thin rule. Use 12 px vertical and 16 px horizontal header padding.

| Position | Content and behavior |
| --- | --- |
| Left | Apply the workflow accent to a 3 px left stripe, a tinted 32 px icon tile and an uppercase heading. Use the shared `.dept-title` style at 18 px and weight 700 for every dashboard, including Task. Keep component heading overrides scoped to other headings. Add a short, muted description below the heading. |
| Center | Show the workflow total in bold 20 px type with its unit underneath. Link the pair to all items in the workflow. |
| Right | Group 28 px icon buttons in order for Share, Export CSV and Refresh. Scope each action to the card. Label simulated sharing and arrivals explicitly. |

Use the [theme variables](../../src/styles.scss) and [shared dashboard styles](../../src/workflow.css). Use Plus Jakarta Sans for descriptions and category names, and JetBrains Mono for headings, counts and changes. Reserve severity colors for work status and trend colors for improvement or worsening.

## Category table

Use a full-width, fixed-layout table with a lightly shaded uppercase header, thin row dividers and subtle row hover feedback. Keep columns aligned across cards.

| Metric | 0–1 Day | 2–7 Days | 8–30 Days | >30 Days | Total | Trend ↗ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Example category | 3 | 5 | 4 | 2 | **14** | vs Wk |

- **Metric** gets the widest column. Left-align a 13 px semibold category name above a 12 px muted explanation. Group rows from critical to ready. Add a 3 px severity stripe to critical and attention rows.
- **Age** measures whole days in the category. Center each count in a severity-tinted chip at least 34 px wide and 26 px high. Show zero as a muted, transparent link that opens an empty listing.
- **Total** uses a heavier count in the same position as the age counts. Each item belongs to one age range and one category. The four counts sum to the row total, and row totals sum to the card total.
- **Trend** shows a 46 × 28 px sparkline of eight category totals ending today. Mark the latest point, lightly shade the area under the line and place the comparison abbreviation beneath it. Selecting the chart opens Trend Analysis with dated values.

### Reading changes

Under every count, including Total, show the current count minus the selected earlier count. Use `▲+N` for an increase, `▼−N` for a decrease and a muted `→` for no change. Color improvements green and worsening results red. Apply the total's change color to the sparkline.

For example, two more ready items and two fewer overdue items both appear green. A saved goal direction affects goal evaluation only. Switching periods updates the changes, sparklines and date labels while current counts stay fixed.

## Navigation and accessibility

- Link an age count to that category and age range. Link Total to all ages in the category. Provide a Workflow return link that preserves the active comparison.
- Offer Goals and Tasks from category listings and Aging Analysis and Trend Analysis from all-age listings. Right-click shortcuts may open Goals on an age count and Aging Analysis on Total. Keep those actions reachable by keyboard and touch.
- Name each table by workflow. Give count links accessible names that include the category, age range or Total, and value. Name icon buttons and sparkline buttons by action and context. Keep focus visible, announce comparison changes and respect reduced motion.

## Responsive review

Follow the [component layout rules](../../src/app/app.scss). Stack cards when the content container is 1190 px wide or narrower. Review the cards at the [minimum supported viewport](README.md#supported-viewports) and at desktop sizes. Keep the table at least 560 px wide and scroll it horizontally inside the card.

Check the layout with navigation expanded and collapsed. Verify that a zero count, a populated age range, a row total and a card total each open the expected records. Compare a ready row and a critical row after changing periods. Confirm the latest sparkline value matches the row total.
