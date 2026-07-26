import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

const navItems = [
  { name: 'Dashboard', path: '/', icon: 'M3 12l2-2 4 4 8-8 2 2-10 10L3 12z' },
  { name: 'Products', path: '/products', icon: 'M4 4h16v16H4V4zm2 2v12h12V6H6z' },
  { name: 'Categories', path: '/categories', icon: 'M4 5h16M4 12h16M4 19h16' },
  { name: 'Suppliers', path: '/suppliers', icon: 'M12 12c2.21 0 4-1.79 4-4S14.21 4 12 4s-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
  { name: 'Reports', path: '/reports', icon: 'M4 6h16M4 12h8m-8 6h12' },
  { name: 'Profile', path: '/profile', icon: 'M12 12c2.76 0 5-2.24 5-5S14.76 2 12 2 7 4.24 7 7s2.24 5 5 5zm0 2c-3.33 0-10 1.67-10 5v3h20v-3c0-3.33-6.67-5-10-5z' },
];

export default function Sidebar({ isOpen = false, onClose }) {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-black/40 transition-opacity md:hidden ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-white border-r border-gray-200 transition-all duration-300 md:static md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-gray-200">
          <div>
            <p className="text-lg font-semibold text-blue-700">Inventory</p>
            <p className="text-sm text-gray-500">Admin Portal</p>
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((state) => !state)}
            className="text-gray-600 hover:text-blue-600 focus:outline-none"
            aria-label="Toggle sidebar"
          >
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d={collapsed ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
            </svg>
          </button>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                  isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100 hover:text-blue-700'
                }`
              }
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                  <path d={item.icon} />
                </svg>
              </span>
              <span className={collapsed ? 'hidden' : 'block'}>{item.name}</span>
            </NavLink>
          ))}
        </nav>

        <div className="px-4 py-4 border-t border-gray-200">
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem('token');
              navigate('/login');
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12H3" />
              <path d="M14 5l7 7-7 7" />
            </svg>
            <span className={collapsed ? 'hidden' : 'block'}>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
