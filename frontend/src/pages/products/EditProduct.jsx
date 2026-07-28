import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productService } from '../../services';

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [formData, setFormData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      setError('');
      const product = await productService.getProductById(id);
      
      setFormData({
        ...product,
        purchasePrice: product.purchasePrice !== undefined ? String(product.purchasePrice) : '',
        sellingPrice: product.sellingPrice !== undefined ? String(product.sellingPrice) : '',
        quantity: product.quantity !== undefined ? String(product.quantity) : '',
        minimumStock: product.minimumStock !== undefined ? String(product.minimumStock) : '',
        category: product.category || '',
        supplier: product.supplier || '',
        barcode: product.barcode || '',
        image: product.image || '',
        description: product.description || '',
      });
    } catch (err) {
      setError('Failed to load product details.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const cleanedData = {
        ...formData,
        purchasePrice: formData.purchasePrice !== '' ? Number(formData.purchasePrice) : 0,
        sellingPrice: formData.sellingPrice !== '' ? Number(formData.sellingPrice) : 0,
        quantity: formData.quantity !== '' ? Number(formData.quantity) : 0,
        minimumStock: formData.minimumStock !== '' ? Number(formData.minimumStock) : 0,
      };

      await productService.updateProduct(id, cleanedData);
      navigate('/products');
    } catch (err) {
      setError('Failed to save product updates. SKU must be unique.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse font-sans max-w-4xl mx-auto">
        <div className="h-6 w-32 bg-slate-800 rounded"></div>
        <div className="h-64 bg-slate-900/40 rounded-3xl"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 font-sans max-w-4xl mx-auto select-none text-left text-slate-100">
      
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/products')}
          className="p-2 rounded-xl bg-slate-900/60 border border-white/[0.04] text-slate-400 hover:text-white transition focus:outline-none"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Edit <span className="text-gradient-primary">Specifications</span>
          </h1>
          <p className="text-slate-400 mt-1 text-sm font-medium">Modify dynamic custom automotive modification parameters.</p>
        </div>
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

      {formData && (
        <form onSubmit={handleSubmit} className="space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Main specs card */}
            <div className="md:col-span-2 card bg-slate-900/40 border-white/[0.04] p-6 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider border-b border-white/[0.04] pb-2">Specification Sheets</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Part Title *</label>
                  <input
                    type="text"
                    name="productName"
                    value={formData.productName}
                    onChange={handleChange}
                    className="glass-input px-4 py-3 text-sm"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">SKU Code (Locked)</label>
                    <input
                      type="text"
                      name="sku"
                      value={formData.sku}
                      className="w-full bg-slate-950/40 border border-white/5 rounded-xl py-3 px-4 text-sm text-slate-500 opacity-60 cursor-not-allowed font-mono"
                      disabled
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Barcode UPC</label>
                    <input
                      type="text"
                      name="barcode"
                      value={formData.barcode}
                      onChange={handleChange}
                      className="glass-input px-4 py-3 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Category Division</label>
                    <input
                      type="text"
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      className="glass-input px-4 py-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Supplier Manufacturer</label>
                    <input
                      type="text"
                      name="supplier"
                      value={formData.supplier}
                      onChange={handleChange}
                      className="glass-input px-4 py-3 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Parts Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    className="glass-input px-4 py-3 text-sm h-28 resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Side column */}
            <div className="space-y-6">
              
              {/* Stock Card */}
              <div className="card bg-slate-900/40 border-white/[0.04] p-6 space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider border-b border-white/[0.04] pb-2">Stock Control</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Current Quantity</label>
                    <input
                      type="number"
                      name="quantity"
                      value={formData.quantity}
                      onChange={handleChange}
                      className="glass-input px-4 py-3 text-sm font-bold text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Min Warning Limit</label>
                    <input
                      type="number"
                      name="minimumStock"
                      value={formData.minimumStock}
                      onChange={handleChange}
                      className="glass-input px-4 py-3 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Financials Card */}
              <div className="card bg-slate-900/40 border-white/[0.04] p-6 space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider border-b border-white/[0.04] pb-2">Financials</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Unit Cost Cost (₹)</label>
                    <input
                      type="number"
                      name="purchasePrice"
                      value={formData.purchasePrice}
                      onChange={handleChange}
                      className="glass-input px-4 py-3 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Unit Resale Selling (₹)</label>
                    <input
                      type="number"
                      name="sellingPrice"
                      value={formData.sellingPrice}
                      onChange={handleChange}
                      className="glass-input px-4 py-3 text-sm font-extrabold text-blue-400 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Image Preview & URL */}
              <div className="card bg-slate-900/40 border-white/[0.04] p-6 space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider border-b border-white/[0.04] pb-2">Image Setup</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Graphics URL</label>
                    <input
                      type="text"
                      name="image"
                      value={formData.image}
                      onChange={handleChange}
                      className="glass-input px-4 py-3 text-sm"
                    />
                  </div>

                  {formData.image && (
                    <div className="relative aspect-video rounded-xl overflow-hidden border border-white/[0.08] shadow-inner bg-slate-950 flex items-center justify-center">
                      <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>

          {/* Form Actions Footer */}
          <div className="flex gap-4 pt-4 justify-end border-t border-white/[0.04] md:col-span-3">
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="btn-secondary px-6 py-3 font-semibold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary px-8 py-3 text-sm shadow-md shadow-blue-500/10 font-bold flex items-center gap-2"
            >
              {submitting ? 'Saving...' : 'Save Updates'}
            </button>
          </div>

        </form>
      )}
    </div>
  );
}
