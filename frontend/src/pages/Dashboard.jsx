import React, { useEffect, useState, useMemo } from "react";
import { dashboardStyles, trendStyles, chartStyles } from "../assets/dummyStyles";
import { GAUGE_COLORS, COLORS, INCOME_CATEGORY_ICONS, EXPENSE_CATEGORY_ICONS} from "../assets/color";
import { useOutletContext } from "react-router-dom";
import axios from "axios";
import { ArrowDown, ArrowUp, BarChart2, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, TrendingUp as ProfitIcon, PieChart as PieChartIcon, PiggyBank, Plus, RotateCcw, Search, ShoppingCart, SlidersHorizontal, TrendingDown, TrendingUp, Wallet, IndianRupeeIcon, X } from "lucide-react";
import { getTimeFrameRange, getPreviousTimeFrameRange, calculateData } from "../components/Helpers";
import { frame } from "framer-motion";
import FinancialCard from "../components/FinancialCard";
import GaugeCard from "../components/GaugeCard";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import AddTransactionModal from "../components/Add";

const API_BASE = "https://track-expense-qtz6.onrender.com/api";

const getAuthHeader = () => {
  const token =
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    localStorage.getItem("authToken");

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
};


//to convert date to ISO timeline
function toIsoWithClientTime(dateValue) {
  if (!dateValue) {
    return new Date().toISOString();
  }

  if (typeof dateValue === "string" && dateValue.length === 10) {
    const now = new Date();
    const hhmmss = now.toTimeString().slice(0, 8);
    const combined = new Date(`${dateValue}T${hhmmss}`);
    return combined.toISOString();
  }

  try {
    return new Date(dateValue).toISOString();
  } catch (err) {
    return new Date().toISOString();
  }
}

const getDateInputKey = (dateValue) => {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const ADVANCED_FILTER_CATEGORIES = [
  "Food",
  "Housing",
  "Transport",
  "Shopping",
  "Entertainment",
  "Utilities",
  "Healthcare",
  "Salary",
  "Freelance",
  "Other",
];


const Dashboard = () => {
  const { 
    transactions: outletTransactions = [], 
    timeFrame = "monthly", 
    setTimeFrame = () => {},
    refreshTransactions,
    isDark = false,
  } = useOutletContext();

  const [showModal, setShowModal] = useState(false);
  const [gaugeData, setGaugeData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [overviewMeta, setOverviewMeta] = useState({});
  const [showAllIncome, setShowAllIncome] = useState(false);
  const [showAllExpense, setShowAllExpense] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarRange, setCalendarRange] = useState("this-month");
  const [advancedFilters, setAdvancedFilters] = useState({
    exactDate: "",
    startDate: "",
    endDate: "",
    category: "all",
    minAmount: "",
    maxAmount: "",
    type: "all",
    search: "",
    sort: "newest",
  });

  const [newTransaction, setNewTransaction] = useState({
    date: new Date().toISOString().split("T")[0],
    description: "",
    amount: "",
    type: "expense",
    category: "Food",
    notes: "",
    favorite: false,
    pinned: false,
  });

  const timeFrameRange = useMemo(() => getTimeFrameRange(timeFrame), [timeFrame]);
  const prevTimeFrameRange = useMemo(() => getPreviousTimeFrameRange(timeFrame), [timeFrame]);

  const isDateInRange = (date, start, end) => {
    const transactionDate = new Date(date);
    const startDate = new Date(start);
    const endDate = new Date(end);
    transactionDate.setHours(0, 0, 0, 0);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);
    
    return transactionDate >= startDate && transactionDate <= endDate;
  };

  const filteredTransactions = useMemo(
    () => (outletTransactions || []).filter((t) => 
      isDateInRange(t.date, timeFrameRange.start, timeFrameRange.end)
    ),
    [outletTransactions, timeFrameRange]
  );

  const prevFilteredTransactions = useMemo(
    () => (outletTransactions || []).filter((t) => 
      isDateInRange(t.date, prevTimeFrameRange.start, prevTimeFrameRange.end)
    ),
    [outletTransactions, prevTimeFrameRange]
  );

  const currentTimeFrameData = useMemo(() => {
    const data = calculateData(filteredTransactions);
    data.savings = data.income - data.expenses;
    return data;
  }, [filteredTransactions]);

  const prevTimeFrameData = useMemo(() => {
    const data = calculateData(prevFilteredTransactions);
    data.savings = data.income - data.expenses;
    return data;
  }, [prevFilteredTransactions]);

  useEffect(() => {
    const maxValues = {
      income: Math.max(currentTimeFrameData.income, 5000),
      expenses: Math.max(currentTimeFrameData.expenses, 3000),
      savings: Math.max(Math.abs(currentTimeFrameData.savings), 2000),
    };

    setGaugeData([
      { name: "Income", value: currentTimeFrameData.income, max: maxValues.income },
      { name: "Spent", value: currentTimeFrameData.expenses, max: maxValues.expenses },
      { name: "Savings", value: currentTimeFrameData.savings, max: maxValues.savings },
    ]);
  }, [currentTimeFrameData, timeFrame]);

  const displayIncome =
    timeFrame === "monthly" && typeof overviewMeta.monthlyIncome === "number"
      ? overviewMeta.monthlyIncome
      : currentTimeFrameData.income;

  const displayExpenses =
    timeFrame === "monthly" && typeof overviewMeta.monthlyExpense === "number"
      ? overviewMeta.monthlyExpense
      : currentTimeFrameData.expenses;

  const displaySavings =
    timeFrame === "monthly" && typeof overviewMeta.savings === "number"
      ? overviewMeta.savings
      : currentTimeFrameData.savings;

  const expenseChange = useMemo(() => {
    const prev = prevTimeFrameData.expenses;
    const curr = displayExpenses;
    if (!prev) {
      if (!curr) return 0;
      return 100;
    }
    return Math.round(((curr - prev) / prev) * 100);
  }, [prevTimeFrameData, displayExpenses]);

  const financialOverviewData = useMemo(() => {
    if (
      timeFrame === "monthly" &&
      overviewMeta.expenseDistribution &&
      Array.isArray(overviewMeta.expenseDistribution) &&
      overviewMeta.expenseDistribution.length > 0
    ) {
      return overviewMeta.expenseDistribution.map((d) => ({
        name: d.category,
        value: Math.round(Number(d.amount) || 0),
      }));
    }

    const categories = {};
    filteredTransactions.forEach((transaction) => {
      if (transaction.type === "expense") {
        categories[transaction.category] =
          (categories[transaction.category] || 0) + Number(transaction.amount);
      }
    });

    return Object.keys(categories).map((category) => ({
      name: category,
      value: Math.round(categories[category]),
    }));
  }, [filteredTransactions, overviewMeta, timeFrame]);

  const topSpendingCategories = useMemo(() => {
    const currentCategories = {};
    const previousCategories = {};

    filteredTransactions.forEach((transaction) => {
      if (transaction.type === "expense") {
        currentCategories[transaction.category] =
          (currentCategories[transaction.category] || 0) + Number(transaction.amount || 0);
      }
    });

    prevFilteredTransactions.forEach((transaction) => {
      if (transaction.type === "expense") {
        previousCategories[transaction.category] =
          (previousCategories[transaction.category] || 0) + Number(transaction.amount || 0);
      }
    });

    const total = Object.values(currentCategories).reduce((sum, value) => sum + value, 0);

    return Object.entries(currentCategories)
      .map(([category, amount]) => {
        const previousAmount = previousCategories[category] || 0;
        const change =
          previousAmount > 0
            ? Math.round(((amount - previousAmount) / previousAmount) * 100)
            : amount > 0
            ? 100
            : 0;

        return {
          category,
          amount: Math.round(amount),
          percentage: total > 0 ? Math.round((amount / total) * 100) : 0,
          change,
        };
      })
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  }, [filteredTransactions, prevFilteredTransactions]);

  //build server-provided recent list
  const serverRecent = overviewMeta.recentTransactions || [];
  const serverRecentIncome = serverRecent
    .filter((t) => t.type === "income")
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.date) - new Date(a.date);
    });
  const serverRecentExpense = serverRecent
    .filter((t) => t.type === "expense")
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.date) - new Date(a.date);
    });

  const incomeTransactions = useMemo(
    () => filteredTransactions
      .filter((t) => t.type === "income")
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.date) - new Date(a.date);
      }),
    [filteredTransactions]
  );

  const expenseTransactions = useMemo(
    () => filteredTransactions
      .filter((t) => t.type === "expense")
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.date) - new Date(a.date);
      }),
    [filteredTransactions]
  );

  const categoryOptions = useMemo(() => {
    const categories = new Set(ADVANCED_FILTER_CATEGORIES);
    filteredTransactions.forEach((transaction) => {
      if (transaction.category) categories.add(transaction.category);
    });
    return Array.from(categories).sort((a, b) => a.localeCompare(b));
  }, [filteredTransactions]);

  const resetAdvancedFilters = () => {
    setShowAllIncome(false);
    setShowAllExpense(false);
    setAdvancedFilters({
      exactDate: "",
      startDate: "",
      endDate: "",
      category: "all",
      minAmount: "",
      maxAmount: "",
      type: "all",
      search: "",
      sort: "newest",
    });
  };

  const handleAdvancedFilterChange = (field, value) => {
    setShowAllIncome(false);
    setShowAllExpense(false);
    setAdvancedFilters((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const filterAndSortTransactions = useMemo(() => {
    const exactDate = advancedFilters.exactDate;
    const startDate = advancedFilters.startDate;
    const endDate = advancedFilters.endDate;
    const minAmount = advancedFilters.minAmount === "" ? null : Number(advancedFilters.minAmount);
    const maxAmount = advancedFilters.maxAmount === "" ? null : Number(advancedFilters.maxAmount);
    const search = advancedFilters.search.trim().toLowerCase();

    return filteredTransactions
      .filter((transaction) => {
        const transactionDateKey = getDateInputKey(transaction.date);
        const amount = Math.abs(Number(transaction.amount || 0));

        if (advancedFilters.type !== "all" && transaction.type !== advancedFilters.type) return false;
        if (advancedFilters.category !== "all" && transaction.category !== advancedFilters.category) return false;
        if (exactDate && transactionDateKey !== exactDate) return false;
        if (startDate && transactionDateKey < startDate) return false;
        if (endDate && transactionDateKey > endDate) return false;
        if (minAmount !== null && amount < minAmount) return false;
        if (maxAmount !== null && amount > maxAmount) return false;
        if (search && !String(transaction.description || "").toLowerCase().includes(search)) return false;

        return true;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;

        if (advancedFilters.sort === "oldest") {
          return new Date(a.date) - new Date(b.date);
        }

        if (advancedFilters.sort === "highest") {
          return Math.abs(Number(b.amount || 0)) - Math.abs(Number(a.amount || 0));
        }

        if (advancedFilters.sort === "lowest") {
          return Math.abs(Number(a.amount || 0)) - Math.abs(Number(b.amount || 0));
        }

        return new Date(b.date) - new Date(a.date);
      });
  }, [advancedFilters, filteredTransactions]);

  const activeAdvancedFilterCount = useMemo(
    () =>
      [
        advancedFilters.exactDate,
        advancedFilters.startDate,
        advancedFilters.endDate,
        advancedFilters.category !== "all" ? advancedFilters.category : "",
        advancedFilters.minAmount,
        advancedFilters.maxAmount,
        advancedFilters.type !== "all" ? advancedFilters.type : "",
        advancedFilters.search.trim(),
        advancedFilters.sort !== "newest" ? advancedFilters.sort : "",
      ].filter(Boolean).length,
    [advancedFilters],
  );

  const incomeListForDisplay = filterAndSortTransactions.filter(
    (transaction) => transaction.type === "income"
  );

  const expenseListForDisplay = filterAndSortTransactions.filter(
    (transaction) => transaction.type === "expense"
  );

  const displayedIncome = showAllIncome 
    ? incomeListForDisplay 
    : incomeListForDisplay.slice(0, 3);

  const displayedExpense = showAllExpense 
    ? expenseListForDisplay 
    : expenseListForDisplay.slice(0, 3);

  const getCalendarRangeBounds = (preset) => {
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);

    if (preset === "this-week") {
      const startOfWeek = new Date(start);
      startOfWeek.setDate(start.getDate() - start.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      return { start: startOfWeek, end: now };
    }

    if (preset === "last-week") {
      const startOfLastWeek = new Date(start);
      startOfLastWeek.setDate(start.getDate() - start.getDay() - 7);
      startOfLastWeek.setHours(0, 0, 0, 0);
      const endOfLastWeek = new Date(startOfLastWeek);
      endOfLastWeek.setDate(startOfLastWeek.getDate() + 6);
      endOfLastWeek.setHours(23, 59, 59, 999);
      return { start: startOfLastWeek, end: endOfLastWeek };
    }

    if (preset === "this-month") {
      const startOfMonth = new Date(start.getFullYear(), start.getMonth(), 1);
      startOfMonth.setHours(0, 0, 0, 0);
      return { start: startOfMonth, end: now };
    }

    if (preset === "last-month") {
      const startOfLastMonth = new Date(start.getFullYear(), start.getMonth() - 1, 1);
      startOfLastMonth.setHours(0, 0, 0, 0);
      const endOfLastMonth = new Date(start.getFullYear(), start.getMonth(), 0);
      endOfLastMonth.setHours(23, 59, 59, 999);
      return { start: startOfLastMonth, end: endOfLastMonth };
    }

    if (preset === "this-year") {
      const startOfYear = new Date(start.getFullYear(), 0, 1);
      startOfYear.setHours(0, 0, 0, 0);
      return { start: startOfYear, end: now };
    }

    if (preset === "last-year") {
      const startOfLastYear = new Date(start.getFullYear() - 1, 0, 1);
      startOfLastYear.setHours(0, 0, 0, 0);
      const endOfLastYear = new Date(start.getFullYear() - 1, 11, 31, 23, 59, 59, 999);
      return { start: startOfLastYear, end: endOfLastYear };
    }

    return { start: null, end: null };
  };

  const calendarTransactions = useMemo(() => {
    const { start, end } = getCalendarRangeBounds(calendarRange);
    return (outletTransactions || []).filter((transaction) => {
      if (!start || !end) return true;
      const transactionDate = new Date(transaction.date);
      transactionDate.setHours(0, 0, 0, 0);
      return transactionDate >= start && transactionDate <= end;
    });
  }, [outletTransactions, calendarRange]);

  const transactionsByDate = useMemo(() => {
    const grouped = new Map();
    calendarTransactions.forEach((transaction) => {
      const dayKey = new Date(transaction.date).toISOString().slice(0, 10);
      if (!grouped.has(dayKey)) {
        grouped.set(dayKey, []);
      }
      grouped.get(dayKey).push(transaction);
    });
    return grouped;
  }, [calendarTransactions]);

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const leadingDays = firstDay.getDay();
    const prevMonthDays = new Date(year, month, 0).getDate();
    const days = [];

    for (let i = leadingDays - 1; i >= 0; i -= 1) {
      const date = new Date(year, month - 1, prevMonthDays - i);
      days.push({ date, isCurrentMonth: false });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(year, month, day);
      days.push({ date, isCurrentMonth: true });
    }

    while (days.length % 7 !== 0) {
      const lastDay = days[days.length - 1].date;
      const nextDate = new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate() + 1);
      days.push({ date: nextDate, isCurrentMonth: false });
    }

    return days.map((entry) => ({
      ...entry,
      key: entry.date.toISOString().slice(0, 10),
      transactions: transactionsByDate.get(entry.date.toISOString().slice(0, 10)) || [],
    }));
  }, [calendarMonth, transactionsByDate]);

  const selectedDateTransactions = useMemo(() => {
    const key = selectedDate.toISOString().slice(0, 10);
    return transactionsByDate.get(key) || [];
  }, [selectedDate, transactionsByDate]);

  const selectedDateIncome = useMemo(() =>
    selectedDateTransactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [selectedDateTransactions]
  );

  const selectedDateExpenses = useMemo(() =>
    selectedDateTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [selectedDateTransactions]
  );

// fetch server side data 
const fetchDashboardOverview = async () => {
    try{
        setLoading(true);
        const res = await axios.get(`${API_BASE}/dashboard`, {
            headers: getAuthHeader(),
        });

        if(res?.data?.success){
            const data = res.data.data;


            const recent = (data.recentTransactions || []).map((item) => {
            const typeFromServer =
                item.type || (item.category ? "expense" : "income");
            const amountNum = Number(item.amount) || 0;

            const isoDate = item.date
                ? new Date(item.date).toISOString()
                : item.createdAt
                ? new Date(item.createdAt).toISOString()
                : new Date().toISOString();

            return {
                id: item._id || item.id || Date.now() + Math.random(),
                date: isoDate,
                description:
                item.description ||
                item.note ||
                item.title ||
                (typeFromServer === "income"
                    ? item.source || "Income"
                    : item.category || "Expense"),
                amount: amountNum,
                type: typeFromServer,
                category:
                item.category ||
                (typeFromServer === "income" ? "Salary" : "Other"),
                notes: item.notes || "",
                favorite: Boolean(item.favorite),
                pinned: Boolean(item.pinned),
                raw: item,
                };
            });

        setOverviewMeta((prev) => ({
          ...prev,
          monthlyIncome: Number(data.monthlyIncome || 0),
          monthlyExpense: Number(data.monthlyExpense || 0),
          savings:
            typeof data.savings !== "undefined"
              ? Number(data.savings)
              : Number(data.monthlyIncome || 0) - Number(data.monthlyExpense || 0),
          savingsRate:
            typeof data.savingsRate !== "undefined" ? data.savingsRate : null,
          spendByCategory: data.spendByCategory || {},
          expenseDistribution: data.expenseDistribution || [],
          recentTransactions: recent,
        }));

        if (timeFrame === "monthly") {
          const monthlyIncome = Number(data.monthlyIncome || 0);
          const monthlyExpense = Number(data.monthlyExpense || 0);
          const savings =
            typeof data.savings !== "undefined"
              ? Number(data.savings)
              : monthlyIncome - monthlyExpense;

          const maxValues = {
            income: Math.max(monthlyIncome, 5000),
            expenses: Math.max(monthlyExpense, 3000),
            savings: Math.max(Math.abs(savings), 2000),
          };

          setGaugeData([
            { name: "Income", value: monthlyIncome, max: maxValues.income },
            { name: "Spent", value: monthlyExpense, max: maxValues.expenses },
            { name: "Savings", value: savings, max: maxValues.savings },
          ]);
        }
      } else {
        console.warn("Dashboard endpoint returned success:false", res?.data);
      }
    } catch (err) {
      console.error("Failed to fetch dashboard overview:", err?.response || err.message || err);
    } finally {
        setLoading(false);
    }
};

useEffect(() => {
    fetchDashboardOverview();
}, [timeFrame]);

//add/edit or delete
const handleAddTransaction = async () => {
    if(!newTransaction.description || !newTransaction.amount) return;

    const payload = {
        date: toIsoWithClientTime(newTransaction.date),
        description: newTransaction.description,
        amount: parseFloat(newTransaction.amount),
        category: newTransaction.category,
        notes: newTransaction.notes || "",
        favorite: Boolean(newTransaction.favorite),
        pinned: Boolean(newTransaction.pinned),
    };

    try{
        setLoading(true);
        if(newTransaction.type === "income"){
            await axios.post(`${API_BASE}/income/add`, payload, {
                headers: getAuthHeader(),
            });
        } else {
            await axios.post(`${API_BASE}/expense/add`, payload,{
                headers: getAuthHeader(),
            });
        }
        await refreshTransactions();
        await fetchDashboardOverview();

        setNewTransaction({
            date: new Date().toISOString().split("T")[0],
            description: "",
            amount: "",
            type: "expense",
            category: "Food",
            notes: "",
            favorite: false,
            pinned: false,
        }); setShowModal(false);
    } catch (err){
        console.error("Failed to add Transactions:", err?.response || err.message || err);
    } finally{
        setLoading(false);
    }
};



    return (
        <div className={dashboardStyles.container}>
            {/*Header */}
            <div className={dashboardStyles.headerContainer}>
                <div className={dashboardStyles.headerContent}>
                    <div>
                        <h1 className={dashboardStyles.headerTitle}>Finance Dashboard</h1>
                        <p className={dashboardStyles.headerSubtitle}>
                            Track your income and expenses 
                        </p>
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                      <button
                          onClick={() => setShowModal(true)}
                          className={dashboardStyles.addButton}
                      >
                          <Plus size={20} />
                          Add Transaction
                      </button>
                      <button
                        onClick={() => setShowCalendarModal(true)}
                        className={`rounded-full p-2.5 ${isDark ? "bg-slate-800 text-slate-200" : "bg-gray-100 text-slate-700"}`}
                        aria-label="View transactions by date"
                      >
                        <CalendarDays size={18} />
                      </button>
                    </div>
                </div>

                <div className={dashboardStyles.timeFrameContainer}>
                    <div className={dashboardStyles.timeFrameWrapper}>
                        {["daily", "weekly", "monthly"].map((frame) => (
                            <button
                                key = {frame}
                                onClick={() => setTimeFrame(frame)}
                                className={dashboardStyles.timeFrameButton(timeFrame===frame)}
                            >
                                {frame.charAt(0).toUpperCase() + frame.slice(1)}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className={dashboardStyles.summaryGrid}>
                <FinancialCard icon={
                    <div className={dashboardStyles.walletIconContainer}>
                        <Wallet className=" w-5 h-5 text-teal-600" />
                    </div>
                } label = "Total Balance" value={`₹${Math.round(displayIncome-displayExpenses).toLocaleString()}`}
                additionalContent={
                    <div className=" flex items-center gap-2 mt-2 text-sm">
                        <span className={dashboardStyles.balanceBadge}>
                            +₹{Math.round(displayIncome).toLocaleString()}
                        </span>
                        <span className={dashboardStyles.expenseBadge}>
                            -₹{Math.round(displayExpenses).toLocaleString()}
                        </span>
                    </div>
                } />

                <FinancialCard icon={
                    <div className={dashboardStyles.arrowDownIconContainer}>
                        <ArrowDown className=" w-5 h-5 text-orange-600" />
                    </div>
                } 
                label = {`${timeFrameRange.label} Expenses`}
                value={`₹${Math.round(displayExpenses).toLocaleString()}`}
                additionalContent={
                    <div 
                        className={` mt-2 text-xs flex items-center gap-1 ${
                            expenseChange >= 0 ? trendStyles.positive : trendStyles.negative
                        }`}
                    >
                        {expenseChange >=0 ? (
                            <TrendingUp className= " w-4 h-4"/>
                        ) : (
                            <TrendingDown className=" w-4 h-4" />
                        )}
                        <span>
                            {Math.abs(expenseChange)}%{" "}
                            {expenseChange >= 0 ? "increase" : "decrease"} from{" "}
                            {prevTimeFrameRange.label}
                        </span>
                    </div>
                    
                } 
                />

                <FinancialCard icon={
                    <div className={dashboardStyles.piggyBankIconContainer}>
                        <PiggyBank className=" w-5 h-5 text-cyan-600" />
                    </div>
                } 
                label = {`${timeFrameRange.label} Savings`}
                value={`₹${Math.round(displaySavings).toLocaleString()}`}
                additionalContent={
                    <div className=" mt-2 text-xs text-cyan-600 flex items-center gap-2">
                        <div className=" flex items-center gap-1">
                            <BarChart2 className=" w-4 h-4"/>
                            <span>
                                {displayIncome > 0 
                                    ? Math.round((displaySavings/displayIncome)*100) 
                                    : 0}
                                % of income 
                            </span>
                        </div>

                        {typeof overviewMeta.savingsRate === "number" && (
                            <span 
                                className={`px-2 py-1 rounded-full text-xs font-medium ${
                                    overviewMeta.savingsRate < 0
                                        ? trendStyles.negativeRate
                                        : trendStyles.positiveRate
                                }`}
                            >
                                {overviewMeta.savingsRate}%
                            </span>
                        )}
                    </div>
                } 
                />

            </div>

            {showCalendarModal && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3"
                onClick={() => setShowCalendarModal(false)}
              >
                <div
                  className={`w-full max-w-2xl rounded-2xl border p-4 shadow-2xl ${isDark ? "border-slate-800 bg-slate-900" : "border-gray-200 bg-white"}`}
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className={`text-lg font-semibold ${isDark ? "text-slate-100" : "text-slate-800"}`}>
                        Transactions by date
                      </h3>
                      <p className={`mt-1 text-sm ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                        Income, expenses, and details for the selected day.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowCalendarModal(false)}
                      className={`rounded-full p-2 ${isDark ? "bg-slate-800 text-slate-200" : "bg-gray-100 text-slate-700"}`}
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <select
                      value={calendarRange}
                      onChange={(event) => {
                        const nextRange = event.target.value;
                        setCalendarRange(nextRange);
                        if (nextRange === "select") {
                          setCalendarMonth(new Date());
                          setSelectedDate(new Date());
                          return;
                        }
                        const bounds = getCalendarRangeBounds(nextRange);
                        if (bounds.start) {
                          setCalendarMonth(bounds.start);
                          setSelectedDate(bounds.end || bounds.start);
                        }
                      }}
                      className={`rounded-lg border px-2 py-1.5 text-sm ${isDark ? "border-slate-700 bg-slate-800 text-slate-200" : "border-gray-300 bg-white text-slate-700"}`}
                    >
                      <option value="this-week">This week</option>
                      <option value="last-week">Last week</option>
                      <option value="this-month">This month</option>
                      <option value="last-month">Last month</option>
                      <option value="this-year">This year</option>
                      <option value="last-year">Last year</option>
                      <option value="all-history">All history</option>
                      <option value="select">Select</option>
                    </select>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}
                        className={`rounded-full p-1.5 ${isDark ? "bg-slate-800 text-slate-200" : "bg-gray-100 text-slate-700"}`}
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <span className={`text-sm font-medium ${isDark ? "text-slate-200" : "text-slate-700"}`}>
                        {calendarMonth.toLocaleDateString("en", { month: "long", year: "numeric" })}
                      </span>
                      <button
                        onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}
                        className={`rounded-full p-1.5 ${isDark ? "bg-slate-800 text-slate-200" : "bg-gray-100 text-slate-700"}`}
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                      <div key={day} className="py-1">{day}</div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-2">
                    {calendarDays.map((day) => {
                      const isSelected = selectedDate.toISOString().slice(0, 10) === day.key;
                      const hasTransactions = day.transactions.length > 0;
                      return (
                        <button
                          key={day.key}
                          onClick={() => setSelectedDate(day.date)}
                          className={`flex min-h-12 flex-col rounded-xl border p-1.5 text-left transition ${
                            isSelected
                              ? "border-teal-500 bg-teal-500/10"
                              : isDark
                                ? "border-slate-800 bg-slate-950/40 hover:bg-slate-800"
                                : "border-gray-200 bg-white hover:bg-gray-50"
                          } ${!day.isCurrentMonth ? (isDark ? "opacity-40" : "opacity-50") : ""}`}
                        >
                          <span className={`text-xs font-semibold ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                            {day.date.getDate()}
                          </span>
                          {hasTransactions && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              <span className="rounded-full bg-emerald-100 px-1 py-0.5 text-[8px] text-emerald-700">
                                {day.transactions.filter((t) => t.type === "income").length} In
                              </span>
                              <span className="rounded-full bg-orange-100 px-1 py-0.5 text-[8px] text-orange-700">
                                {day.transactions.filter((t) => t.type === "expense").length} Ex
                              </span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
                    <div className={`rounded-xl border p-3 ${isDark ? "border-slate-800 bg-slate-950/40" : "border-gray-200 bg-gray-50"}`}>
                      <div className="flex items-center justify-between">
                        <h4 className={`font-semibold ${isDark ? "text-slate-100" : "text-slate-800"}`}>
                          {selectedDate.toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric" })}
                        </h4>
                        <span className={`text-sm ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                          {selectedDateTransactions.length} transactions
                        </span>
                      </div>

                      <div className="mt-3 space-y-2">
                        {selectedDateTransactions.length > 0 ? (
                          selectedDateTransactions
                            .sort((a, b) => new Date(b.date) - new Date(a.date))
                            .map((transaction) => (
                              <div key={transaction.id || `${transaction.description}-${transaction.amount}`} className={`flex items-center justify-between rounded-xl p-3 ${isDark ? "bg-slate-900/70" : "bg-white"}`}>
                                <div>
                                  <p className={`text-sm font-medium ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                                    {transaction.description}
                                  </p>
                                  <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                                    {transaction.category}
                                  </p>
                                </div>
                                <span className={transaction.type === "income" ? "text-emerald-600" : "text-orange-600"}>
                                  {transaction.type === "income" ? "+" : "-"}₹{Math.abs(Number(transaction.amount || 0)).toLocaleString()}
                                </span>
                              </div>
                            ))
                        ) : (
                          <div className={`rounded-xl border border-dashed p-4 text-sm ${isDark ? "border-slate-700 text-slate-400" : "border-gray-300 text-slate-500"}`}>
                            No transactions on this date.
                          </div>
                        )}
                      </div>
                    </div>

                    <div className={`rounded-xl border p-3 ${isDark ? "border-slate-800 bg-slate-950/40" : "border-gray-200 bg-gray-50"}`}>
                      <h4 className={`font-semibold ${isDark ? "text-slate-100" : "text-slate-800"}`}>Daily summary</h4>
                      <div className="mt-3 space-y-2">
                        <div className={`rounded-xl p-3 ${isDark ? "bg-emerald-500/10" : "bg-emerald-50"}`}>
                          <div className="flex items-center gap-2 text-emerald-600">
                            <ArrowUp className="h-4 w-4" />
                            <span className="text-sm font-medium">Income</span>
                          </div>
                          <p className={`mt-2 text-xl font-semibold ${isDark ? "text-slate-100" : "text-slate-800"}`}>
                            ₹{Math.round(selectedDateIncome).toLocaleString()}
                          </p>
                        </div>
                        <div className={`rounded-xl p-3 ${isDark ? "bg-orange-500/10" : "bg-orange-50"}`}>
                          <div className="flex items-center gap-2 text-orange-600">
                            <ArrowDown className="h-4 w-4" />
                            <span className="text-sm font-medium">Expenses</span>
                          </div>
                          <p className={`mt-2 text-xl font-semibold ${isDark ? "text-slate-100" : "text-slate-800"}`}>
                            ₹{Math.round(selectedDateExpenses).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Gauges*/}
            <div className={dashboardStyles.gaugeGrid}>
                {gaugeData.map((gauge) => (
                    <GaugeCard 
                        key= {gauge.name} 
                        gauge={gauge} 
                        colorInfo={GAUGE_COLORS [gauge.name]}
                        timeFrameLabel={timeFrameRange.label}
                        isDark={isDark}
                    />
                ))}

            </div>

    {/* Expense distribution pie - Hidden on mobile */}
      <div className={dashboardStyles.pieChartContainer}>
        <div className={dashboardStyles.pieChartHeader}>
          <h3 className={dashboardStyles.pieChartTitle}>
            <PieChartIcon className="w-6 h-6 text-teal-500" />
            Expense Distribution
            <span className={dashboardStyles.listSubtitle}> ({timeFrameRange.label})</span>
          </h3>
        </div>

        <div className={dashboardStyles.pieChartHeight}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart className={chartStyles.pieChart}>
              <Pie
                data={financialOverviewData}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={110}
                paddingAngle={2}
                dataKey="value"
                label={({ name, percent }) =>
                  `${name}: ${Math.round(percent * 100)}%`
                }
                labelLine={false}
              >
                {financialOverviewData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                    stroke="#fff"
                    strokeWidth={2}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => [`₹${Math.round(value).toLocaleString()}`, "Amount"]}
                contentStyle={dashboardStyles.tooltipContent}
                itemStyle={dashboardStyles.tooltipItem}
              />
              <Legend
                layout="horizontal"
                verticalAlign="bottom"
                align="center"
                formatter={(v) => (
                  <span className={dashboardStyles.legendText}>{v}</span>
                )}
                iconSize={10}
                iconType="circle"
                wrapperStyle={dashboardStyles.legendWrapper}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mb-8 rounded-xl border border-gray-100 bg-white p-5 shadow-sm lg:-mx-5 xl:-mx-3">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="flex items-center gap-3 text-xl font-bold text-gray-800">
            <BarChart2 className="h-6 w-6 text-orange-500" />
            Top Spending Categories
            <span className={dashboardStyles.listSubtitle}> ({timeFrameRange.label})</span>
          </h3>
          <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
            Top 5 categories
          </span>
        </div>

        {topSpendingCategories.length > 0 ? (
          <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topSpendingCategories}
                  layout="vertical"
                  margin={{ top: 8, right: 28, left: 12, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#6b7280", fontSize: 12 }}
                    tickFormatter={(value) => `INR ${Number(value).toLocaleString("en-IN")}`}
                  />
                  <YAxis
                    dataKey="category"
                    type="category"
                    width={92}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#374151", fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      name === "amount"
                        ? `INR ${Math.round(value).toLocaleString("en-IN")}`
                        : `${value}%`,
                      name === "amount" ? "Amount" : "Share",
                    ]}
                    contentStyle={dashboardStyles.tooltipContent}
                  />
                  <Bar dataKey="amount" radius={[0, 8, 8, 0]} barSize={22}>
                    {topSpendingCategories.map((entry, index) => (
                      <Cell key={entry.category} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3">
              {topSpendingCategories.map((category, index) => {
                const isIncrease = category.change > 0;
                const isFlat = category.change === 0;

                return (
                  <div key={category.category} className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          />
                          <p className="truncate font-semibold text-gray-800">{category.category}</p>
                        </div>
                        <p className="mt-1 text-xs text-gray-500">
                          {category.percentage}% of expenses
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-800">
                          INR {category.amount.toLocaleString("en-IN")}
                        </p>
                        <span
                          className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                            isFlat
                              ? "bg-gray-200 text-gray-600"
                              : isIncrease
                              ? "bg-red-100 text-red-600"
                              : "bg-emerald-100 text-emerald-600"
                          }`}
                        >
                          {isFlat ? "No change" : `${isIncrease ? "+" : ""}${category.change}%`}
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${category.percentage}%`,
                          backgroundColor: COLORS[index % COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
            No spending categories available for this period.
          </div>
        )}
      </div>

      <div className="mb-4 flex items-center justify-between gap-3 lg:-mx-5 xl:-mx-3">
        <h3 className="text-xl font-bold text-gray-800">Recent Transactions</h3>
        <div className="flex items-center gap-2">
          {activeAdvancedFilterCount > 0 && (
            <button
              onClick={resetAdvancedFilters}
              className="rounded-full p-2 text-gray-500 transition hover:bg-teal-50 hover:text-teal-700"
              title="Reset filters"
              aria-label="Reset filters"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={() => setShowAdvancedFilters((value) => !value)}
            className={`relative rounded-full p-2.5 transition ${
              showAdvancedFilters || activeAdvancedFilterCount > 0
                ? "bg-teal-100 text-teal-700"
                : "bg-gray-100 text-gray-600 hover:bg-teal-50 hover:text-teal-700"
            }`}
            title="Filter transactions"
            aria-label="Filter transactions"
            aria-expanded={showAdvancedFilters}
          >
            <SlidersHorizontal className="h-5 w-5" />
            {activeAdvancedFilterCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white">
                {activeAdvancedFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {showAdvancedFilters && (
        <div className="mb-5 border-y border-gray-100 py-4 lg:-mx-5 xl:-mx-3">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold uppercase text-gray-500">Date</span>
              <input
                type="date"
                value={advancedFilters.exactDate}
                onChange={(event) => handleAdvancedFilterChange("exactDate", event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold uppercase text-gray-500">Category</span>
              <select
                value={advancedFilters.category}
                onChange={(event) => handleAdvancedFilterChange("category", event.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="all">All Categories</option>
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold uppercase text-gray-500">Income/Expense</span>
              <select
                value={advancedFilters.type}
                onChange={(event) => handleAdvancedFilterChange("type", event.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="all">Income and Expense</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-semibold uppercase text-gray-500">Sorting</span>
              <select
                value={advancedFilters.sort}
                onChange={(event) => handleAdvancedFilterChange("sort", event.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="highest">Highest Amount</option>
                <option value="lowest">Lowest Amount</option>
              </select>
            </label>
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1.5">
                <span className="text-xs font-semibold uppercase text-gray-500">From</span>
                <input
                  type="date"
                  value={advancedFilters.startDate}
                  onChange={(event) => handleAdvancedFilterChange("startDate", event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs font-semibold uppercase text-gray-500">To</span>
                <input
                  type="date"
                  value={advancedFilters.endDate}
                  onChange={(event) => handleAdvancedFilterChange("endDate", event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1.5">
                <span className="text-xs font-semibold uppercase text-gray-500">Min Amount</span>
                <input
                  type="number"
                  min="0"
                  value={advancedFilters.minAmount}
                  onChange={(event) => handleAdvancedFilterChange("minAmount", event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                  placeholder="0"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs font-semibold uppercase text-gray-500">Max Amount</span>
                <input
                  type="number"
                  min="0"
                  value={advancedFilters.maxAmount}
                  onChange={(event) => handleAdvancedFilterChange("maxAmount", event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                  placeholder="Any"
                />
              </label>
            </div>

            <label className="space-y-1.5 md:col-span-2">
              <span className="text-xs font-semibold uppercase text-gray-500">Search by Description</span>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="search"
                  value={advancedFilters.search}
                  onChange={(event) => handleAdvancedFilterChange("search", event.target.value)}
                  className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm text-gray-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                  placeholder="Search description"
                />
              </div>
            </label>
          </div>
        </div>
      )}

      <div className={dashboardStyles.listsGrid}>
        {/* Income Column */}
        <div className={dashboardStyles.listContainer}>
          <div className={dashboardStyles.listHeader}>
            <h3 className={dashboardStyles.listTitle}>
              <ProfitIcon className="w-6 h-6 text-green-500" /> Recent Income{" "}
              <span className={dashboardStyles.listSubtitle}> ({timeFrameRange.label})</span>
            </h3>
            <span className={dashboardStyles.incomeCountBadge}>
              {incomeListForDisplay.length} records
            </span>
          </div>

          <div className={dashboardStyles.transactionList}>
            {displayedIncome.map((transaction) => {
              const IconComponent = INCOME_CATEGORY_ICONS[transaction.category] || INCOME_CATEGORY_ICONS.Other;
              return (
                <div key={transaction.id} className={dashboardStyles.incomeTransactionItem}>
                  <div className={dashboardStyles.transactionContent}>
                    <div className={dashboardStyles.incomeIconContainer}>
                      {IconComponent}
                    </div>
                    <div>
                      <p className={dashboardStyles.transactionDescription}>{transaction.description}</p>
                      <p className={dashboardStyles.transactionCategory}>{transaction.category}</p>
                    </div>
                  </div>
                  <div className={dashboardStyles.transactionAmount}>
                    <p className={dashboardStyles.incomeAmount}>+₹{Math.abs(transaction.amount).toLocaleString()}</p>
                    <p className={dashboardStyles.transactionDate}>{new Date(transaction.date).toLocaleDateString()}</p>
                  </div>
                </div>
              );
            })}

            {incomeListForDisplay.length === 0 && (
              <div className={dashboardStyles.emptyState}>
                <div className={dashboardStyles.emptyIconContainer("bg-green-50")}>
                  <IndianRupeeIcon className="w-8 h-8 text-green-400" />
                </div>
                <p className={dashboardStyles.emptyText}>No income transactions</p>
              </div>
            )}

            {incomeListForDisplay.length > 3 && (
              <div className={dashboardStyles.viewAllContainer}>
                <button 
                  onClick={() => setShowAllIncome(!showAllIncome)}
                  className={dashboardStyles.viewAllButton}
                >
                  {showAllIncome ? (
                    <>
                      <ChevronUp className="w-5 h-5" />
                      Show Less
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-5 h-5" />
                      View All Income ({incomeListForDisplay.length})
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Expense Column */}
        <div className={dashboardStyles.listContainer}>
          <div className={dashboardStyles.listHeader}>
            <h3 className="text-lg md:text-xl lg:text-xl xl:text-xl font-bold text-gray-800 md:mt-3 mt-3 flex items-center gap-3">
              <ArrowDown className="w-6 h-6 text-orange-500" /> Recent Expenses{" "}
              <span className={dashboardStyles.listSubtitle}> ({timeFrameRange.label})</span>
            </h3>
            <span className={dashboardStyles.expenseCountBadge}>
              {expenseListForDisplay.length} records
            </span>
          </div>

          <div className={dashboardStyles.transactionList}>
            {displayedExpense.map((transaction) => {
              const IconComponent = EXPENSE_CATEGORY_ICONS[transaction.category] || EXPENSE_CATEGORY_ICONS.Other;
              return (
                <div key={transaction.id} className={dashboardStyles.expenseTransactionItem}>
                  <div className={dashboardStyles.transactionContent}>
                    <div className={dashboardStyles.expenseIconContainer}>
                      {IconComponent}
                    </div>
                    <div>
                      <p className={dashboardStyles.transactionDescription}>{transaction.description}</p>
                      <p className={dashboardStyles.transactionCategory}>{transaction.category}</p>
                    </div>
                  </div>
                  <div className={dashboardStyles.transactionAmount}>
                    <p className={dashboardStyles.expenseAmount}>-₹{Math.abs(transaction.amount).toLocaleString()}</p>
                    <p className={dashboardStyles.transactionDate}>{new Date(transaction.date).toLocaleDateString()}</p>
                  </div>
                </div>
              );
            })}

            {expenseListForDisplay.length === 0 && (
              <div className={dashboardStyles.emptyState}>
                <div className={dashboardStyles.emptyIconContainer("bg-orange-50")}>
                  <ShoppingCart className="w-8 h-8 text-orange-400" />
                </div>
                <p className={dashboardStyles.emptyText}>No expense transactions</p>
              </div>
            )}

            {expenseListForDisplay.length > 3 && (
              <div className={dashboardStyles.viewAllContainer}>
                <button 
                  onClick={() => setShowAllExpense(!showAllExpense)}
                  className={dashboardStyles.viewAllButton}
                >
                  {showAllExpense ? (
                    <>
                      <ChevronUp className="w-5 h-5" />
                      Show Less
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-5 h-5" />
                      View All Expenses ({expenseListForDisplay.length})
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <AddTransactionModal
        showModal={showModal}
        setShowModal={setShowModal}
        newTransaction={newTransaction}
        setNewTransaction={setNewTransaction}
        handleAddTransaction={handleAddTransaction}
        loading={loading}
       />

    </div>
    );
};

export default Dashboard;
