import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { productService } from '../services';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const data = await productService.getDashboardStats();
      setStats(data);
    } catch (err) {
      setError('Failed to load dashboard statistics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <Link to="/add-product" className="btn-primary">
          Add Product
        </Link>
      </div>

      {error && <div className="bg-red-100 text-red-600 p-4 rounded">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="card">
          <div className="text-gray-600 text-sm">Total Products</div>
          <div className="text-3xl font-bold text-blue-600">{stats?.totalProducts || 0}</div>
        </div>
        <div className="card">
          <div className="text-gray-600 text-sm">Categories</div>
          <div className="text-3xl font-bold text-green-600">{stats?.totalCategories || 0}</div>
        </div>
        <div className="card">
          <div className="text-gray-600 text-sm">Inventory Value</div>
          <div className="text-3xl font-bold text-purple-600">₹{(stats?.totalInventoryValue || 0).toFixed(2)}</div>
        </div>
        <div className="card">
          <div className="text-gray-600 text-sm">Low Stock</div>
          <div className="text-3xl font-bold text-yellow-600">{stats?.lowStockCount || 0}</div>
        </div>
        <div className="card">
          <div className="text-gray-600 text-sm">Out of Stock</div>
          <div className="text-3xl font-bold text-red-600">{stats?.outOfStockCount || 0}</div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-bold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link to="/products" className="btn-primary text-center">
            View Products
          </Link>
          <Link to="/add-product" className="btn-primary text-center">
            Add New Product
          </Link>
          <Link to="/profile" className="btn-secondary text-center">
            View Profile
          </Link>
        </div>
      </div>
    </div>
  );
}
