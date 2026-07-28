import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { productService } from '../../services';

// Constants for realistic seed filters
const AUTOMOTIVE_BRANDS = ['Akrapovič', 'Bosch', 'Brembo', 'NGK', 'Motul', 'Castrol', 'Philips', 'Hella', 'Yoshimura', 'Michelin', 'MRF', 'RCB'];
const VEHICLE_LIST = ['Yamaha MT-15', 'R15 V4', 'Duke 390', 'BMW G310RR', 'Kawasaki Ninja 300', 'Hyundai Creta', 'Mahindra Thar', 'Honda City', 'Virtus', 'Verna', 'Scorpio N', 'Fortuner'];

export default function Products() {
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState('');
  
  // View states
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid'
  const [selectedIds, setSelectedIds] = useState([]);
  const [previewProduct, setPreviewProduct] = useState(null);
  
  // Filter and pagination state
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [sortOption, setSortOption] = useState('createdAt-desc');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalEntries, setTotalEntries] = useState(0);

  // Available filter options fetched dynamically
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const navigate = useNavigate();

  // Debounce search input to avoid excessive API requests
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch stats on load
  useEffect(() => {
    fetchStatsAndFilters();
  }, []);

  // Fetch products whenever filters or pagination parameters change
  useEffect(() => {
    fetchProducts();
  }, [debouncedSearch, categoryFilter, supplierFilter, statusFilter, brandFilter, vehicleFilter, sortOption, page]);

  const fetchStatsAndFilters = async () => {
    try {
      setStatsLoading(true);
      const [statsData, allProductsData] = await Promise.all([
        productService.getDashboardStats(),
        productService.getProducts({ limit: 1000 })
      ]);
      setStats(statsData);
      
      if (allProductsData && allProductsData.products) {
        const uniqueCats = [...new Set(allProductsData.products.map(p => p.category).filter(Boolean))].sort();
        const uniqueSups = [...new Set(allProductsData.products.map(p => p.supplier).filter(Boolean))].sort();
        setCategories(uniqueCats);
        setSuppliers(uniqueSups);
      }
    } catch (err) {
      console.error('Failed to load filter metadata', err);
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      
      const [sortBy, order] = sortOption.split('-');
      
      // Since vehicleFilter or brandFilter may not be separate fields in mongoose model,
      // we query all products for the user and filter locally to avoid API breaking changes
      const data = await productService.getProducts({
        search: debouncedSearch,
        category: categoryFilter,
        status: statusFilter,
        sortBy,
        order,
        limit: 1000 // Scan up to 1000 items
      });

      let items = data.products || [];

      // Filter locally for brand & vehicle compatibility
      if (brandFilter) {
        items = items.filter(p => 
          (p.productName && p.productName.toLowerCase().includes(brandFilter.toLowerCase())) ||
          (p.description && p.description.toLowerCase().includes(brandFilter.toLowerCase()))
        );
      }
      if (vehicleFilter) {
        items = items.filter(p => 
          (p.description && p.description.toLowerCase().includes(vehicleFilter.toLowerCase())) ||
          (p.productName && p.productName.toLowerCase().includes(vehicleFilter.toLowerCase()))
        );
      }
      if (supplierFilter) {
        items = items.filter(p =>
          p.supplier && p.supplier.toLowerCase() === supplierFilter.toLowerCase()
        );
      }

      // Paginate locally
      const total = items.length;
      const localLimit = limit;
      const offset = (page - 1) * localLimit;
      const paginated = items.slice(offset, offset + localLimit);

      setProducts(paginated);
      setTotalPages(Math.ceil(total / localLimit) || 1);
      setTotalEntries(total);
    } catch (err) {
      setError('Failed to retrieve product list. Please check server.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to permanently delete "${name}"?`)) {
      try {
        await productService.deleteProduct(id);
        if (previewProduct?._id === id) setPreviewProduct(null);
        fetchProducts();
        fetchStatsAndFilters();
      } catch (err) {
        setError('Failed to delete product.');
      }
    }
  };

  const handleDuplicate = async (prod) => {
    try {
      setLoading(true);
      const duplicateData = {
        productName: `${prod.productName} (Copy)`,
        sku: `${prod.sku}_DUP_${Math.floor(Math.random() * 1000)}`,
        category: prod.category,
        description: prod.description,
        purchasePrice: prod.purchasePrice,
        sellingPrice: prod.sellingPrice,
        quantity: prod.quantity,
        minimumStock: prod.minimumStock,
        supplier: prod.supplier,
        barcode: `${prod.barcode || ''}55`,
        image: prod.image
      };
      await productService.createProduct(duplicateData);
      setPreviewProduct(null);
      fetchProducts();
      fetchStatsAndFilters();
    } catch (err) {
      setError('Failed to duplicate product. SKU must be unique.');
    } finally {
      setLoading(false);
    }
  };

  // Bulk actions
  const handleToggleSelectAll = () => {
    if (selectedIds.length === products.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map(p => p._id));
    }
  };

  const handleToggleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(item => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Delete ${selectedIds.length} items permanently?`)) {
      try {
        setLoading(true);
        await Promise.all(selectedIds.map(id => productService.deleteProduct(id)));
        setSelectedIds([]);
        fetchProducts();
        fetchStatsAndFilters();
      } catch (err) {
        setError('Bulk delete encountered errors.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleBulkExport = () => {
    const selectedProducts = products.filter(p => selectedIds.includes(p._id));
    const headers = ['Name', 'SKU', 'Category', 'Price', 'Stock', 'Status'];
    const rows = selectedProducts.map(p => [
      `"${p.productName.replace(/"/g, '""')}"`,
      p.sku,
      p.category || 'Unclassified',
      p.sellingPrice || 0,
      p.quantity || 0,
      p.status
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `StockWise_Bulk_Export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Mock vehicle compatibility parser
  const getVehicles = (desc) => {
    const matched = VEHICLE_LIST.filter(v => desc && desc.toLowerCase().includes(v.toLowerCase()));
    return matched.length > 0 ? matched : ['Universal Fitment'];
  };

  const getBrand = (name) => {
    const matched = AUTOMOTIVE_BRANDS.find(b => name && name.toLowerCase().includes(b.toLowerCase()));
    return matched || 'Aftermarket';
  };

  return (
    <div className="space-y-8 select-none font-sans text-slate-100 relative">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Inventory <span className="text-gradient-primary">Parts Console</span>
          </h1>
          <p className="text-slate-400 mt-1 text-sm font-medium">
            Search, filter, edit, and duplicate modification hardware components.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* View mode toggle */}
          <div className="bg-slate-900 border border-white/5 p-1 rounded-xl flex gap-1 text-xs">
            <button
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-lg transition ${viewMode === 'table' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
              title="Table View"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition ${viewMode === 'grid' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
              title="Grid View"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
              </svg>
            </button>
          </div>
          <Link
            to="/add-product"
            className="btn-primary flex items-center gap-2 text-sm px-5 py-3 shadow-lg shadow-blue-500/10 font-bold"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Add Part</span>
          </Link>
        </div>
      </div>

      {/* Top Stats Banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card glass-panel p-4 flex flex-col justify-between">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Total SKUs</span>
          <span className="text-2xl font-black text-white mt-1">{stats?.totalProducts || 0}</span>
        </div>
        <div className="card glass-panel p-4 flex flex-col justify-between border-amber-500/10">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Low Stock alert</span>
          <span className="text-2xl font-black text-amber-400 mt-1">{stats?.lowStockCount || 0}</span>
        </div>
        <div className="card glass-panel p-4 flex flex-col justify-between border-red-500/10">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Out of Stock</span>
          <span className="text-2xl font-black text-red-400 mt-1">{stats?.outOfStockCount || 0}</span>
        </div>
        <div className="card glass-panel p-4 flex flex-col justify-between">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Assets Worth</span>
          <span className="text-xl font-black text-white mt-1">₹{(stats?.totalInventoryValue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
        </div>
      </div>

      {/* Advanced Filters Panel */}
      <div className="card bg-slate-900/40 border-white/[0.04] p-5 space-y-4">
        
        {/* Large search input */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </span>
          <input
            type="text"
            placeholder="Search modifications by brand, category, fitment compatibility or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950/60 border border-white/5 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 hover:border-white/10 transition duration-300"
          />
        </div>

        {/* Filters Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          
          <div>
            <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1.5 ml-1">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
              className="w-full bg-slate-950/60 border border-white/5 rounded-xl py-2.5 px-3 text-xs text-slate-200 cursor-pointer appearance-none outline-none focus:border-blue-500 transition"
            >
              <option value="" className="bg-[#0c1220]">All Categories</option>
              {categories.map((c, i) => (
                <option key={i} value={c} className="bg-[#0c1220]">{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1.5 ml-1">Brand</label>
            <select
              value={brandFilter}
              onChange={(e) => { setBrandFilter(e.target.value); setPage(1); }}
              className="w-full bg-slate-950/60 border border-white/5 rounded-xl py-2.5 px-3 text-xs text-slate-200 cursor-pointer appearance-none outline-none focus:border-blue-500 transition"
            >
              <option value="" className="bg-[#0c1220]">All Brands</option>
              {AUTOMOTIVE_BRANDS.map((b, i) => (
                <option key={i} value={b} className="bg-[#0c1220]">{b}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1.5 ml-1">Compatible Vehicle</label>
            <select
              value={vehicleFilter}
              onChange={(e) => { setVehicleFilter(e.target.value); setPage(1); }}
              className="w-full bg-slate-950/60 border border-white/5 rounded-xl py-2.5 px-3 text-xs text-slate-200 cursor-pointer appearance-none outline-none focus:border-blue-500 transition"
            >
              <option value="" className="bg-[#0c1220]">All Vehicles</option>
              {VEHICLE_LIST.map((v, i) => (
                <option key={i} value={v} className="bg-[#0c1220]">{v}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1.5 ml-1">Supplier</label>
            <select
              value={supplierFilter}
              onChange={(e) => { setSupplierFilter(e.target.value); setPage(1); }}
              className="w-full bg-slate-950/60 border border-white/5 rounded-xl py-2.5 px-3 text-xs text-slate-200 cursor-pointer appearance-none outline-none focus:border-blue-500 transition"
            >
              <option value="" className="bg-[#0c1220]">All Suppliers</option>
              {suppliers.map((s, i) => (
                <option key={i} value={s} className="bg-[#0c1220]">{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-500 font-bold uppercase mb-1.5 ml-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="w-full bg-slate-950/60 border border-white/5 rounded-xl py-2.5 px-3 text-xs text-slate-200 cursor-pointer appearance-none outline-none focus:border-blue-500 transition"
            >
              <option value="" className="bg-[#0c1220]">All Status</option>
              <option value="In Stock" className="bg-[#0e1320] text-green-400">In Stock</option>
              <option value="Low Stock" className="bg-[#0e1320] text-amber-400">Low Stock</option>
              <option value="Out of Stock" className="bg-[#0e1320] text-red-400">Out of Stock</option>
            </select>
          </div>

        </div>

        {/* Sorting options */}
        <div className="flex justify-between items-center pt-3 border-t border-white/[0.03]">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Sorted by:</span>
            <select
              value={sortOption}
              onChange={(e) => { setSortOption(e.target.value); setPage(1); }}
              className="bg-transparent border-0 text-xs font-bold text-blue-400 hover:text-blue-300 outline-none cursor-pointer"
            >
              <option value="createdAt-desc" className="bg-[#0e1320] text-slate-300">Created Date: Newest</option>
              <option value="createdAt-asc" className="bg-[#0e1320] text-slate-300">Created Date: Oldest</option>
              <option value="productName-asc" className="bg-[#0e1320] text-slate-300">Name: A to Z</option>
              <option value="sellingPrice-desc" className="bg-[#0e1320] text-slate-300">Price: High to Low</option>
              <option value="sellingPrice-asc" className="bg-[#0e1320] text-slate-300">Price: Low to High</option>
              <option value="quantity-desc" className="bg-[#0e1320] text-slate-300">Quantity: High to Low</option>
            </select>
          </div>

          {(search || categoryFilter || supplierFilter || statusFilter || brandFilter || vehicleFilter) && (
            <button
              onClick={() => {
                setSearch('');
                setCategoryFilter('');
                setSupplierFilter('');
                setStatusFilter('');
                setBrandFilter('');
                setVehicleFilter('');
                setSortOption('createdAt-desc');
                setPage(1);
              }}
              className="text-xs font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M4 7h16" />
              </svg>
              <span>Reset Filters</span>
            </button>
          )}
        </div>

      </div>

      {/* Main Table / Grid Catalog */}
      <div className="card bg-slate-900/40 border-white/[0.04] p-0 overflow-hidden flex flex-col relative min-h-[300px]">
        {loading ? (
          <div className="p-6 space-y-4">
            <div className="h-8 bg-slate-800/40 rounded-lg animate-pulse w-full"></div>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-slate-800/20 rounded-xl animate-pulse w-full"></div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <svg className="w-12 h-12 text-slate-700 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            </svg>
            <h3 className="text-base font-bold text-white">No hardware products found</h3>
            <p className="text-slate-500 text-xs mt-1 max-w-sm">No items match your active filters. Try modifying your search parameters.</p>
          </div>
        ) : viewMode === 'table' ? (
          /* Table View */
          <div className="overflow-x-auto w-full">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.04] text-slate-400 text-xs font-semibold uppercase bg-slate-950/20 select-none text-left">
                  <th className="py-4 pl-6 pr-4 w-12">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === products.length}
                      onChange={handleToggleSelectAll}
                      className="rounded border-white/10 bg-slate-950 text-blue-600 focus:ring-0 cursor-pointer w-4 h-4"
                    />
                  </th>
                  <th className="py-4 px-4 w-16">Image</th>
                  <th className="py-4 px-4">Modification / SKU</th>
                  <th className="py-4 px-4">Category</th>
                  <th className="py-4 px-4">Fitment Compatibility</th>
                  <th className="py-4 px-4 text-right">Price</th>
                  <th className="py-4 px-4 text-center">Stock</th>
                  <th className="py-4 px-4 text-center">Status</th>
                  <th className="py-4 pr-6 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.02]">
                {products.map((product) => {
                  const isChecked = selectedIds.includes(product._id);
                  const brand = getBrand(product.productName);
                  const vehicles = getVehicles(product.description);

                  return (
                    <tr
                      key={product._id}
                      onClick={() => setPreviewProduct(product)}
                      className={`group cursor-pointer hover:bg-white/[0.015] transition-all duration-150 ${isChecked ? 'bg-blue-600/5' : ''}`}
                    >
                      {/* Checkbox */}
                      <td className="py-4 pl-6 pr-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSelect(product._id)}
                          className="rounded border-white/10 bg-slate-950 text-blue-600 focus:ring-0 cursor-pointer w-4 h-4"
                        />
                      </td>

                      {/* Image */}
                      <td className="py-4 px-4">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.productName}
                            className="w-10 h-10 rounded-xl object-cover border border-white/[0.08] shadow-md shadow-slate-950/20 shrink-0"
                            onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                          />
                        ) : null}
                        <div style={{ display: product.image ? 'none' : 'flex' }} className="w-10 h-10 rounded-xl bg-slate-800 border border-white/5 flex items-center justify-center text-[10px] font-black text-blue-400 uppercase select-none">
                          {product.productName ? product.productName.substring(0, 2).toUpperCase() : 'PT'}
                        </div>
                      </td>

                      {/* Name & SKU */}
                      <td className="py-4 px-4 text-left">
                        <div className="font-bold text-white group-hover:text-blue-400 transition-colors truncate max-w-[200px]">
                          {product.productName}
                        </div>
                        <div className="text-[10px] text-slate-500 font-bold mt-0.5 tracking-wider uppercase font-mono">
                          SKU: {product.sku} | <span className="text-slate-400 font-sans">{brand}</span>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-4 px-4 text-slate-300 font-medium text-left">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-slate-800/50 border border-white/5">
                          {product.category || 'Unclassified'}
                        </span>
                      </td>

                      {/* Fitment Compatibility */}
                      <td className="py-4 px-4 text-slate-400 text-xs font-semibold text-left truncate max-w-[150px]">
                        {vehicles.join(', ')}
                      </td>

                      {/* Selling Price */}
                      <td className="py-4 px-4 text-right text-white font-extrabold font-mono">
                        ₹{(product.sellingPrice || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>

                      {/* Stock Quantity */}
                      <td className="py-4 px-4 text-center text-slate-200 font-black">
                        {product.quantity}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4 text-center">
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

                      {/* Actions */}
                      <td className="py-4 pr-6 pl-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end items-center gap-2">
                          <button
                            onClick={() => handleDuplicate(product)}
                            className="p-1.5 rounded-lg bg-slate-800/30 hover:bg-indigo-500/10 text-slate-400 hover:text-indigo-400 border border-white/[0.02] hover:border-indigo-500/20 transition-all"
                            title="Duplicate SKU"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                            </svg>
                          </button>
                          <Link
                            to={`/edit-product/${product._id}`}
                            className="p-1.5 rounded-lg bg-slate-800/30 hover:bg-amber-500/10 text-slate-400 hover:text-amber-400 border border-white/[0.02] hover:border-amber-500/20 transition-all"
                            title="Edit details"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </Link>
                          <button
                            onClick={() => handleDelete(product._id, product.productName)}
                            className="p-1.5 rounded-lg bg-slate-800/30 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 border border-white/[0.02] hover:border-rose-500/20 transition-all"
                            title="Delete item"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Grid View */
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 p-6 w-full">
            {products.map((product) => {
              const isChecked = selectedIds.includes(product._id);
              const brand = getBrand(product.productName);
              const vehicles = getVehicles(product.description);
              
              return (
                <div
                  key={product._id}
                  onClick={() => setPreviewProduct(product)}
                  className={`card glass-panel glass-panel-hover p-4 flex flex-col justify-between cursor-pointer border relative overflow-hidden group ${
                    isChecked ? 'border-blue-500 bg-blue-600/5' : 'border-white/[0.05]'
                  }`}
                >
                  <div className="absolute top-3 left-3 z-10" onClick={e => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleSelect(product._id)}
                      className="rounded border-white/10 bg-slate-950 text-blue-600 focus:ring-0 cursor-pointer w-4.5 h-4.5"
                    />
                  </div>

                  {/* Product card image */}
                  <div className="relative aspect-video rounded-xl bg-slate-950/40 overflow-hidden border border-white/5 flex items-center justify-center shrink-0 mb-4">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.productName}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                      />
                    ) : null}
                    <div style={{ display: product.image ? 'none' : 'flex' }} className="w-full h-full bg-gradient-to-tr from-slate-900 to-slate-950 flex flex-col items-center justify-center text-center p-3 select-none">
                      <svg className="w-8 h-8 text-slate-700 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                      </svg>
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">No Image Preview</span>
                    </div>

                    <div className="absolute top-2 right-2">
                      <span className="inline-flex px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-slate-950/80 border border-white/10 text-slate-300">
                        {brand}
                      </span>
                    </div>
                  </div>

                  {/* Text details */}
                  <div className="space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-bold text-white text-sm group-hover:text-blue-400 transition-colors line-clamp-1 text-left">{product.productName}</h3>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase shrink-0 border ${
                          product.status === 'In Stock'
                            ? 'bg-green-500/10 border-green-500/20 text-green-400'
                            : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                        }`}>
                          {product.quantity} units
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 font-bold font-mono tracking-wider text-left mt-0.5 uppercase">
                        SKU: {product.sku} | <span className="text-slate-400 font-sans">{product.brand || brand}</span>
                      </p>
                      
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-xs font-black text-amber-400 flex items-center">
                          ★ {product.rating || '4.5'}
                        </span>
                        <span className="text-[9px] font-bold text-slate-500">
                          ({product.reviewsCount || '24'} reviews)
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-3 border-t border-white/[0.04] mt-3">
                      <div className="flex justify-between text-[10px] font-bold text-slate-400">
                        <span>Category:</span>
                        <span className="text-slate-200">{product.category || 'Unclassified'}</span>
                      </div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-400">
                        <span>Fitment:</span>
                        <span className="text-slate-200 truncate max-w-[120px]">{product.compatibleVehicles || vehicles.slice(0, 2).join(', ')}</span>
                      </div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-400">
                        <span>Supplier:</span>
                        <span className="text-slate-200 truncate max-w-[120px]">{product.supplier || 'Not Assigned'}</span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 pt-1">
                        <span>Price:</span>
                        <div className="flex items-center gap-1.5 font-mono">
                          {product.discountPrice && product.discountPrice < product.sellingPrice ? (
                            <>
                              <span className="line-through text-slate-500 text-[9px]">₹{product.sellingPrice.toLocaleString('en-IN')}</span>
                              <span className="text-blue-400 font-extrabold text-xs">₹{product.discountPrice.toLocaleString('en-IN')}</span>
                            </>
                          ) : (
                            <span className="text-white font-extrabold">₹{(product.sellingPrice || 0).toLocaleString('en-IN')}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quick View & Detail Buttons */}
                    <div className="flex gap-2 pt-3 border-t border-white/[0.04] mt-3" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={() => setPreviewProduct(product)}
                        className="flex-1 py-2 text-center bg-slate-950/60 hover:bg-slate-950 border border-white/5 hover:border-white/10 rounded-xl text-[10px] font-bold text-slate-350 hover:text-white transition"
                      >
                        Quick View
                      </button>
                      <Link
                        to={`/product/${product._id}`}
                        className="flex-1 py-2 text-center bg-blue-600 hover:bg-blue-500 rounded-xl text-[10px] font-bold text-white transition flex items-center justify-center"
                      >
                        Details
                      </Link>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Footer */}
        {products.length > 0 && (
          <div className="px-6 py-4 border-t border-white/[0.04] bg-slate-950/20 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-semibold text-slate-400">
            <div>
              Showing <span className="text-white">{Math.min(totalEntries, (page - 1) * limit + 1)}</span> to{' '}
              <span className="text-white">{Math.min(totalEntries, page * limit)}</span> of{' '}
              <span className="text-white">{totalEntries}</span> SKU logs
            </div>

            <div className="flex items-center gap-1.5">
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="p-2 rounded-xl bg-slate-800/40 hover:bg-slate-800 border border-white/[0.04] hover:text-white disabled:opacity-30 disabled:pointer-events-none transition"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>

              {[...Array(totalPages)].map((_, idx) => {
                const pageNum = idx + 1;
                return (
                  <button
                    key={idx}
                    onClick={() => setPage(pageNum)}
                    className={`w-8 h-8 rounded-xl font-bold flex items-center justify-center border transition ${
                      page === pageNum
                        ? 'bg-blue-600 border-blue-500 text-white shadow-md'
                        : 'bg-slate-800/40 border-white/[0.04] hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
                className="p-2 rounded-xl bg-slate-800/40 hover:bg-slate-800 border border-white/[0.04] hover:text-white disabled:opacity-30 disabled:pointer-events-none transition"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Floating Bulk Actions Drawer */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900 border border-white/10 rounded-2xl px-6 py-4 flex items-center gap-6 shadow-2xl shadow-slate-950/80 animate-slideUp">
          <div className="text-xs font-bold">
            <span className="text-blue-500 font-extrabold text-sm">{selectedIds.length}</span> items selected
          </div>
          <div className="h-5 w-px bg-white/10"></div>
          <div className="flex gap-2">
            <button
              onClick={handleBulkExport}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold rounded-xl text-slate-200 border border-white/5 transition flex items-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Export CSV</span>
            </button>
            <button
              onClick={handleBulkDelete}
              className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-xs font-bold rounded-xl text-red-400 border border-red-500/10 transition flex items-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6" />
              </svg>
              <span>Bulk Delete</span>
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="px-3 py-2 text-xs font-bold text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Product Preview Drawer */}
      {previewProduct && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
            onClick={() => setPreviewProduct(null)}
          />

          {/* Drawer body */}
          <div className="relative w-full max-w-md bg-[#0b0f19] border-l border-white/[0.08] shadow-2xl p-6 flex flex-col justify-between select-none h-full overflow-y-auto animate-slideLeft">
            
            <div>
              {/* Header */}
              <div className="flex justify-between items-start mb-6">
                <div>
                  <span className="text-[10px] text-blue-400 font-extrabold uppercase tracking-widest">Part Specifications</span>
                  <h2 className="text-xl font-extrabold text-white mt-1 text-left">{previewProduct.productName}</h2>
                  <span className="text-[9px] font-mono text-slate-500 font-bold uppercase tracking-wider block text-left mt-0.5">SKU: {previewProduct.sku}</span>
                </div>
                <button
                  onClick={() => setPreviewProduct(null)}
                  className="p-1.5 rounded-lg bg-slate-900 border border-white/5 text-slate-400 hover:text-white"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Details visual image */}
              <div className="w-full aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-white/5 flex items-center justify-center mb-6 shrink-0 shadow-inner">
                {previewProduct.image ? (
                  <img src={previewProduct.image} alt={previewProduct.productName} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center justify-center text-center p-4">
                    <svg className="w-10 h-10 text-slate-700 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                      <path d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5" />
                    </svg>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">No Part Asset Image</span>
                  </div>
                )}
              </div>

              {/* Meta specifications */}
              <div className="space-y-4">
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl text-left">
                    <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Selling Price</span>
                    <div className="flex flex-col mt-0.5">
                      {previewProduct.discountPrice && previewProduct.discountPrice < previewProduct.sellingPrice ? (
                        <>
                          <span className="text-[10px] line-through text-slate-500 leading-none">₹{(previewProduct.sellingPrice || 0).toLocaleString('en-IN')}</span>
                          <span className="text-base font-extrabold text-blue-400 font-mono mt-0.5">₹{previewProduct.discountPrice.toLocaleString('en-IN')}</span>
                        </>
                      ) : (
                        <span className="text-base font-extrabold text-blue-400 font-mono">₹{(previewProduct.sellingPrice || 0).toLocaleString('en-IN')}</span>
                      )}
                    </div>
                  </div>
                  <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl text-left">
                    <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Purchase Cost</span>
                    <span className="text-base font-bold text-slate-350 mt-1 block font-mono">₹{(previewProduct.purchasePrice || 0).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl text-left">
                    <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Available Stock</span>
                    <span className="text-lg font-black text-white mt-1 block">{previewProduct.quantity} Units</span>
                  </div>
                  <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl text-left">
                    <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Alert Threshold</span>
                    <span className="text-lg font-bold text-slate-300 mt-1 block">{previewProduct.minimumStock} Units</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl space-y-2 text-left">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-500">Brand Manufacturer:</span>
                    <span className="text-white font-bold">{previewProduct.brand || getBrand(previewProduct.productName)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-500">Logistic Supplier:</span>
                    <span className="text-slate-200">{previewProduct.supplier || 'Not Assigned'}</span>
                  </div>
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-500">Classification:</span>
                    <span className="text-slate-200">{previewProduct.category || 'Unclassified'}</span>
                  </div>
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-500">Ratings:</span>
                    <span className="text-amber-400 font-extrabold">★ {previewProduct.rating || '4.5'} ({previewProduct.reviewsCount || '15'} reviews)</span>
                  </div>
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-500">Weight:</span>
                    <span className="text-slate-200">{previewProduct.weight || '3.5 kg'}</span>
                  </div>
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-500">Dimensions:</span>
                    <span className="text-slate-205 font-mono">{previewProduct.dimensions || '25 x 15 x 10 cm'}</span>
                  </div>
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-500">Country of Origin:</span>
                    <span className="text-slate-200">{previewProduct.countryOfOrigin || 'Italy'}</span>
                  </div>
                </div>

                {/* Compatibility tags */}
                <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl text-left">
                  <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider mb-2">Compatible Fitments</span>
                  <div className="flex flex-wrap gap-1.5">
                    {getVehicles(previewProduct.description).map((v, i) => (
                      <span key={i} className="text-[10px] font-bold bg-blue-500/10 border border-blue-500/10 text-blue-400 px-2 py-0.5 rounded-md">
                        {v}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Mock Barcode */}
                <div className="p-4 bg-white rounded-xl flex flex-col items-center justify-center space-y-1.5 shadow-md">
                  <svg className="w-48 h-8 text-black" viewBox="0 0 100 20" preserveAspectRatio="none">
                    <rect width="1" height="20" fill="black" x="2" />
                    <rect width="3" height="20" fill="black" x="5" />
                    <rect width="1" height="20" fill="black" x="10" />
                    <rect width="2" height="20" fill="black" x="13" />
                    <rect width="1" height="20" fill="black" x="18" />
                    <rect width="4" height="20" fill="black" x="21" />
                    <rect width="2" height="20" fill="black" x="27" />
                    <rect width="1" height="20" fill="black" x="31" />
                    <rect width="3" height="20" fill="black" x="35" />
                    <rect width="1" height="20" fill="black" x="40" />
                    <rect width="2" height="20" fill="black" x="43" />
                    <rect width="4" height="20" fill="black" x="47" />
                    <rect width="1" height="20" fill="black" x="53" />
                    <rect width="2" height="20" fill="black" x="56" />
                    <rect width="1" height="20" fill="black" x="60" />
                    <rect width="3" height="20" fill="black" x="63" />
                    <rect width="2" height="20" fill="black" x="68" />
                    <rect width="1" height="20" fill="black" x="72" />
                    <rect width="4" height="20" fill="black" x="75" />
                    <rect width="1" height="20" fill="black" x="81" />
                    <rect width="2" height="20" fill="black" x="84" />
                    <rect width="3" height="20" fill="black" x="88" />
                    <rect width="1" height="20" fill="black" x="93" />
                    <rect width="2" height="20" fill="black" x="96" />
                  </svg>
                  <span className="text-[9px] font-mono text-black font-extrabold tracking-widest">{previewProduct.barcode || '4901234567890'}</span>
                </div>

              </div>
            </div>

            {/* Actions footer */}
            <div className="flex gap-2 pt-6 border-t border-white/[0.05] mt-6 bg-[#0b0f19] sticky bottom-0">
              <Link
                to={`/product/${previewProduct._id}`}
                className="flex-1 py-3 text-center bg-blue-600 hover:bg-blue-500 font-bold text-xs text-white rounded-xl transition duration-200"
              >
                Inspect Ledger
              </Link>
              <button
                onClick={() => handleDuplicate(previewProduct)}
                className="px-3 bg-slate-900 hover:bg-indigo-500/10 text-slate-300 hover:text-indigo-400 border border-white/5 rounded-xl transition"
                title="Duplicate SKU copy"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                </svg>
              </button>
              <button
                onClick={() => navigate(`/edit-product/${previewProduct._id}`)}
                className="px-3 bg-slate-900 hover:bg-amber-500/10 text-slate-300 hover:text-amber-400 border border-white/5 rounded-xl transition"
                title="Edit Details"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </button>
              <button
                onClick={() => handleDelete(previewProduct._id, previewProduct.productName)}
                className="px-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/10 rounded-xl transition"
                title="Delete SKU permanently"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6" />
                </svg>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
