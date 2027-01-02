import { test, expect } from '@playwright/test';

test('step indicator text fits at every stage', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/#/check-run');
  const headers = page.locator('mat-step-header');
  await expect(headers.first()).toBeVisible();
  const count = await headers.count();
  for (let stage = 0; stage < count; stage++) {
    await expect(headers.nth(stage)).toHaveAttribute('aria-selected', 'true');
    const markers = headers.locator('.mat-step-icon');
    await expect(markers).toHaveCount(count);
    const clipped = await markers.evaluateAll(async icons => {
      await document.fonts.ready;
      return icons.flatMap(icon => {
        const box = icon.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(icon);
        // Include text hidden inside fixed-size icon wrappers. Allow for subpixel rounding.
        const overflow = Array.from(range.getClientRects()).some(rect =>
          rect.left < box.left - 1 || rect.right > box.right + 1 ||
          rect.top < box.top - 1 || rect.bottom > box.bottom + 1
        );
        return overflow ? [icon.closest('mat-step-header')?.textContent?.trim()] : [];
      });
    });
    expect(clipped, 'Step headers with overflowing indicator text').toEqual([]);
    if (stage + 1 < count) await page.getByRole('button', { name: 'Skip', exact: true }).click();
  }
});

test('review, post, create two batches and issue mixed payments', async ({page}) => {
  await page.setViewportSize({width:1024,height:768});
  const url = '/#/check-run?cutoff=2026-11-18';
  await page.goto(url);
  const main = page.locator('main');
  const click = (name:string) => main.getByRole('button',{name,exact:true}).click();
  const confirm = (name:string) => page.getByRole('dialog').getByRole('button',{name,exact:true}).click();
  const choose = (id:string) => main.getByRole('checkbox',{name:'Select '+id,exact:true}).check();
  await click('Skip');
  await expect(main.locator('tbody tr')).toHaveCount(3);
  await main.getByText('INV-S101',{exact:true}).click();
  await expect(main).toContainText('CL-S1011');
  await choose('INV-S101');
  await choose('INV-S102');
  await expect(main).toContainText('$1,733.75');
  await click('Next');
  await expect(main.getByText('Posted this run')).toHaveCount(2);
  await click('Back');
  await expect(main.locator('tbody tr')).toHaveCount(1);
  await click('Skip');
  await choose('INV-S101');
  const analytics = main.getByRole('row').filter({hasText:'INV-S101'}).getByRole('button',{name:'Analytics'});
  await analytics.press('Enter');
  const report = page.getByRole('dialog',{name:'Voucher analytics'});
  await expect(report.locator('.selected')).toContainText('INV-S101');
  await expect(report.getByRole('heading',{name:'Alder Family Care'})).toBeVisible();
  await report.getByLabel('Outliers only').check();
  await expect(report.locator('tbody tr')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(analytics).toBeFocused();
  await expect(main.getByLabel('Select INV-S101')).toBeChecked();
  await click('Next');
  await expect(main.locator('tbody tr')).toHaveCount(1);
  await main.getByRole('link',{name:'Exit'}).click();
  await page.goto(url);
  await page.reload();
  await click('Skip');
  await click('Skip');
  await choose('INV-S102');
  await click('Next');
  await expect(main.locator('tbody tr')).toHaveCount(2);
  await choose('all');
  await expect(main).toContainText('2 payments');
  await click('Issue Payments');
  await confirm('Cancel');
  await expect(main).toContainText('2 payments');
  await click('Issue Payments');
  await confirm('Issue Payments');
  await expect(main).toContainText('Check Run Complete');
  await expect(main).toContainText('Checks: 1 · $628.75');
  await expect(main).toContainText('ACH payments: 1 · $1,105.00');
  await main.getByRole('link',{name:'View Issued Payments'}).click();
  await page.reload();
  await expect(page.locator('body')).toContainText('INV-S102');
  await page.goto(url);
  await click('Skip');
  await click('Skip');
  await click('Skip');
  await expect(main).toContainText('No pending batches');
});

test('a changed batch prevents the entire payment selection from being issued', async ({page, context}) => {
  await page.setViewportSize({width:1440,height:900});
  const url = '/#/check-run?cutoff=2000-01-01';
  await page.goto(url);
  const main = page.locator('main');
  const click = (name:string) => main.getByRole('button',{name,exact:true}).click();
  await expect(main).toContainText('No available claims meet');
  await click('Skip');
  await expect(main).toContainText('No drafts meet');
  await click('Skip');
  for (const id of ['INV-1001','INV-1002']) {
    await main.getByRole('checkbox',{name:'Select '+id}).check();
    await click('Next');
    if (id === 'INV-1001') await click('Back');
  }
  await main.getByRole('checkbox',{name:'Select all'}).check();
  const other = await context.newPage();
  await other.goto('/#/payment-processing?step=pending');
  other.once('dialog', dialog => dialog.accept());
  await other.getByRole('button',{name:'Delete batch'}).last().click();
  await expect(other.getByRole('button',{name:'Delete batch'})).toHaveCount(1);
  await click('Issue Payments');
  await page.getByRole('dialog').getByRole('button',{name:'Issue Payments'}).click();
  await expect(main.getByRole('alert')).toContainText('Vouchers changed');
  await click('Refresh');
  await expect(main.locator('tbody tr')).toHaveCount(1);
  await expect(main.getByRole('checkbox',{name:'Select all'})).not.toBeChecked();
});
