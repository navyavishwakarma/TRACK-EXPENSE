import React, { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import axios from 'axios';
import { Plus, Pencil, Trash2, Target, CalendarDays, Sparkles, Wallet2, TrendingUp } from 'lucide-react';

const API_BASE = 'https://track-expense-qtz6.onrender.com/api';

const initialForm = {
  name: '',
  targetAmount: '',
  savedAmount: '',
  deadline: '',
  notes: '',
  status: 'active',
};

const GoalsPage = () => {
  const { isDark = false } = useOutletContext();
  const [goals, setGoals] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [contributionInput, setContributionInput] = useState({});

  const authHeaders = () => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const fetchGoals = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/goals/get`, { headers: authHeaders() });
      setGoals(res?.data?.data || []);
    } catch (error) {
      console.error('Failed to fetch goals:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const totals = useMemo(() => {
    const activeGoals = goals.filter((goal) => goal.status === 'active').length;
    const completedGoals = goals.filter((goal) => goal.status === 'completed').length;
    const totalTarget = goals.reduce((sum, goal) => sum + Number(goal.targetAmount || 0), 0);
    const totalSaved = goals.reduce((sum, goal) => sum + Number(goal.savedAmount || 0), 0);
    const overallProgress = totalTarget > 0 ? Math.min(Math.round((totalSaved / totalTarget) * 100), 100) : 0;

    return { activeGoals, completedGoals, totalTarget, totalSaved, overallProgress };
  }, [goals]);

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
        targetAmount: Number(form.targetAmount),
        savedAmount: Number(form.savedAmount || 0),
      };

      if (editingId) {
        await axios.put(`${API_BASE}/goals/update/${editingId}`, payload, { headers: authHeaders() });
      } else {
        await axios.post(`${API_BASE}/goals/add`, payload, { headers: authHeaders() });
      }

      await fetchGoals();
      resetForm();
    } catch (error) {
      console.error('Goal submit failed:', error);
    }
  };

  const startEdit = (goal) => {
    setEditingId(goal._id);
    setForm({
      name: goal.name,
      targetAmount: goal.targetAmount,
      savedAmount: goal.savedAmount,
      deadline: goal.deadline?.slice(0, 10) || '',
      notes: goal.notes || '',
      status: goal.status,
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this goal?')) return;
    try {
      await axios.delete(`${API_BASE}/goals/delete/${id}`, { headers: authHeaders() });
      await fetchGoals();
    } catch (error) {
      console.error('Delete goal failed:', error);
    }
  };

  const handleContribution = async (goalId) => {
    const amount = Number(contributionInput[goalId] || 0);
    if (!amount || amount <= 0) return;
    try {
      await axios.post(`${API_BASE}/goals/contribute/${goalId}`, { amount }, { headers: authHeaders() });
      setContributionInput((prev) => ({ ...prev, [goalId]: '' }));
      await fetchGoals();
    } catch (error) {
      console.error('Contribution failed:', error);
    }
  };

  return (
    <div className={`min-h-screen p-4 md:p-6 transition-colors duration-300 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-gray-50 text-slate-900'}`}>
      <div className={`rounded-3xl border p-5 shadow-sm ${isDark ? 'border-slate-800 bg-slate-900/90' : 'border-gray-200 bg-white'}`}>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Savings Goals Dashboard</h1>
            <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-gray-600'}`}>Set goals, track progress, and add contributions over time.</p>
          </div>
          <button onClick={() => { setShowForm(true); setEditingId(null); setForm(initialForm); }} className="flex items-center justify-center gap-2 rounded-xl bg-teal-500 px-4 py-2 font-semibold text-white transition hover:bg-teal-600">
            <Plus size={18} /> Create Goal
          </button>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {[
            { label: 'Active Goals', value: totals.activeGoals, icon: <Target size={18} /> },
            { label: 'Completed Goals', value: totals.completedGoals, icon: <Sparkles size={18} /> },
            { label: 'Overall Savings', value: `₹${totals.totalSaved.toLocaleString()}`, icon: <Wallet2 size={18} /> },
            { label: 'Overall Progress', value: `${totals.overallProgress}%`, icon: <TrendingUp size={18} /> },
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
          <h2 className="text-xl font-semibold">{editingId ? 'Edit Goal' : 'Create Goal'}</h2>
          <form onSubmit={handleSubmit} className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Goal Name</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Goal Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`}>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="overdue">Overdue</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Target Amount</label>
              <input required type="number" min="0" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Saved Amount</label>
              <input type="number" min="0" value={form.savedAmount} onChange={(e) => setForm({ ...form, savedAmount: e.target.value })} className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Deadline</label>
              <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`} />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium">Notes</label>
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows="3" className={`w-full rounded-xl border px-3 py-2 ${isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`} />
            </div>
            <div className="md:col-span-2 flex gap-3">
              <button type="submit" className="rounded-xl bg-teal-500 px-4 py-2 font-semibold text-white hover:bg-teal-600">{editingId ? 'Save Goal' : 'Create Goal'}</button>
              <button type="button" onClick={resetForm} className={`rounded-xl border px-4 py-2 font-semibold ${isDark ? 'border-slate-700 text-slate-200' : 'border-gray-300 text-slate-700'}`}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="mt-6 grid gap-4">
        {loading ? <p className="text-sm text-slate-500">Loading goals...</p> : goals.map((goal) => {
          const remaining = Math.max(Number(goal.targetAmount || 0) - Number(goal.savedAmount || 0), 0);
          const progressPercent = goal.targetAmount > 0 ? Math.min(Math.round((goal.savedAmount / goal.targetAmount) * 100), 100) : 0;
          const statusColor = goal.status === 'completed' ? 'bg-emerald-500' : goal.status === 'overdue' ? 'bg-amber-500' : 'bg-sky-500';

          return (
            <div key={goal._id} className={`rounded-3xl border p-5 shadow-sm ${isDark ? 'border-slate-800 bg-slate-900/90' : 'border-gray-200 bg-white'}`}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-xl font-semibold">{goal.name}</h3>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold text-white ${statusColor}`}>{goal.status}</span>
                  </div>
                  <div className={`mt-2 flex flex-wrap gap-4 text-sm ${isDark ? 'text-slate-400' : 'text-gray-600'}`}>
                    <span className="flex items-center gap-1"><Target size={16} /> Target ₹{Number(goal.targetAmount || 0).toLocaleString()}</span>
                    <span className="flex items-center gap-1"><Wallet2 size={16} /> Saved ₹{Number(goal.savedAmount || 0).toLocaleString()}</span>
                    <span className="flex items-center gap-1"><CalendarDays size={16} /> {goal.deadline ? new Date(goal.deadline).toLocaleDateString() : 'No deadline'}</span>
                  </div>
                  {goal.notes && <p className={`mt-3 text-sm ${isDark ? 'text-slate-400' : 'text-gray-600'}`}>{goal.notes}</p>}
                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span>Progress</span>
                      <span>{progressPercent}%</span>
                    </div>
                    <div className={`h-3 overflow-hidden rounded-full ${isDark ? 'bg-slate-800' : 'bg-gray-200'}`}>
                      <div className="h-full rounded-full bg-teal-500" style={{ width: `${progressPercent}%` }} />
                    </div>
                  </div>
                </div>

                <div className={`w-full max-w-sm rounded-2xl border p-4 ${isDark ? 'border-slate-800 bg-slate-950/70' : 'border-gray-200 bg-gray-50'}`}>
                  <div className="flex items-center justify-between text-sm">
                    <span>Remaining</span>
                    <span className="font-semibold">₹{remaining.toLocaleString()}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-sm">
                    <span>Contributions</span>
                    <span className="font-semibold">{goal.contributions?.length || 0}</span>
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      value={contributionInput[goal._id] || ''}
                      onChange={(e) => setContributionInput((prev) => ({ ...prev, [goal._id]: e.target.value }))}
                      placeholder="Add amount"
                      className={`w-full rounded-lg border px-3 py-2 text-sm ${isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-gray-300 bg-white text-slate-900'}`}
                    />
                    <button onClick={() => handleContribution(goal._id)} className="rounded-lg bg-teal-500 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-600">Add</button>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button onClick={() => startEdit(goal)} className="flex items-center gap-1 rounded-lg border border-teal-500 px-3 py-2 text-sm font-medium text-teal-500 hover:bg-teal-50"><Pencil size={14} /> Edit</button>
                    <button onClick={() => handleDelete(goal._id)} className="flex items-center gap-1 rounded-lg border border-red-500 px-3 py-2 text-sm font-medium text-red-500 hover:bg-red-50"><Trash2 size={14} /> Delete</button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {!loading && goals.length === 0 && <p className={`rounded-2xl border p-6 text-center ${isDark ? 'border-slate-800 bg-slate-900/70 text-slate-400' : 'border-gray-200 bg-white text-gray-600'}`}>No savings goals yet. Create one to get started.</p>}
      </div>
    </div>
  );
};

export default GoalsPage;
