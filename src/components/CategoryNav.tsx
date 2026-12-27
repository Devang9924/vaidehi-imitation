import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import type { GenderFilter, ProductCategory, SortOption, JewelleryCategory, Product } from '../types';
import { loadAllCategories, DEFAULT_CATEGORIES } from '../lib/categoryStore';
import { getCategorySummaries } from '../lib/catalogue';

const GENDERS: { value: GenderFilter; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'Female', label: 'Women' },
  { value: 'Male', label: 'Men' },
];

interface CategoryNavProps {
  products: Product[];
  genderFilter: GenderFilter;
  setGenderFilter: (gender: GenderFilter) => void;
  selectedCategory: ProductCategory;
  setSelectedCategory: (category: ProductCategory) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  sortOption: SortOption;
  setSortOption: (option: SortOption) => void;
  totalFilteredCount: number;
  totalAvailableCount: number;
  onResetFilters: () => void;
}

export const CategoryNav: React.FC<CategoryNavProps> = ({
  products,
  genderFilter,
  setGenderFilter,
  selectedCategory,
  setSelectedCategory,
  searchQuery,
  setSearchQuery,
  sortOption,
  setSortOption,
  totalFilteredCount,
  totalAvailableCount,
  onResetFilters,
}) => {
  const [categories, setCategories] = useState<JewelleryCategory[]>(DEFAULT_CATEGORIES);

  useEffect(() => {
    let mounted = true;
    const fetchCats = async () => {
      try {
        const { categories: loaded } = await loadAllCategories();
        if (mounted) setCategories(loaded);
      } catch (err) {
        console.error('Failed to load categories for CategoryNav:', err);
      }
    };
    fetchCats();

    const handleUpdated = (e: any) => {
      if (e?.detail && Array.isArray(e.detail)) {
        setCategories(e.detail);
      } else {
        fetchCats();
      }
    };
    window.addEventListener('vaidehi-categories-updated', handleUpdated);
    return () => {
      mounted = false;
      window.removeEventListener('vaidehi-categories-updated', handleUpdated);
    };
  }, []);

  // Only categories that have products in the chosen collection, with their counts
  const inactiveNames = new Set(categories.filter((c) => !c.is_active).map((c) => c.name));
  const inGender = products.filter(
    (p) => genderFilter === 'All' || p.gender === genderFilter || p.gender === 'Unisex'
  );
  const summaries = getCategorySummaries(inGender).filter((c) => !inactiveNames.has(c.name));

  const hasActiveFilters = genderFilter !== 'All' || selectedCategory !== 'All' || searchQuery.trim() !== '';

  const chooseGender = (gender: GenderFilter) => {
    setGenderFilter(gender);
    setSelectedCategory('All');
  };

  return (
    <>
      <div id="catalogue-section" className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-14 sm:pt-20">
        <div className="reveal-on-scroll stagger-heading">
          <h2 className="heading-title lux-title">All designs</h2>
        </div>

        {/* Women / men switch with a sliding highlight */}
        <div className="glass relative rounded-full p-1.5 grid grid-cols-3 mt-5 max-w-lg" role="group" aria-label="Collection">
          <span
            aria-hidden="true"
            className="absolute top-1.5 bottom-1.5 left-1.5 w-[calc((100%-12px)/3)] rounded-full bg-[#7A1830] shadow-md transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ transform: `translateX(${Math.max(0, GENDERS.findIndex((g) => g.value === genderFilter)) * 100}%)` }}
          />
          {GENDERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => chooseGender(value)}
              aria-pressed={genderFilter === value}
              className={`relative min-h-[44px] rounded-full text-[15px] font-semibold cursor-pointer transition-colors duration-300 ${
                genderFilter === value ? 'text-white' : 'text-[#5B4632] hover:text-[#7A1830]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mt-3">
          <label className="glass shrink-0 sm:shrink sm:flex-1 flex items-center gap-2.5 h-[52px] rounded-[26px] pl-[18px] pr-1 focus-within:outline-2 focus-within:outline-[#C8792C]">
            <Search className="w-5 h-5 shrink-0 text-[#7A1830]" />
            <input
              type="search"
              aria-label="Search designs"
              placeholder="Search name or code"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 min-w-0 h-full bg-transparent text-base text-[#302218] placeholder-[#75614d] !outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} className="icon-btn text-[#5B4632]" aria-label="Clear search">
                <X className="w-4 h-4" />
              </button>
            )}
          </label>

          <div className="flex items-center justify-between gap-3 text-sm text-[#5B4632]">
            <span className="pl-1" aria-live="polite">
              <strong className="text-[#7A1830]">{totalFilteredCount}</strong> of {totalAvailableCount} designs
              {hasActiveFilters && (
                <button type="button" onClick={onResetFilters} className="ml-2 min-h-[44px] px-1 underline font-semibold text-[#7A1830] cursor-pointer">
                  Reset
                </button>
              )}
            </span>
            <select
              aria-label="Sort designs"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as SortOption)}
              className="glass-card h-11 rounded-[22px] px-3.5 text-sm font-semibold text-[#302218] cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="newest">Newest first</option>
              <option value="price-asc">Low price first</option>
              <option value="price-desc">High price first</option>
              <option value="discount-desc">Biggest discount</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category bar stays under the header while the products scroll */}
      {summaries.length > 0 && (
        <div className="sticky top-20 lg:top-[88px] z-20 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 mt-4">
          <div className="glass-bar rounded-[27px] p-[5px] flex gap-1 overflow-x-auto no-scrollbar sm:w-fit max-w-full" role="group" aria-label="Category">
            {[{ name: 'All', count: inGender.length }, ...summaries].map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                aria-pressed={selectedCategory === cat.name}
                className={`chip ${selectedCategory === cat.name ? 'is-on' : ''}`}
              >
                {cat.name} {cat.count}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
