import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { getImageUrl } from '../../lib/cloudinary';
import { useToast } from '../../components/Toast';
import LoadingSpinner from '../../components/LoadingSpinner';
import { CONFIG } from '../../shared/lib/config';

function ensureRazorpayLoaded() {
  if (typeof window !== 'undefined' && window.Razorpay) return Promise.resolve(true);
  return new Promise((res, rej) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => res(true), { once: true });
      existing.addEventListener('error', () => rej(new Error('razorpay_load_failed')), { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => res(true);
    s.onerror = () => rej(new Error('razorpay_load_failed'));
    document.body.appendChild(s);
  });
}

export default function DistributorCart() {
  const { notify } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY');
  const [utr, setUtr] = useState('');
  const [notes, setNotes] = useState('');
  const [bankDetails, setBankDetails] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadCart();
    api.get('/api/public/bank-details').then((res) => setBankDetails(res.data)).catch(() => {});
  }, []);

  const loadCart = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/cart');
      setItems(data.items || []);
    } catch (err) {
      console.error(err);
      notify('Failed to load cart', 'error');
    } finally {
      setLoading(false);
    }
  };

  const updateQty = async (item, nextQty) => {
    try {
      const { data } = await api.put('/api/cart/update', {
        productId: item.productId,
        variantSku: item.variantSku,
        quantity: nextQty
      });
      setItems(data.items || []);
    } catch (err) {
      notify(err?.response?.data?.error || 'Failed to update quantity', 'error');
    }
  };

  const removeItem = async (item) => {
    try {
      const { data } = await api.delete('/api/cart/remove', {
        data: { productId: item.productId, variantSku: item.variantSku }
      });
      setItems(data.items || []);
      notify('Item removed', 'success');
    } catch {
      notify('Failed to remove item', 'error');
    }
  };

  const validItems = items.filter((it) => !it.isRemoved && it.isActive !== false && it.quantity > 0);
  const subtotalEstimate = validItems.reduce((sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 0), 0);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!validItems.length) return notify('Your cart is empty', 'error');

    const payloadItems = validItems.map((it) => ({
      productId: it.productId,
      variantSku: it.variantSku,
      quantity: Number(it.quantity)
    }));

    setSubmitting(true);
    try {
      if (paymentMethod === 'RAZORPAY') {
        const { data: prep } = await api.post('/api/distributor/purchase-orders/prepare-payment', {
          items: payloadItems
        });
        await ensureRazorpayLoaded();
        const rzp = new window.Razorpay({
          key: prep.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_placeholder',
          amount: prep.amountPaise,
          currency: 'INR',
          name: CONFIG.BRAND_NAME || 'Click2Kart',
          description: 'Distributor Wholesale Stock Purchase',
          order_id: prep.razorpayOrderId,
          handler: async (response) => {
            try {
              await api.post('/api/distributor/purchase-orders/create-after-verify', {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                items: payloadItems,
                notes
              });
              await api.delete('/api/cart/clear').catch(() => {});
              notify('Wholesale purchase order placed successfully!', 'success');
              navigate('/distributor/dashboard/purchase-orders');
            } catch (err) {
              notify(err?.response?.data?.error || 'Payment verification failed', 'error');
            } finally {
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => setSubmitting(false)
          }
        });
        rzp.open();
        return;
      }

      if (paymentMethod === 'MANUAL' && !utr.trim()) {
        setSubmitting(false);
        return notify('Please enter UTR / Reference Number for manual bank transfer', 'error');
      }

      await api.post('/api/distributor/purchase-orders', {
        items: payloadItems,
        paymentMethod,
        utr: utr.trim(),
        notes
      });
      await api.delete('/api/cart/clear').catch(() => {});
      notify('Purchase order placed! Stock will be added once Admin marks it delivered.', 'success');
      navigate('/distributor/dashboard/purchase-orders');
    } catch (err) {
      notify(err?.response?.data?.error || err?.response?.data?.message || 'Failed to place purchase order', 'error');
    } finally {
      if (paymentMethod !== 'RAZORPAY') setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <LoadingSpinner text="Loading distributor cart…" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 mb-1">Distributor Cart</h1>
          <p className="text-sm text-gray-500">Wholesale prices apply (flat distributor rates, no bulk tier discounts).</p>
        </div>
        <Link
          to="/distributor/dashboard/shop"
          className="px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-xs font-black uppercase tracking-wider text-gray-700 hover:bg-gray-50"
        >
          + Add More Stock
        </Link>
      </div>

      {validItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center space-y-4">
          <div className="text-5xl">🛒</div>
          <h3 className="text-lg font-black text-gray-900">Your distributor cart is empty</h3>
          <p className="text-sm text-gray-500">Browse the wholesale catalog to restock products for your linked retailers.</p>
          <Link
            to="/distributor/dashboard/shop"
            className="inline-block px-6 py-3 rounded-xl bg-indigo-600 text-white text-xs font-black uppercase tracking-wider"
          >
            Browse Wholesale Catalog
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {validItems.map((it) => {
              const step = Math.max(1, Number(it.packSize || 1));
              return (
                <div key={`${it.productId}_${it.variantSku || 'base'}`} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-wrap items-center gap-4">
                  <div className="h-16 w-16 bg-gray-50 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0">
                    {it.image ? <img src={getImageUrl(it.image)} alt={it.name} className="h-full w-full object-contain" /> : '📦'}
                  </div>
                  <div className="flex-1 min-w-[180px]">
                    <div className="font-black text-gray-900 text-sm">{it.name}</div>
                    {it.variantSku && (
                      <div className="text-xs text-gray-500 font-semibold">SKU: {it.variantSku}</div>
                    )}
                    <div className="text-sm font-black text-indigo-700 mt-1">₹{Number(it.price || 0).toLocaleString()} / unit</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQty(it, Math.max(0, Number(it.quantity) - step))}
                      className="w-8 h-8 rounded-lg bg-gray-100 font-black text-gray-700 hover:bg-gray-200"
                    >
                      −
                    </button>
                    <span className="w-10 text-center text-sm font-black">{it.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(it, Number(it.quantity) + step)}
                      className="w-8 h-8 rounded-lg bg-gray-100 font-black text-gray-700 hover:bg-gray-200"
                    >
                      +
                    </button>
                  </div>
                  <div className="text-right min-w-[90px]">
                    <div className="text-sm font-black text-gray-900">
                      ₹{(Number(it.price || 0) * Number(it.quantity || 0)).toLocaleString()}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(it)}
                      className="text-[11px] font-bold text-red-600 hover:underline mt-1"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleCheckout} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-5 h-fit">
            <h2 className="text-lg font-black text-gray-900">Purchase Order Checkout</h2>

            <div className="space-y-2 text-sm border-b border-gray-100 pb-4">
              <div className="flex justify-between text-gray-600">
                <span>Items ({validItems.length})</span>
                <span className="font-bold">₹{subtotalEstimate.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Bulk Tier Discount</span>
                <span className="font-bold text-gray-400">Not Applicable</span>
              </div>
              <div className="flex justify-between text-base font-black text-gray-900 pt-2">
                <span>Estimated Total (incl. GST)</span>
                <span className="text-indigo-700">₹{subtotalEstimate.toLocaleString()}</span>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">
                Payment Method
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'RAZORPAY', label: 'Online' },
                  { id: 'MANUAL', label: 'Bank/UPI' },
                  { id: 'CASH', label: 'Cash/Offline' }
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-black uppercase transition-all border ${
                      paymentMethod === m.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'MANUAL' && (
              <div className="space-y-3 bg-indigo-50/60 p-4 rounded-xl border border-indigo-100">
                {bankDetails && (
                  <div className="text-xs text-gray-700 space-y-1">
                    <div className="font-black text-indigo-800">Admin Bank / UPI Details</div>
                    {bankDetails.bankName && <div>Bank: <span className="font-bold">{bankDetails.bankName}</span></div>}
                    {bankDetails.accountNumber && <div>A/C: <span className="font-bold font-mono">{bankDetails.accountNumber}</span></div>}
                    {bankDetails.ifscCode && <div>IFSC: <span className="font-bold font-mono">{bankDetails.ifscCode}</span></div>}
                    {bankDetails.upiId && <div>UPI: <span className="font-bold font-mono">{bankDetails.upiId}</span></div>}
                  </div>
                )}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-500 mb-1">UTR / Transaction Reference *</label>
                  <input
                    type="text"
                    required
                    value={utr}
                    onChange={(e) => setUtr(e.target.value)}
                    placeholder="Enter UTR / UPI ref number"
                    className="w-full bg-white border border-indigo-200 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Order Notes (Optional)</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery instructions or notes..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-200 hover:shadow-indigo-300 transition-all disabled:opacity-50"
            >
              {submitting ? 'Processing…' : paymentMethod === 'RAZORPAY' ? 'Pay & Place Order' : 'Submit Purchase Order'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
