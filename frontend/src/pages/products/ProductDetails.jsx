import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { productService, stockService } from '../../services';

// Mock list of compatible vehicles
const VEHICLE_COMPATIBLES = ['Yamaha MT-15', 'R15 V4', 'Duke 390', 'BMW G310RR', 'Kawasaki Ninja 300', 'Hyundai Creta', 'Mahindra Thar', 'Honda City', 'Virtus', 'Verna', 'Scorpio N', 'Fortuner'];

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stockForm, setStockForm] = useState({ quantity: '', action: 'in', note: '' });
  const [submittingStock, setSubmittingStock] = useState(false);
  const [activeTab, setActiveTab] = useState('specs'); // 'specs' | 'history'

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await productService.getProductById(id);
      setProduct(data);
      const hist = await stockService.getStockHistory(id);
      setHistory(hist);
    } catch (err) {
      setError('Failed to retrieve product details.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStockChange = (e) => {
    setStockForm({
      ...stockForm,
      [e.target.name]: e.target.value,
    });
  };

  const handleStockSubmit = async (e) => {
    e.preventDefault();
    if (!stockForm.quantity || Number(stockForm.quantity) <= 0) return;
    
    try {
      setSubmittingStock(true);
      setError('');
      const qty = Number(stockForm.quantity);
      
      if (stockForm.action === 'in') {
        await stockService.stockIn(id, qty, stockForm.note);
      } else {
        if (qty > (product.quantity || 0)) {
          setError(`Cannot dispatch ${qty} units. Only ${product.quantity || 0} units are currently available.`);
          return;
        }
        await stockService.stockOut(id, qty, stockForm.note);
      }
      
      setStockForm({ quantity: '', action: 'in', note: '' });
      const updatedProduct = await productService.getProductById(id);
      setProduct(updatedProduct);
      const updatedHist = await stockService.getStockHistory(id);
      setHistory(updatedHist);
    } catch (err) {
      setError('Failed to adjust stock quantities.');
    } finally {
      setSubmittingStock(false);
    }
  };

  const getMarginInfo = () => {
    if (!product || !product.sellingPrice) return { value: 0, percentage: 0 };
    const cost = product.purchasePrice || 0;
    const price = product.sellingPrice || 0;
    const value = price - cost;
    const percentage = ((value / price) * 100).toFixed(1);
    return { value, percentage };
  };

  // Deterministic specifications based on product title length
  const getSpecs = (prod) => {
    const seed = prod.productName.length;
    const materials = ['T304 Stainless Steel', 'Dry Carbon Fiber', '6061-T6 Aluminum', 'Ceramic Compound', 'High-Temp Silicone'];
    const weights = ['1.2 kg', '3.8 kg', '0.45 kg', '5.2 kg', '10.5 kg'];
    const warranties = ['12 Months Warranty', '24 Months Warranty', '36 Months Warranty', 'No Warranty Coverage'];
    const fits = VEHICLE_COMPATIBLES.filter((_, idx) => (seed + idx) % 4 === 0);

    return {
      material: materials[seed % materials.length],
      weight: weights[seed % weights.length],
      warranty: warranties[seed % warranties.length],
      vehicles: fits.length > 0 ? fits : ['Universal fitment compatible']
    };
  };

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse font-sans max-w-5xl mx-auto">
        <div className="h-6 w-32 bg-slate-800 rounded"></div>
        <div className="h-64 bg-slate-900/40 border border-white/5 rounded-3xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 h-[400px] bg-slate-900/40 rounded-3xl"></div>
          <div className="h-[400px] bg-slate-900/40 rounded-3xl"></div>
        </div>
      </div>
    );
  }

  const { value: marginValue, percentage: marginPercentage } = getMarginInfo();
  const specs = getSpecs(product);

  return (
    <div className="space-y-8 font-sans text-slate-100 max-w-5xl mx-auto text-left select-none">
      
      {/* Back link */}
      <div>
        <button
          onClick={() => navigate('/products')}
          className="flex items-center gap-1.5 text-xs font-bold text-blue-400 hover:text-blue-300 transition"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          <span>Return to Parts Catalog</span>
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/20 text-red-200 p-4 text-sm flex items-center gap-3">
          <svg className="w-5 h-5 text-red-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" x2="12" y1="8" y2="12" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {product && (
        <>
          {/* Product Profile Banner */}
          <div className="card bg-slate-900/40 border-white/[0.04] p-6 relative overflow-hidden">
            <div className="flex flex-col md:flex-row gap-6 relative z-10">
              
              {/* Product Large Image */}
              <div className="w-full md:w-60 aspect-square rounded-2xl border border-white/[0.06] bg-slate-950/60 overflow-hidden flex items-center justify-center shrink-0">
                {product.image ? (
                  <img src={product.image} alt={product.productName} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center justify-center text-center p-4">
                    <svg className="w-12 h-12 text-slate-700 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                      <path d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5" />
                    </svg>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">No Image Preview</span>
                  </div>
                )}
              </div>

              {/* Core Details */}
              <div className="flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-slate-800 border border-white/5 text-slate-350">
                      {product.category || 'Unclassified'}
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      product.status === 'In Stock'
                        ? 'bg-green-500/10 border-green-500/20 text-green-400'
                        : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                    }`}>
                      {product.status}
                    </span>
                  </div>

                  <h1 className="text-3xl font-black text-white tracking-tight leading-snug">{product.productName}</h1>
                  <p className="text-xs font-bold font-mono text-slate-500 mt-1 uppercase tracking-wider">SKU Code: {product.sku}</p>
                  
                  <p className="text-slate-400 mt-4 text-sm leading-relaxed max-w-2xl">
                    {product.description || 'No descriptive catalog text provided for this custom hardware mod component. Register custom details to review specifications.'}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-6 border-t border-white/[0.04] mt-6 text-xs">
                  <div>
                    <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Brand Partner</span>
                    <span className="text-slate-200 font-bold mt-0.5 block">{product.productName.split(' ')[0]}</span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Logistics Supplier</span>
                    <span className="text-slate-200 font-bold mt-0.5 block">{product.supplier || 'Not Assigned'}</span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Last Sync Audit</span>
                    <span className="text-slate-200 font-bold mt-0.5 block">{new Date(product.updatedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Direct edit option */}
              <div className="shrink-0 flex md:flex-col gap-2">
                <Link
                  to={`/edit-product/${product._id}`}
                  className="btn-primary flex items-center justify-center gap-2 text-xs px-5 py-3.5 font-bold shadow-lg shadow-blue-500/10 rounded-xl"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                  <span>Edit Specifications</span>
                </Link>
              </div>

            </div>
          </div>

          {/* Core metrics details cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="card bg-slate-900/40 border-white/[0.04] p-5">
              <span className="text-slate-500 text-[9px] font-bold uppercase tracking-wider">Available Stock</span>
              <span className="text-2xl font-black text-white mt-1.5 block">{product.quantity} Units</span>
            </div>
            <div className="card bg-slate-900/40 border-white/[0.04] p-5">
              <span className="text-slate-500 text-[9px] font-bold uppercase tracking-wider">Min Threshold</span>
              <span className="text-2xl font-black text-white mt-1.5 block">{product.minimumStock} Units</span>
            </div>
            <div className="card bg-slate-900/40 border-white/[0.04] p-5">
              <span className="text-slate-500 text-[9px] font-bold uppercase tracking-wider">Unit Cost Price</span>
              <span className="text-2xl font-black text-white mt-1.5 block font-mono">₹{(product.purchasePrice || 0).toLocaleString('en-IN')}</span>
            </div>
            <div className="card bg-slate-900/40 border-white/[0.04] p-5">
              <span className="text-slate-500 text-[9px] font-bold uppercase tracking-wider">Selling Resale Price</span>
              <div className="mt-1.5 block font-mono">
                {product.discountPrice && product.discountPrice < product.sellingPrice ? (
                  <div className="flex flex-col">
                    <span className="text-xs line-through text-slate-500">₹{(product.sellingPrice || 0).toLocaleString('en-IN')}</span>
                    <span className="text-2xl font-black text-blue-400">₹{product.discountPrice.toLocaleString('en-IN')}</span>
                  </div>
                ) : (
                  <span className="text-2xl font-black text-blue-400">₹{(product.sellingPrice || 0).toLocaleString('en-IN')}</span>
                )}
              </div>
            </div>
          </div>

          {/* Splitted telemetry block */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Specs & History Tab Card */}
            <div className="lg:col-span-2 card bg-slate-900/40 border-white/5 p-6 flex flex-col justify-between min-h-[400px]">
              
              <div>
                <div className="flex bg-slate-950 p-1.5 rounded-xl border border-white/5 gap-1 text-[11px] font-bold w-fit mb-6">
                  <button
                    onClick={() => setActiveTab('specs')}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      activeTab === 'specs' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Hardware Specs
                  </button>
                  <button
                    onClick={() => setActiveTab('history')}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      activeTab === 'history' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Ledger Transactions ({history.length})
                  </button>
                </div>

                {activeTab === 'specs' ? (
                  /* Telemetry specifications */
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl">
                        <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Mod Material</span>
                        <span className="text-sm font-bold text-slate-200 mt-0.5 block">{product.specifications || specs.material}</span>
                      </div>
                      <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl">
                        <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Shipping Weight</span>
                        <span className="text-sm font-bold text-slate-200 mt-0.5 block">{product.weight || specs.weight}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl">
                        <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Warranty Scope</span>
                        <span className="text-sm font-bold text-slate-200 mt-0.5 block">{product.warranty || specs.warranty}</span>
                      </div>
                      <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl">
                        <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Item Identification Barcode</span>
                        <span className="text-xs font-mono font-bold text-slate-405 mt-1 block">{product.barcode || '4901234567890'}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl">
                        <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Dimensions</span>
                        <span className="text-sm font-bold text-slate-200 mt-0.5 block font-mono">{product.dimensions || '25 x 15 x 10 cm'}</span>
                      </div>
                      <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl">
                        <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Country of Origin</span>
                        <span className="text-sm font-bold text-slate-200 mt-0.5 block">{product.countryOfOrigin || 'Italy'}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl flex justify-between items-center">
                      <div>
                        <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider">Customer Ratings</span>
                        <span className="text-sm font-black text-amber-400 mt-0.5 block">★ {product.rating || '4.5'}</span>
                      </div>
                      <span className="text-xs font-bold text-slate-400">({product.reviewsCount || '15'} verified reviews)</span>
                    </div>

                    <div className="p-3 bg-slate-950/40 border border-white/5 rounded-xl">
                      <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-wider mb-2">Compatible Fitments</span>
                      <div className="flex flex-wrap gap-1.5">
                        {(product.compatibleVehicles ? product.compatibleVehicles.split(', ') : specs.vehicles).map((v, i) => (
                          <span key={i} className="text-[10px] font-bold bg-blue-500/10 border border-blue-500/10 text-blue-400 px-2 py-0.5 rounded-md">
                            {v}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* History scrolling logs list */
                  <div className="space-y-3 overflow-y-auto max-h-[280px] pr-1">
                    {history.length === 0 ? (
                      <p className="text-xs text-slate-500 italic text-center py-10">No transactions ledger logs recorded</p>
                    ) : (
                      history.map((log, idx) => {
                        const isStockIn = log.action === 'in';
                        return (
                          <div key={idx} className="p-3.5 rounded-xl border border-white/5 bg-slate-950/30 flex justify-between items-center text-xs font-semibold">
                            <div className="flex items-center gap-3">
                              <span className={`p-2 rounded-xl shrink-0 ${isStockIn ? 'bg-green-500/10 text-green-400' : 'bg-rose-500/10 text-rose-400'}`}>
                                {isStockIn ? (
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7l4-4m0 0l4 4m-4-4v18" />
                                  </svg>
                                ) : (
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 17l-4 4m0 0l-4-4m4 4V3" />
                                  </svg>
                                )}
                              </span>
                              <div>
                                <span className={`font-black ${isStockIn ? 'text-green-400' : 'text-rose-400'}`}>
                                  {isStockIn ? 'Restocked Arrival' : 'Catalog Dispatch'} (+{log.quantity} units)
                                </span>
                                {log.note && <p className="text-[11px] text-slate-400 mt-0.5 italic">"{log.note}"</p>}
                              </div>
                            </div>
                            <span className="text-[9px] text-slate-500 font-bold uppercase">{new Date(log.createdAt).toLocaleDateString()}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Price sparkline chart */}
              <div className="mt-6 pt-4 border-t border-white/[0.04] flex items-center justify-between text-xs font-bold text-slate-500">
                <span>Value Profit Margin: {marginPercentage}% markup</span>
                <span className="text-emerald-400">₹{marginValue.toLocaleString('en-IN')} gain / unit</span>
              </div>

            </div>

            {/* Adjust Stock Console */}
            <div className="card bg-slate-900/40 border-white/5 p-6 flex flex-col justify-between h-fit">
              <div>
                <h3 className="text-base font-bold text-white mb-1">Adjust Inventory</h3>
                <p className="text-xs text-slate-500 font-medium mb-6">Manually restock or dispatch parts units</p>

                <form onSubmit={handleStockSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setStockForm({ ...stockForm, action: 'in' })}
                      className={`py-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        stockForm.action === 'in'
                          ? 'bg-green-500/10 border-green-500/30 text-green-400'
                          : 'bg-slate-950/20 border-white/5 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7l4-4m0 0l4 4m-4-4v18" />
                      </svg>
                      <span>Stock In</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStockForm({ ...stockForm, action: 'out' })}
                      className={`py-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        stockForm.action === 'out'
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                          : 'bg-slate-950/20 border-white/5 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16 17l-4 4m0 0l-4-4m4 4V3" />
                      </svg>
                      <span>Stock Out</span>
                    </button>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Quantity Units *</label>
                    <input
                      type="number"
                      name="quantity"
                      placeholder="e.g. 10"
                      value={stockForm.quantity}
                      onChange={handleStockChange}
                      min="1"
                      className="glass-input px-4 py-3 text-sm font-bold text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-2 ml-1">Log Note</label>
                    <input
                      type="text"
                      name="note"
                      placeholder="Reason for stock adjustment"
                      value={stockForm.note}
                      onChange={handleStockChange}
                      className="glass-input px-4 py-3 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingStock}
                    className="w-full btn-primary py-3.5 text-xs font-bold shadow-md shadow-blue-500/10 flex items-center justify-center gap-2"
                  >
                    {submittingStock ? 'Updating...' : 'Confirm Stock Action'}
                  </button>
                </form>
              </div>
            </div>

          </div>
        </>
      )}

    </div>
  );
}
