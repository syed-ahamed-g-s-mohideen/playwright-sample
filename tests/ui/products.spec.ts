import { expect, test } from '../../fixtures/ui-test';

test.describe('Products', () => {
  test('the list shows every product', async ({ productsPage }) => {
    await expect(productsPage.title).toHaveText('Products');
    await expect(productsPage.items).toHaveCount(6);
  });
});
