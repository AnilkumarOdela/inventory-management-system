import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { productService, stockService } from '../services';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stockForm, setStockForm] = useState({ quantity: '', action: 'in', note: '' });

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      const data = await productService.getProductById(id);
      setProduct(data);
      const hist = await stockService.getStockHistory(id);
      setHistory(hist);
    } catch (err) {
      setError('Failed to load product details');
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
    try {
      if (stockForm.action === 'in') {
        await stockService.stockIn(id, stockForm.quantity, stockForm.note);
      } else {
        await stockService.stockOut(id, stockForm.quantity, stockForm.note);
      }
      setStockForm({ quantity: '', action: 'in', note: '' });
      fetchProduct();
    } catch (err) {
      setError('Failed to update stock');
    }
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div className="space-y-6">
      <button onClick={() => navigate('/products')} className="text-blue-600 hover:underline">
        ← Back to Products
      </button>

      {error && <div className="bg-red-100 text-red-600 p-4 rounded">{error}</div>}

      {product && (
        <>
          <div className="card">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h1 className="text-3xl font-bold mb-4">{product.productName}</h1>
                <div className="space-y-2">
                  <p><strong>SKU:</strong> {product.sku}</p>
                  <p><strong>Category:</strong> {product.category || '-'}</p>
                  <p><strong>Status:</strong> <span className={`px-3 py-1 rounded text-sm ${product.status === 'In Stock' ? 'bg-green-100' : product.status === 'Low Stock' ? 'bg-yellow-100' : 'bg-red-100'}`}>{product.status}</span></p>
                </div>
              </div>
              <div>
                <div className="space-y-2">
                  <p><strong>Quantity:</strong> {product.quantity}</p>
                  <p><strong>Minimum Stock:</strong> {product.minimumStock}</p>
                  <p><strong>Purchase Price:</strong> ₹{product.purchasePrice}</p>
                  <p><strong>Selling Price:</strong> ₹{product.sellingPrice}</p>
                </div>
              </div>
              <div className="space-y-4">
                <Link to={`/edit-product/${product._id}`} className="block btn-primary text-center">
                  Edit Product
                </Link>
                <Link to="/products" className="block btn-secondary text-center">
                  Back to List
                </Link>
              </div>
            </div>
            {product.description && (
              <div className="mt-4 pt-4 border-t">
                <p><strong>Description:</strong></p>
                <p className="text-gray-600">{product.description}</p>
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="text-xl font-bold mb-4">Stock Management</h2>
            <form onSubmit={handleStockSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <select
                  name="action"
                  value={stockForm.action}
                  onChange={handleStockChange}
                  className="input-field"
                >
                  <option value="in">Stock In</option>
                  <option value="out">Stock Out</option>
                </select>
                <input
                  type="number"
                  name="quantity"
                  placeholder="Quantity"
                  value={stockForm.quantity}
                  onChange={handleStockChange}
                  className="input-field"
                  required
                />
                <button
                  type="submit"
                  className="btn-primary"
                >
                  Update Stock
                </button>
              </div>
              <input
                type="text"
                name="note"
                placeholder="Note (optional)"
                value={stockForm.note}
                onChange={handleStockChange}
                className="input-field w-full"
              />
            </form>
          </div>

          <div className="card">
            <h2 className="text-xl font-bold mb-4">Stock History</h2>
            {history.length === 0 ? (
              <p className="text-gray-600">No stock movements recorded</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b">
                    <tr>
                      <th className="text-left py-2">Date</th>
                      <th className="text-left py-2">Action</th>
                      <th className="text-left py-2">Quantity</th>
                      <th className="text-left py-2">By</th>
                      <th className="text-left py-2">Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((movement, idx) => (
                      <tr key={idx} className="border-b">
                        <td className="py-2">{new Date(movement.createdAt).toLocaleDateString()}</td>
                        <td className="py-2">{movement.action}</td>
                        <td className="py-2">{movement.quantity}</td>
                        <td className="py-2">{movement.user?.name}</td>
                        <td className="py-2">{movement.note || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
