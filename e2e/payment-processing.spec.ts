import { test, expect } from '@playwright/test';

test('the only data reset is in the top bar and can be canceled', async ({page}) => {
  await page.setViewportSize({width:1024,height:768});
  await page.goto('/');
  const reset = page.getByRole('banner').getByRole('button',{name:'Reset demo data'});
  await expect(reset).toBeEnabled();
  await expect(page.getByRole('button',{name:/reset.*data/i})).toHaveCount(1);
  const period = page.getByRole('group',{name:'Compare today with'}).getByRole('button').last();
  await period.click();
  page.once('dialog', dialog => dialog.dismiss());
  await reset.press('Enter');
  await expect(period).toHaveAttribute('aria-pressed','true');
});

test('a failed reset keeps the current view and allows retry', async ({page}) => {
  await page.goto('/');
  const reset = page.getByRole('banner').getByRole('button',{name:'Reset demo data'});
  await expect(reset).toBeEnabled();
  const periods = page.getByRole('group',{name:'Compare today with'}).getByRole('button');
  await periods.last().click();
  await page.evaluate(() => {
    const clear = IDBObjectStore.prototype.clear;
    IDBObjectStore.prototype.clear = function () {
      IDBObjectStore.prototype.clear = clear;
      throw new DOMException('Storage unavailable', 'AbortError');
    };
  });
  page.on('dialog', dialog => dialog.accept());
  await reset.click();
  await expect(page.getByText(/Could not reset demo data/)).toBeVisible();
  await expect(periods.last()).toHaveAttribute('aria-pressed','true');
  await reset.click();
  await expect(periods.first()).toHaveAttribute('aria-pressed','true');
});

test('process a mixed batch, download, void and retain voucher history', async ({page}) => {
  await page.setViewportSize({width:1024,height:768});
  await page.goto('/#/payment-processing');
  const step = (name:string) => page.getByRole('link',{name}).click();
  const all = page.getByLabel('Select all',{exact:true});
  await all.check();
  await expect(page.getByText('3 selected')).toContainText('$4,646.50');
  await all.uncheck();
  const first = page.getByRole('row').filter({hasText:'INV-1001'}).first();
  const second = page.getByRole('row').filter({hasText:'INV-1002'}).first();
  await first.getByRole('checkbox').focus();
  await page.keyboard.press('Space');
  await second.getByRole('checkbox').check();
  await second.getByRole('checkbox').uncheck();
  await expect(page.getByText('1 selected')).toContainText('$2,450.00');
  await second.getByRole('checkbox').check();
  await expect(page.getByText('2 selected')).toContainText('$3,326.50');
  await page.getByRole('button',{name:'Create batch'}).click();
  await expect(first.getByRole('checkbox')).toHaveCount(0);
  await all.check();
  await page.getByRole('button',{name:'Create batch'}).click();
  await step('Pending batches');
  await expect(page.locator('main section')).toHaveCount(2);
  await page.reload();
  await expect(page.locator('main section')).toHaveCount(2);
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('section').filter({hasText:'$1,320.00'}).getByText('Delete batch').click();
  await expect(page.locator('main section')).toHaveCount(1);
  await expect(page.locator('.batch')).toContainText('$3,326.50');
  await page.getByRole('button',{name:'Pay batch'}).click();
  await step('Issued payments');
  for (const [row,method,extension] of [[first,'ACH','csv'],[second,'Check','txt']] as const) {
    const file = page.waitForEvent('download');
    await row.getByRole('button',{name:'Download '+method}).click();
    expect((await file).suggestedFilename()).toMatch(new RegExp(method+'.*\\.'+extension+'$'));
  }
  page.on('dialog',dialog=>dialog.accept());
  await first.getByRole('button',{name:'Void payment'}).click();
  await step('Posted Vouchers');
  await first.getByRole('checkbox').check();
  await page.getByRole('button',{name:'Create batch'}).click();
  await step('Pending batches');
  await page.getByRole('button',{name:'Pay batch'}).click();
  await step('Issued payments');
  await page.reload();
  await first.getByRole('button',{name:'History'}).click();
  await expect(page.getByText('Issued ACH')).toHaveCount(2);
  await expect(page.getByText('Voided ACH')).toHaveCount(1);
  await first.getByRole('button',{name:'Void payment'}).click();
  await step('Posted Vouchers');
  await first.getByRole('button',{name:'Delete'}).click();
  await expect(first).toHaveCount(0);
  await expect(page.getByRole('button',{name:/reset.*data/i})).toHaveCount(1);
  await page.getByRole('banner').getByRole('button',{name:'Reset demo data'}).press('Enter');
  await expect(first.getByRole('checkbox')).toBeVisible();
  await all.check();
  await page.getByText('Create batch').click();
  await step('Pending batches');
  const releaseAll = page.getByLabel('Select all for release');
  await releaseAll.check();
  await releaseAll.uncheck();
  await first.getByRole('checkbox').check();
  await expect(page.getByRole('button',{name:'Pay batch'})).toBeDisabled();
  await page.getByText('Release selected (1)').click();
  await expect(page.locator('.batch')).toContainText('$2,196.50');
  await releaseAll.check();
  await page.getByText('Release selected (2)').click();
  await expect(page.getByText(/No pending batches/)).toBeVisible();
  await step('Posted Vouchers');
  await expect(page.locator('tbody input')).toHaveCount(3);
});

test('choose a manual voucher type by keyboard and retain it after reload', async ({page}) => {
  await page.setViewportSize({width:1024,height:768});
  await page.goto('/#/payment-processing');
  await page.getByRole('button',{name:'Create voucher'}).click();
  await page.getByLabel('Description').fill('Sample ride');
  const type = page.getByLabel('Voucher type');
  await expect(type.locator('option')).toHaveText(['Other services','Care coordination','Transportation','Laboratory']);
  await type.focus();
  await type.press('t');
  await expect(type).toHaveValue('transport');
  await page.getByLabel('Amount (USD)').fill('12.50');
  await page.getByRole('button',{name:'Save voucher'}).click();
  const row = page.getByRole('row').filter({hasText:'Sample ride'});
  await expect(row).toContainText('Transportation');
  await page.reload();
  await row.getByRole('button',{name:'Edit'}).click();
  await expect(type).toHaveValue('transport');
});

test('analytics compares only the selected payee and filters both tails', async ({page}) => {
  await page.setViewportSize({width:1024,height:768});
  await page.goto('/#/payment-processing');
  const dialog = page.getByRole('dialog');
  for (const [id,status] of [['1001','High outlier'],['1002','Low outlier'],['1003','Within range']]) {
    const button = page.getByRole('row').filter({hasText:'INV-'+id}).getByRole('button',{name:'Analytics'});
    await button.focus();
    await button.press('Enter');
    await expect(dialog.locator('.selected')).toContainText(status);
    await expect(dialog.locator('tbody tr')).toHaveCount(26);
    await dialog.getByLabel('Outliers only').check();
    await expect(dialog.locator('tbody tr')).toHaveCount(2);
    await expect(dialog.locator('tbody')).toContainText('Low outlier');
    await expect(dialog.locator('tbody')).toContainText('High outlier');
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  }
});
