import { useNavigate, useLocation } from 'react-router-dom';
import API_URL from '../config/api';
import ThemeSelector from './ThemeSelector';
import { useTheme } from '../context/ThemeContext';
import { clearCache } from '../utils/cache';

const NAV_ITEMS = [
  {
    label: 'Dashboard',
    path: '/dashboard',
    subtitle: 'Overview',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    )
  },
  {
    label: 'Transactions',
    path: '/transactions',
    subtitle: 'History & Bills',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    )
  },
  {
    label: 'Budget',
    path: '/budget',
    subtitle: 'Monthly Limits',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
      </svg>
    )
  },
  {
    label: 'Converter',
    path: '/converter',
    subtitle: 'Live FX Rates',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
      </svg>
    )
  },
  {
    label: 'Vaults',
    path: '/savings',
    subtitle: 'Savings Goals',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    )
  },
  {
    label: 'Settings',
    path: '/settings',
    subtitle: 'Profile & Tags',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    )
  }
];

export default function Navbar({ setIsAuthenticated }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { currency } = useTheme();

  const isActive = (path) =>
    location.pathname === path || (path === '/dashboard' && location.pathname === '/');

  const handleLogout = async () => {
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch {
      // Proceed with local cleanup even if request fails
    }
    clearCache();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated?.(false);
    navigate('/');
  };

  return (
    <>
      {/* Top Bar: Brand + Theme & Logout */}
      <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3 pb-2">
        <nav className="max-w-7xl mx-auto bg-surface/85 backdrop-blur-xl border border-main/70 rounded-2xl shadow-[0_8px_32px_-8px_rgba(0,0,0,0.28)] transition-all duration-300">
          <div className="px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between min-h-[72px] py-2.5 gap-4">
              {/* Brand Logo -> Dashboard (stays on left, unchanged size) */}
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="flex items-center space-x-3 cursor-pointer group focus:outline-none shrink-0 self-start md:self-auto"
              >
                <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/30 ring-2 ring-primary/20 group-hover:scale-105 transition-transform">
                  <span className="text-white font-extrabold text-lg">{currency.symbol}</span>
                </div>
                <div className="flex flex-col text-left leading-tight">
                  <span className="text-base font-extrabold tracking-tight text-main group-hover:text-primary transition-colors">
                    Budget Buddy
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">
                    Finance OS
                  </span>
                </div>
              </button>

              {/* Centered Bigger Theme & Currency Controls */}
              <div className="flex-1 flex items-center justify-center">
                <ThemeSelector />
              </div>

              {/* Rightmost Logout Button */}
              <div className="flex items-center justify-end shrink-0">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-red-400 hover:text-white hover:bg-red-500/90 border border-red-500/30 rounded-xl transition-all shadow-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </nav>
      </header>

      {/* Separate Floating Navigation Cards Below Navbar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-3 pb-1">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`group flex items-center gap-3 p-3.5 rounded-2xl border backdrop-blur-xl transition-all duration-200 text-left ${
                  active
                    ? 'bg-primary text-white border-primary shadow-xl shadow-primary/25 -translate-y-0.5'
                    : 'bg-surface/80 text-main border-main/70 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.25)] hover:-translate-y-1 hover:border-primary/40 hover:bg-surface'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-primary/10 text-primary group-hover:bg-primary/20'
                  }`}
                >
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <p className={`text-sm font-bold truncate ${active ? 'text-white' : 'text-main'}`}>
                    {item.label}
                  </p>
                  <p className={`text-[11px] truncate ${active ? 'text-white/80' : 'text-muted'}`}>
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
