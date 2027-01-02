import { test, expect } from '@playwright/test';
test('post a partial recovery and pay and void a positive voucher', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  page.on('dialog', (dialog) => dialog.accept());
  await page.goto('/#/ledger');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const go = (name: string) =>
    page
      .getByRole('link', { name: new RegExp(name) })
      .first()
      .click();
  await expect(page.getByText('Available Claims (61)')).toBeVisible();
  for (const id of ['0002', '0009', '0016', '0023', '0003'])
    await page.getByLabel('Select CL-5-' + id).check();
  await button('Create vouchers').click();
  await go('Draft Vouchers');
  const created = page.locator('.voucher-row').filter({hasText: /INV-0/});
  await expect(created).toHaveCount(2);
  await expect(page.locator('.voucher-table > thead th')).toHaveText([
    'Select', 'Voucher number', 'Payee / Status', 'Net amount', 'Actions',
  ]);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1024, 1150, 1440]) {
    await page.setViewportSize({width, height: 768});
    for (const name of ['Add claims', 'Post', 'Delete']) {
      const positions = await created.getByRole('button', {name, exact:true})
        .evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().x));
      expect(positions).toHaveLength(2);
      expect(positions[0]).toBeCloseTo(positions[1], 0);
    }
    expect(await page.locator('.voucher-scroll').evaluateAll(rows =>
      rows.every(row => row.scrollWidth <= row.clientWidth))).toBe(true);
  }
  await page.setViewportSize({width:1024, height:768});
  for (const box of await created.locator('input').all()) await box.check();
  await button('Post selected (2)').click();
  await expect(page.getByText('Vouchers posted.')).toBeVisible();
  await go('Available Claims');
  await expect(page.getByRole('row').filter({ hasText: 'CL-5-0009' })).toContainText('-$80.00');
  await go('Voucher Processing');
  const row = page.getByRole('row').filter({ hasText: 'Clover Hill Pediatrics' }).first();
  await row.getByRole('checkbox').check();
  await button('Create batch').click();
  await go('Pending batches');
  await button('Pay batch').click();
  await go('Issued payments');
  await button('Void payment').click();
  await go('Finance Ledger');
  await go('Posted Vouchers');
  await page.locator('.voucher-row').filter({hasText:'Clover Hill Pediatrics'}).getByRole('button',{name:'Delete'}).click();
  await expect(page.getByText('Voucher returned to drafts.')).toBeVisible();
  await page.reload();
  await go('Draft Vouchers');
  await page.locator('.voucher-row').filter({hasText:'Clover Hill Pediatrics'}).getByRole('button',{name:'Delete'}).click();
  await expect(page.getByText('Draft deleted.')).toBeVisible();
  await go('Available Claims');
  await expect(page.getByLabel('Select CL-5-0003')).toBeVisible();
});
test('filter, extend a draft and settle a zero voucher without payment', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/#/ledger');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const view = (name: string) =>
    page
      .getByRole('link', { name: new RegExp(name) })
      .first()
      .click();
  await page.getByLabel('Claim Number').fill('no match');
  await expect(page.getByText('No matching claims.')).toBeVisible();
  await page.getByLabel('Claim Number').fill('CL-5-0001');
  await expect(page.getByLabel('Select CL-5-0001')).toBeVisible();
  await expect(page.locator('tbody tr')).toHaveCount(1);
  const all = page.getByLabel('Select all filtered claims');
  await all.focus();
  await page.keyboard.press('Space');
  await button('Clear filters').click();
  await expect(page.getByLabel('Select CL-5-0001')).toBeChecked();
  await button('Create vouchers').click();
  await expect(page.getByText('Draft vouchers created.')).toBeVisible();
  await view('Draft Vouchers');
  const draft = page.locator('.voucher-row').filter({hasText:'Elm Ridge Labs'});
  await draft.getByRole('button',{name:'Add claims'}).click();
  await page.getByLabel('Select CL-5-0008').check();
  await button('Add to existing voucher').click();
  await expect(page.getByText('Claims added.')).toBeVisible();
  await view('Draft Vouchers');
  await draft.getByRole('button', { name: /INV-/ }).click();
  await expect(page.locator('.mat-column-details tbody tr')).toHaveCount(2);
  await draft.getByRole('button',{name:'Post',exact:true}).click();
  await expect(page.getByText('Vouchers posted.')).toBeVisible();
  await view('Posted Vouchers');
  await expect(page.locator('.voucher-table > thead th')).toHaveText([
    'Voucher number', 'Payee / Status', 'Net amount', 'Actions', 'Payment',
  ]);
  await expect(page.locator('.voucher-row')).toContainText('No disbursement');
  const posted = page.getByRole('table', { name: 'Posted Vouchers' });
  await posted.getByRole('button', { name: /INV-/ }).press('Enter');
  await expect(posted.locator('.mat-column-details tbody tr')).toHaveCount(2);
  await posted.getByRole('button', { name: /INV-/ }).press('Enter');
  await expect(posted.locator('.mat-column-details')).toHaveCount(0);
  await view('Voucher Processing');
  await expect(page.locator('tbody input')).toHaveCount(3);
});

test('a ready claim enters the ledger and draft reservation locks its editor', async ({ page }) => {
  await page.goto('/#/items/claims');
  const edit = page.getByRole('button', { name: 'Edit CL-1-0001', exact: true });
  await edit.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox', { name: 'Category', exact: true }).selectOption('claim-5');
  await dialog.getByLabel('Received Date').fill('2026-10-05');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole('link', { name: 'Finance Ledger' }).click();
  await expect(page.locator('tbody tr').first()).toContainText('CL-1-0001');
  await page.getByLabel('Select CL-1-0001').check();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Create vouchers' }).click();
  await expect(page.getByText('Draft vouchers created.')).toBeVisible();
  await page.getByRole('link', { name: 'Claims', exact: true }).click();
  await edit.click();
  await expect(dialog.getByLabel('Received Date')).toBeDisabled();
  await expect(dialog.getByRole('combobox', { name: 'Category', exact: true })).toBeDisabled();
  await expect(dialog.getByLabel('Payment Due Date')).toBeEnabled();
});

test('Available Claims totals follow filters and the inclusive cut-off', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/#/ledger');
  const card = page.getByRole('link', { name: /Available Claims/ });
  await expect(card).toContainText('Available Claims (61)');
  const rows = page.locator('tbody tr');
  const dates = await rows.locator('td:nth-child(3)').allTextContents();
  await page.getByLabel('Select all filtered claims').check();
  const cutoff = page.getByLabel('Cut-off Date');
  await cutoff.fill(dates[0]);
  await cutoff.press('Tab');
  const count = dates.filter((date) => date === dates[0]).length;
  await expect(rows).toHaveCount(count);
  await expect(card).toContainText('Available Claims (' + count + ')');
  await expect(page.locator('.bar')).toContainText(count + ' selected');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await page.getByLabel('Claim Number').fill('CL-5-0009');
  await expect(card).toContainText('Available Claims (1)');
  const balance = await rows.locator('td:nth-child(8)').innerText();
  await expect(card.locator('strong')).toHaveText(balance);
  await expect(card).toContainText('Positive $0.00');
  await expect(card).toContainText('Negative ' + balance);
  await cutoff.fill('2000-01-01');
  await expect(rows).toHaveText('No matching claims.');
  await expect(card).toContainText('Available Claims (0)');
  await expect(card.locator('strong')).toHaveText('$0.00');
  await expect(page.getByRole('button', { name: 'Create vouchers' })).toBeDisabled();
});

test('deleting a posted claim voucher in processing returns it to drafts', async ({page}) => {
  await page.goto('/#/ledger');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const go = (name: string) => page.getByRole('link', { name: new RegExp(name) }).first().click();
  await page.getByLabel('Select CL-5-0003').check();
  page.once('dialog', d => d.accept());
  await button('Create vouchers').click();
  await go('Draft Vouchers');
  page.once('dialog', d => d.accept());
  await page.locator('.voucher-row').filter({hasText:'Clover Hill Pediatrics'}).getByRole('button',{name:'Post',exact:true}).click();
  await expect(page.getByText('Vouchers posted.')).toBeVisible();
  await go('Voucher Processing');
  const row = page.getByRole('row').filter({hasText:'Clover Hill Pediatrics'});
  await row.getByRole('checkbox').check();
  const remove = row.getByRole('button', {name:'Delete'});
  page.once('dialog', d => d.dismiss());
  await remove.click();
  await expect(row.getByRole('checkbox')).toBeChecked();
  page.once('dialog', d => d.accept());
  await remove.press('Enter');
  await expect(row).toHaveCount(0);
  await expect(button('Create batch')).toBeDisabled();
  await page.reload();
  await go('Finance Ledger');
  await go('Draft Vouchers');
  await expect(page.locator('.voucher-row').filter({hasText:'Clover Hill Pediatrics'})).toHaveCount(1);
});
