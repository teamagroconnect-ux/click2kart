import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CONFIG } from '../../shared/lib/config';

export default function DistributorLanding() {
  const navigate = useNavigate();
  useEffect(() => {
    const token = localStorage.getItem('distributorToken');
    if (token) {
      navigate('/distributor/dashboard', { replace: true });
    }
  }, [navigate]);

  return (
    <div className="min-h-screen bg-white relative overflow-hidden font-sans">
      {/* Background Decorations */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-80 left-1/2 -translate-x-1/2 w-[1400px] h-[900px] rounded-full bg-gradient-to-br from-purple-500/20 to-transparent blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-full h-[400px] bg-gradient-to-t from-indigo-900/5 to-transparent"></div>
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-xl border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3 group">
              <img
                src="/layoutlogo.png"
                alt={CONFIG.BRAND_NAME}
                className="h-10 sm:h-12 w-auto object-contain shadow-xl border border-gray-100 rounded-2xl group-hover:scale-105 transition-transform duration-300"
              />
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400 hidden sm:block">
                Distributor Network
              </span>
            </Link>
            <div className="flex items-center gap-3">
              <Link
                to="/"
                className="px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl text-sm font-black uppercase tracking-widest text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-all duration-300"
              >
                Home
              </Link>
              <Link
                to="/distributor/login"
                className="px-5 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-sm font-black uppercase tracking-widest bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-xl shadow-indigo-200 hover:shadow-2xl hover:shadow-indigo-300 hover:-translate-y-0.5 active:scale-95 transition-all duration-300"
              >
                Login
              </Link>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 sm:pt-24 pb-12 sm:pb-20">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div className="space-y-8 animate-in fade-in slide-in-from-left-8 duration-700">
              <div className="inline-flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-2 sm:py-3 rounded-full bg-white border border-gray-200 shadow-lg shadow-gray-100">
                <div className="h-2 w-2 sm:h-3 sm:w-3 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 animate-pulse shadow-lg shadow-indigo-300"></div>
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-gray-700">
                  Become a Distributor
                </span>
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight text-gray-900 leading-[1.05]">
                Join Our
                <br />
                <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Distributor Program
                </span>
              </h1>
              <p className="text-base sm:text-lg md:text-xl text-gray-600 font-medium leading-relaxed max-w-xl mx-auto lg:mx-0">
                Purchase inventory at exclusive Distributor wholesale pricing from {CONFIG.BRAND_NAME}, build your read-only stock ledger automatically, and fulfill linked retailer orders seamlessly.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 sm:gap-4">
                <Link
                  to="/distributor/onboarding"
                  className="group inline-flex items-center justify-center gap-3 px-8 sm:px-10 py-4 sm:py-5 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-black uppercase tracking-widest text-xs sm:text-sm shadow-2xl shadow-indigo-300 hover:shadow-3xl hover:shadow-indigo-400 hover:-translate-y-1.5 active:scale-95 transition-all duration-300"
                >
                  Apply Now
                  <svg
                    className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1.5 transition-transform duration-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2.5"
                      d="M17 8l4 4m0 0l-4 4m4-4H3"
                    />
                  </svg>
                </Link>
                <Link
                  to="/distributor/login"
                  className="inline-flex items-center justify-center gap-3 px-8 sm:px-10 py-4 sm:py-5 rounded-2xl sm:rounded-3xl bg-white border-2 border-gray-200 text-gray-900 font-black uppercase tracking-widest text-xs sm:text-sm shadow-xl shadow-gray-100 hover:bg-gray-50 hover:border-indigo-200 hover:-translate-y-1.5 active:scale-95 transition-all duration-300"
                >
                  Distributor Login
                </Link>
              </div>

              {/* Trust Metrics */}
              <div className="grid grid-cols-3 gap-4 sm:gap-8 pt-4 sm:pt-6">
                {[
                  { number: '500+', label: 'Active Distributors' },
                  { number: '₹10Cr+', label: 'Wholesale Volume' },
                  { number: 'Auto', label: 'Order Routing' },
                ].map((stat, i) => (
                  <div
                    key={i}
                    className="text-center p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white/80 backdrop-blur-sm border border-gray-100 shadow-lg shadow-gray-100/50"
                  >
                    <div className="text-2xl sm:text-3xl md:text-4xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">
                      {stat.number}
                    </div>
                    <div className="text-[9px] sm:text-[10px] md:text-[11px] font-bold uppercase tracking-widest text-gray-500">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hero Visual */}
            <div className="relative animate-in fade-in slide-in-from-right-8 duration-700 delay-150">
              <div className="relative bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-3xl sm:rounded-[3rem] p-6 sm:p-8 shadow-2xl shadow-indigo-400/40 overflow-hidden">
                <div className="bg-white/95 backdrop-blur-2xl rounded-2xl sm:rounded-3xl p-6 sm:p-10 border border-white/70">
                  <div className="grid grid-cols-2 gap-4 sm:gap-6">
                    <div className="space-y-3">
                      <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-gray-400">
                        Distributor Margin
                      </div>
                      <div className="text-3xl sm:text-4xl md:text-5xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                        ₹62,400
                      </div>
                      <div className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-gradient-to-r from-emerald-50 to-cyan-50 text-emerald-700 text-[10px] sm:text-[11px] font-black border border-emerald-100">
                        Verified Wholesale Margins
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-gray-400">
                        Stock In Hand
                      </div>
                      <div className="text-3xl sm:text-4xl md:text-5xl font-black bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                        1,450
                      </div>
                      <div className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 text-[10px] sm:text-[11px] font-black border border-blue-100">
                        Auto-Synced on Delivery
                      </div>
                    </div>
                  </div>
                  <div className="mt-8 sm:mt-10 h-32 sm:h-40 bg-gradient-to-r from-indigo-100 to-purple-100 rounded-xl sm:rounded-2xl flex items-end p-4 sm:p-6 gap-2 sm:gap-3 border border-indigo-200/50">
                    {[35, 60, 48, 75, 58, 90, 72].map((h, i) => (
                      <div
                        key={i}
                        className="flex-1 bg-gradient-to-t from-indigo-600 via-purple-600 to-pink-600 rounded-t-xl sm:rounded-t-2xl transition-all duration-300 hover:-translate-y-2 hover:scale-105"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="text-center mb-12 sm:mb-16">
            <span className="inline-flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-2 sm:py-3 rounded-full bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 mb-6">
              <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-purple-700">
                How It Works
              </span>
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-gray-900 mb-4">
              Simple Distribution Flow
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-gray-600 font-medium max-w-2xl mx-auto">
              Buy wholesale stock, build automated inventory, and fulfill retailer demand in your region.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {[
              {
                number: 1,
                icon: '📝',
                title: 'Register & Verify',
                desc: 'Apply for a distributor account and get approved by Admin with your 4-digit Distributor ID.',
              },
              {
                number: 2,
                icon: '🏭',
                title: 'Buy Wholesale Stock',
                desc: 'Purchase products from Admin at exclusive flat Distributor prices.',
              },
              {
                number: 3,
                icon: '📦',
                title: 'Auto Inventory Sync',
                desc: 'Once your Purchase Order is delivered, stock automatically enters your read-only inventory.',
              },
              {
                number: 4,
                icon: '🚀',
                title: 'Pack Routed Orders',
                desc: 'Linked retailer orders route to you automatically whenever you have stock in hand.',
              },
            ].map((step, i) => (
              <div key={i} className="relative group">
                <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl sm:rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-xl shadow-gray-200/60 hover:shadow-2xl hover:shadow-indigo-100 hover:-translate-y-3 transition-all duration-400 h-full">
                  <div className="h-12 w-12 sm:h-16 sm:w-16 md:h-20 md:w-20 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 flex items-center justify-center text-2xl sm:text-4xl mb-6 group-hover:scale-110 transition-transform duration-400 shadow-lg shadow-purple-300">
                    {step.icon}
                  </div>
                  <div className="text-[10px] sm:text-[11px] md:text-[12px] font-black uppercase tracking-[0.25em] text-indigo-600 mb-4">
                    Step {step.number}
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-gray-900 mb-4">
                    {step.title}
                  </h3>
                  <p className="text-gray-600 font-medium leading-relaxed text-base sm:text-lg">
                    {step.desc}
                  </p>
                </div>
                {i < 3 && (
                  <div className="hidden lg:block absolute top-1/2 -right-5 -translate-y-1/2 text-4xl text-indigo-200 group-hover:text-indigo-400 transition-colors duration-400">
                    →
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Benefits Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="text-center mb-12 sm:mb-16">
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-gray-900 mb-4">
              Distributor Advantages
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-gray-600 font-medium max-w-3xl mx-auto">
              Dedicated pricing, automatic inventory ledger, and smart order routing.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {[
              {
                icon: '🏷️',
                title: 'Exclusive Distributor Pricing',
                desc: 'Dedicated wholesale price on every product and variant, completely separate from retailer rates.',
              },
              {
                icon: '📊',
                title: 'Tamper-Proof Inventory Ledger',
                desc: 'System-maintained inventory ledger tracking every purchase receipt and retailer dispatch.',
              },
              {
                icon: '⚡',
                title: 'Automatic Order Split Routing',
                desc: 'Retailer orders split seamlessly — items in your stock route directly to you, and out-of-stock items route to Admin.',
              },
              {
                icon: '💰',
                title: 'Transparent Margin Tracking',
                desc: 'Track exact retailer value vs distributor cost and net margin earned per routed order.',
              },
              {
                icon: '🏪',
                title: 'Retailer Network Linking',
                desc: 'Onboard local retailers using your 4-digit Distributor ID so their orders prioritize your stock.',
              },
              {
                icon: '📦',
                title: 'Simple Pack Workflow',
                desc: 'Focus only on picking & packing routed orders — Admin handles payment verification & logistics.',
              },
            ].map((benefit, i) => (
              <div
                key={i}
                className="group bg-gradient-to-br from-white to-gray-50 rounded-2xl sm:rounded-3xl p-6 sm:p-10 border border-gray-200 shadow-xl shadow-gray-200/60 hover:shadow-2xl hover:shadow-indigo-100 hover:-translate-y-3 transition-all duration-400 h-full"
              >
                <div className="h-12 w-12 sm:h-16 sm:w-16 md:h-20 md:w-20 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-indigo-100 via-purple-100 to-pink-100 flex items-center justify-center text-2xl sm:text-4xl mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-400 border border-indigo-200/60">
                  {benefit.icon}
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-gray-900 mb-4">
                  {benefit.title}
                </h3>
                <p className="text-gray-600 font-medium leading-relaxed text-base sm:text-lg">
                  {benefit.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24 md:pb-28">
          <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 rounded-2xl sm:rounded-[3rem] p-8 sm:p-12 md:p-16 lg:p-20 text-center text-white relative overflow-hidden shadow-2xl shadow-indigo-400/40">
            <div className="relative z-10">
              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-black mb-4 sm:mb-6">
                Ready to distribute in your region?
              </h2>
              <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-white/95 font-medium mb-6 sm:mb-10 max-w-2xl mx-auto">
                Apply for a Distributor account today and start supplying your linked retailer network.
              </p>
              <Link
                to="/distributor/onboarding"
                className="inline-flex items-center justify-center gap-3 px-8 sm:px-10 md:px-12 py-4 sm:py-5 md:py-6 rounded-2xl sm:rounded-3xl bg-white text-indigo-700 font-black uppercase tracking-[0.25em] text-xs sm:text-sm md:text-base shadow-2xl shadow-white/30 hover:shadow-3xl hover:shadow-white/40 hover:-translate-y-1.5 active:scale-95 transition-all duration-300"
              >
                Apply Now
                <svg
                  className="w-4 h-4 sm:w-5 sm:h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.5"
                    d="M17 8l4 4m0 0l-4 4m4-4H3"
                  />
                </svg>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
