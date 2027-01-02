import { test, expect } from '@playwright/test';

test('draft vouchers use the last claim date and preserve ledger reservations', async ({ page }) => {
  await page.setViewportSize({width: 1024, height: 768});
  await page.clock.setFixedTime(new Date(2027, 0, 2, 12));
  await page.goto('/');
  const card = page.locator('app-draft-dashboard');
  const cutoff = card.getByLabel('Cut-off Date');
  const rows = card.locator('tbody tr');
  await expect(cutoff).toHaveValue('2026-11-18');
  await expect(rows).toHaveCount(3);
  const tasks = page.locator('app-task-dashboard');
  await expect.poll(async () => (await tasks.boundingBox())!.y > (await card.boundingBox())!.y).toBe(true);
  await page.setViewportSize({width: 1440, height: 900});
  await expect.poll(async () => (await tasks.boundingBox())!.y - (await card.boundingBox())!.y).toBe(0);
  for (const panel of [card, tasks]) {
    expect(await panel.locator('.scroll').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  await page.setViewportSize({width: 1024, height: 768});
  await expect(card.getByRole('status')).toContainText('$2,928.75');
  await cutoff.fill('2026-11-17');
  await expect(rows).toHaveCount(2);
  await cutoff.fill('2026-12-11');
  await expect(rows).toHaveCount(4);
  await cutoff.fill('2000-01-01');
  await expect(card).toContainText('No draft vouchers');
  await cutoff.clear();
  await expect(card).toContainText('Choose a valid');
  await card.getByRole('button', {name:'Reset to 45 days ago'}).press('Enter');
  await expect(rows).toHaveCount(3);
  await expect(card.getByRole('heading')).toHaveText('Draft Vouchers');
  await expect(card.getByRole('columnheader')).toHaveText(['Voucher number','Payee','Claims','Net amount']);
  await cutoff.fill('2026-11-17');
  await card.getByRole('link',{name:'Start Check Run'}).press('Enter');
  await expect(page.locator('main tbody tr')).toHaveCount(2);
  await page.goto('/#/ledger?tab=drafts');
  const draft = page.locator('.voucher-row').filter({hasText:'INV-S102'});
  page.once('dialog', d => d.accept());
  await draft.getByRole('button',{name:'Delete'}).click();
  await expect(draft).toHaveCount(0);
  await page.goto('/');
  await page.reload();
  await expect(rows).toHaveCount(2);
  page.once('dialog', d => d.accept());
  await page.getByText('Reset demo data').click();
  await expect(rows).toHaveCount(3);
});
