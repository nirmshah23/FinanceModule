import { test, expect } from '@playwright/test';
test('post a partial recovery and pay and void a positive invoice', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  page.on('dialog', (dialog) => dialog.accept());
  await page.goto('/#/ledger');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const go = (name: string) =>
    page
      .getByRole('link', { name: new RegExp(name) })
      .first()
      .click();
  await expect(page.getByText('Available Claims (49)')).toBeVisible();
  for (const id of ['0002', '0009', '0016', '0023', '0003'])
    await page.getByLabel('Select CL-5-' + id).check();
  await button('Create invoices').click();
  await go('Draft Invoices');
  await expect(page.locator('article')).toHaveCount(2);
  for (const box of await page.locator('article input').all()) await box.check();
  await button('Post selected (2)').click();
  await expect(page.getByText('Invoices posted.')).toBeVisible();
  await go('Available Claims');
  await expect(page.getByRole('row').filter({ hasText: 'CL-5-0009' })).toContainText('-$80.00');
  await go('Invoice Processing');
  const row = page.getByRole('row').filter({ hasText: 'Clover Hill Pediatrics' }).first();
  await row.getByRole('checkbox').check();
  await button('Create batch').click();
  await go('Pending batches');
  await button('Pay batch').click();
  await go('Issued payments');
  await button('Void payment').click();
  await go('Finance Ledger');
  await go('Posted Invoices');
  await button('Unpost').click();
  await expect(page.getByText('Invoice returned to drafts.')).toBeVisible();
  await page.reload();
  await go('Draft Invoices');
  await button('Delete').click();
  await expect(page.getByText('Draft deleted.')).toBeVisible();
  await go('Available Claims');
  await expect(page.getByLabel('Select CL-5-0003')).toBeVisible();
});
test('filter, extend a draft and settle a zero invoice without payment', async ({ page }) => {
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
  await button('Create invoices').click();
  await expect(page.getByText('Draft invoices created.')).toBeVisible();
  await view('Draft Invoices');
  await button('Add claims').click();
  await page.getByLabel('Select CL-5-0008').check();
  await button('Add to existing invoice').click();
  await expect(page.getByText('Claims added.')).toBeVisible();
  await view('Draft Invoices');
  await page.getByRole('button', { name: /INV-/ }).click();
  await expect(page.locator('tbody tr')).toHaveCount(2);
  await button('Post').click();
  await expect(page.getByText('Invoices posted.')).toBeVisible();
  await view('Posted Invoices');
  await expect(page.locator('article')).toContainText('No disbursement');
  await view('Invoice Processing');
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
  await page.getByRole('button', { name: 'Create invoices' }).click();
  await expect(page.getByText('Draft invoices created.')).toBeVisible();
  await page.getByRole('link', { name: 'Claims', exact: true }).click();
  await edit.click();
  await expect(dialog.getByLabel('Received Date')).toBeDisabled();
  await expect(dialog.getByRole('combobox', { name: 'Category', exact: true })).toBeDisabled();
  await expect(dialog.getByLabel('Payment Due Date')).toBeEnabled();
});
