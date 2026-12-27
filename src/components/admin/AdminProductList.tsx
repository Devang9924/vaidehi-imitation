import React, { useState } from 'react';
import { Plus, Edit3, Trash2, Search, Sparkles, Eye, EyeOff } from 'lucide-react';
import type { Product } from '../../types';
import { formatINR } from '../../lib/whatsapp';
import { FALLBACK_IMAGE } from '../../lib/image';
import { SmartImage } from '../SmartImage';

interface AdminProductListProps {
  products: Product[];
  onAddNew: () => void;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => Promise<void>;
  onToggleStock?: (product: Product) => Promise<void>;
  isDeletingId: string | null;
  showSampleProducts?: boolean;
  onToggleSampleProducts?: () => void;
}

export const AdminProductList: React.FC<AdminProductListProps> = ({
  products,
  onAddNew,
  onEdit,
  onDelete,
  onToggleStock,
  isDeletingId,
  showSampleProducts,
  onToggleSampleProducts,
}) => {
  const [filterText, setFilterText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [stockBusyId, setStockBusyId] = useState<string | null>(null);

  const run = async (action: () => Promise<void>) => {
    setError(null);
    try {
      await action();
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(filterText.toLowerCase()) ||
      p.code.toLowerCase().includes(filterText.toLowerCase()) ||
      p.category.toLowerCase().includes(filterText.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-6 space-y-4 text-left">
      
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-[#F4D9A0]">
        <div>
          <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#302218]">
            Products ({products.length})
          </h3>
          <p className="text-xs text-[#5B4632]">
            Changes show on your website straight away.
          </p>
        </div>

        <button
          onClick={onAddNew}
          className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#94233F] to-[#7A1830] text-white text-xs sm:text-sm font-semibold shadow-md hover:brightness-105 active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer pressable"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Demo / Sample Preview Mode Control for Admin */}
      {onToggleSampleProducts && (
        <div className="bg-[#FAF4EA] border border-[#F4D9A0] rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-2xs">
          <div>
            <div className="flex items-center gap-1.5 font-semibold text-[#302218]">
              <Sparkles className="w-3.5 h-3.5 text-[#C8792C]" />
              <span>Sample products</span>
            </div>
            <p className="text-xs text-[#5B4632] mt-0.5">
              {showSampleProducts
                ? 'Two sample products are showing, only in this browser. Customers do not see them.'
                : 'Sample products are off.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleSampleProducts}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 pressable ${
              showSampleProducts
                ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                : 'bg-white border-[#F4D9A0] text-[#7A1830] hover:bg-[#FAF4EA]'
            }`}
          >
            {showSampleProducts ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Hide samples</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-[#C8792C]" />
                <span>Show samples</span>
              </>
            )}
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          type="text"
          placeholder="Filter products by code, name, or category..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="w-full pl-9 pr-4 py-2 rounded-xl border border-[#F4D9A0] text-xs sm:text-sm bg-[#FFFDF9] focus:outline-hidden focus:ring-1 focus:ring-[#C8792C]"
        />
      </div>

      {/* Products Table / Cards List */}
      <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="p-8 text-center bg-[#FAF4EA] rounded-2xl border border-[#F4D9A0]">
            <p className="text-xs sm:text-sm text-[#5B4632]">No products match your search.</p>
          </div>
        ) : (
          filtered.map((product) => (
            <div
              key={product.id}
              className="bg-white rounded-2xl border border-[#F4D9A0] p-3.5 sm:p-4 shadow-2xs hover:shadow-xs transition-shadow flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-14 h-14 rounded-xl bg-white border border-[#F4D9A0] shrink-0 p-0.5 flex items-center justify-center overflow-hidden">
                  <SmartImage
                    src={product.images[0] || FALLBACK_IMAGE}
                    size={160}
                    alt=""
                    className="w-full h-full object-cover rounded-lg"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-[#7A1830]">
                      {product.code}
                    </span>
                    <span className="text-xs bg-[#FAF4EA] text-[#7A1830] px-2 py-0.5 rounded-full font-medium">
                      {product.gender} • {product.category}
                    </span>
                    {product.is_sample && (
                      <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-semibold">
                        Sample
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-semibold text-[#302218] truncate mt-0.5">
                    {product.name}
                  </h4>
                  <div className="flex items-baseline gap-2 text-xs text-[#5B4632] mt-0.5">
                    <span className="font-bold text-[#7A1830]">
                      {formatINR(product.selling_price)}
                    </span>
                    {product.original_price > product.selling_price && (
                      <span className="line-through text-gray-500 text-xs">
                        {formatINR(product.original_price)}
                      </span>
                    )}
                    <span className="text-xs text-gray-500">
                      • {product.images.length} {product.images.length === 1 ? 'photo' : 'photos'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions Right */}
              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                {onToggleStock && !product.is_sample && (
                  <button
                    onClick={async () => {
                      setStockBusyId(product.id);
                      await run(() => onToggleStock(product));
                      setStockBusyId(null);
                    }}
                    disabled={stockBusyId === product.id}
                    aria-pressed={product.in_stock}
                    className={`p-2 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-50 ${
                      product.in_stock
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-gray-300 bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                    title="Tap to change"
                  >
                    {stockBusyId === product.id ? 'Saving...' : product.in_stock ? 'In stock' : 'Out of stock'}
                  </button>
                )}

                <button
                  onClick={() => onEdit(product)}
                  className="p-2 rounded-xl border border-[#F4D9A0] bg-[#FAF4EA] hover:bg-[#F5E8D3] text-[#7A1830] text-xs font-semibold flex items-center gap-1 transition-colors"
                  title="Edit product"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>

                <button
                  onClick={() => {
                    if (window.confirm(`Are you sure you want to remove "${product.name}" (${product.code}) from the catalogue?`)) {
                      void run(() => onDelete(product.id));
                    }
                  }}
                  disabled={isDeletingId === product.id}
                  className="p-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold flex items-center gap-1 transition-colors"
                  title="Delete product"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isDeletingId === product.id ? 'Deleting...' : 'Delete'}</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
};
