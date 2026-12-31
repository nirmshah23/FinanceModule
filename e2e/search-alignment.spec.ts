import { expect, test } from '@playwright/test';

for (const workflow of ['claims', 'capitation']) {
  for (const width of [1024, 1280]) {
    test(`${workflow} aligns Clear search with the search input at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 768 });
      await page.goto(`/#/items/${workflow}`);
      const search = page.getByRole('searchbox', { name: /Find by/ });
      const clear = page.getByRole('button', { name: 'Clear search', exact: true });
      await expect(search).toBeInViewport();
      await expect(clear).toBeInViewport();
      await page.evaluate(() => document.fonts.ready);

      const field = (await search.boundingBox())!;
      const button = (await clear.boundingBox())!;
      expect(button.x).toBeGreaterThanOrEqual(field.x + field.width);
      const centerOffset = button.y + button.height / 2 - (field.y + field.height / 2);
      expect(Math.abs(centerOffset), 'vertical center difference in CSS pixels').toBeLessThanOrEqual(1);
    });
  }
}
