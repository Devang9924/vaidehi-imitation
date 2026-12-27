import type { Product, ProductCategory } from '../types';
import { FALLBACK_IMAGE } from './image';

export interface CategorySummary {
  name: ProductCategory;
  count: number;
  image: string;
}

/** Categories that have products right now, biggest first. */
export const getCategorySummaries = (products: Product[]): CategorySummary[] => {
  const map = new Map<string, CategorySummary>();
  for (const p of products) {
    const found = map.get(p.category);
    if (found) found.count += 1;
    else map.set(p.category, { name: p.category, count: 1, image: p.images?.[0] || FALLBACK_IMAGE });
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
};

export const countDesigns = (count: number): string => `${count} ${count === 1 ? 'design' : 'designs'}`;
