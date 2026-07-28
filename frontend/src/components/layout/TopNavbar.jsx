import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function TopNavbar({ onSidebarToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 bg-[#090d16]/75 backdrop-blur-md border-b border-white/[0.04]">
      <div className="mx-auto flex items-center justify-between gap-4 px-6 py-3.5">
        
        {/* Left Side: Toggle button and Platform branding */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onSidebarToggle}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 border border-white/[0.04] text-slate-400 hover:text-white transition md:hidden focus:outline-none"
            aria-label="Open sidebar"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          
          <div className="hidden md:flex flex-col">
            <h2 className="text-sm font-bold text-white leading-tight">StockWise <span className="text-blue-500">Auto</span></h2>
            <p className="text-[10px] text-slate-500 font-semibold tracking-wider uppercase">Parts & Performance</p>
          </div>
        </div>

        {/* Search bar: Middle Section */}
        <div className="flex-1 max-w-lg hidden md:flex items-center gap-2.5 rounded-xl border border-white/[0.04] bg-slate-950/40 px-3 py-2 focus-within:border-blue-500/80 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all duration-300">
          <svg className="h-4 w-4 text-slate-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products, orders, categorizations..."
            className="flex-1 bg-transparent text-xs text-white placeholder-slate-500 outline-none"
          />
        </div>

        {/* Right Section: Notification, Settings, Profile */}
        <div className="flex items-center gap-4">
          
          {/* Notifications Button */}
          <button
            type="button"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900/60 border border-white/[0.04] text-slate-400 hover:text-white transition focus:outline-none"
            aria-label="Notifications"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-blue-500 ring-2 ring-[#090d16]"></span>
          </button>

          {/* User Profile Card */}
          <div className="flex items-center gap-3 pl-3 border-l border-white/[0.04]">
            
            {/* User Profile Info */}
            <div className="hidden sm:flex flex-col text-right">
              <p className="text-xs font-semibold text-white leading-tight">{user?.name || 'Administrator'}</p>
              <p className="text-[10px] text-slate-500 font-medium leading-none mt-0.5">{user?.email || 'admin@stockwise.com'}</p>
            </div>

            {/* Profile Avatar */}
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-bold text-xs ring-2 ring-blue-500/20 flex items-center justify-center select-none shadow-md">
              {user?.name?.[0]?.toUpperCase() || 'A'}
            </div>

            {/* Quick Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center h-10 px-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500/10 hover:border-red-500/20 text-red-400 text-xs font-bold rounded-xl transition duration-300 focus:outline-none"
              title="Sign Out"
            >
              <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7" />
              </svg>
            </button>

          </div>

        </div>

      </div>
    </header>
  );
}
