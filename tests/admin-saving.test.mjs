import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('Admin panel: never says "saved" when the database changed nothing', () => {
  it('every update and delete asks for the changed row back', () => {
    for (const file of ['lib/supabase.ts', 'lib/categoryStore.ts', 'lib/orderService.ts']) {
      const code = read(file);
      const changes = code.split(/\.(?=update\(|delete\(\))/).slice(1);
      assert.ok(changes.length > 0, `${file} should contain database changes`);
      for (const change of changes) {
        const statement = change.slice(0, change.search(/;\n|\n {6}`/));
        // Moving products to a renamed category may rightly touch no rows
        if (statement.includes("eq('category', oldName)")) continue;
        assert.match(statement, /\.select\('id'\)/, `${file}: ${statement.slice(0, 80)}`);
      }
    }
  });

  it('settings are kept in this browser only after the database accepts them', () => {
    const code = read('lib/storeSettings.ts');
    const update = code.slice(code.indexOf('export const updateStoreSettings'));
    assert.ok(update.indexOf('checkSaved') < update.indexOf('saveCachedStoreSettings(updated)'));
  });

  it('switching from Edit to Add product starts an empty form', () => {
    assert.match(read('components/admin/AdminPage.tsx'), /<AdminProductForm\s+key=\{editingProduct\?\.id \?\? 'new'\}/);
  });

  it('customers never see the sample product link', () => {
    assert.doesNotMatch(read('components/ProductGrid.tsx'), /Testing website layout/);
  });
});
