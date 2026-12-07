import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import API_URL from '../config/api'
import ThemeToggle from '../components/ThemeToggle'
import { useToast } from '../context/ToastContext'

export default function Signup({ setIsAuthenticated }) {
  const { showToast } = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  // Calculate password strength
  const getPasswordStrength = () => {
    let score = 0
    if (!password) return 0
    if (password.length > 5) score += 1
    if (password.length > 8) score += 1
    if (/[A-Z]/.test(password)) score += 1
    if (/[0-9]/.test(password)) score += 1
    if (/[^A-Za-z0-9]/.test(password)) score += 1
    return Math.min(score, 4)
  }

  const strength = getPasswordStrength()
  const strengthColors = ['bg-muted', 'bg-expense', 'bg-in-hand', 'bg-income', 'bg-primary']
  const strengthLabels = ['Too Weak', 'Weak', 'Fair', 'Good', 'Strong']

  const handleSignup = async (e) => {
    e.preventDefault()
    setError('')

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`${API_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, password })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Signup failed')
      }

      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      setIsAuthenticated(true)
      showToast('Account created! Let’s personalize your setup.')
      navigate('/onboarding')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg-main flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      {/* Subtle Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-primary/15 blur-[140px] rounded-full pointer-events-none" />

      <ThemeToggle className="absolute top-6 right-6 z-50" />

      {/* Centered Google-Style Card */}
      <div className="relative z-10 w-full max-w-[460px] bg-surface/95 backdrop-blur-xl border border-main/80 rounded-3xl p-8 sm:p-11 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.45)]">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center justify-center space-x-2.5 mb-6 group">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-lg shadow-primary/25 group-hover:scale-105 transition-transform">
              <span className="text-lg font-black text-white">₹</span>
            </div>
            <span className="text-xl font-bold tracking-tight text-main">Budget Buddy</span>
          </Link>

          <h1 className="text-2xl sm:text-3xl font-bold text-main tracking-tight">Create your account</h1>
          <p className="text-sm text-muted mt-1.5">to continue to Budget Buddy</p>
        </div>

        {error && (
          <div className="mb-6 bg-expense/10 border border-expense/30 text-expense px-4 py-3 rounded-xl text-sm font-medium text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1.5">Full Name</label>
            <input
              type="text"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-white text-gray-900 border border-main/70 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all placeholder:text-gray-400"
              placeholder="John Doe"
              required
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1.5">Email Address</label>
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white text-gray-900 border border-main/70 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all placeholder:text-gray-400"
              placeholder="you@example.com"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1.5">Password</label>
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white text-gray-900 border border-main/70 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all placeholder:text-gray-400"
              placeholder="Min. 6 characters"
              required
            />
            {password.length > 0 && (
              <div className="flex items-center space-x-2 mt-2">
                <div className="flex-1 flex gap-1 h-1.5 rounded-full overflow-hidden bg-main/20">
                  {[1, 2, 3, 4].map((level) => (
                    <div key={level} className={`h-full flex-1 ${strength >= level ? strengthColors[strength] : 'bg-transparent'}`} />
                  ))}
                </div>
                <span className={`text-xs font-semibold ${strength > 0 ? strengthColors[strength].replace('bg-', 'text-') : 'text-muted'}`}>
                  {strengthLabels[strength]}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1.5">Confirm Password</label>
            <input
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-white text-gray-900 border border-main/70 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all placeholder:text-gray-400"
              placeholder="Repeat password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-primary hover:bg-primary-hover text-white py-3.5 rounded-xl font-semibold text-base shadow-lg shadow-primary/25 transition-all active:scale-[0.99] disabled:opacity-70"
          >
            {loading ? (
              <div className="flex items-center justify-center gap-2 h-6">
                <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '-0.3s' }}></div>
                <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '-0.15s' }}></div>
                <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
              </div>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-main/50 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="text-primary hover:text-primary-hover font-semibold transition-colors">
            Sign in instead
          </Link>
        </div>
      </div>
    </div>
  )
}
