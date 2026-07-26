import React from 'react';

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-white p-6 shadow-sm border border-gray-200">
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-gray-600">Welcome to your inventory dashboard. Use the sidebar to navigate between products, reports, and profile settings.</p>
      </div>
    </div>
  );
}
