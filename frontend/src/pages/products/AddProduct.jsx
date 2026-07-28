import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { productService } from '../../services';

// Stepper indicators
const STEPS = [
  { id: 1, label: 'General' },
  { id: 2, label: 'Graphics' },
  { id: 3, label: 'Fitment' },
  { id: 4, label: 'Sourcing' },
  { id: 5, label: 'Costing' },
  { id: 6, label: 'Confirm' }
];

const VEHICLE_PRESETS = ['Yamaha MT-15', 'R15 V4', 'Duke 390', 'BMW G310RR', 'Kawasaki Ninja 300', 'Hyundai Creta', 'Mahindra Thar', 'Honda City', 'Virtus', 'Verna', 'Scorpio N', 'Fortuner'];

export default function AddProduct() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    productName: '',
    sku: '',
    category: '',
    description: '',
    purchasePrice: '',
    sellingPrice: '',
    quantity: '',
    minimumStock: '',
    supplier: '',
    barcode: '',
    image: '',
    compatibles: [] // holds selected vehicles
  });
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleToggleVehicle = (vehicle) => {
    const isSelected = formData.compatibles.includes(vehicle);
    const updated = isSelected 
      ? formData.compatibles.filter(v => v !== vehicle)
      : [...formData.compatibles, vehicle];
    setFormData({ ...formData, compatibles: updated });
  };

  const nextStep = () => {
    setError('');
    // Validation rules per step
    if (currentStep === 1) {
      if (!formData.productName.trim()) {
        setError('Product name is required.');
        return;
      }
      if (!formData.sku.trim()) {
        setError('Unique SKU Code is required.');
        return;
      }
    }
    setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
  };

  const prevStep = () => {
    setError('');
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Append compatibles text to description if not already there, to persist fitment in existing DB schema
      let persistentDesc = formData.description;
      if (formData.compatibles.length > 0) {
        persistentDesc = `${formData.description}\n\n[Compatible Fitments: ${formData.compatibles.join(', ')}]`;
      }

      const cleanedData = {
        productName: formData.productName,
        sku: formData.sku,
        category: formData.category,
        description: persistentDesc,
        purchasePrice: formData.purchasePrice !== '' ? Number(formData.purchasePrice) : 0,
        sellingPrice: formData.sellingPrice !== '' ? Number(formData.sellingPrice) : 0,
        quantity: formData.quantity !== '' ? Number(formData.quantity) : 0,
        minimumStock: formData.minimumStock !== '' ? Number(formData.minimumStock) : 0,
        supplier: formData.supplier,
        barcode: formData.barcode,
        image: formData.image
      };
      
      await productService.createProduct(cleanedData);
      navigate('/products');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create product. Check that SKU is unique.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 font-sans max-w-3xl mx-auto select-none text-left">
      
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/products')}
          className="p-2 rounded-xl bg-slate-900/60 border border-white/[0.04] text-slate-400 hover:text-white transition"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Register <span className="text-gradient-primary">Modification Part</span>
          </h1>
          <p className="text-slate-400 mt-1 text-sm font-medium">Wizard-guided custom SKU creation flow.</p>
        </div>
      </div>

      {/* Stepper Wizard Progress */}
      <div className="card bg-slate-900/20 border-white/5 p-4 flex justify-between items-center relative overflow-hidden">
        {STEPS.map((step, idx) => {
          const isActive = currentStep === step.id;
          const isDone = currentStep > step.id;
          return (
            <div key={step.id} className="flex items-center gap-2 z-10">
              <span className={`w-8 h-8 rounded-full font-bold flex items-center justify-center border text-xs transition duration-300 ${
                isActive 
                  ? 'bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-500/10' 
                  : isDone
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  : 'bg-slate-950/40 border-white/5 text-slate-500'
              }`}>
                {isDone ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : step.id}
              </span>
              <span className={`hidden sm:inline text-xs font-bold ${isActive ? 'text-white' : 'text-slate-550'}`}>{step.label}</span>
              {idx < STEPS.length - 1 && <span className="hidden sm:inline text-slate-700 font-bold">&mdash;</span>}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/20 text-red-200 p-4 text-xs font-semibold flex items-center gap-3">
          <svg className="w-5 h-5 text-red-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" x2="12" y1="8" y2="12" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Steps Content Area */}
      <div className="card bg-slate-900/40 border-white/5 p-6 min-h-[320px] flex flex-col justify-between">
        
        <div className="space-y-4">
          
          {/* STEP 1: Basic Info */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-white border-b border-white/5 pb-2">Step 1: Mod specifications</h3>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Part Name *</label>
                <input
                  type="text"
                  name="productName"
                  value={formData.productName}
                  onChange={handleChange}
                  placeholder="e.g. Akrapovič Slip-On Exhaust (Virtus)"
                  className="glass-input px-4 py-3 text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">SKU Code *</label>
                  <input
                    type="text"
                    name="sku"
                    value={formData.sku}
                    onChange={handleChange}
                    placeholder="e.g. AKR-EXH-VIR-02"
                    className="glass-input px-4 py-3 text-sm font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Category classification</label>
                  <input
                    type="text"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    placeholder="e.g. Exhausts, Brakes"
                    className="glass-input px-4 py-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Detailed Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Material specs, tuning options, flow notes..."
                  className="glass-input px-4 py-3 text-sm h-28 resize-none"
                />
              </div>
            </div>
          )}

          {/* STEP 2: Graphics */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-white border-b border-white/5 pb-2">Step 2: Modification Image</h3>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Part Image URL</label>
                <input
                  type="text"
                  name="image"
                  value={formData.image}
                  onChange={handleChange}
                  placeholder="https://images.unsplash.com/..."
                  className="glass-input px-4 py-3 text-sm"
                />
              </div>
              {formData.image ? (
                <div className="relative aspect-video rounded-2xl overflow-hidden border border-white/10 bg-slate-950 flex items-center justify-center shadow-inner max-w-md mx-auto">
                  <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="aspect-video rounded-2xl border border-dashed border-white/10 flex flex-col items-center justify-center text-center p-6 bg-slate-950/20 max-w-md mx-auto select-none">
                  <svg className="w-8 h-8 text-slate-700 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909" />
                  </svg>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Empty Image Preview</span>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Vehicle Compatibility */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-white border-b border-white/5 pb-2">Step 3: Vehicle Compatibility</h3>
              <p className="text-xs text-slate-400 font-medium">Select matching performance setups compatible with this component:</p>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {VEHICLE_PRESETS.map((vehicle, idx) => {
                  const isChecked = formData.compatibles.includes(vehicle);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleToggleVehicle(vehicle)}
                      className={`p-3.5 rounded-xl border text-xs font-bold text-left transition flex justify-between items-center ${
                        isChecked 
                          ? 'bg-blue-600/10 border-blue-500 text-blue-400' 
                          : 'bg-slate-950/40 border-white/5 text-slate-450 hover:text-slate-200'
                      }`}
                    >
                      <span>{vehicle}</span>
                      {isChecked && (
                        <svg className="w-4 h-4 text-blue-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: Sourcing */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-white border-b border-white/5 pb-2">Step 4: Logistics &amp; Sourcing</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Supplier Manufacturer</label>
                  <input
                    type="text"
                    name="supplier"
                    value={formData.supplier}
                    onChange={handleChange}
                    placeholder="e.g. Brembo Italy"
                    className="glass-input px-4 py-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Barcode String</label>
                  <input
                    type="text"
                    name="barcode"
                    value={formData.barcode}
                    onChange={handleChange}
                    placeholder="e.g. EAN / UPC sequence"
                    className="glass-input px-4 py-3 text-sm font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Costing */}
          {currentStep === 5 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-white border-b border-white/5 pb-2">Step 5: Pricing &amp; Stock alerts</h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Purchase Cost Price (₹) *</label>
                  <input
                    type="number"
                    name="purchasePrice"
                    value={formData.purchasePrice}
                    onChange={handleChange}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    className="glass-input px-4 py-3 text-sm font-bold text-white font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Selling Resale Price (₹) *</label>
                  <input
                    type="number"
                    name="sellingPrice"
                    value={formData.sellingPrice}
                    onChange={handleChange}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    className="glass-input px-4 py-3 text-sm font-bold text-blue-400 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Initial Quantity Stock</label>
                  <input
                    type="number"
                    name="quantity"
                    value={formData.quantity}
                    onChange={handleChange}
                    placeholder="0"
                    min="0"
                    className="glass-input px-4 py-3 text-sm font-bold text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Minimum Warning Threshold</label>
                  <input
                    type="number"
                    name="minimumStock"
                    value={formData.minimumStock}
                    onChange={handleChange}
                    placeholder="0"
                    min="0"
                    className="glass-input px-4 py-3 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: Confirm */}
          {currentStep === 6 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-white border-b border-white/5 pb-2">Step 6: Confirm Part Catalog Registration</h3>
              <p className="text-xs text-slate-400 font-medium">Verify catalog input details before publishing custom SKU:</p>
              
              <div className="p-4 rounded-2xl bg-slate-950/40 border border-white/5 space-y-3.5 text-xs text-slate-350">
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-500">Part Name:</span>
                  <span className="text-white font-bold">{formData.productName}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-500">SKU Code:</span>
                  <span className="text-slate-200 font-mono font-bold uppercase">{formData.sku}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-500">Category Division:</span>
                  <span className="text-slate-200">{formData.category || 'Unclassified'}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-500">Selling Resale Price:</span>
                  <span className="text-blue-400 font-extrabold font-mono">₹{Number(formData.sellingPrice || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-500">Initial Stock Level:</span>
                  <span className="text-white font-bold">{formData.quantity || 0} Units</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-500">Compatible Fits:</span>
                  <span className="text-slate-200 truncate max-w-[200px]">{formData.compatibles.join(', ') || 'Universal'}</span>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Navigation Wizard buttons */}
        <div className="flex justify-between pt-6 border-t border-white/[0.04] mt-6">
          <button
            type="button"
            onClick={prevStep}
            disabled={currentStep === 1}
            className="btn-secondary px-5 py-2.5 text-xs disabled:opacity-30 disabled:pointer-events-none"
          >
            Previous
          </button>
          
          {currentStep < STEPS.length ? (
            <button
              type="button"
              onClick={nextStep}
              className="btn-primary px-6 py-2.5 text-xs font-bold shadow-md shadow-blue-500/10"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="btn-primary px-8 py-2.5 text-xs font-bold shadow-md shadow-blue-500/10 flex items-center gap-1.5"
            >
              {loading ? 'Publishing...' : 'Register Mod Part'}
            </button>
          )}
        </div>

      </div>

    </div>
  );
}
