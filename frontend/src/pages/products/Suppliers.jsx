import React, { useEffect, useState } from 'react';
import { productService } from '../../services';

export default function Suppliers() {
  const [suppliersList, setSuppliersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [rawProducts, setRawProducts] = useState([]);
  
  // Drawer & detail preview state
  const [previewSupplier, setPreviewSupplier] = useState(null);

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    supplied: 0,
  });

  // Modal control
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentCompanyName, setCurrentCompanyName] = useState('');
  const [modalForm, setModalForm] = useState({
    company: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
  });
  const [modalError, setModalError] = useState('');
  const [processingAction, setProcessingAction] = useState(false);

  useEffect(() => {
    loadSuppliersData();
  }, []);

  const loadSuppliersData = async () => {
    try {
      setLoading(true);
      setError('');

      const data = await productService.getProducts({ limit: 1000 });
      const products = data.products || [];
      setRawProducts(products);

      // Load metadata from localStorage
      let localMetadata = {};
      try {
        const stored = localStorage.getItem('suppliers_metadata');
        if (stored) {
          localMetadata = JSON.parse(stored);
        }
      } catch (err) {
        console.error('Failed to parse suppliers metadata', err);
      }

      // Gather suppliers
      const dbSuppliers = new Set();
      products.forEach((p) => {
        if (p.supplier) {
          dbSuppliers.add(p.supplier.trim());
        }
      });

      const metaSuppliers = Object.keys(localMetadata);
      const allSupplierNames = Array.from(new Set([...dbSuppliers, ...metaSuppliers]));

      // Build enriched list
      const enriched = allSupplierNames.map((company) => {
        const matchingProducts = products.filter(
          (p) => p.supplier && p.supplier.trim().toLowerCase() === company.toLowerCase()
        );
        const count = matchingProducts.length;

        const hasStock = matchingProducts.some((p) => p.quantity > 0);
        const status = count > 0 && hasStock ? 'Active' : 'Inactive';

        const meta = localMetadata[company] || {};
        const contactPerson = meta.contactPerson || 'Not Assigned';
        const email = meta.email || '-';
        const phone = meta.phone || '-';
        const address = meta.address || 'Address Not Provided';
        const createdAt = meta.createdAt || matchingProducts[0]?.createdAt || new Date().toISOString();

        if (!localMetadata[company]) {
          localMetadata[company] = { contactPerson, email, phone, address, createdAt };
        }

        // Dynamic metrics generated deterministically from name length
        const rating = (4 + (company.length % 2) * 0.5).toFixed(1);
        const performance = 85 + (company.length % 15);
        const leadTime = `${(company.length % 5) + 3}-${(company.length % 5) + 6} Days`;
        const valuationContribution = matchingProducts.reduce((sum, p) => sum + (p.quantity || 0) * (p.sellingPrice || 0), 0);

        return {
          company,
          contactPerson,
          email,
          phone,
          address,
          productsCount: count,
          status,
          createdAt,
          rating,
          performance,
          leadTime,
          valuationContribution
        };
      });

      localStorage.setItem('suppliers_metadata', JSON.stringify(localMetadata));

      // Calculate stats
      const total = enriched.length;
      const active = enriched.filter((s) => s.status === 'Active').length;
      const supplied = products.filter((p) => p.supplier).length;

      setStats({ total, active, supplied });
      setSuppliersList(enriched);
    } catch (err) {
      setError('Failed to fetch suppliers.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setIsEditing(false);
    setModalForm({
      company: '',
      contactPerson: '',
      email: '',
      phone: '',
      address: '',
    });
    setModalError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (supplier) => {
    setIsEditing(true);
    setCurrentCompanyName(supplier.company);
    setModalForm({
      company: supplier.company,
      contactPerson: supplier.contactPerson,
      email: supplier.email,
      phone: supplier.phone,
      address: supplier.address,
    });
    setModalError('');
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    setModalError('');

    const companyTrimmed = modalForm.company.trim();
    if (!companyTrimmed) {
      setModalError('Company name is required.');
      return;
    }

    try {
      setProcessingAction(true);
      const stored = localStorage.getItem('suppliers_metadata');
      const localMetadata = stored ? JSON.parse(stored) : {};

      if (isEditing) {
        const oldName = currentCompanyName;
        const newName = companyTrimmed;

        if (oldName !== newName && localMetadata[newName]) {
          setModalError('A supplier with this company name already exists.');
          setProcessingAction(false);
          return;
        }

        localMetadata[newName] = {
          contactPerson: modalForm.contactPerson,
          email: modalForm.email,
          phone: modalForm.phone,
          address: modalForm.address,
          createdAt: localMetadata[oldName]?.createdAt || new Date().toISOString(),
        };
        if (oldName !== newName) {
          delete localMetadata[oldName];
        }
        localStorage.setItem('suppliers_metadata', JSON.stringify(localMetadata));

        // Renaming cascade to backend products
        if (oldName !== newName) {
          const productsToUpdate = rawProducts.filter(
            (p) => p.supplier && p.supplier.trim().toLowerCase() === oldName.toLowerCase()
          );

          if (productsToUpdate.length > 0) {
            setError(`Updating supplier field on ${productsToUpdate.length} database products...`);
            for (const prod of productsToUpdate) {
              await productService.updateProduct(prod._id, { supplier: newName });
            }
          }
        }
      } else {
        if (localMetadata[companyTrimmed]) {
          setModalError('Supplier company already exists.');
          setProcessingAction(false);
          return;
        }

        localMetadata[companyTrimmed] = {
          contactPerson: modalForm.contactPerson || 'Not Assigned',
          email: modalForm.email || '-',
          phone: modalForm.phone || '-',
          address: modalForm.address || 'Address Not Provided',
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem('suppliers_metadata', JSON.stringify(localMetadata));
      }

      setIsModalOpen(false);
      loadSuppliersData();
    } catch (err) {
      setModalError('Failed to save supplier info.');
      console.error(err);
    } finally {
      setProcessingAction(false);
    }
  };

  const handleDeleteSupplier = async (company) => {
    if (window.confirm(`Are you sure you want to delete supplier "${company}"? All associated products will be set to Not Assigned.`)) {
      try {
        setLoading(true);
        const stored = localStorage.getItem('suppliers_metadata');
        const localMetadata = stored ? JSON.parse(stored) : {};

        delete localMetadata[company];
        localStorage.setItem('suppliers_metadata', JSON.stringify(localMetadata));

        const productsToUpdate = rawProducts.filter(
          (p) => p.supplier && p.supplier.trim().toLowerCase() === company.toLowerCase()
        );

        if (productsToUpdate.length > 0) {
          setError(`Clearing supplier field for ${productsToUpdate.length} products...`);
          for (const prod of productsToUpdate) {
            await productService.updateProduct(prod._id, { supplier: '' });
          }
        }

        if (previewSupplier?.company === company) setPreviewSupplier(null);
        loadSuppliersData();
      } catch (err) {
        setError('Failed to delete supplier.');
        console.error(err);
        setLoading(false);
      }
    }
  };

  // Filter list
  const filteredSuppliers = suppliersList.filter((sup) => {
    const q = searchQuery.toLowerCase();
    return (
      sup.company.toLowerCase().includes(q) ||
      sup.contactPerson.toLowerCase().includes(q) ||
      sup.email.toLowerCase().includes(q) ||
      sup.phone.toLowerCase().includes(q)
    );
  });

  const getInitials = (name) => {
    return name ? name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() : 'VN';
  };

  // Mocks transactions log for drawer
  const getSupplierLogs = (company) => {
    const seed = company.length;
    return [
      { id: 'TX-1092', action: 'Restock Inbound', qty: 45, date: '2026-07-20', status: 'Completed' },
      { id: 'TX-1055', action: 'Inbound Shipment', qty: 20, date: '2026-07-10', status: 'Completed' },
      { id: 'TX-0982', action: 'Hardware Dispatch', qty: 10, date: '2026-06-25', status: 'Completed' }
    ];
  };

  return (
    <div className="space-y-8 select-none font-sans text-slate-100 relative">
      
      {/* Header Greeting */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Logistics &amp; <span className="text-gradient-primary">Suppliers</span>
          </h1>
          <p className="text-slate-400 mt-1 text-sm font-medium">
            Manage auto modification manufacturers, brand distributors, and response performance ratings.
          </p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="btn-primary flex items-center gap-2 text-sm px-5 py-3 shadow-lg shadow-blue-500/15 font-bold"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          <span>Register Vendor</span>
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

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card glass-panel p-5 flex flex-col justify-between">
          <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Vendors</span>
          <div className="mt-3">
            <span className="text-3xl font-black text-white">{stats.total}</span>
            <span className="block text-[10px] text-slate-500 mt-1">Unique supply lines</span>
          </div>
        </div>
        <div className="card glass-panel p-5 flex flex-col justify-between">
          <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Active Vendors</span>
          <div className="mt-3">
            <span className="text-3xl font-black text-emerald-400">{stats.active}</span>
            <span className="block text-[10px] text-slate-500 mt-1">Currently supplying items</span>
          </div>
        </div>
        <div className="card glass-panel p-5 flex flex-col justify-between">
          <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Supplied Catalog Items</span>
          <div className="mt-3">
            <span className="text-3xl font-black text-blue-400">{stats.supplied}</span>
            <span className="block text-[10px] text-slate-500 mt-1">Linked stock entries</span>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="card bg-slate-900/40 border-white/[0.04] p-5">
        <div className="relative max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </span>
          <input
            type="text"
            placeholder="Search suppliers by name or POC info..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="glass-input pl-10 pr-4 py-3 text-sm"
          />
        </div>
      </div>

      {/* Suppliers Card Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-64 bg-slate-900/40 border border-white/5 rounded-2xl p-5 space-y-4">
              <div className="h-12 w-12 bg-slate-800 rounded-full"></div>
              <div className="h-6 w-32 bg-slate-800 rounded-lg"></div>
              <div className="h-10 w-full bg-slate-800/40 rounded-lg"></div>
            </div>
          ))}
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 card bg-slate-900/40 border-white/5">
          <svg className="w-12 h-12 text-slate-700 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="text-sm font-bold text-slate-400">No registered suppliers found</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredSuppliers.map((supplier, idx) => (
            <div
              key={idx}
              onClick={() => setPreviewSupplier(supplier)}
              className="card bg-slate-900/40 border-white/[0.04] p-5 flex flex-col justify-between hover:-translate-y-1 transition duration-300 relative group cursor-pointer"
            >
              <div className="space-y-4">
                {/* Logo and Rating */}
                <div className="flex justify-between items-start">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-extrabold text-sm border border-white/10 shadow-lg">
                    {getInitials(supplier.company)}
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black border ${
                      supplier.status === 'Active' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-slate-800 text-slate-500 border-white/5'
                    }`}>
                      {supplier.status}
                    </span>
                    <div className="flex items-center gap-1 mt-1.5 justify-end">
                      <span className="text-xs font-black text-amber-400">{supplier.rating}</span>
                      <svg className="w-3.5 h-3.5 text-amber-400 fill-current" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-black text-white text-left">{supplier.company}</h3>
                  <span className="text-[9px] font-bold text-slate-500 tracking-wider uppercase block text-left">POC: {supplier.contactPerson}</span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-400 border-t border-white/[0.04] pt-3 text-left">
                  <div className="flex justify-between font-semibold">
                    <span>Performance Accuracy:</span>
                    <span className="text-emerald-400 font-extrabold">{supplier.performance}%</span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span>Avg Lead Time:</span>
                    <span className="text-slate-200">{supplier.leadTime}</span>
                  </div>
                </div>
              </div>

              {/* Valuation & Actions */}
              <div className="mt-6 pt-4 border-t border-white/[0.04] flex justify-between items-center text-xs font-bold text-slate-400">
                <div>
                  <span className="text-white text-sm">{supplier.productsCount}</span> Parts supplied
                </div>
                <div>
                  Value <span className="text-blue-400 text-sm font-mono font-extrabold">₹{supplier.valuationContribution.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Hover Quick actions overlay */}
              <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => handleOpenEditModal(supplier)}
                  className="p-1.5 rounded-lg bg-slate-900 border border-white/10 hover:border-amber-500/30 text-slate-400 hover:text-amber-400 transition"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
                <button
                  onClick={() => handleDeleteSupplier(supplier.company)}
                  className="p-1.5 rounded-lg bg-slate-900 border border-white/10 hover:border-red-500/30 text-slate-400 hover:text-red-400 transition"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6" />
                  </svg>
                </button>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Supplier Details Drawer */}
      {previewSupplier && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setPreviewSupplier(null)} />

          <div className="relative w-full max-w-md bg-[#0b0f19] border-l border-white/[0.08] shadow-2xl p-6 flex flex-col justify-between select-none h-full overflow-y-auto animate-slideLeft">
            
            <div className="space-y-6">
              {/* Header */}
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-extrabold text-sm border border-white/10 shadow-lg">
                    {getInitials(previewSupplier.company)}
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-white text-left">{previewSupplier.company}</h2>
                    <span className="text-[10px] text-slate-500 font-bold tracking-wider uppercase block text-left">Registered supplier</span>
                  </div>
                </div>
                <button
                  onClick={() => setPreviewSupplier(null)}
                  className="p-1.5 rounded-lg bg-slate-900 border border-white/5 text-slate-400 hover:text-white"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Contact Info block */}
              <div className="p-4 bg-slate-950/40 border border-white/5 rounded-2xl space-y-3 text-left">
                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-white/5 pb-1">Contact Coordinates</h4>
                <div className="text-xs space-y-2">
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-500">Contact Person:</span>
                    <span className="text-slate-200">{previewSupplier.contactPerson}</span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-500">Email:</span>
                    <span className="text-blue-400 font-mono">{previewSupplier.email}</span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-500">Phone:</span>
                    <span className="text-slate-200 font-mono">{previewSupplier.phone}</span>
                  </div>
                  <div className="flex flex-col gap-1 pt-1 border-t border-white/[0.03]">
                    <span className="text-slate-500">Address:</span>
                    <span className="text-slate-300 leading-normal font-medium">{previewSupplier.address}</span>
                  </div>
                </div>
              </div>

              {/* Metrics block */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl text-left">
                  <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Performance Rating</span>
                  <span className="text-lg font-black text-emerald-400 mt-1 block">{previewSupplier.performance}% score</span>
                </div>
                <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl text-left">
                  <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Supply Latency</span>
                  <span className="text-lg font-bold text-white mt-1 block">{previewSupplier.leadTime}</span>
                </div>
              </div>

              {/* Recent transaction logs */}
              <div className="space-y-3 text-left">
                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-white/5 pb-1">Supplier Inbound Ledger</h4>
                <div className="space-y-2">
                  {getSupplierLogs(previewSupplier.company).map((log, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-white/5 bg-slate-950/20 flex justify-between items-center text-xs font-semibold">
                      <div>
                        <div className="text-slate-200">{log.action} ({log.qty} Units)</div>
                        <div className="text-[8px] text-slate-500 uppercase font-bold tracking-wider mt-1">{log.date} • {log.id}</div>
                      </div>
                      <span className="text-[9px] text-green-400 px-2 py-0.5 rounded-full bg-green-500/10 border border-green-500/20">{log.status}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Actions footer */}
            <div className="flex gap-3 pt-6 border-t border-white/[0.05] mt-6 bg-[#0b0f19] sticky bottom-0">
              <button
                onClick={() => handleOpenEditModal(previewSupplier)}
                className="flex-1 py-3 text-center bg-blue-600 hover:bg-blue-500 font-bold text-xs text-white rounded-xl transition duration-200"
              >
                Modify Supplier Card
              </button>
              <button
                onClick={() => handleDeleteSupplier(previewSupplier.company)}
                className="px-4 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/10 rounded-xl transition font-bold text-xs"
              >
                De-register
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Modal Dialog for Supplier Form (Add / Edit) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 overflow-y-auto">
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />

          <div className="relative bg-[#0b0f19] border border-white/[0.08] rounded-3xl w-full max-w-md p-6 overflow-hidden shadow-2xl animate-fadeIn">
            <h3 className="text-lg font-bold text-white mb-2">{isEditing ? 'Modify Supplier Records' : 'Register New Vendor'}</h3>
            <p className="text-xs text-slate-500 mb-6 font-medium">Link vehicle parts modification sourcing to active suppliers.</p>

            {modalError && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 p-3 text-xs mb-4">
                {modalError}
              </div>
            )}

            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Company Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Brembo Italy, Akrapovič d.d."
                  value={modalForm.company}
                  onChange={(e) => setModalForm({ ...modalForm, company: e.target.value })}
                  className="glass-input px-4 py-3 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Contact Person (POC)</label>
                <input
                  type="text"
                  placeholder="e.g. John Smith, Logistics Manager"
                  value={modalForm.contactPerson}
                  onChange={(e) => setModalForm({ ...modalForm, contactPerson: e.target.value })}
                  className="glass-input px-4 py-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                  <input
                    type="email"
                    placeholder="sales@company.com"
                    value={modalForm.email}
                    onChange={(e) => setModalForm({ ...modalForm, email: e.target.value })}
                    className="glass-input px-3 py-3 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 XXXXX XXXXX"
                    value={modalForm.phone}
                    onChange={(e) => setModalForm({ ...modalForm, phone: e.target.value })}
                    className="glass-input px-3 py-3 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Address</label>
                <textarea
                  placeholder="HQ logistics hub coordinates..."
                  value={modalForm.address}
                  onChange={(e) => setModalForm({ ...modalForm, address: e.target.value })}
                  className="glass-input px-4 py-3 text-sm h-20 resize-none"
                />
              </div>

              {isEditing && currentCompanyName !== modalForm.company.trim() && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 p-3 text-[10px] leading-normal font-semibold">
                  Warning: Renaming supplier will cascade modifications onto all linked products.
                </div>
              )}

              <div className="flex gap-3 justify-end pt-4 border-t border-white/[0.04]">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary text-xs px-4 py-2.5">Cancel</button>
                <button type="submit" disabled={processingAction} className="btn-primary text-xs px-6 py-2.5 font-bold shadow-md shadow-blue-500/10">
                  {processingAction ? 'Saving...' : 'Save Vendor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
