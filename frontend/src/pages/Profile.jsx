import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-3xl font-bold">Profile</h1>

      <div className="card">
        <div className="space-y-4">
          <div>
            <label className="block text-gray-600 text-sm font-medium">Name</label>
            <p className="text-lg">{user?.name}</p>
          </div>
          <div>
            <label className="block text-gray-600 text-sm font-medium">Email</label>
            <p className="text-lg">{user?.email}</p>
          </div>
          <div>
            <label className="block text-gray-600 text-sm font-medium">User ID</label>
            <p className="text-sm font-mono text-gray-600">{user?.id}</p>
          </div>
        </div>
      </div>

      <div className="card space-y-4">
        <h2 className="text-xl font-bold">Actions</h2>
        <Link to="/products" className="block btn-primary text-center">
          View Products
        </Link>
        <button
          onClick={handleLogout}
          className="w-full btn-secondary"
        >
          Logout
        </button>
      </div>
    </div>
  );
}
