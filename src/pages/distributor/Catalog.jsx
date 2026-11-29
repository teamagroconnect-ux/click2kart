import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { getImageUrl } from '../../lib/cloudinary';
import { useToast } from '../../components/Toast';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function DistributorCatalog() {
  const { notify } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedVariants, setSelectedVariants] = useState({});
  const [qtyMap, setQtyMap] = useState({});
  const [addingKey, setAddingKey] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      loadCatalog(page, q);
    }, 200);
    return () => clearTimeout(t);
  }, [page, q]);

  const loadCatalog = async (p = 1, search = '') => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/distributor/catalog', {
        params: { page: p, limit: 24, q: search.trim() || undefined }
      });
      const list = data.items || [];
      setItems(list);
      setTotal(data.total || 0);

      const defaultVar = {};
      const defaultQty = {};
      list.forEach((prod) => {
        const activeVariants = (prod.variants || []).filter((v) => v.isActive !== false);
        if (activeVariants.length > 0) {
          defaultVar[prod._id] = activeVariants[0].sku;
        }
        const pack = Math.max(1, Number(prod.packSize || 1));
        defaultQty[prod._id] = pack;
      });
      setSelectedVariants((prev) => ({ ...defaultVar, ...prev }));
      setQtyMap((prev) => ({ ...defaultQty, ...prev }));
    } catch (err) {
      console.error(err);
      notify('Failed to load wholesale catalog', 'error');
    } finally {
      setLoading(false);
    }
  };

  const getActiveVariant = (prod) => {
    const sku = selectedVariants[prod._id];
    const vars = (prod.variants || []).filter((v) => v.isActive !== false);
    if (!vars.length) return null;
    return vars.find((v) => v.sku === sku) || vars[0];
  };

  const addToCart = async (prod) => {
    const variant = getActiveVariant(prod);
    const key = variant ? `${prod._id}_${variant.sku}` : prod._id;
    const stock = variant ? Number(variant.stock || 0) : Number(prod.stock || 0);
    const qty = Math.max(1, Number(qtyMap[prod._id] || prod.packSize || 1));

    if (stock <= 0) {
      notify('Out of stock in Admin warehouse', 'error');
      return;
    }

    setAddingKey(key);
    try {
      await api.post('/api/cart/add', {
        productId: prod._id,
        variantSku: variant?.sku || undefined,
        quantity: qty
      });
      notify(`Added ${qty} × ${prod.name} to distributor cart`, 'success');
    } catch (err) {
      notify(err?.response?.data?.error || 'Failed to add to cart', 'error');
    } finally {
      setAddingKey('');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / 24));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 mb-1">Buy Stock (Wholesale Catalog)</h1>
          <p className="text-sm text-gray-500">
            Flat Distributor pricing on every product & variant (bulk tier discounts apply to retailers only). Stock is added to your inventory once delivered.
          </p>
        </div>
        <Link
          to="/distributor/dashboard/cart"
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-200 hover:shadow-indigo-300 transition-all"
        >
          View Cart →
        </Link>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-3">
        <input
          type="text"
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Search products or SKUs..."
          className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <span className="text-xs font-bold text-gray-400">{total} Products</span>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <LoadingSpinner text="Loading catalog…" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center text-gray-500">
          No matching products found.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((prod) => {
            const activeVars = (prod.variants || []).filter((v) => v.isActive !== false);
            const variant = getActiveVariant(prod);
            const distPrice = variant
              ? Number(variant.distributorPrice ?? variant.price ?? prod.distributorPrice ?? prod.price ?? 0)
              : Number(prod.distributorPrice ?? prod.price ?? 0);
            const retailerPrice = variant ? Number(variant.price ?? prod.price ?? 0) : Number(prod.price ?? 0);
            const stock = variant ? Number(variant.stock || 0) : Number(prod.stock || 0);
            const imgUrl = variant?.images?.[0]?.url || prod.images?.[0]?.url || '';
            const key = variant ? `${prod._id}_${variant.sku}` : prod._id;
            const pack = Math.max(1, Number(prod.packSize || 1));

            return (
              <div key={prod._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                <div className="h-44 bg-gray-50 flex items-center justify-center p-4 relative">
                  {imgUrl ? (
                    <img src={getImageUrl(imgUrl)} alt={prod.name} className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-4xl">📦</span>
                  )}
                  <span className={`absolute top-3 right-3 text-[10px] font-black px-2.5 py-1 rounded-full uppercase ${
                    stock > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}>
                    {stock > 0 ? `Admin Stock: ${stock}` : 'Out of Stock'}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 mb-1">
                      {prod.category?.name || 'Wholesale'} {prod.brand?.name ? `• ${prod.brand.name}` : ''}
                    </div>
                    <h3 className="text-base font-black text-gray-900 line-clamp-2">{prod.name}</h3>
                    {pack > 1 && (
                      <div className="text-[11px] text-gray-500 font-semibold mt-1">Pack Size: {pack} pcs</div>
                    )}

                    {activeVars.length > 0 && (
                      <div className="mt-3">
                        <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Variant</label>
                        <select
                          value={variant?.sku || ''}
                          onChange={(e) => setSelectedVariants((p) => ({ ...p, [prod._id]: e.target.value }))}
                          className="w-full text-xs font-bold border border-gray-200 rounded-xl px-3 py-2 bg-gray-50 outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {activeVars.map((v) => {
                            const attrText = v.attributes
                              ? Object.entries(v.attributes).map(([k, val]) => `${k}: ${val}`).join(', ')
                              : v.sku;
                            return (
                              <option key={v.sku} value={v.sku}>
                                {attrText || v.sku} — ₹{Number(v.distributorPrice ?? v.price ?? prod.distributorPrice ?? prod.price ?? 0).toLocaleString()} (Stock: {v.stock || 0})
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 pt-2 border-t border-gray-100">
                    <div className="flex items-end justify-between">
                      <div>
                        <div className="text-[10px] font-black uppercase tracking-wider text-gray-400">Distributor Price</div>
                        <div className="text-2xl font-black text-indigo-700">₹{distPrice.toLocaleString()}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-bold text-gray-400">Retailer Rate</div>
                        <div className="text-xs font-bold text-gray-600">₹{retailerPrice.toLocaleString()}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={pack}
                        step={pack}
                        max={stock || 1}
                        value={qtyMap[prod._id] || pack}
                        onChange={(e) => setQtyMap((p) => ({ ...p, [prod._id]: Number(e.target.value) }))}
                        className="w-20 border border-gray-200 rounded-xl px-3 py-2 text-sm font-bold text-center outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        onClick={() => addToCart(prod)}
                        disabled={stock <= 0 || addingKey === key}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider transition-all disabled:opacity-50"
                      >
                        {addingKey === key ? 'Adding…' : 'Add to Cart'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs font-bold text-gray-600">Page {page} of {totalPages}</span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
