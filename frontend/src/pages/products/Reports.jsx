import React, { useEffect, useState } from 'react';
import { productService, stockService } from '../../services';

// Mock values for brand assets
const POPULAR_BRANDS = [
  { name: 'Akrapovič', category: 'Exhausts', share: 28 },
  { name: 'Brembo', category: 'Brakes', share: 22 },
  { name: 'Motul', category: 'Fluids', share: 18 },
  { name: 'Yoshimura', category: 'Exhausts', share: 14 },
  { name: 'Bosch', category: 'Electronics', share: 10 }
];

export default function Reports() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recentActivities, setRecentActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [dateRange, setDateRange] = useState('6m'); // '30d' | '6m' | 'all'

  // Financial KPIs
  const [kpis, setKpis] = useState({
    totalValue: 0,
    avgMargin: 0,
    totalItems: 0,
    healthScore: 100,
  });

  // Chart aggregates
  const [categoryData, setCategoryData] = useState([]);
  const [monthlyTrend, setMonthlyTrend] = useState([]);
  const [stockStatusData, setStockStatusData] = useState({ inStock: 0, lowStock: 0, outOfStock: 0 });

  useEffect(() => {
    fetchReportData();
  }, [dateRange]);

  const fetchReportData = async () => {
    try {
      setLoading(true);
      setError('');

      const data = await productService.getProducts({ limit: 1000 });
      const items = data.products || [];
      setProducts(items);

      if (items.length > 0) {
        // Calculate KPIs
        const totalValue = items.reduce((sum, p) => sum + (p.quantity || 0) * (p.sellingPrice || 0), 0);
        const totalItems = items.reduce((sum, p) => sum + (p.quantity || 0), 0);

        // Average margin
        let totalMarginPct = 0;
        let productsWithMargin = 0;
        items.forEach((p) => {
          if (p.sellingPrice > 0) {
            const cost = p.purchasePrice || 0;
            const price = p.sellingPrice || 0;
            const margin = ((price - cost) / price) * 100;
            totalMarginPct += margin;
            productsWithMargin++;
          }
        });
        const avgMargin = productsWithMargin > 0 ? (totalMarginPct / productsWithMargin).toFixed(1) : 0;

        const outOfStockCount = items.filter((p) => p.status === 'Out of Stock').length;
        const lowStockCount = items.filter((p) => p.status === 'Low Stock').length;
        const healthScore = items.length > 0 
          ? Math.round(((items.length - outOfStockCount) / items.length) * 100)
          : 100;

        setKpis({ totalValue, avgMargin, totalItems, healthScore });

        // Category distribution
        const cats = {};
        items.forEach((p) => {
          const cat = p.category || 'Unclassified';
          if (!cats[cat]) {
            cats[cat] = { name: cat, count: 0, value: 0 };
          }
          cats[cat].count++;
          cats[cat].value += (p.quantity || 0) * (p.sellingPrice || 0);
        });
        const sortedCats = Object.values(cats).sort((a, b) => b.value - a.value).slice(0, 5);
        setCategoryData(sortedCats);

        setStockStatusData({
          inStock: items.filter(p => p.status === 'In Stock').length,
          lowStock: lowStockCount,
          outOfStock: outOfStockCount
        });

        // Group by month
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthlyStats = {};
        
        const currentMonth = new Date().getMonth();
        const rangeLength = dateRange === '30d' ? 2 : dateRange === 'all' ? 12 : 6;
        for (let i = rangeLength - 1; i >= 0; i--) {
          const mIdx = (currentMonth - i + 12) % 12;
          monthlyStats[months[mIdx]] = { name: months[mIdx], count: 0, value: 0 };
        }

        items.forEach((p) => {
          const date = new Date(p.createdAt);
          const mName = months[date.getMonth()];
          if (monthlyStats[mName]) {
            monthlyStats[mName].count++;
            monthlyStats[mName].value += (p.quantity || 0) * (p.sellingPrice || 0);
          }
        });
        setMonthlyTrend(Object.values(monthlyStats));

        fetchGlobalActivities(items);
      }
    } catch (err) {
      setError('Failed to compile reports.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchGlobalActivities = async (items) => {
    try {
      setActivitiesLoading(true);
      const targetItems = items.slice(0, 5);
      const histories = await Promise.all(
        targetItems.map(async (item) => {
          try {
            const h = await stockService.getStockHistory(item._id);
            return h.map(log => ({ ...log, productName: item.productName, sku: item.sku }));
          } catch (e) {
            return [];
          }
        })
      );
      const flat = histories.flat().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
      setRecentActivities(flat);
    } catch (err) {
      console.error(err);
    } finally {
      setActivitiesLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (products.length === 0) return;
    const headers = ['Product Name', 'SKU', 'Category', 'Supplier', 'Purchase Price', 'Selling Price', 'Quantity', 'Valuation', 'Status'];
    const rows = products.map(p => [
      `"${p.productName.replace(/"/g, '""')}"`,
      p.sku,
      p.category || 'Unclassified',
      p.supplier || '',
      p.purchasePrice || 0,
      p.sellingPrice || 0,
      p.quantity || 0,
      (p.quantity || 0) * (p.sellingPrice || 0),
      p.status
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `StockWise_Inventory_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    window.print();
  };

  const topValuedItems = [...products]
    .sort((a, b) => ((b.quantity || 0) * (b.sellingPrice || 0)) - ((a.quantity || 0) * (a.sellingPrice || 0)))
    .slice(0, 5);

  return (
    <div className="space-y-8 select-none font-sans text-slate-100 print:p-0 print:text-black">
      
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Valuation &amp; <span className="text-gradient-primary">BI Intelligence</span>
          </h1>
          <p className="text-slate-400 mt-1 text-sm font-medium">
            Review parts growth margins, monthly inventory asset trends, and export audit files.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Time range selector */}
          <div className="bg-slate-900 border border-white/5 p-1 rounded-xl flex gap-1 text-[11px] font-bold">
            <button
              onClick={() => setDateRange('30d')}
              className={`px-3 py-1.5 rounded-lg transition ${dateRange === '30d' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              30 Days
            </button>
            <button
              onClick={() => setDateRange('6m')}
              className={`px-3 py-1.5 rounded-lg transition ${dateRange === '6m' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              6 Months
            </button>
            <button
              onClick={() => setDateRange('all')}
              className={`px-3 py-1.5 rounded-lg transition ${dateRange === 'all' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              All Time
            </button>
          </div>

          <button
            onClick={handleExportCSV}
            disabled={products.length === 0}
            className="btn-secondary flex items-center gap-2 text-xs px-4 py-3 border border-slate-700/60 font-bold"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>CSV Ledger</span>
          </button>
          <button
            onClick={handleExportPDF}
            disabled={products.length === 0}
            className="btn-primary flex items-center gap-2 text-xs px-4 py-3 font-bold shadow-lg shadow-blue-500/10"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-3H9v3a2 2 0 002 2" />
            </svg>
            <span>Print PDF</span>
          </button>
        </div>
      </div>

      {/* Print view Header */}
      <div className="hidden print:block text-center border-b border-black pb-4 mb-6">
        <h1 className="text-2xl font-black uppercase text-black">StockWise Auto Valuation Audit Report</h1>
        <p className="text-xs text-gray-600 mt-1">Audit scope date: {new Date().toLocaleString()} | Operational Account Statement</p>
      </div>

      {/* KPIs row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card glass-panel p-5">
          <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Catalog Valuation</span>
          <div className="mt-3">
            <span className="text-2xl font-black text-white font-mono">₹{kpis.totalValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            <span className="block text-[9px] text-slate-500 mt-1 font-bold">Total selling value of parts</span>
          </div>
        </div>

        <div className="card glass-panel p-5">
          <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Average Profit Margin</span>
          <div className="mt-3">
            <span className="text-3xl font-black text-emerald-400">{kpis.avgMargin}%</span>
            <span className="block text-[9px] text-slate-500 mt-1 font-bold">Resale profit coefficient</span>
          </div>
        </div>

        <div className="card glass-panel p-5">
          <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Stock Volume</span>
          <div className="mt-3">
            <span className="text-3xl font-black text-white">{kpis.totalItems} Units</span>
            <span className="block text-[9px] text-slate-500 mt-1 font-bold">Total modification inventory</span>
          </div>
        </div>

        <div className="card glass-panel p-5 border-blue-500/20">
          <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Stock Health Score</span>
          <div className="mt-3">
            <span className="text-3xl font-black text-blue-400">{kpis.healthScore}%</span>
            <span className="block text-[9px] text-slate-500 mt-1 font-bold">Non-depleted product SKU ratio</span>
          </div>
        </div>
      </div>

      {/* Main Charts Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-2">
        
        {/* Area valuation trend */}
        <div className="card bg-slate-900/40 border border-white/5 p-6 flex flex-col justify-between h-72">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Valuation Timeline Growth</h3>
            <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Aggregated valuation metrics based on component timestamps</p>
          </div>

          <div className="mt-6 flex justify-center items-center h-44 relative w-full">
            {loading ? (
              <div className="h-full w-full bg-slate-800/10 rounded animate-pulse"></div>
            ) : monthlyTrend.length === 0 ? (
              <span className="text-xs text-slate-500">No chart metrics</span>
            ) : (
              <svg className="w-full h-full overflow-visible" viewBox="0 0 450 130">
                <defs>
                  <linearGradient id="chartValGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="20" x2="450" y2="20" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />
                <line x1="0" y1="65" x2="450" y2="65" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />
                <line x1="0" y1="110" x2="450" y2="110" stroke="rgba(255,255,255,0.02)" strokeWidth="1" />
                
                {(() => {
                  const values = monthlyTrend.map(t => t.value);
                  const max = Math.max(...values, 1000);
                  const points = monthlyTrend.map((t, idx) => {
                    const x = (idx * (450 / (monthlyTrend.length - 1)));
                    const y = 110 - ((t.value / max) * 90);
                    return { x, y, ...t };
                  });

                  const pathD = `M ${points.map(p => `${p.x} ${p.y}`).join(' L ')}`;
                  const areaD = `${pathD} L ${points[points.length - 1].x} 110 L 0 110 Z`;

                  return (
                    <>
                      <path d={areaD} fill="url(#chartValGrad)" />
                      <path d={pathD} fill="none" stroke="#3b82f6" strokeWidth="2.5" />
                      {points.map((p, idx) => (
                        <circle key={idx} cx={p.x} cy={p.y} r="3.5" fill="#090d16" stroke="#3b82f6" strokeWidth="2" />
                      ))}
                    </>
                  );
                })()}
              </svg>
            )}
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-white/[0.02] text-[9px] text-slate-500 font-bold uppercase">
            {monthlyTrend.map((t, idx) => (
              <span key={idx}>{t.name}</span>
            ))}
          </div>
        </div>

        {/* Month registrations bar chart */}
        <div className="card bg-slate-900/40 border border-white/5 p-6 flex flex-col justify-between h-72">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Product Catalog Registrations</h3>
            <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Monthly volume trend of newly initialized parts</p>
          </div>

          <div className="mt-6 flex justify-center items-center h-44 w-full">
            {loading ? (
              <div className="h-full w-full bg-slate-800/10 rounded animate-pulse"></div>
            ) : monthlyTrend.length === 0 ? (
              <span className="text-xs text-slate-500">No registration metrics</span>
            ) : (
              <svg className="w-full h-full overflow-visible" viewBox="0 0 450 130">
                {(() => {
                  const counts = monthlyTrend.map(t => t.count);
                  const max = Math.max(...counts, 4);
                  const barWidth = 36;
                  const gap = (450 - (monthlyTrend.length * barWidth)) / (monthlyTrend.length - 1);

                  return monthlyTrend.map((t, idx) => {
                    const height = (t.count / max) * 95;
                    const x = idx * (barWidth + gap);
                    const y = 110 - height;
                    return (
                      <rect
                        key={idx}
                        x={x}
                        y={y}
                        width={barWidth}
                        height={Math.max(height, 2)}
                        fill="#8B5CF6"
                        rx="5"
                      />
                    );
                  });
                })()}
              </svg>
            )}
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-white/[0.02] text-[9px] text-slate-500 font-bold uppercase">
            {monthlyTrend.map((t, idx) => (
              <span key={idx} className="w-8 text-center">{t.name}</span>
            ))}
          </div>
        </div>

      </div>

      {/* Categories Share & Brand distribution cards row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Category Share Radial Doughnut */}
        <div className="card bg-slate-900/40 border border-white/5 p-6 flex flex-col justify-between min-h-[340px]">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Category asset value share</h3>
            <p className="text-[10px] text-slate-500 font-medium">Category valuation holdings breakdown</p>
          </div>

          <div className="mt-4 flex flex-col items-center gap-6 justify-center">
            {categoryData.length === 0 ? (
              <span className="text-xs text-slate-500">No share records</span>
            ) : (
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  {(() => {
                    const totalVal = kpis.totalValue || 1;
                    let accumulatedPercent = 0;
                    const colors = ['#3B82F6', '#8B5CF6', '#F59E0B', '#10B981', '#EF4444'];
                    
                    return categoryData.slice(0, 5).map((cat, idx) => {
                      const share = cat.value / totalVal;
                      const circumference = 2 * Math.PI * 38;
                      const strokeDash = (share * circumference).toFixed(1);
                      const strokeOffset = (accumulatedPercent * circumference).toFixed(1);
                      accumulatedPercent += share;
                      
                      return (
                        <circle
                          key={idx}
                          cx="50"
                          cy="50"
                          r="38"
                          fill="transparent"
                          stroke={colors[idx % colors.length]}
                          strokeWidth="11"
                          strokeDasharray={`${strokeDash} ${circumference}`}
                          strokeDashoffset={-strokeOffset}
                        />
                      );
                    });
                  })()}
                </svg>
                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-[9px] text-slate-500 font-bold uppercase">Worth</span>
                  <span className="text-xs font-black text-white">₹{(kpis.totalValue).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                </div>
              </div>
            )}

            <div className="w-full space-y-2">
              {categoryData.slice(0, 5).map((cat, idx) => {
                const colors = ['bg-blue-500', 'bg-purple-500', 'bg-amber-500', 'bg-emerald-500', 'bg-red-500'];
                const share = kpis.totalValue > 0 ? ((cat.value / kpis.totalValue) * 100).toFixed(0) : 0;
                return (
                  <div key={idx} className="flex justify-between items-center text-xs font-semibold">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${colors[idx % colors.length]}`}></span>
                      <span className="text-slate-350 truncate max-w-[120px]">{cat.name}</span>
                    </div>
                    <span className="text-slate-400 font-extrabold">{share}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Brand Sourcing Shares list */}
        <div className="card bg-slate-900/40 border border-white/5 p-6 flex flex-col justify-between min-h-[340px]">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Brand Sourcing distribution</h3>
            <p className="text-[10px] text-slate-500 font-medium">Representative share of top modifications brands</p>
          </div>

          <div className="mt-6 flex-1 overflow-y-auto space-y-4">
            {POPULAR_BRANDS.map((brand, idx) => (
              <div key={idx} className="space-y-1.5 text-left">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <div className="flex items-center gap-1.5">
                    <span className="text-white font-extrabold">{brand.name}</span>
                    <span className="text-[9px] text-slate-500">({brand.category})</span>
                  </div>
                  <span className="text-blue-400 font-black">{brand.share}%</span>
                </div>
                <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-white/5">
                  <div className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full rounded-full" style={{ width: `${brand.share}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Valuation Items lists */}
        <div className="card bg-slate-900/40 border border-white/5 p-6 flex flex-col justify-between min-h-[340px]">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Top Asset Values</h3>
            <p className="text-[10px] text-slate-500 font-medium">Modification parts representing highest assets</p>
          </div>

          <div className="mt-6 flex-1 overflow-y-auto max-h-[220px]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.04] text-slate-500 text-[9px] font-bold uppercase text-left pb-2 select-none">
                  <th className="pb-2">Part</th>
                  <th className="pb-2 text-center">Stock</th>
                  <th className="pb-2 text-right">Asset Worth</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.02]">
                {topValuedItems.map((item, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.01]">
                    <td className="py-2 pr-2 font-bold text-white text-left truncate max-w-[120px]">{item.productName}</td>
                    <td className="py-2 px-2 text-center text-slate-300 font-black">{item.quantity}</td>
                    <td className="py-2 pl-2 text-right font-extrabold font-mono text-white">
                      ₹{((item.quantity || 0) * (item.sellingPrice || 0)).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
}
