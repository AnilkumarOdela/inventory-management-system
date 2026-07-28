import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#090d16] text-[#f8fafc] px-4 py-8 font-sans">
      <div className="w-full max-w-xl glass-panel rounded-3xl p-8 text-center border-white/[0.06] hover:border-white/[0.08] transition duration-300">
        <p className="text-sm uppercase tracking-[0.3em] text-blue-500 font-bold">404 diagnostics</p>
        <h1 className="mt-4 text-4xl font-extrabold text-white">System Link Broken</h1>
        <p className="mt-3 text-slate-400 text-sm font-medium">The modification logs page you are searching for doesn't exist or is currently offline.</p>
        <Link to="/" className="mt-8 btn-primary inline-flex text-xs px-6 py-3 font-bold shadow-md shadow-blue-500/10">
          Go back home
        </Link>
      </div>
    </div>
  );
}
