import React, { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import axios from 'axios';
import { Plus, Pencil, Trash2, Wallet2, Target, CalendarDays, TrendingUp, AlertCircle } from 'lucide-react';
import CategoryMultiSelect from '../components/CategoryMultiSelect';

const API_BASE = 'https://track-expense-qtz6.onrender.com/api';

const initialForm = {
  name: '',
  categories: [],
  originalBudget: '',
  amountSpent: '',
  period: 'monthly',
  startDate: new Date().toISOString().split('T')[0],
  endDate: new Date().toISOString().split('T')[0],
  status: 'active',
};

const BudgetPage = () => {
  const { isDark = false } = useOutletContext();
  const [budgets, setBudgets] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);

  const authHeaders = () => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const fetchBudgets = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/budget/get`, { headers: authHeaders() });
      setBudgets(res?.data?.data || []);
    } catch (error) {
      console.error('Failed to fetch budgets:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, []);

  const totals = useMemo(() => {
    const totalBudget = budgets.reduce((sum, budget) => sum + Number(budget.originalBudget || 0), 0);
    const totalSpent = budgets.reduce((sum, budget) => sum + Number(budget.amountSpent || 0), 0);
    const remainingBudget = Math.max(totalBudget - totalSpent, 0);
    const usagePercent = totalBudget > 0 ? Math.min(Math.round((totalSpent / totalBudget) * 100), 100) : 0;

    return { totalBudget, totalSpent, remainingBudget, usagePercent };
  }, [budgets]);

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const payload = {
        ...form,
        originalBudget: Number(form.originalBudget),
        amountSpent: Number(form.amountSpent || 0),
      };

      if (editingId) {
        await axios.put(`${API_BASE}/budget/update/${editingId}`, payload, { headers: authHeaders() });
      } else {
        await axios.post(`${API_BASE}/budget/add`, payload, { headers: authHeaders() });
      }

      await fetchBudgets();
      resetForm();
    } catch (error) {
      console.error('Budget submit failed:', error);
    }
  };

  const startEdit = (budget) => {
    setEditingId(budget._id);
    setForm({
      name: budget.name,
      categories: Array.isArray(budget.categories) ? budget.categories : [],
      originalBudget: budget.originalBudget,
      amountSpent: budget.amountSpent,
      period: budget.period,
      startDate: budget.startDate?.slice(0, 10) || '',
      endDate: budget.endDate?.slice(0, 10) || '',
      status: budget.status,
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this budget?')) return;
    try {
      await axios.delete(`${API_BASE}/budget/delete/${id}`, { headers: authHeaders() });
      await fetchBudgets();
    } catch (error) {
      console.error('Delete budget failed:', error);
    }
  };

  return (
    <div className={`min-h-screen p-4 md:p-6 transition-colors duration-300 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-gray-50 text-slate-900'}`}>
      <div className={`rounded-3xl border p-5 shadow-sm ${isDark ? 'border-slate-800 bg-slate-900/90' : 'border-gray-200 bg-white'}`}>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Budget Dashboard</h1>
            <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-gray-600'}`}>Plan your spending and track progress across multiple budgets.</p>
          </div>
          <button onClick={() => { setShowForm(true); setEditingId(null); setForm(initialForm); }} className="flex items-center justify-center gap-2 rounded-xl bg-teal-500 px-4 py-2 font-semibold text-white transition hover:bg-teal-600">
            <Plus size={18} /> Create Budget
          </button>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {[
            { label: 'Total Budget', value: `₹${totals.totalBudget.toLocaleString()}`, icon: <Target size={18} /> },
            { label: 'Total Spent', value: `₹${totals.totalSpent.toLocaleString()}`, icon: <TrendingUp size={18} /> },
            { label: 'Remaining Budget', value: `₹${totals.remainingBudget.toLocaleString()}`, icon: <Wallet2 size={18} /> },
            { label: 'Budget Usage %', value: `${totals.usagePercent}%`, icon: <AlertCircle size={18} /> },
          ].map((card) => (
            <div key={card.label} className={`rounded-2xl border p-4 ${isDark ? 'border-slate-800 bg-slate-950/80' : 'border-gray-200 bg-gray-50'}`}>
              <div className="flex items-center justify-between">
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-gray-600'}`}>{card.label}</p>
                <div className="text-teal-500">{card.icon}</div>
              </div>
              <p className="mt-3 text-2xl font-bold">{card.value}</p>
            </div>
          ))}
        </div>
      </div>

      {showForm && (
        <div className={`mt-6 rounded-3xl border p-5 shadow-sm ${isDark ? 'border-slate-800 bg-slate-900/90' : 'border-gray-200 bg-white'}`}>
          <h2 className="text-xl font-semibold">{editingId ? 'Edit Budget' : 'Create Budget'}</h2>
          <form onSubmit={handleSubmit} className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Budget Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`} />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium">Categories</label>
              <CategoryMultiSelect
                value={form.categories}
                onChange={(categories) => setForm({ ...form, categories })}
                isDark={isDark}
                placeholder="Type or select categories"
              />
              <p className={`mt-2 text-xs ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>Pick multiple categories, add custom ones, or remove them with the chips.</p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Original Budget</label>
              <input required type="number" min="0" value={form.originalBudget} onChange={(e) => setForm({ ...form, originalBudget: e.target.value })} className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Amount Spent</label>
              <input type="number" min="0" value={form.amountSpent} onChange={(e) => setForm({ ...form, amountSpent: e.target.value })} className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Budget Period</label>
              <select value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`}>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Budget Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`}>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="paused">Paused</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Start Date</label>
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">End Date</label>
              <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`} />
            </div>
            <div className="md:col-span-2 flex gap-3">
              <button type="submit" className="rounded-xl bg-teal-500 px-4 py-2 font-semibold text-white hover:bg-teal-600">{editingId ? 'Save Budget' : 'Create Budget'}</button>
              <button type="button" onClick={resetForm} className={`rounded-xl border px-4 py-2 font-semibold ${isDark ? 'border-slate-700 text-slate-200' : 'border-gray-300 text-slate-700'}`}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="mt-6 grid gap-4">
        {loading ? <p className="text-sm text-slate-500">Loading budgets...</p> : budgets.map((budget) => {
          const spent = Number(budget.amountSpent || 0);
          const original = Number(budget.originalBudget || 0);
          const remaining = Math.max(original - spent, 0);
          const usagePercent = original > 0 ? Math.min(Math.round((spent / original) * 100), 100) : 0;
          const statusColor = budget.status === 'active' ? 'bg-emerald-500' : budget.status === 'paused' ? 'bg-amber-500' : 'bg-slate-500';

          return (
            <div key={budget._id} className={`rounded-3xl border p-5 shadow-sm ${isDark ? 'border-slate-800 bg-slate-900/90' : 'border-gray-200 bg-white'}`}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-xl font-semibold">{budget.name}</h3>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold text-white ${statusColor}`}>{budget.status}</span>
                  </div>
                  <div className={`mt-2 flex flex-wrap gap-4 text-sm ${isDark ? 'text-slate-400' : 'text-gray-600'}`}>
                    <span className="flex items-center gap-1"><Target size={16} /> {Array.isArray(budget.categories) && budget.categories.length > 0 ? budget.categories.join(', ') : 'No categories'}</span>
                    <span className="flex items-center gap-1"><CalendarDays size={16} /> {budget.period}</span>
                    <span className="flex items-center gap-1"><CalendarDays size={16} /> {new Date(budget.startDate).toLocaleDateString()} - {new Date(budget.endDate).toLocaleDateString()}</span>
                  </div>
                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span>Progress</span>
                      <span>{usagePercent}%</span>
                    </div>
                    <div className={`h-3 overflow-hidden rounded-full ${isDark ? 'bg-slate-800' : 'bg-gray-200'}`}>
                      <div className="h-full rounded-full bg-teal-500" style={{ width: `${usagePercent}%` }} />
                    </div>
                  </div>
                </div>

                <div className={`w-full max-w-sm rounded-2xl border p-4 ${isDark ? 'border-slate-800 bg-slate-950/70' : 'border-gray-200 bg-gray-50'}`}>
                  <div className="flex items-center justify-between text-sm">
                    <span>Original Budget</span>
                    <span className="font-semibold">₹{original.toLocaleString()}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-sm">
                    <span>Amount Spent</span>
                    <span className="font-semibold">₹{spent.toLocaleString()}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-sm">
                    <span>Amount Remaining</span>
                    <span className="font-semibold">₹{remaining.toLocaleString()}</span>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button onClick={() => startEdit(budget)} className="flex items-center gap-1 rounded-lg border border-teal-500 px-3 py-2 text-sm font-medium text-teal-500 hover:bg-teal-50"><Pencil size={14} /> Edit</button>
                    <button onClick={() => handleDelete(budget._id)} className="flex items-center gap-1 rounded-lg border border-red-500 px-3 py-2 text-sm font-medium text-red-500 hover:bg-red-50"><Trash2 size={14} /> Delete</button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {!loading && budgets.length === 0 && <p className={`rounded-2xl border p-6 text-center ${isDark ? 'border-slate-800 bg-slate-900/70 text-slate-400' : 'border-gray-200 bg-white text-gray-600'}`}>No budgets yet. Create one to get started.</p>}
      </div>
    </div>
  );
};

export default BudgetPage;
