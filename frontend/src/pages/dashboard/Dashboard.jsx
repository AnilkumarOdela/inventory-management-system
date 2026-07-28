import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { productService } from '../../services';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentProducts, setRecentProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeChartTab, setActiveChartTab] = useState('value');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      const [statsData, productsData] = await Promise.all([
        productService.getDashboardStats(),
        productService.getProducts({ page: 1, limit: 6 })
      ]);
      setStats(statsData);
      setRecentProducts(productsData.products || []);
    } catch (err) {
      setError('Failed to load dashboard metrics. Check backend connection.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse font-sans">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-2">
            <div className="h-8 w-64 bg-slate-800 rounded-xl"></div>
            <div className="h-4 w-96 bg-slate-800/60 rounded-xl"></div>
          </div>
          <div className="h-12 w-36 bg-slate-800 rounded-xl"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-32 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="h-4 w-24 bg-slate-800 rounded-lg"></div>
              <div className="h-8 w-16 bg-slate-800 rounded-lg"></div>
              <div className="h-6 w-full bg-slate-800/40 rounded-lg"></div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-[420px] bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="h-6 w-48 bg-slate-800 rounded-lg"></div>
            <div className="h-[280px] w-full bg-slate-800/20 rounded-xl"></div>
          </div>
          <div className="h-[420px] bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="h-6 w-48 bg-slate-800 rounded-lg"></div>
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-20 bg-slate-800/40 rounded-xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Pre-calculate mock historic values for stats sparklines
  const sparklineData = {
    products: [20, 24, 28, 25, 30, 35, 42, 48, stats?.totalProducts || 50],
    categories: [4, 5, 5, 6, 6, 7, 7, stats?.totalCategories || 8, stats?.totalCategories || 8],
    value: [120000, 150000, 185000, 160000, 220000, 290000, 310000, stats?.totalInventoryValue * 0.9 || 350000, stats?.totalInventoryValue || 400000],
    lowStock: [5, 4, 6, 3, 2, 5, 4, stats?.lowStockCount || 3, stats?.lowStockCount || 3],
    outStock: [2, 1, 3, 2, 0, 1, 2, stats?.outOfStockCount || 1, stats?.outOfStockCount || 1]
  };

  const drawSparkline = (data, color = '#3B82F6') => {
    const max = Math.max(...data, 1);
    const min = Math.min(...data, 0);
    const range = max - min;
    const width = 100;
    const height = 30;
    const points = data.map((val, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x},${y}`;
    }).join(' ');
    return (
      <svg className="w-24 h-8 overflow-visible" viewBox={`0 0 ${width} ${height}`}>
        <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={points} />
      </svg>
    );
  };

  return (
    <div className="space-y-8 select-none font-sans text-slate-100">
      
      {/* Header Greeting */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-400 uppercase tracking-widest bg-blue-500/10 border border-blue-500/15 px-3 py-1 rounded-full w-fit">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping"></span>
            <span>Automotive Mod Center Active</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mt-3">
            Dashboard &mdash; <span className="text-gradient-primary">StockWise Auto</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Hi {user?.name || 'Administrator'}, here is your performance overview of compatible modifications today.
          </p>
        </div>
        <Link
          to="/add-product"
          className="btn-primary flex items-center gap-2 text-sm px-6 py-3 shadow-lg shadow-blue-500/20 rounded-2xl hover:scale-105 transition-transform"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          <span>Add Custom Part</span>
        </Link>
      </div>

      {/* Error Callout */}
      {error && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/20 text-red-200 p-4 text-sm flex items-center gap-3">
          <svg className="w-5 h-5 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" x2="12" y1="8" y2="12" />
            <line x1="12" x2="12.01" y1="16" y2="16" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Statistics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Total Products */}
        <div className="card glass-panel glass-panel-hover flex flex-col justify-between p-5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-all"></div>
          <div className="flex justify-between items-start">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Total SKUs</span>
            <span className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/10">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              </svg>
            </span>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <span className="text-3xl font-black text-white">{stats?.totalProducts || 0}</span>
              <span className="block text-[9px] text-slate-500 mt-1 font-bold">Catalog modifications</span>
            </div>
            <div className="opacity-80 group-hover:scale-110 transition-transform">
              {drawSparkline(sparklineData.products, '#3B82F6')}
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="card glass-panel glass-panel-hover flex flex-col justify-between p-5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl group-hover:bg-purple-500/10 transition-all"></div>
          <div className="flex justify-between items-start">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Categories</span>
            <span className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/10">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            </span>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <span className="text-3xl font-black text-white">{stats?.totalCategories || 0}</span>
              <span className="block text-[9px] text-slate-500 mt-1 font-bold">Structural groupings</span>
            </div>
            <div className="opacity-80 group-hover:scale-110 transition-transform">
              {drawSparkline(sparklineData.categories, '#8B5CF6')}
            </div>
          </div>
        </div>

        {/* Inventory Value */}
        <div className="card glass-panel glass-panel-hover flex flex-col justify-between p-5 relative overflow-hidden group col-span-1 sm:col-span-2 lg:col-span-1 border-blue-500/20 shadow-glow-blue/5">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-all"></div>
          <div className="flex justify-between items-start">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Asset Valuation</span>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <span className="text-2xl font-black text-white">₹{(stats?.totalInventoryValue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
              <span className="block text-[9px] text-slate-500 mt-1 font-bold">Total stock valuation</span>
            </div>
            <div className="opacity-80 group-hover:scale-110 transition-transform">
              {drawSparkline(sparklineData.value, '#10B981')}
            </div>
          </div>
        </div>

        {/* Low Stock alerts */}
        <div className={`card glass-panel glass-panel-hover flex flex-col justify-between p-5 border transition-all ${stats?.lowStockCount > 0 ? 'border-amber-500/30 shadow-glow-purple/5' : ''}`}>
          <div className="flex justify-between items-start">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Low Stock Level</span>
            <span className={`p-2 rounded-xl ${stats?.lowStockCount > 0 ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-500'}`}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </span>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <span className={`text-3xl font-black ${stats?.lowStockCount > 0 ? 'text-amber-400' : 'text-white'}`}>{stats?.lowStockCount || 0}</span>
              <span className="block text-[9px] text-slate-500 mt-1 font-bold">Reorder thresholds</span>
            </div>
            <div className="opacity-80 group-hover:scale-110 transition-transform">
              {drawSparkline(sparklineData.lowStock, '#F59E0B')}
            </div>
          </div>
        </div>

        {/* Out of Stock alerts */}
        <div className={`card glass-panel glass-panel-hover flex flex-col justify-between p-5 border transition-all ${stats?.outOfStockCount > 0 ? 'border-red-500/30 shadow-glow-purple/5' : ''}`}>
          <div className="flex justify-between items-start">
            <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Out of Stock</span>
            <span className={`p-2 rounded-xl ${stats?.outOfStockCount > 0 ? 'bg-red-500/20 text-red-400' : 'bg-slate-800 text-slate-500'}`}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <span className={`text-3xl font-black ${stats?.outOfStockCount > 0 ? 'text-red-400 animate-pulse' : 'text-white'}`}>{stats?.outOfStockCount || 0}</span>
              <span className="block text-[9px] text-slate-500 mt-1 font-bold">Depleted catalogs</span>
            </div>
            <div className="opacity-80 group-hover:scale-110 transition-transform">
              {drawSparkline(sparklineData.outStock, '#EF4444')}
            </div>
          </div>
        </div>

      </div>

      {/* Main Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Analytics Graph Block */}
        <div className="lg:col-span-2 card bg-slate-900/40 backdrop-blur-xl border border-white/[0.04] p-6 flex flex-col justify-between min-h-[420px]">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-bold text-white">Market intelligence</h2>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">Business analytics & valuation diagnostics</p>
            </div>
            
            <div className="flex bg-slate-950/60 p-1.5 rounded-xl border border-white/5 gap-1 text-[11px] font-bold">
              <button
                onClick={() => setActiveChartTab('value')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeChartTab === 'value' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                Valuation Trends
              </button>
              <button
                onClick={() => setActiveChartTab('categories')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeChartTab === 'categories' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                Categories
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center h-56 relative w-full overflow-visible">
            {activeChartTab === 'value' ? (
              <svg className="w-full h-full overflow-visible" viewBox="0 0 500 160">
                <defs>
                  <linearGradient id="dashboardAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="30" x2="500" y2="30" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                <line x1="0" y1="80" x2="500" y2="80" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                <line x1="0" y1="130" x2="500" y2="130" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />

                {(() => {
                  const values = [120, 160, 210, 180, 240, 310, 280, 340, 390, 420];
                  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
                  const points = values.map((val, idx) => {
                    const x = (idx * (500 / (values.length - 1)));
                    const y = 140 - (val / 450) * 110;
                    return { x, y, month: months[idx], val };
                  });

                  const pathD = `M ${points.map(p => `${p.x} ${p.y}`).join(' L ')}`;
                  const areaD = `${pathD} L ${points[points.length - 1].x} 140 L 0 140 Z`;

                  return (
                    <>
                      <path d={areaD} fill="url(#dashboardAreaGrad)" />
                      <path d={pathD} fill="none" stroke="#3B82F6" strokeWidth="3" strokeLinecap="round" />
                      {points.map((p, idx) => (
                        <g key={idx} className="group/dot cursor-pointer">
                          <circle cx={p.x} cy={p.y} r="4.5" fill="#090d16" stroke="#3B82F6" strokeWidth="2.5" />
                          <circle cx={p.x} cy={p.y} r="10" fill="#3B82F6" className="opacity-0 group-hover/dot:opacity-20 transition-opacity" />
                          <text x={p.x} y={p.y - 12} textAnchor="middle" fill="#fff" className="text-[9px] font-black opacity-0 group-hover/dot:opacity-100 transition-opacity bg-slate-950 px-1 py-0.5 rounded">
                            ₹{p.val}k
                          </text>
                          <text x={p.x} y="156" textAnchor="middle" fill="#64748b" className="text-[9px] font-bold uppercase tracking-wider">
                            {p.month}
                          </text>
                        </g>
                      ))}
                    </>
                  );
                })()}
              </svg>
            ) : (
              <svg className="w-full h-full overflow-visible" viewBox="0 0 500 160">
                <line x1="0" y1="130" x2="500" y2="130" stroke="rgba(255,255,255,0.06)" strokeWidth="1.5" />
                {(() => {
                  const categories = [
                    { name: 'Exhausts', count: 18, val: 120000, color: 'url(#barGradBlue)' },
                    { name: 'Suspension', count: 12, val: 95000, color: 'url(#barGradPurple)' },
                    { name: 'Brakes', count: 15, val: 65000, color: 'url(#barGradBlue)' },
                    { name: 'Lighting', count: 22, val: 40000, color: 'url(#barGradPurple)' },
                    { name: 'Body Kits', count: 8, val: 80000, color: 'url(#barGradBlue)' }
                  ];
                  const max = Math.max(...categories.map(c => c.val));
                  const barWidth = 46;
                  const gap = (500 - (categories.length * barWidth)) / (categories.length - 1);

                  return (
                    <>
                      <defs>
                        <linearGradient id="barGradBlue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3B82F6" />
                          <stop offset="100%" stopColor="#1E40AF" />
                        </linearGradient>
                        <linearGradient id="barGradPurple" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#8B5CF6" />
                          <stop offset="100%" stopColor="#5B21B6" />
                        </linearGradient>
                      </defs>
                      {categories.map((cat, idx) => {
                        const height = (cat.val / max) * 110;
                        const x = idx * (barWidth + gap);
                        const y = 130 - height;
                        return (
                          <g key={idx} className="group/bar cursor-pointer">
                            <rect x={x} y={y} width={barWidth} height={height} fill={cat.color} rx="8" className="hover:opacity-90 transition-opacity" />
                            <text x={x + barWidth/2} y={y - 8} textAnchor="middle" fill="#fff" className="text-[10px] font-black opacity-0 group-hover/bar:opacity-100 transition-opacity">
                              ₹{(cat.val / 1000)}k
                            </text>
                            <text x={x + barWidth/2} y="148" textAnchor="middle" fill="#64748b" className="text-[9px] font-bold uppercase tracking-wider">
                              {cat.name}
                            </text>
                          </g>
                        );
                      })}
                    </>
                  );
                })()}
              </svg>
            )}
          </div>
        </div>

        {/* Quick Actions Panel */}
        <div className="card bg-slate-900/40 backdrop-blur-xl border border-white/[0.04] p-6 flex flex-col justify-between min-h-[420px]">
          <div>
            <h2 className="text-lg font-bold text-white mb-1">Quick Console</h2>
            <p className="text-xs text-slate-500 font-medium mb-6">Shortcuts to main modules</p>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => navigate('/products')}
                className="flex flex-col items-center justify-center p-4 bg-slate-950/40 border border-white/[0.04] hover:border-blue-500/30 hover:bg-slate-950/60 rounded-2xl group transition-all duration-300 text-center"
              >
                <span className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 group-hover:scale-110 transition-transform">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                  </svg>
                </span>
                <span className="text-xs font-semibold text-slate-300 mt-3">Products</span>
              </button>

              <button
                onClick={() => navigate('/add-product')}
                className="flex flex-col items-center justify-center p-4 bg-slate-950/40 border border-white/[0.04] hover:border-blue-500/30 hover:bg-slate-950/60 rounded-2xl group transition-all duration-300 text-center"
              >
                <span className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 group-hover:scale-110 transition-transform">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                </span>
                <span className="text-xs font-semibold text-slate-300 mt-3">Add Part</span>
              </button>

              <button
                onClick={() => navigate('/categories')}
                className="flex flex-col items-center justify-center p-4 bg-slate-950/40 border border-white/[0.04] hover:border-blue-500/30 hover:bg-slate-950/60 rounded-2xl group transition-all duration-300 text-center"
              >
                <span className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 group-hover:scale-110 transition-transform">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </span>
                <span className="text-xs font-semibold text-slate-300 mt-3">Categories</span>
              </button>

              <button
                onClick={() => navigate('/suppliers')}
                className="flex flex-col items-center justify-center p-4 bg-slate-950/40 border border-white/[0.04] hover:border-blue-500/30 hover:bg-slate-950/60 rounded-2xl group transition-all duration-300 text-center"
              >
                <span className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 group-hover:scale-110 transition-transform">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0" />
                  </svg>
                </span>
                <span className="text-xs font-semibold text-slate-300 mt-3">Suppliers</span>
              </button>
            </div>
          </div>

          <div className="border-t border-white/[0.04] pt-4 flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Core Diagnostics Active</span>
            <button
              onClick={fetchDashboardData}
              className="text-blue-400 hover:text-blue-300 flex items-center gap-1.5 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89H18" />
              </svg>
              <span>Audit Run</span>
            </button>
          </div>
        </div>

      </div>

      {/* Low Stock alerts console and recent modifications list */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recent Items Panel */}
        <div className="lg:col-span-2 card bg-slate-900/40 backdrop-blur-xl border border-white/[0.04] p-6 flex flex-col justify-between">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-bold text-white">Recent Modifications Catalog</h2>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">Newly created or updated custom hardware items</p>
            </div>
            <Link to="/products" className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors">
              Browse All
            </Link>
          </div>

          <div className="flex-1 overflow-x-auto w-full">
            {recentProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <svg className="w-10 h-10 text-slate-700 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5" />
                </svg>
                <p className="text-slate-400 text-xs font-bold">No product assets listed</p>
                <p className="text-[10px] text-slate-550 mt-0.5">Catalog starts empty. Create modifications to begin.</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/[0.04] text-slate-500 text-[10px] font-bold uppercase tracking-wider text-left select-none">
                    <th className="pb-3 pr-4">Product details</th>
                    <th className="pb-3 px-4">Mod Category</th>
                    <th className="pb-3 px-4">Stock</th>
                    <th className="pb-3 px-4">Status</th>
                    <th className="pb-3 pl-4 text-right">Unit Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.02]">
                  {recentProducts.map((product) => (
                    <tr key={product._id} className="group hover:bg-white/[0.015] transition-colors">
                      <td className="py-3.5 pr-4">
                        <Link to={`/product/${product._id}`} className="font-semibold text-white group-hover:text-blue-400 transition-colors block max-w-[200px] truncate text-left">
                          {product.productName}
                        </Link>
                        <span className="text-[9px] font-semibold font-mono text-slate-500 mt-1 uppercase tracking-wider block text-left">
                          SKU: {product.sku}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 text-left">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-800/60 text-slate-300 border border-white/[0.03]">
                          {product.category || 'Unclassified'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 font-bold">
                        {product.quantity}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            product.status === 'In Stock'
                              ? 'bg-green-500/10 border-green-500/20 text-green-400'
                              : product.status === 'Low Stock'
                              ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                              : 'bg-red-500/10 border-red-500/20 text-red-400'
                          }`}
                        >
                          {product.status}
                        </span>
                      </td>
                      <td className="py-3.5 pl-4 text-right text-white font-extrabold font-mono text-xs">
                        ₹{(product.sellingPrice || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Critical Alerts Console */}
        <div className="card bg-slate-900/40 backdrop-blur-xl border border-white/[0.04] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-white mb-1">Threshold Alerts</h2>
            <p className="text-xs text-slate-500 font-medium mb-6">Modifications requiring immediate restocking logs</p>

            <div className="space-y-4 max-h-[250px] overflow-y-auto pr-1">
              {!stats || stats.lowStockCount === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <svg className="w-8 h-8 text-slate-700 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-xs text-slate-500 font-bold">All items are healthy</p>
                  <p className="text-[9px] text-slate-600 mt-0.5">No parts are currently below limits.</p>
                </div>
              ) : (
                recentProducts
                  .filter(p => p.status === 'Low Stock' || p.status === 'Out of Stock')
                  .slice(0, 4)
                  .map((item, idx) => {
                    const max = item.minimumStock || 5;
                    const val = item.quantity || 0;
                    const percent = Math.min((val / max) * 100, 100);
                    return (
                      <div key={idx} className="p-3.5 rounded-2xl bg-slate-950/40 border border-white/5 space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-200 font-bold truncate max-w-[120px]">{item.productName}</span>
                          <span className={`font-black ${val === 0 ? 'text-red-400' : 'text-amber-400'}`}>
                            {val}/{max} Units
                          </span>
                        </div>
                        <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-white/[0.04]">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              val === 0 ? 'bg-red-500' : 'bg-gradient-to-r from-amber-500 to-orange-500'
                            }`}
                            style={{ width: `${percent}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>

          <Link
            to="/reports"
            className="w-full text-center text-xs font-bold text-slate-400 hover:text-slate-250 hover:bg-white/[0.02] border border-white/5 bg-slate-950/30 py-3 rounded-xl transition duration-300 mt-6"
          >
            View Inventory Value Ledger
          </Link>
        </div>

      </div>

    </div>
  );
}
