import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('Product photos', () => {
  it('are shown whole, never cropped, on cards, new arrivals and the product page', () => {
    assert.match(read('glass.css'), /\.full-photo img \{[^}]*object-fit: contain/);
    assert.match(read('components/PhotoSlider.tsx'), /<FullPhoto/);
    assert.match(read('components/NewArrivals.tsx'), /<FullPhoto/);
    for (const file of ['ProductCard', 'ProductDetailModal']) assert.match(read(`components/${file}.tsx`), /<PhotoSlider/);
  });

  it('cards show the count, and open and order the photo the customer is looking at', () => {
    const card = read('components/ProductCard.tsx');
    assert.match(card, /\{photoIndex \+ 1\}\/\{images\.length\}/);
    assert.match(card, /chosenIndex = \(\) => \(isHoverPreview\.current \? 0 : photoIndex\)/);
    assert.match(card, /onViewDetails\(product, chosenIndex\(\)\)/);
    assert.match(card, /onBuyNow\(product, images\[index\], index\)/);
  });

  it('other photos download only when needed', () => {
    assert.match(read('components/PhotoSlider.tsx'), /i <= loadedUpTo &&/);
  });
});
