import React, { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast } from '../../components/Toast';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function MyRetailers() {
  const { notify } = useToast();
  const [loading, setLoading] = useState(true);
  const [retailers, setRetailers] = useState([]);

  const maskEmail = (email) => {
    if (!email) return '';
    const [local, domain] = email.split('@');
    if (!local || !domain) return email;
    return `${local.substring(0, 2)}****@${domain}`;
  };

  const maskPhone = (phone) => {
    if (!phone) return '';
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) return phone;
    return `${digits.substring(0, 2)}******${digits.substring(digits.length - 2)}`;
  };

  useEffect(() => {
    loadRetailers();
  }, []);

  const loadRetailers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/distributor/me');
      setRetailers(data.referredRetailers || []);
    } catch {
      notify('Failed to load linked retailers', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading retailers…" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-gray-900 mb-2">My Linked Retailers</h1>
        <p className="text-gray-500">
          Retailers signed up under your Distributor ID. Their orders route to you automatically when you have stock available.
        </p>
      </div>

      {retailers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center">
          <div className="text-4xl mb-3">🏪</div>
          <p className="text-sm text-gray-500">No linked retailers yet. Share your Distributor ID from the dashboard.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {retailers.map((retailer, index) => (
            <div key={retailer._id || index} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                <div>
                  <h3 className="text-lg font-black text-gray-900">{retailer.name}</h3>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mt-1">
                    {retailer.email && <span>{maskEmail(retailer.email)}</span>}
                    {retailer.phone && <span>{maskPhone(retailer.phone)}</span>}
                    {retailer.kyc?.city && <span>{retailer.kyc.city}</span>}
                  </div>
                </div>
                <div className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold uppercase">
                  {retailer.isActive ? 'Active' : 'Inactive'}
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 pt-3 border-t border-gray-100">
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-gray-400">Business Name</div>
                  <div className="text-sm font-bold text-gray-700">{retailer.kyc?.businessName || 'Not provided'}</div>
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-gray-400">City / Pincode</div>
                  <div className="text-sm font-bold text-gray-700">{retailer.kyc?.city || '-'} {retailer.kyc?.pincode ? `(${retailer.kyc.pincode})` : ''}</div>
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-gray-400">Joined</div>
                  <div className="text-sm font-bold text-gray-700">
                    {retailer.createdAt ? new Date(retailer.createdAt).toLocaleDateString() : '-'}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
