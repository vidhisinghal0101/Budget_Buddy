import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import API_URL from '../config/api'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'
import { getCache, setCache } from '../utils/cache'
import CategoryBadge from '../components/CategoryBadge'
import { ListSkeleton } from '../components/Skeletons'

export default function Transactions({ setIsAuthenticated }) {
  const navigate = useNavigate()
  const { currency } = useTheme()
  const { showToast } = useToast()
  const cachedTx = getCache('transactions_default')
  const [transactions, setTransactions] = useState(cachedTx?.transactions || [])
  const [recurringRules, setRecurringRules] = useState(getCache('recurringRules') || [])
  const [customCategories, setCustomCategories] = useState(getCache('customCategories') || [])
  const [stats, setStats] = useState(getCache('txStats') || null)
  const [loading, setLoading] = useState(!cachedTx)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [isRecurring, setIsRecurring] = useState(false)
  const [frequency, setFrequency] = useState('monthly')
  const searchInputRef = useRef(null)

  // Filters
  const [search, setSearch] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [sortBy, setSortBy] = useState('date')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)

  // Form data
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    type: 'expense',
    category: '',
    description: ''
  })

  const defaultCategories = ['Food', 'Transport', 'Bills', 'Shopping', 'Entertainment', 'Healthcare', 'Salary', 'Other']
  const categories = [...new Set([...defaultCategories, ...customCategories.map(c => c.name)])]

  useEffect(() => {
    fetchTransactions()
    fetchStats()
  }, [search, minAmount, maxAmount, typeFilter, categoryFilter, sortBy, order, page])

  useEffect(() => {
    fetchCustomCategories()
    fetchRecurringRules()
  }, [])

  // Keyboard shortcuts: '/' focuses search, 'N' opens Add Transaction
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey) return
      if (e.key === '/') {
        e.preventDefault()
        searchInputRef.current?.focus()
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault()
        setEditingId(null)
        setIsRecurring(false)
        setFormData({ name: '', amount: '', type: 'expense', category: '', description: '' })
        setShowModal(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const fetchCustomCategories = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/category`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include'
      })
      if (res.ok) {
        const data = await res.json()
        setCustomCategories(data || [])
        setCache('customCategories', data || [])
      }
    } catch {}
  }

  const fetchRecurringRules = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/recurring`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include'
      })
      if (res.ok) {
        const data = await res.json()
        setRecurringRules(data || [])
        setCache('recurringRules', data || [])
      }
    } catch {}
  }

  const handleToggleRecurring = async (rule) => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/recurring/${rule.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        credentials: 'include',
        body: JSON.stringify({ active: !rule.active })
      })
      if (res.ok) {
        showToast(rule.active ? 'Recurring rule paused' : 'Recurring rule resumed')
        fetchRecurringRules()
      }
    } catch {
      showToast('Failed to update recurring rule', 'error')
    }
  }

  const handleDeleteRecurring = async (id) => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/recurring/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include'
      })
      if (res.ok) {
        showToast('Recurring rule deleted')
        fetchRecurringRules()
      }
    } catch {
      showToast('Failed to delete recurring rule', 'error')
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setIsAuthenticated?.(false)
    navigate('/')
  }

  const fetchTransactions = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        handleLogout()
        return
      }
      const params = new URLSearchParams({
        page,
        limit: 10,
        sortBy,
        order,
        ...(search && { search }),
        ...(minAmount && { minAmount }),
        ...(maxAmount && { maxAmount }),
        ...(typeFilter && { type: typeFilter }),
        ...(categoryFilter && { category: categoryFilter })
      })

      const response = await fetch(`${API_URL}/api/transaction?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (response.status === 401 || response.status === 403) {
        handleLogout()
        return
      }
      const data = await response.json()
      const list = data.transactions || []
      setTransactions(list)
      setPagination(data.pagination)
      if (!search && !minAmount && !maxAmount && !typeFilter && !categoryFilter && page === 1) {
        setCache('transactions_default', { transactions: list, pagination: data.pagination })
      }
      setLoading(false)
    } catch (error) {
      console.error(error)
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) return
      const response = await fetch(`${API_URL}/api/transaction/stats/summary`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (response.status === 401 || response.status === 403) {
        handleLogout()
        return
      }
      const data = await response.json()
      setStats(data)
      setCache('txStats', data)
    } catch (error) {
      console.error(error)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem('token')
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      }

      if (!editingId && isRecurring) {
        const response = await fetch(`${API_URL}/api/recurring`, {
          method: 'POST',
          headers,
          credentials: 'include',
          body: JSON.stringify({
            ...formData,
            frequency,
            nextRunDate: new Date().toISOString()
          })
        })
        if (response.ok) {
          setShowModal(false)
          setIsRecurring(false)
          setFrequency('monthly')
          setFormData({ name: '', amount: '', type: 'expense', category: '', description: '' })
          showToast(`Recurring ${frequency} rule created`)
          fetchRecurringRules()
          fetchTransactions()
          fetchStats()
          return
        }
      }

      const url = editingId
        ? `${API_URL}/api/transaction/${editingId}`
        : `${API_URL}/api/transaction`

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        setShowModal(false)
        setEditingId(null)
        setIsRecurring(false)
        setFormData({ name: '', amount: '', type: 'expense', category: '', description: '' })
        showToast(editingId ? 'Transaction updated' : 'Transaction added')
        fetchTransactions()
        fetchStats()
      }
    } catch (error) {
      console.error(error)
      showToast('Failed to save transaction', 'error')
    }
  }

  const handleDelete = (id) => {
    setDeleteId(id)
  }

  const confirmDelete = async () => {
    if (!deleteId) return
    try {
      const token = localStorage.getItem('token')
      await fetch(`${API_URL}/api/transaction/${deleteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      setDeleteId(null)
      showToast('Transaction deleted')
      fetchTransactions()
      fetchStats()
    } catch (error) {
      console.error(error)
      setDeleteId(null)
    }
  }

  const handleEdit = (transaction) => {
    setEditingId(transaction.id)
    setFormData({
      name: transaction.name,
      amount: transaction.amount,
      type: transaction.type,
      category: transaction.category,
      description: transaction.description || ''
    })
    setShowModal(true)
  }

  const resetFilters = () => {
    setSearch('')
    setMinAmount('')
    setMaxAmount('')
    setTypeFilter('')
    setCategoryFilter('')
    setPage(1)
  }

  // Removed if (loading) return

  return (
    <div className="min-h-screen pb-16">

      {loading ? (
        <ListSkeleton cards={4} />
      ) : (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="glass-card p-6">
              <p className="text-sm text-muted">Total Income</p>
              <p className="text-2xl font-bold text-income">{currency.symbol}{stats.totalIncome.toFixed(2)}</p>
            </div>
            <div className="glass-card p-6">
              <p className="text-sm text-muted">Total Expenses</p>
              <p className="text-2xl font-bold text-expense">{currency.symbol}{stats.totalExpenses.toFixed(2)}</p>
            </div>
            <div className="glass-card p-6">
              <p className="text-sm text-muted">Balance</p>
              <p className="text-2xl font-bold text-balance">{currency.symbol}{stats.balance.toFixed(2)}</p>
            </div>
            <div className="glass-card p-6">
              <p className="text-sm text-muted">Estimated In-Hand</p>
              <p className="text-2xl font-bold text-in-hand">{currency.symbol}{stats.estimatedInHand.toFixed(2)}</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="glass-card p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search transactions... (Press /)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-4 py-2 border border-main rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
            />
            <input
              type="number"
              placeholder="Min amount"
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value)}
              className="px-4 py-2 border border-main rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
            />
            <input
              type="number"
              placeholder="Max amount"
              value={maxAmount}
              onChange={(e) => setMaxAmount(e.target.value)}
              className="px-4 py-2 border border-main rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
            />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-4 py-2 border border-main rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none"
            >
              <option value="">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-4 items-center">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-4 py-2 border border-main rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none"
            >
              <option value="">All Categories</option>
              {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 border border-main rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none"
            >
              <option value="date">Sort by Date</option>
              <option value="amount">Sort by Amount</option>
              <option value="name">Sort by Name</option>
            </select>
            <select
              value={order}
              onChange={(e) => setOrder(e.target.value)}
              className="px-4 py-2 border border-main rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none"
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
            <button
              onClick={resetFilters}
              className="px-4 py-2 bg-white text-gray-900 border border-main rounded-lg hover:bg-gray-100 transition-colors"
            >
              Reset Filters
            </button>
            <button
              onClick={() => {
                setEditingId(null)
                setFormData({ name: '', amount: '', type: 'expense', category: '', description: '' })
                setShowModal(true)
              }}
              className="px-4 py-2 bg-primary text-inverse rounded-lg hover:opacity-90 transition-opacity ml-auto font-medium"
            >
              + Add Transaction
            </button>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="glass-card overflow-hidden">
          {transactions.length === 0 ? (
            <div className="p-12 text-center space-y-4">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto text-2xl">
                🧾
              </div>
              <div>
                <h3 className="text-lg font-bold text-main">No Transactions Found</h3>
                <p className="text-sm text-muted mt-1">
                  {search || typeFilter || categoryFilter ? 'Try adjusting your filters or search query.' : 'Log your first income or expense to get started.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingId(null)
                  setIsRecurring(false)
                  setFormData({ name: '', amount: '', type: 'expense', category: '', description: '' })
                  setShowModal(true)
                }}
                className="px-5 py-2.5 bg-primary text-white rounded-xl font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
              >
                + Add Transaction
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-bg-main border-b border-main">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-muted tracking-wide">Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-muted tracking-wide">Amount</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-muted tracking-wide">Type</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-muted tracking-wide">Category</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-muted tracking-wide">Date</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-muted tracking-wide">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-main text-sm">
                  {transactions.map(t => (
                    <tr key={t.id} className="hover:bg-bg-main transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-main">{t.name}</td>
                      <td className={`px-6 py-4 text-sm font-semibold tabular-nums ${t.type === 'income' ? 'text-income' : 'text-expense'}`}>
                        {currency.symbol}{t.amount.toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-sm font-medium capitalize ${t.type === 'income' ? 'bg-income/10 text-income' : 'bg-expense/10 text-expense'}`}>
                          {t.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-main">
                        <CategoryBadge category={t.category} customCategories={customCategories} />
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-muted tabular-nums">{new Date(t.date).toLocaleDateString()}</td>
                      <td className="px-6 py-4 text-sm">
                        <div className="inline-flex items-center gap-4">
                          <button onClick={() => handleEdit(t)} className="text-blue-500 hover:text-blue-700 transition-colors font-medium">Edit</button>
                          <button onClick={() => handleDelete(t.id)} className="text-red-500 hover:text-red-700 transition-colors font-medium">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex justify-center items-center space-x-6 mt-8">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 bg-surface text-main border border-main rounded-lg disabled:opacity-30 hover:bg-bg-main transition-colors"
            >
              Previous
            </button>
            <span className="text-muted font-medium">Page {page} of {pagination.totalPages}</span>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={page >= pagination.totalPages}
              className="px-4 py-2 bg-surface text-main border border-main rounded-lg disabled:opacity-30 hover:bg-bg-main transition-colors"
            >
              Next
            </button>
          </div>
        )}

        {/* Recurring Bills & Income */}
        <section className="mt-10 glass-card p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-lg font-bold text-main">Recurring Bills & Income</h2>
              <p className="text-sm text-muted mt-1">
                Automatically logged on schedule when due (salary, rent, subscriptions).
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingId(null)
                setIsRecurring(true)
                setFrequency('monthly')
                setFormData({ name: '', amount: '', type: 'expense', category: '', description: '' })
                setShowModal(true)
              }}
              className="px-4 py-2 rounded-xl bg-primary/15 text-primary hover:bg-primary/25 text-sm font-semibold transition-all self-start sm:self-auto"
            >
              + Add Recurring
            </button>
          </div>

          {recurringRules.length === 0 ? (
            <p className="text-sm text-muted">
              No recurring transactions yet. Enable "Repeat automatically" when adding a transaction!
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recurringRules.map((rule) => (
                <div
                  key={rule.id}
                  className={`p-4 rounded-2xl border border-main/60 bg-surface/60 flex flex-col justify-between gap-3 text-sm ${!rule.active ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-main text-sm">{rule.name}</p>
                      <p className="text-sm text-muted">{rule.category} • {rule.frequency}</p>
                    </div>
                    <span className={`font-semibold text-sm tabular-nums ${rule.type === 'income' ? 'text-income' : 'text-expense'}`}>
                      {rule.type === 'income' ? '+' : '-'}{currency.symbol}{Number(rule.amount).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-main/40 text-sm">
                    <span className="text-muted">
                      Next: {new Date(rule.nextRunDate).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleRecurring(rule)}
                        className="font-semibold text-primary hover:opacity-80"
                      >
                        {rule.active ? 'Pause' : 'Resume'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRecurring(rule.id)}
                        className="font-semibold text-red-500 hover:opacity-80"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="glass-card p-8 max-w-md w-full shadow-2xl animate-in fade-in zoom-in duration-200">
            <h2 className="text-2xl font-bold mb-6 text-main">{editingId ? 'Edit' : 'Add'} Transaction</h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-muted mb-1">Transaction Name</label>
                <input
                  type="text"
                  placeholder="e.g. Grocery Shopping"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-main rounded-xl bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted mb-1">Amount ({currency.symbol})</label>
                <input
                  type="number"
                  step="any"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-4 py-2.5 border border-main rounded-xl bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none transition-all"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-muted mb-1">Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-4 py-2.5 border border-main rounded-xl bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none"
                    required
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-muted mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2.5 border border-main rounded-xl bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none"
                    required
                  >
                    <option value="">Select</option>
                    {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-muted mb-1">Description (Optional)</label>
                <textarea
                  placeholder="Notes about this transaction..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2.5 border border-main rounded-xl bg-white text-gray-900 focus:ring-2 focus:ring-primary outline-none transition-all"
                  rows="3"
                />
              </div>
              {!editingId && (
                <div className="p-3.5 rounded-xl border border-main/70 bg-surface/50 space-y-3">
                  <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-main">
                    <input
                      type="checkbox"
                      checked={isRecurring}
                      onChange={(e) => setIsRecurring(e.target.checked)}
                      className="w-4 h-4 accent-purple-600 rounded"
                    />
                    Repeat automatically (Recurring Bill / Income)
                  </label>
                  {isRecurring && (
                    <div>
                      <label className="block text-xs font-bold text-muted uppercase tracking-wider mb-1">Frequency</label>
                      <select
                        value={frequency}
                        onChange={(e) => setFrequency(e.target.value)}
                        className="w-full px-3 py-2 border border-main rounded-lg bg-white text-gray-900 text-sm outline-none"
                      >
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="yearly">Yearly</option>
                      </select>
                    </div>
                  )}
                </div>
              )}
              <div className="flex space-x-4 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-primary text-white py-3 rounded-xl hover:opacity-90 transition-opacity font-bold shadow-lg shadow-primary/20"
                >
                  {editingId ? 'Update' : 'Add'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    setEditingId(null)
                  }}
                  className="flex-1 bg-surface text-main border border-main py-3 rounded-xl hover:bg-bg-main transition-colors font-bold"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="glass-card p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-bold text-main mb-2">Delete Transaction</h3>
            <p className="text-sm text-muted mb-6">Are you sure you want to delete this transaction?</p>
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 rounded-xl border border-main text-muted hover:text-main hover:bg-main/5 transition-all text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-red-600 text-white hover:bg-red-700 transition-all text-sm font-bold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

