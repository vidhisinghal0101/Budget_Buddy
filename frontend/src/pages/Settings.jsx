import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API_URL from '../config/api';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { getCache, setCache } from '../utils/cache';
import { ListSkeleton } from '../components/Skeletons';

const COLOR_OPTIONS = [
  '#8b5cf6',
  '#10b981',
  '#3b82f6',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#14b8a6',
  '#6366f1'
];

export default function Settings({ setIsAuthenticated }) {
  const navigate = useNavigate();
  const { currency } = useTheme();
  const { showToast } = useToast();

  const cachedSettings = getCache('settings');
  const [loading, setLoading] = useState(!cachedSettings);
  const [email, setEmail] = useState(cachedSettings?.email || '');
  const [name, setName] = useState(cachedSettings?.name || '');
  const [salary, setSalary] = useState(cachedSettings?.salary || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Security PIN state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPin, setNewPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);

  // Custom Categories state
  const [categories, setCategories] = useState(cachedSettings?.categories || []);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState('expense');
  const [catColor, setCatColor] = useState(COLOR_OPTIONS[0]);
  const [savingCat, setSavingCat] = useState(false);

  // Delete account modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const getHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  };

  const fetchData = async () => {
    try {
      const [meRes, catRes] = await Promise.all([
        fetch(`${API_URL}/api/auth/me`, { headers: getHeaders(), credentials: 'include' }),
        fetch(`${API_URL}/api/category`, { headers: getHeaders(), credentials: 'include' })
      ]);

      if (meRes.status === 401 || meRes.status === 403) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setIsAuthenticated?.(false);
        navigate('/login');
        return;
      }

      let nextEmail = email;
      let nextName = name;
      let nextSalary = salary;
      let nextCategories = categories;

      if (meRes.ok) {
        const userData = await meRes.json();
        nextEmail = userData.email || '';
        nextName = userData.name || '';
        nextSalary = userData.salary != null ? String(userData.salary) : '';
        setEmail(nextEmail);
        setName(nextName);
        setSalary(nextSalary);
      }

      if (catRes.ok) {
        nextCategories = (await catRes.json()) || [];
        setCategories(nextCategories);
      }

      setCache('settings', {
        email: nextEmail,
        name: nextName,
        salary: nextSalary,
        categories: nextCategories
      });
      setCache('customCategories', nextCategories);
    } catch (error) {
      console.error(error);
      showToast('Failed to load settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          name,
          salary: salary === '' ? 0 : parseFloat(salary)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update profile');

      const stored = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({ ...stored, ...data }));
      showToast('Profile updated');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePin = async (e) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      showToast('Recovery PIN must be 4 digits', 'error');
      return;
    }
    setSavingPin(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          pin: newPin,
          currentPassword
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update PIN');

      setCurrentPassword('');
      setNewPin('');
      showToast('4-digit recovery PIN updated');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPin(false);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setSavingCat(true);
    try {
      const res = await fetch(`${API_URL}/api/category`, {
        method: 'POST',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          name: catName.trim(),
          type: catType,
          color: catColor
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add category');

      setCategories((prev) => [...prev, data]);
      setCatName('');
      showToast(`Category "${data.name}" added`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (id, label) => {
    try {
      const res = await fetch(`${API_URL}/api/category/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Failed to delete category');
      setCategories((prev) => prev.filter((c) => c.id !== id));
      showToast(`Category "${label}" removed`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError('');
    if (!deletePassword) {
      setDeleteError('Please enter your password');
      return;
    }
    setDeleteLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/delete-account`, {
        method: 'DELETE',
        headers: getHeaders(),
        credentials: 'include',
        body: JSON.stringify({ password: deletePassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete account');

      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setIsAuthenticated?.(false);
      navigate('/');
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="min-h-screen pb-16">

      {loading ? (
        <ListSkeleton cards={2} />
      ) : (
        <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-main tracking-tight">Profile & Settings</h1>
            <p className="text-secondary mt-1">Manage your personal details and custom categories.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Profile Details */}
            <section className="glass-card p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-xl font-bold text-main">Personal Profile</h2>
                <p className="text-xs text-muted mt-1">{email}</p>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-4 py-3 border border-main rounded-xl bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">
                    Monthly Salary ({currency.symbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    placeholder="50000"
                    className="w-full px-4 py-3 border border-main rounded-xl bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full bg-primary hover:bg-primary-hover text-white py-3 rounded-xl font-bold text-sm shadow-lg shadow-primary/20 transition-all disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </form>
            </section>

            {/* Security / Recovery PIN */}
            <section className="glass-card p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-xl font-bold text-main">Recovery PIN</h2>
                <p className="text-xs text-muted mt-1">Update the 4-digit PIN used for password recovery.</p>
              </div>

              <form onSubmit={handleUpdatePin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Current Password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    required
                    className="w-full px-4 py-3 border border-main rounded-xl bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">New 4-Digit PIN</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    required
                    className="w-full px-4 py-3 border border-main rounded-xl bg-white text-gray-900 text-center text-xl tracking-[0.75em] focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPin || newPin.length !== 4}
                  className="w-full bg-primary hover:bg-primary-hover text-white py-3 rounded-xl font-bold text-sm shadow-lg shadow-primary/20 transition-all disabled:opacity-60"
                >
                  {savingPin ? 'Updating PIN...' : 'Update Recovery PIN'}
                </button>
              </form>
            </section>
          </div>

          {/* Custom Categories */}
          <section className="glass-card p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-bold text-main">Custom Categories</h2>
              <p className="text-xs text-muted mt-1">
                Create your own categories and colors to use in Transactions, Budgets, and Recurring Bills.
              </p>
            </div>

            <form onSubmit={handleAddCategory} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-4">
                <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Category Name</label>
                <input
                  type="text"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Subscriptions, Pets, Gym"
                  required
                  className="w-full px-4 py-2.5 border border-main rounded-xl bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none text-sm"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Type</label>
                <select
                  value={catType}
                  onChange={(e) => setCatType(e.target.value)}
                  className="w-full px-4 py-2.5 border border-main rounded-xl bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none text-sm"
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                  <option value="both">Both</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1.5">Color</label>
                <div className="flex items-center gap-2 py-1.5">
                  {COLOR_OPTIONS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCatColor(hex)}
                      className={`w-6 h-6 rounded-full transition-transform ${catColor === hex ? 'ring-2 ring-white ring-offset-2 ring-offset-surface scale-110' : 'opacity-75 hover:opacity-100'}`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Select color ${hex}`}
                    />
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={savingCat}
                  className="w-full bg-primary hover:bg-primary-hover text-white py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-primary/20 transition-all disabled:opacity-60"
                >
                  {savingCat ? 'Adding...' : '+ Add'}
                </button>
              </div>
            </form>

            {categories.length === 0 ? (
              <p className="text-sm text-muted italic">No custom categories yet. Add one above!</p>
            ) : (
              <div className="flex flex-wrap gap-3 pt-2">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-surface border border-main/70 text-sm font-semibold text-main"
                  >
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                    <span>{cat.name}</span>
                    <span className="text-[11px] uppercase tracking-wider text-muted">({cat.type})</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat.id, cat.name)}
                      className="text-muted hover:text-red-500 font-bold ml-1 transition-colors"
                      aria-label={`Delete ${cat.name}`}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Danger Zone */}
          <section className="glass-card p-6 sm:p-8 border border-red-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-red-500">Danger Zone</h2>
              <p className="text-xs text-muted mt-1">
                Permanently delete your account, transactions, budgets, vaults, and custom categories.
              </p>
            </div>
            <button
              type="button"
              onClick={() => { setShowDeleteModal(true); setDeletePassword(''); setDeleteError(''); }}
              className="px-5 py-2.5 rounded-xl border border-red-500/40 text-red-500 hover:bg-red-500/10 transition-all font-bold text-xs tracking-wider uppercase shrink-0"
            >
              Delete Account
            </button>
          </section>
        </main>
      )}

      {/* Delete Account Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="glass-card p-8 max-w-md w-full shadow-2xl border border-red-500/20">
            <h2 className="text-2xl font-bold text-main text-center">Delete Account</h2>
            <p className="text-sm text-muted mt-2 text-center mb-6">
              This will permanently remove all your data. This action <span className="font-bold text-red-500">cannot be undone</span>.
            </p>

            {deleteError && (
              <div className="bg-red-500/10 border border-red-500/25 text-red-500 px-4 py-3 rounded-xl text-sm mb-4">
                {deleteError}
              </div>
            )}

            <div className="mb-6">
              <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-2">
                Enter your password to confirm
              </label>
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="w-full px-4 py-3 border border-main rounded-xl bg-white text-gray-900 focus:ring-2 focus:ring-red-500 outline-none text-sm"
                placeholder="Your password"
                autoFocus
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-3 rounded-xl border border-main text-muted hover:text-main hover:bg-main/5 transition-all text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleteLoading}
                className="flex-1 py-3 rounded-xl bg-red-600 text-white hover:bg-red-700 transition-all font-bold text-sm disabled:opacity-50"
              >
                {deleteLoading ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
