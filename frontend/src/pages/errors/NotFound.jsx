import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <div className="w-full max-w-xl rounded-3xl bg-white p-8 text-center shadow-lg border border-gray-200">
        <p className="text-sm uppercase tracking-[0.3em] text-blue-600">404 error</p>
        <h1 className="mt-4 text-4xl font-semibold text-gray-900">Page not found</h1>
        <p className="mt-3 text-gray-600">The page you are looking for doesn’t exist or may have moved.</p>
        <Link to="/" className="mt-8 inline-flex rounded-2xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700">
          Go back home
        </Link>
      </div>
    </div>
  );
}
