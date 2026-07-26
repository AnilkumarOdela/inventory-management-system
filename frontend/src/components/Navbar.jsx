import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
        <Link to="/" className="text-2xl font-bold text-blue-600">
          Inventory
        </Link>

        <div className="flex gap-6 items-center">
          <Link to="/" className="text-gray-600 hover:text-blue-600">
            Dashboard
          </Link>
          <Link to="/products" className="text-gray-600 hover:text-blue-600">
            Products
          </Link>
          <Link to="/profile" className="text-gray-600 hover:text-blue-600">
            {user?.name || 'Profile'}
          </Link>
          <button
            onClick={handleLogout}
            className="btn-primary"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
