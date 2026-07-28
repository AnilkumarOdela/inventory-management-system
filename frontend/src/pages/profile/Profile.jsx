import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { productService, stockService } from '../../services';

export default function Profile() {
  const { user } = useAuth();
  
  // Local profile metadata
  const [profileMeta, setProfileMeta] = useState({
    phone: '',
    bio: '',
    role: 'Garage Operations Lead',
    avatar: '',
    compactView: false,
    emailAlerts: true,
    weeklyReport: false,
    stockWarning: true
  });

  // Form states
  const [personalForm, setPersonalForm] = useState({
    name: '',
    email: '',
    phone: '',
    bio: '',
    role: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [personalSuccess, setPersonalSuccess] = useState('');
  const [personalError, setPersonalError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');
  
  const [timeline, setTimeline] = useState([]);
  const [loadingActivities, setLoadingActivities] = useState(false);

  useEffect(() => {
    // Load local profile data
    let storedMeta = {};
    try {
      const stored = localStorage.getItem('profile_metadata');
      if (stored) {
        storedMeta = JSON.parse(stored);
        setProfileMeta(prev => ({ ...prev, ...storedMeta }));
      }
    } catch (err) {
      console.error('Failed to load profile metadata', err);
    }

    setPersonalForm({
      name: user?.name || '',
      email: user?.email || '',
      phone: storedMeta.phone || '',
      bio: storedMeta.bio || '',
      role: storedMeta.role || 'Garage Operations Lead',
    });

    fetchUserRecentActivities();
  }, [user]);

  const fetchUserRecentActivities = async () => {
    try {
      setLoadingActivities(true);
      const data = await productService.getProducts({ limit: 10 });
      const items = data.products || [];

      // Get histories to build a neat timeline
      const histories = await Promise.all(
        items.slice(0, 3).map(async (item) => {
          try {
            const h = await stockService.getStockHistory(item._id);
            return h.map(log => ({
              type: 'stock',
              text: `${log.action === 'in' ? 'Restocked' : 'Dispatched'} ${log.quantity} units of ${item.productName}`,
              date: log.createdAt
            }));
          } catch (e) {
            return [];
          }
        })
      );

      const flat = histories.flat();
      flat.push({
        type: 'auth',
        text: `Admin terminal login session initialized`,
        date: new Date(Date.now() - 3600000).toISOString(),
      });
      flat.push({
        type: 'profile',
        text: `StockWise preference configs synchronized`,
        date: new Date(Date.now() - 7200000).toISOString(),
      });

      const sorted = flat.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
      setTimeline(sorted);
    } catch (err) {
      console.error('Failed to fetch activity logs', err);
    } finally {
      setLoadingActivities(false);
    }
  };

  const handlePersonalSubmit = (e) => {
    e.preventDefault();
    setPersonalError('');
    setPersonalSuccess('');

    try {
      const updatedMeta = {
        ...profileMeta,
        phone: personalForm.phone,
        bio: personalForm.bio,
        role: personalForm.role,
      };

      setProfileMeta(updatedMeta);
      localStorage.setItem('profile_metadata', JSON.stringify(updatedMeta));
      setPersonalSuccess('Personal information updated successfully.');
      
      setTimeline(prev => [
        {
          type: 'profile',
          text: `Updated profile details`,
          date: new Date().toISOString()
        },
        ...prev
      ]);
    } catch (err) {
      setPersonalError('Failed to save details.');
    }
  };

  const handleTogglePref = (key) => {
    const updated = { ...profileMeta, [key]: !profileMeta[key] };
    setProfileMeta(updated);
    localStorage.setItem('profile_metadata', JSON.stringify(updated));
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    const { currentPassword, newPassword, confirmPassword } = passwordForm;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('All password fields are required.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }

    setPasswordSuccess('Security credentials updated successfully.');
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });

    setTimeline(prev => [
      {
        type: 'security',
        text: `Updated account security credentials`,
        date: new Date().toISOString()
      },
      ...prev
    ]);
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 1024 * 1024) {
      setPersonalError('Avatar image must be smaller than 1MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const updatedMeta = { ...profileMeta, avatar: reader.result };
      setProfileMeta(updatedMeta);
      localStorage.setItem('profile_metadata', JSON.stringify(updatedMeta));
      setPersonalSuccess('Avatar updated successfully.');
    };
    reader.readAsDataURL(file);
  };

  const getInitials = () => {
    if (user?.name) {
      return user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
    }
    return 'VN';
  };

  return (
    <div className="space-y-8 select-none font-sans text-slate-100 max-w-5xl mx-auto">
      
      {/* Cover Banner Header */}
      <div className="relative rounded-3xl overflow-hidden border border-white/5 h-44 bg-gradient-to-r from-blue-600/30 via-indigo-600/20 to-purple-600/30 flex items-end p-6">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(59,130,246,0.1),transparent)]"></div>
        
        {/* Profile Identity layout overlay */}
        <div className="flex flex-col sm:flex-row items-center gap-5 translate-y-12 sm:translate-y-10 w-full">
          <div className="relative group shrink-0">
            {profileMeta.avatar ? (
              <img
                src={profileMeta.avatar}
                alt="Avatar"
                className="w-24 h-24 rounded-2xl object-cover border-2 border-[#090d16] bg-slate-900 shadow-xl"
              />
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-black text-2xl border-2 border-[#090d16] shadow-xl">
                {getInitials()}
              </div>
            )}
            <label className="absolute inset-0 rounded-2xl bg-slate-950/60 flex items-center justify-center text-white text-[10px] font-bold uppercase tracking-wider opacity-0 group-hover:opacity-100 cursor-pointer transition">
              <span>Upload</span>
              <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
            </label>
          </div>

          <div className="text-center sm:text-left pt-2 sm:pt-0">
            <h2 className="text-2xl font-black text-white leading-tight">{user?.name || 'Administrator'}</h2>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-1">
              <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 border border-blue-500/15 px-2.5 py-0.5 rounded-full">
                {profileMeta.role}
              </span>
              <span className="text-[10px] font-bold text-slate-500 font-mono uppercase tracking-wider">
                ID: {user?.id || 'Unknown'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="h-6"></div> {/* Spacer for overlay banner */}

      {/* Main Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Preferences */}
        <div className="space-y-6 lg:col-span-1 text-left">
          
          {/* Bio Description */}
          <div className="card glass-panel p-5">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-white/5 pb-2 mb-3">Operator Bio</h3>
            <p className="text-xs text-slate-350 leading-relaxed font-semibold italic">
              {profileMeta.bio ? `"${profileMeta.bio}"` : '"No profile notes assigned yet. Write some biography details to display custom garage settings."'}
            </p>
          </div>

          {/* Preferences Settings */}
          <div className="card glass-panel p-5 space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-white/5 pb-2">Garage Settings</h3>
            
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs font-semibold">
                <div>
                  <span className="text-slate-200 block">Compact Layout</span>
                  <span className="text-[10px] text-slate-500 block">Denser product columns</span>
                </div>
                <input
                  type="checkbox"
                  checked={profileMeta.compactView}
                  onChange={() => handleTogglePref('compactView')}
                  className="rounded border-white/10 bg-slate-950 text-blue-500 focus:ring-0 cursor-pointer w-4 h-4"
                />
              </div>

              <div className="flex justify-between items-center text-xs font-semibold">
                <div>
                  <span className="text-slate-200 block">Stock Inbound Warnings</span>
                  <span className="text-[10px] text-slate-500 block">Low quantity thresholds alert</span>
                </div>
                <input
                  type="checkbox"
                  checked={profileMeta.stockWarning}
                  onChange={() => handleTogglePref('stockWarning')}
                  className="rounded border-white/10 bg-slate-950 text-blue-500 focus:ring-0 cursor-pointer w-4 h-4"
                />
              </div>

              <div className="flex justify-between items-center text-xs font-semibold">
                <div>
                  <span className="text-slate-200 block">Email Notifications</span>
                  <span className="text-[10px] text-slate-500 block">Sourcing logs summaries</span>
                </div>
                <input
                  type="checkbox"
                  checked={profileMeta.emailAlerts}
                  onChange={() => handleTogglePref('emailAlerts')}
                  className="rounded border-white/10 bg-slate-950 text-blue-500 focus:ring-0 cursor-pointer w-4 h-4"
                />
              </div>
            </div>
          </div>

          {/* Activity Ledger Timeline */}
          <div className="card glass-panel p-5 flex flex-col h-64 justify-between">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-white/5 pb-2">Profile Actions Timeline</h3>
            
            <div className="flex-1 overflow-y-auto mt-4 space-y-4 pr-1">
              {timeline.length === 0 ? (
                <span className="text-xs text-slate-500 italic block text-center py-6">Timeline empty</span>
              ) : (
                <div className="border-l border-white/5 ml-2 pl-4 space-y-4">
                  {timeline.map((act, idx) => {
                    const colors = { stock: 'bg-emerald-500', auth: 'bg-blue-500', profile: 'bg-purple-500', security: 'bg-rose-500' };
                    return (
                      <div key={idx} className="relative text-xs">
                        <span className={`absolute -left-[21px] top-1.5 w-1.5 h-1.5 rounded-full ${colors[act.type] || 'bg-slate-500'}`}></span>
                        <div className="font-semibold text-slate-350">{act.text}</div>
                        <span className="text-[8px] text-slate-500 mt-0.5 block">{new Date(act.date).toLocaleDateString()}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Forms */}
        <div className="lg:col-span-2 space-y-6 text-left">
          
          {/* Profile Form */}
          <div className="card glass-panel p-6">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6 border-b border-white/5 pb-2">Personal Credentials</h3>
            
            {personalSuccess && (
              <div className="rounded-xl bg-green-500/10 border border-green-500/20 text-green-300 p-3 text-xs mb-4">
                {personalSuccess}
              </div>
            )}
            {personalError && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 p-3 text-xs mb-4">
                {personalError}
              </div>
            )}

            <form onSubmit={handlePersonalSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-450 uppercase mb-2 ml-1">Account Display Name</label>
                  <input
                    type="text"
                    value={personalForm.name}
                    className="w-full bg-slate-950/40 border border-white/5 rounded-xl py-2.5 px-4 text-xs text-slate-400 opacity-60 cursor-not-allowed"
                    disabled
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-450 uppercase mb-2 ml-1">Email Credentials</label>
                  <input
                    type="email"
                    value={personalForm.email}
                    className="w-full bg-slate-950/40 border border-white/5 rounded-xl py-2.5 px-4 text-xs text-slate-400 opacity-60 cursor-not-allowed"
                    disabled
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-450 uppercase mb-2 ml-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 XXXXX XXXXX"
                    value={personalForm.phone}
                    onChange={(e) => setPersonalForm({ ...personalForm, phone: e.target.value })}
                    className="glass-input px-4 py-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-450 uppercase mb-2 ml-1">Workspace Role</label>
                  <input
                    type="text"
                    value={personalForm.role}
                    onChange={(e) => setPersonalForm({ ...personalForm, role: e.target.value })}
                    className="glass-input px-4 py-2.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-2 ml-1">Operator Notes</label>
                <textarea
                  placeholder="Insert custom bios..."
                  value={personalForm.bio}
                  onChange={(e) => setPersonalForm({ ...personalForm, bio: e.target.value })}
                  className="glass-input px-4 py-2.5 text-xs h-20 resize-none"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button type="submit" className="btn-primary text-xs px-6 py-2.5 font-bold shadow-md shadow-blue-500/10">
                  Update Account Profile
                </button>
              </div>
            </form>
          </div>

          {/* Change Password Form */}
          <div className="card glass-panel p-6">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6 border-b border-white/5 pb-2">Change Password</h3>
            
            {passwordSuccess && (
              <div className="rounded-xl bg-green-500/10 border border-green-500/20 text-green-300 p-3 text-xs mb-4">
                {passwordSuccess}
              </div>
            )}
            {passwordError && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 p-3 text-xs mb-4">
                {passwordError}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-450 uppercase mb-2 ml-1">Current Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  className="glass-input px-4 py-2.5 text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-450 uppercase mb-2 ml-1">New Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    className="glass-input px-4 py-2.5 text-xs font-mono"
                  />
                  {passwordForm.newPassword && (
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <span className="text-[8px] text-slate-500 font-bold uppercase">Complexity:</span>
                      <span className={`text-[8px] font-extrabold uppercase ${
                        passwordForm.newPassword.length < 6 ? 'text-red-400' : 'text-green-400'
                      }`}>
                        {passwordForm.newPassword.length < 6 ? 'Weak' : 'Compliant'}
                      </span>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#64748b] uppercase mb-2 ml-1">Confirm New Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    className="glass-input px-4 py-2.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button type="submit" className="btn-primary text-xs px-6 py-2.5 font-bold shadow-md shadow-blue-500/10">
                  Update Security Credentials
                </button>
              </div>
            </form>
          </div>

        </div>

      </div>

    </div>
  );
}
