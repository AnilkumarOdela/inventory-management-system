import React, { useEffect, useState } from 'react';
import { productService } from '../../services';

// Static assets category themes for premium visual cards
const CATEGORY_THEMES = {
  exhaust: { gradient: 'from-amber-600/20 to-red-600/10 border-amber-500/20 text-amber-400', label: 'High Performance Exhausts' },
  brake: { gradient: 'from-rose-600/20 to-red-600/10 border-rose-500/20 text-rose-400', label: 'Braking & Safety Gear' },
  suspension: { gradient: 'from-blue-600/20 to-indigo-600/10 border-blue-500/20 text-blue-400', label: 'Suspension & Coilovers' },
  lighting: { gradient: 'from-yellow-600/20 to-amber-600/10 border-yellow-500/20 text-yellow-300', label: 'LED & Projector Systems' },
  engine: { gradient: 'from-orange-600/20 to-red-600/10 border-orange-500/20 text-orange-400', label: 'Turbo & Engine Upgrades' },
  performance: { gradient: 'from-red-600/20 to-indigo-600/10 border-red-500/20 text-red-400', label: 'Performance Mod Kits' },
  body: { gradient: 'from-purple-600/20 to-pink-600/10 border-purple-500/20 text-purple-400', label: 'Body Kits & Carbon Parts' },
  gear: { gradient: 'from-emerald-600/20 to-teal-600/10 border-emerald-500/20 text-emerald-400', label: 'Riding Jackets & Accessories' },
  helmet: { gradient: 'from-teal-600/20 to-blue-600/10 border-teal-500/20 text-teal-400', label: 'Aerodynamic Helmets' },
  default: { gradient: 'from-slate-600/20 to-slate-800/10 border-slate-700/30 text-slate-400', label: 'Modification Accessories' }
};

export default function Categories() {
  const [categoriesList, setCategoriesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [rawProducts, setRawProducts] = useState([]);

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    assigned: 0,
    totalValuation: 0
  });

  // Modal control
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentCategoryName, setCurrentCategoryName] = useState('');
  const [modalForm, setModalForm] = useState({ name: '', description: '' });
  const [modalError, setModalError] = useState('');
  const [processingAction, setProcessingAction] = useState(false);

  useEffect(() => {
    loadCategoriesData();
  }, []);

  const loadCategoriesData = async () => {
    try {
      setLoading(true);
      setError('');
      
      const data = await productService.getProducts({ limit: 1000 });
      const products = data.products || [];
      setRawProducts(products);

      // Load metadata from localStorage
      let localMetadata = {};
      try {
        const stored = localStorage.getItem('categories_metadata');
        if (stored) {
          localMetadata = JSON.parse(stored);
        }
      } catch (err) {
        console.error('Failed to parse categories metadata', err);
      }

      // Gather categories
      const dbCategories = new Set();
      products.forEach((p) => {
        if (p.category) {
          dbCategories.add(p.category.trim());
        }
      });

      const metaCategories = Object.keys(localMetadata);
      const allCategoryNames = Array.from(new Set([...dbCategories, ...metaCategories]));

      // Build enriched list
      const enriched = allCategoryNames.map((name) => {
        const matchingProducts = products.filter(
          (p) => p.category && p.category.trim().toLowerCase() === name.toLowerCase()
        );
        const count = matchingProducts.length;
        
        // Sum inventory value for category
        const value = matchingProducts.reduce((sum, p) => sum + (p.quantity || 0) * (p.sellingPrice || 0), 0);
        
        const hasStock = matchingProducts.some((p) => p.quantity > 0);
        const status = count > 0 && hasStock ? 'Active' : 'Inactive';
        
        const meta = localMetadata[name] || {};
        const description = meta.description || 'Premium automotive components division';
        const createdAt = meta.createdAt || matchingProducts[0]?.createdAt || new Date().toISOString();

        if (!localMetadata[name]) {
          localMetadata[name] = { description, createdAt };
        }

        // Stable growth seed based on category name length
        const growth = `${(5 + (name.length % 15) + ((value % 99) / 25)).toFixed(1)}%`;

        return {
          name,
          description,
          count,
          value,
          growth,
          status,
          createdAt,
        };
      });

      localStorage.setItem('categories_metadata', JSON.stringify(localMetadata));

      // Calculate stats
      const total = enriched.length;
      const active = enriched.filter((c) => c.status === 'Active').length;
      const assigned = products.filter((p) => p.category).length;
      const totalValuation = enriched.reduce((sum, c) => sum + c.value, 0);

      setStats({ total, active, assigned, totalValuation });
      setCategoriesList(enriched);
    } catch (err) {
      setError('Failed to fetch categories.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setIsEditing(false);
    setModalForm({ name: '', description: '' });
    setModalError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (category) => {
    setIsEditing(true);
    setCurrentCategoryName(category.name);
    setModalForm({ name: category.name, description: category.description });
    setModalError('');
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    
    const nameTrimmed = modalForm.name.trim();
    if (!nameTrimmed) {
      setModalError('Category name is required.');
      return;
    }

    try {
      setProcessingAction(true);
      const stored = localStorage.getItem('categories_metadata');
      const localMetadata = stored ? JSON.parse(stored) : {};

      if (isEditing) {
        const oldName = currentCategoryName;
        const newName = nameTrimmed;

        if (oldName !== newName && localMetadata[newName]) {
          setModalError('A category with this name already exists.');
          setProcessingAction(false);
          return;
        }

        const oldMeta = localMetadata[oldName] || {};
        localMetadata[newName] = {
          description: modalForm.description,
          createdAt: oldMeta.createdAt || new Date().toISOString(),
        };
        if (oldName !== newName) {
          delete localMetadata[oldName];
        }
        localStorage.setItem('categories_metadata', JSON.stringify(localMetadata));

        // Renaming cascade to backend products
        if (oldName !== newName) {
          const productsToUpdate = rawProducts.filter(
            (p) => p.category && p.category.trim().toLowerCase() === oldName.toLowerCase()
          );

          if (productsToUpdate.length > 0) {
            setError(`Cascade renaming category on ${productsToUpdate.length} database products...`);
            for (const prod of productsToUpdate) {
              await productService.updateProduct(prod._id, { category: newName });
            }
          }
        }
      } else {
        if (localMetadata[nameTrimmed]) {
          setModalError('Category already exists.');
          setProcessingAction(false);
          return;
        }

        localMetadata[nameTrimmed] = {
          description: modalForm.description || 'Custom modifications department',
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem('categories_metadata', JSON.stringify(localMetadata));
      }

      setIsModalOpen(false);
      loadCategoriesData();
    } catch (err) {
      setModalError('Failed to save category.');
      console.error(err);
    } finally {
      setProcessingAction(false);
    }
  };

  const handleDeleteCategory = async (name) => {
    if (window.confirm(`Are you sure you want to delete category "${name}"? All associated products will be set to Unclassified.`)) {
      try {
        setLoading(true);
        const stored = localStorage.getItem('categories_metadata');
        const localMetadata = stored ? JSON.parse(stored) : {};
        
        delete localMetadata[name];
        localStorage.setItem('categories_metadata', JSON.stringify(localMetadata));

        const productsToUpdate = rawProducts.filter(
          (p) => p.category && p.category.trim().toLowerCase() === name.toLowerCase()
        );

        if (productsToUpdate.length > 0) {
          setError(`Clearing category field for ${productsToUpdate.length} products...`);
          for (const prod of productsToUpdate) {
            await productService.updateProduct(prod._id, { category: '' });
          }
        }

        loadCategoriesData();
      } catch (err) {
        setError('Failed to delete category.');
        console.error(err);
        setLoading(false);
      }
    }
  };

  const getTheme = (name) => {
    const key = Object.keys(CATEGORY_THEMES).find(k => name.toLowerCase().includes(k));
    return CATEGORY_THEMES[key || 'default'];
  };

  const renderCategoryIcon = (name) => {
    const key = Object.keys(CATEGORY_THEMES).find(k => name.toLowerCase().includes(k)) || 'default';
    switch(key) {
      case 'exhaust':
        return (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
          </svg>
        );
      case 'brake':
        return (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="3" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v4m0 12v4m-10-10h4m12 0h4" />
          </svg>
        );
      case 'suspension':
        return (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 4l8 4m-8 4l8 4m-8 4l8 4M4 4h16" />
          </svg>
        );
      case 'lighting':
        return (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        );
      case 'engine':
      case 'performance':
        return (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        );
      case 'body':
        return (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2M7 7h10" />
          </svg>
        );
      case 'gear':
      case 'helmet':
        return (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        );
      default:
        return (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        );
    }
  };

  const filteredCategories = categoriesList.filter((cat) => {
    const q = searchQuery.toLowerCase();
    return cat.name.toLowerCase().includes(q) || cat.description.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-8 select-none font-sans text-slate-100">
      
      {/* Header Greeting */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Modification <span className="text-gradient-primary">Categories</span>
          </h1>
          <p className="text-slate-400 mt-1 text-sm font-medium">
            Classify and analyze structural mod components, inventory limits, and assets.
          </p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="btn-primary flex items-center gap-2 text-sm px-5 py-3 shadow-lg shadow-blue-500/15 font-bold"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          <span>Add Custom Category</span>
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-200 p-4 text-sm flex items-center gap-3">
          <svg className="w-5 h-5 text-blue-400 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Search Console */}
      <div className="card bg-slate-900/40 border-white/[0.04] p-5">
        <div className="relative max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </span>
          <input
            type="text"
            placeholder="Search categories by keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="glass-input pl-10 pr-4 py-3 text-sm"
          />
        </div>
      </div>

      {/* Visual Category Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-48 bg-slate-900/40 border border-white/5 rounded-2xl p-6 space-y-4 animate-pulse">
              <div className="h-6 w-12 bg-slate-800 rounded-lg"></div>
              <div className="h-5 w-32 bg-slate-800 rounded-lg"></div>
              <div className="h-10 w-full bg-slate-800/40 rounded-lg"></div>
            </div>
          ))}
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 card bg-slate-900/40 border-white/5">
          <svg className="w-12 h-12 text-slate-700 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5" />
          </svg>
          <span className="text-sm font-bold text-slate-400">No categories matching parameters</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCategories.map((category, idx) => {
            const theme = getTheme(category.name);
            return (
              <div
                key={idx}
                className={`card bg-slate-900/40 border-white/[0.04] p-6 flex flex-col justify-between hover:-translate-y-1 transition duration-300 relative group overflow-hidden`}
              >
                {/* Visual gradient highlight */}
                <div className={`absolute top-0 left-0 w-2 h-full bg-gradient-to-b ${theme.gradient.split(' ')[0]}`}></div>
                
                <div className="space-y-4">
                  {/* Icon & Title */}
                  <div className="flex justify-between items-start">
                    <span className={`p-3 rounded-xl bg-slate-950/60 border border-white/5 ${theme.gradient.split(' ')[2]}`}>
                      {renderCategoryIcon(category.name)}
                    </span>
                    <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/15 px-2.5 py-0.5 rounded-full">
                      {category.growth} MoM
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-black text-white text-left">{category.name}</h3>
                    <span className="text-[9px] font-bold text-slate-500 tracking-wider uppercase block text-left mt-0.5">{theme.label}</span>
                    <p className="text-xs text-slate-400 mt-3 leading-relaxed text-left line-clamp-2">{category.description}</p>
                  </div>
                </div>

                {/* Info row */}
                <div className="mt-6 pt-4 border-t border-white/[0.04] flex justify-between items-center text-xs font-bold text-slate-400">
                  <div>
                    <span className="text-white text-sm">{category.count}</span> Products
                  </div>
                  <div>
                    Worth <span className="text-blue-400 text-sm font-mono font-extrabold">₹{category.value.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                {/* Hover Quick actions overlay */}
                <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleOpenEditModal(category)}
                    className="p-1.5 rounded-lg bg-slate-900 border border-white/10 hover:border-amber-500/30 text-slate-400 hover:text-amber-400 transition"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDeleteCategory(category.name)}
                    className="p-1.5 rounded-lg bg-slate-900 border border-white/10 hover:border-red-500/30 text-slate-400 hover:text-red-400 transition"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6" />
                    </svg>
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Analytics Console */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* SVG Doughnut Valuation shares */}
        <div className="card bg-slate-900/40 border-white/[0.04] p-6 lg:col-span-1 flex flex-col justify-between min-h-[300px]">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Asset Allocation Share</h3>
            <p className="text-[11px] text-slate-500 font-medium">Financial representation of custom category inventory holdings</p>
          </div>

          <div className="mt-6 flex flex-col items-center gap-6 justify-center">
            {categoriesList.length === 0 ? (
              <span className="text-xs text-slate-500">No chart data</span>
            ) : (
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  {(() => {
                    const totalVal = stats.totalValuation || 1;
                    let accumulatedPercent = 0;
                    const colors = ['#3B82F6', '#8B5CF6', '#F59E0B', '#10B981', '#EF4444'];
                    
                    return categoriesList.slice(0, 5).map((cat, idx) => {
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
                          strokeWidth="12"
                          strokeDasharray={`${strokeDash} ${circumference}`}
                          strokeDashoffset={-strokeOffset}
                          className="hover:stroke-[14] transition-all cursor-pointer"
                        />
                      );
                    });
                  })()}
                </svg>
                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Asset value</span>
                  <span className="text-xs font-black text-white">₹{(stats.totalValuation).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                </div>
              </div>
            )}

            <div className="w-full space-y-2">
              {categoriesList.slice(0, 5).map((cat, idx) => {
                const colors = ['bg-blue-500', 'bg-purple-500', 'bg-amber-500', 'bg-emerald-500', 'bg-red-500'];
                const share = stats.totalValuation > 0 ? ((cat.value / stats.totalValuation) * 100).toFixed(0) : 0;
                return (
                  <div key={idx} className="flex justify-between items-center text-xs font-semibold">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${colors[idx % colors.length]}`}></span>
                      <span className="text-slate-300 truncate max-w-[120px]">{cat.name}</span>
                    </div>
                    <span className="text-slate-400 font-extrabold">{share}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dynamic Category Audit Table */}
        <div className="card bg-slate-900/40 border-white/[0.04] p-6 lg:col-span-2 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Catalog Categories Audit</h3>
            <p className="text-[11px] text-slate-500 font-medium">Comprehensive listing of modification category logs</p>
          </div>

          <div className="mt-6 flex-1 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.04] text-slate-500 text-[10px] font-bold uppercase text-left select-none pb-2">
                  <th className="pb-2">Category Name</th>
                  <th className="pb-2 text-center">Status</th>
                  <th className="pb-2">Created Date</th>
                  <th className="pb-2 text-right">Value Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.02]">
                {categoriesList.slice(0, 5).map((cat, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.01] transition-all">
                    <td className="py-2.5 pr-2 font-bold text-white text-left">{cat.name}</td>
                    <td className="py-2.5 px-2 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold ${
                        cat.status === 'Active' ? 'bg-green-500/10 text-green-400' : 'bg-slate-800 text-slate-500'
                      }`}>
                        {cat.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-slate-400 text-xs font-semibold text-left">{new Date(cat.createdAt).toLocaleDateString()}</td>
                    <td className="py-2.5 pl-2 text-right font-extrabold font-mono text-white">
                      ₹{cat.value.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Modal Dialog for Category Form (Add / Edit) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 overflow-y-auto">
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />

          <div className="relative bg-[#0b0f19] border border-white/[0.08] rounded-3xl w-full max-w-md p-6 overflow-hidden shadow-2xl animate-fadeIn">
            <h3 className="text-lg font-bold text-white mb-2">{isEditing ? 'Edit Category Specifications' : 'Create Custom Category'}</h3>
            <p className="text-xs text-slate-500 mb-6 font-medium">Define parameters to segment custom auto modifications.</p>

            {modalError && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 p-3 text-xs mb-4">
                {modalError}
              </div>
            )}

            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Category Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Performance Exhausts, Shock Absorbers"
                  value={modalForm.name}
                  onChange={(e) => setModalForm({ ...modalForm, name: e.target.value })}
                  className="glass-input px-4 py-3 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Description</label>
                <textarea
                  placeholder="e.g. Bolt-on exhaust upgrades, titanium headers..."
                  value={modalForm.description}
                  onChange={(e) => setModalForm({ ...modalForm, description: e.target.value })}
                  className="glass-input px-4 py-3 text-sm h-24 resize-none"
                />
              </div>

              {isEditing && currentCategoryName !== modalForm.name.trim() && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 p-3 text-[10px] leading-normal font-semibold">
                  Warning: Renaming cascadingly updates associated products in the catalog database.
                </div>
              )}

              <div className="flex gap-3 justify-end pt-4 border-t border-white/[0.04]">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary text-xs px-4 py-2.5">Cancel</button>
                <button type="submit" disabled={processingAction} className="btn-primary text-xs px-6 py-2.5 font-bold shadow-md shadow-blue-500/10">
                  {processingAction ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
