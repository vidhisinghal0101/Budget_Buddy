import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Login from './pages/Login'
import Signup from './pages/Signup'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Budget from './pages/Budget'
import CurrencyConverter from './pages/CurrencyConverter'
import Savings from './pages/Savings'
import Settings from './pages/Settings'
import Landing from './pages/Landing'
import AIChatbot from './components/AIChatbot'
import Navbar from './components/Navbar'

// Keep Navbar mounted once across tab switches so it never flickers or re-renders
function AuthenticatedLayout({ setIsAuthenticated }) {
  return (
    <>
      <Navbar setIsAuthenticated={setIsAuthenticated} />
      <Outlet />
    </>
  )
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!localStorage.getItem('token')
  })

  // Global Parallax Scroll Listener
  useEffect(() => {
    const handleScroll = () => {
      document.body.style.setProperty('--scroll-y', `${window.scrollY}px`);
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      {isAuthenticated && <div className="background-overlay"></div>}
      <Routes>
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login setIsAuthenticated={setIsAuthenticated} />}
        />
        <Route
          path="/signup"
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Signup setIsAuthenticated={setIsAuthenticated} />}
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route
          path="/onboarding"
          element={isAuthenticated ? <Onboarding setIsAuthenticated={setIsAuthenticated} /> : <Navigate to="/login" replace />}
        />

        {/* Shared Navbar layout for instant tab switching */}
        <Route
          element={isAuthenticated ? <AuthenticatedLayout setIsAuthenticated={setIsAuthenticated} /> : <Navigate to="/" replace />}
        >
          <Route path="/dashboard" element={<Dashboard setIsAuthenticated={setIsAuthenticated} />} />
          <Route path="/transactions" element={<Transactions setIsAuthenticated={setIsAuthenticated} />} />
          <Route path="/budget" element={<Budget setIsAuthenticated={setIsAuthenticated} />} />
          <Route path="/savings" element={<Savings setIsAuthenticated={setIsAuthenticated} />} />
          <Route path="/converter" element={<CurrencyConverter setIsAuthenticated={setIsAuthenticated} />} />
          <Route path="/settings" element={<Settings setIsAuthenticated={setIsAuthenticated} />} />
        </Route>

        <Route path="/" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Landing />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {isAuthenticated && <AIChatbot />}
    </Router>
  )
}

export default App
