import React, { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'

const Icon = ({ name }) => (
  <span className="inline-flex items-center justify-center w-5 h-5 mr-3 flex-shrink-0">
    {name === 'dash' && (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
      </svg>
    )}
    {name === 'shop' && (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m7.5 4.27 9 5.15" />
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </svg>
    )}
    {name === 'cart' && (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9" cy="21" r="1" />
        <circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
      </svg>
    )}
    {name === 'inv' && (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z" />
        <path d="m3 9 2.45-4.9A2 2 0 0 1 7.24 3h9.52a2 2 0 0 1 1.8 1.1L21 9" />
        <path d="M12 3v6" />
      </svg>
    )}
    {name === 'po' && (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    )}
    {name === 'orders' && (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
        <path d="M3 6h18" />
        <path d="M16 10a4 4 0 0 1-8 0" />
      </svg>
    )}
    {name === 'business' && (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 21h18" />
        <path d="M5 21V7l8-4 8 4v14" />
        <path d="M9 21v-8a3 3 0 0 1 6 0v8" />
      </svg>
    )}
    {name === 'profile' && (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    )}
    {name === 'wallet' && (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4" />
        <path d="M4 6v12c0 1.1.9 2 2 2h14v-4" />
        <path d="M18 12a2 2 0 0 0 0 4h4v-4h-4z" />
      </svg>
    )}
  </span>
)

export default function DistributorLayout() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const logout = () => {
    localStorage.removeItem('distributorToken')
    localStorage.removeItem('distributorData')
    navigate('/distributor/login')
  }

  const link = (to, label, end = false) => (
    <NavLink
      to={to}
      end={end}
      onClick={() => setOpen(false)}
      className={({ isActive }) =>
        [
          'flex items-center px-4 py-3 rounded-2xl text-sm font-bold transition-all duration-200 group',
          isActive
            ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-200 scale-[1.02]'
            : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900 hover:pl-5'
        ].join(' ')
      }
    >
      {label}
    </NavLink>
  )

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white text-gray-900 selection:bg-indigo-100 selection:text-indigo-900">
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e5e7eb; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #d1d5db; }
      `}</style>
      <div className="flex h-20 items-center justify-between border-b border-gray-100 bg-white/80 backdrop-blur-md px-4 md:px-6 lg:px-10 sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <button
            className="md:hidden p-2 rounded-xl hover:bg-gray-50 border border-gray-100 transition-colors"
            onClick={() => setOpen(!open)}
          >
            <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <div className="flex items-center gap-3">
            <img src="/layoutlogo.png" alt="Click2Kart" className="h-10 md:h-12 object-contain shadow-xl border border-gray-100 rounded-2xl" />
            <span className="px-2.5 py-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-[9px] font-black text-white rounded-full tracking-widest uppercase">Distributor Portal</span>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          title="Sign out"
          aria-label="Sign out"
          className="group inline-flex h-10 md:h-11 w-10 md:w-11 items-center justify-center rounded-2xl border border-gray-200 text-gray-600 transition-all hover:bg-red-50 hover:border-red-100 hover:text-red-600 active:scale-95"
        >
          <svg className="w-5 h-5 transition-transform group-hover:-translate-x-px" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </button>
      </div>

      <div className="grid min-h-[calc(100vh-5rem)] md:grid-cols-[260px_minmax(0,1fr)]">
        <aside
          className={`border-r border-gray-100 bg-white/50 backdrop-blur-sm ${
            open ? 'fixed inset-0 z-40 bg-white pt-20' : 'hidden'
          } md:block sticky top-20 h-[calc(100vh-5rem)]`}
        >
          <div className="h-full flex flex-col p-4 md:p-6 overflow-hidden">
            <nav className="flex-1 space-y-1.5 overflow-y-auto pr-2 custom-scrollbar">
              {link('/distributor/dashboard', (<><Icon name="dash" />Dashboard</>), true)}
              {link('/distributor/dashboard/shop', (<><Icon name="shop" />Buy Stock (Admin)</>))}
              {link('/distributor/dashboard/cart', (<><Icon name="cart" />Purchase Cart</>))}
              {link('/distributor/dashboard/purchase-orders', (<><Icon name="po" />Purchase Orders</>))}
              {link('/distributor/dashboard/inventory', (<><Icon name="inv" />My Inventory</>))}
              {link('/distributor/dashboard/orders', (<><Icon name="orders" />Retailer Orders</>))}
              {link('/distributor/dashboard/wallet', (<><Icon name="wallet" />Wallet & Easy Split</>))}
              {link('/distributor/dashboard/my-retailers', (<><Icon name="business" />My Retailers</>))}
              {link('/distributor/dashboard/profile', (<><Icon name="profile" />Profile & KYC</>))}
            </nav>
            <div className="mt-auto pt-6 border-t border-gray-50 px-2">
              <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                System Online
              </div>
            </div>
          </div>
        </aside>

        <main className="bg-gray-50/30">
          <div className="max-w-[1400px] mx-auto p-6 md:p-10">
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
