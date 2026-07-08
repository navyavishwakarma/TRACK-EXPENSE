import React, { useState, useRef, useEffect } from "react";
import { navbarStyles } from "../assets/dummyStyles";
import img1 from "../assets/logo.png";
import {
    AlertTriangle,
    Bell,
    CalendarCheck,
    CheckCircle2,
    ChevronDown,
    Clock3,
    Flag,
    LogOut,
    Moon,
    PiggyBank,
    Sun,
    Target,
    User,
} from 'lucide-react';
import { useNavigate } from "react-router-dom";
import axios from 'axios';

const BASE_URL = "https://track-expense-qtz6.onrender.com/api"

const safeArrayFromResponse = (res) => {
    const body = res?.data;
    if (!body) return [];
    if (Array.isArray(body)) return body;
    if (Array.isArray(body.data)) return body.data;
    if (Array.isArray(body.goals)) return body.goals;
    if (Array.isArray(body.budgets)) return body.budgets;
    return [];
};

const daysUntil = (value) => {
    if (!value) return null;
    const today = new Date();
    const target = new Date(value);
    today.setHours(0, 0, 0, 0);
    target.setHours(0, 0, 0, 0);
    return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
};

const formatDate = (value) => {
    if (!value) return "";
    return new Date(value).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
    });
};

const Navbar = ({user: propUser, onLogout, isDark = false, toggleTheme, transactions = []}) =>{
    const navigate = useNavigate();

    const menuRef = useRef();
    const notificationRef = useRef();
    const [menuOpen, setMenuOpen] = useState(false);
    const [notificationOpen, setNotificationOpen] = useState(false);
    const [localUser, setLocalUser] = useState(null);
    const [budgets, setBudgets] = useState([]);
    const [goals, setGoals] = useState([]);

    const user = propUser || localUser || {
        name: "",
        email: "",
    };

    const authHeaders = () => {
        const token = localStorage.getItem("token") || sessionStorage.getItem("token");
        return token ? { Authorization: `Bearer ${token}` } : {};
    };

    // to fetch the user data from server
    useEffect(() => {
        const fetchUserData = async () =>{
            try{
                const token = localStorage.getItem("token") || sessionStorage.getItem("token");
                if(!token) return;

                const response = await axios.get(`${BASE_URL}/user/me`, {
                    headers: {Authorization: `Bearer ${token}` },
                });
                const userData = response.data.user || response.data;
                setLocalUser(userData);
            }

            catch(error){
                console.error("Failed to load profile", error);

            }
        };

        if(!propUser){
            fetchUserData();
        }
    }, [propUser]);

    useEffect(() => {
        const fetchReminderData = async () => {
            try {
                const headers = authHeaders();
                if (!headers.Authorization) return;

                const [budgetRes, goalRes] = await Promise.all([
                    axios.get(`${BASE_URL}/budget/get`, { headers }),
                    axios.get(`${BASE_URL}/goals/get`, { headers }),
                ]);

                setBudgets(safeArrayFromResponse(budgetRes));
                setGoals(safeArrayFromResponse(goalRes));
            } catch (error) {
                console.error("Failed to load notifications", error);
            }
        };

        fetchReminderData();
    }, [transactions.length]);

    const notifications = React.useMemo(() => {
        const alerts = [];
        const now = new Date();
        const monthlyIncome = transactions
            .filter((transaction) => {
                const date = new Date(transaction.date);
                return transaction.type === "income" && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
            })
            .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);
        const monthlyExpenses = transactions
            .filter((transaction) => {
                const date = new Date(transaction.date);
                return transaction.type === "expense" && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
            })
            .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);
        const monthlySavings = monthlyIncome - monthlyExpenses;

        budgets.forEach((budget) => {
            const original = Number(budget.originalBudget || 0);
            const spent = Number(budget.amountSpent || 0);
            const remaining = original - spent;
            const usage = original > 0 ? Math.round((spent / original) * 100) : 0;
            const dueIn = daysUntil(budget.endDate);

            if (budget.status === "active" && original > 0 && spent > original) {
                alerts.push({
                    id: `budget-exceeded-${budget._id || budget.name}`,
                    title: "Budget exceeded",
                    message: `${budget.name} is over by INR ${Math.abs(remaining).toLocaleString("en-IN")}.`,
                    type: "danger",
                    icon: AlertTriangle,
                });
            } else if (budget.status === "active" && usage >= 90) {
                alerts.push({
                    id: `budget-warning-${budget._id || budget.name}`,
                    title: "Budget almost used",
                    message: `${budget.name} has reached ${usage}% of its limit.`,
                    type: "warning",
                    icon: Target,
                });
            }

            if (budget.status === "active" && dueIn !== null && dueIn >= 0 && dueIn <= 7) {
                alerts.push({
                    id: `budget-due-${budget._id || budget.name}`,
                    title: "Bill or budget due soon",
                    message: `${budget.name} ends on ${formatDate(budget.endDate)}.`,
                    type: "info",
                    icon: CalendarCheck,
                });
            }
        });

        goals.forEach((goal) => {
            const target = Number(goal.targetAmount || 0);
            const saved = Number(goal.savedAmount || 0);
            const progress = target > 0 ? Math.round((saved / target) * 100) : 0;
            const dueIn = daysUntil(goal.deadline);

            if (goal.status !== "completed" && target > 0 && progress >= 100) {
                alerts.push({
                    id: `goal-complete-${goal._id || goal.name}`,
                    title: "Savings milestone reached",
                    message: `${goal.name} is fully funded.`,
                    type: "success",
                    icon: CheckCircle2,
                });
            } else if (goal.status === "active" && progress >= 75) {
                alerts.push({
                    id: `goal-milestone-${goal._id || goal.name}`,
                    title: "Savings milestone",
                    message: `${goal.name} is ${progress}% complete.`,
                    type: "success",
                    icon: PiggyBank,
                });
            }

            if (goal.status === "active" && dueIn !== null && dueIn >= 0 && dueIn <= 14) {
                alerts.push({
                    id: `goal-upcoming-${goal._id || goal.name}`,
                    title: "Upcoming goal",
                    message: `${goal.name} deadline is ${formatDate(goal.deadline)}.`,
                    type: "info",
                    icon: Flag,
                });
            } else if (goal.status === "active" && dueIn !== null && dueIn < 0) {
                alerts.push({
                    id: `goal-overdue-${goal._id || goal.name}`,
                    title: "Goal overdue",
                    message: `${goal.name} deadline has passed.`,
                    type: "danger",
                    icon: Clock3,
                });
            }
        });

        if (now.getDate() >= 25) {
            alerts.push({
                id: "monthly-review",
                title: "Monthly reminder",
                message: "Review budgets, bills, and next month's savings plan.",
                type: "info",
                icon: CalendarCheck,
            });
        }

        if (monthlyIncome > 0 && monthlySavings > 0) {
            const savingsRate = Math.round((monthlySavings / monthlyIncome) * 100);
            if (savingsRate >= 20) {
                alerts.push({
                    id: "monthly-savings",
                    title: "Savings milestone",
                    message: `You saved ${savingsRate}% of this month's income.`,
                    type: "success",
                    icon: PiggyBank,
                });
            }
        }

        return alerts.slice(0, 8);
    }, [budgets, goals, transactions]);

    const toggleMenu = () => setMenuOpen((prev) => !prev);
    const toggleNotifications = () => setNotificationOpen((prev) => !prev);

    const handleLogout = () => {
        setMenuOpen(false);
        localStorage.removeItem("token");
        sessionStorage.removeItem("token");
        onLogout?.();
        navigate("/login");
    };

    //closes the toggle menu if click outside the box
    useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(e.target)) {
        setNotificationOpen(false);
      }
    };
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

    return (
        <header className = {navbarStyles.header}>
        <div className = {navbarStyles.container}>
            {/*logo*/}
            <div className="flex items-center gap-2 min-w-0 shrink-0">
  <div
    onClick={() => navigate("/")}
    className={navbarStyles.logoContainer}
  >
    <div className={navbarStyles.logoImage}>
      <img src={img1} alt="logo" />
    </div>
  </div>
  {/* mobile/tablet: name sits inline next to the logo, in normal flex flow,
      so it can never sit under the theme toggle / bell / avatar cluster */}
  <span className={`${navbarStyles.logoText} md:hidden whitespace-nowrap`}>Spendix</span>
</div>

{/* desktop: revert to the original centered wordmark once there's room for it */}
<div className="hidden md:block md:absolute md:left-1/2 md:-translate-x-1/2">
  <span className={navbarStyles.logoText}>Spendix</span>
</div>

            <div className="flex items-center gap-2 shrink-0">
                <button
                    type="button"
                    onClick={toggleTheme}
                    className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition-all ${
                        isDark
                            ? "border-slate-700 bg-slate-800/80 text-slate-100 hover:bg-slate-700"
                            : "border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
                    }`}
                >
                    {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>
                </button>

                <div className="relative" ref={notificationRef}>
                    <button
                        type="button"
                        onClick={toggleNotifications}
                        className={`relative flex h-10 w-10 items-center justify-center rounded-full border transition-all ${
                            isDark
                                ? "border-slate-700 bg-slate-800/80 text-slate-100 hover:bg-slate-700"
                                : "border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
                        }`}
                        aria-label="Open notifications"
                    >
                        <Bell className="h-5 w-5" />
                        {notifications.length > 0 && (
                            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">
                                {notifications.length}
                            </span>
                        )}
                    </button>

                    {notificationOpen && (
                        <div className={`absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-xl border shadow-lg ${
                            isDark
                                ? "border-slate-800 bg-slate-900 text-slate-100"
                                : "border-gray-100 bg-white text-slate-900"
                        }`}>
                            <div className={`flex items-center justify-between border-b px-4 py-3 ${
                                isDark ? "border-slate-800" : "border-gray-100"
                            }`}>
                                <div>
                                    <p className="text-sm font-semibold">Alerts & Reminders</p>
                                    <p className={`text-xs ${isDark ? "text-slate-400" : "text-gray-500"}`}>
                                        Budgets, bills, savings, and goals
                                    </p>
                                </div>
                                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${
                                    notifications.length
                                        ? "bg-red-100 text-red-600"
                                        : isDark
                                        ? "bg-slate-800 text-slate-300"
                                        : "bg-gray-100 text-gray-600"
                                }`}>
                                    {notifications.length}
                                </span>
                            </div>

                            <div className="max-h-96 overflow-y-auto p-2">
                                {notifications.length === 0 ? (
                                    <div className="px-4 py-8 text-center">
                                        <CheckCircle2 className={`mx-auto h-9 w-9 ${isDark ? "text-emerald-300" : "text-emerald-500"}`} />
                                        <p className="mt-3 text-sm font-medium">All clear</p>
                                        <p className={`mt-1 text-xs ${isDark ? "text-slate-400" : "text-gray-500"}`}>
                                            No active alerts right now.
                                        </p>
                                    </div>
                                ) : (
                                    notifications.map((item) => {
                                        const Icon = item.icon;
                                        const tone =
                                            item.type === "danger"
                                                ? "bg-red-100 text-red-600"
                                                : item.type === "warning"
                                                ? "bg-amber-100 text-amber-600"
                                                : item.type === "success"
                                                ? "bg-emerald-100 text-emerald-600"
                                                : "bg-blue-100 text-blue-600";

                                        return (
                                            <div
                                                key={item.id}
                                                className={`flex gap-3 rounded-lg p-3 ${
                                                    isDark ? "hover:bg-slate-800" : "hover:bg-gray-50"
                                                }`}
                                            >
                                                <div className={`mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg ${tone}`}>
                                                    <Icon className="h-4 w-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold">{item.title}</p>
                                                    <p className={`mt-1 text-xs leading-5 ${isDark ? "text-slate-400" : "text-gray-600"}`}>
                                                        {item.message}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {user && (
                <div className = {navbarStyles.userContainer} ref = {menuRef}>
                    <button onClick={toggleMenu} className = {navbarStyles.userButton}>
                        <div className=" relative">
                            <div className={navbarStyles.userAvatar}>
                                {user?.name?.[0]?.toUpperCase() || "U"}
                            </div>
                            <div className={navbarStyles.statusIndicator}> </div>
                        </div>
                        <div className={navbarStyles.userTextContainer}>
                            <p className={navbarStyles.userName}>{user?.name || "User"}</p>
                            <p className={navbarStyles.userEmail}>
                                {user?.email || "user@expensetracker.com"}
                            </p>
                        </div>

                        <ChevronDown className={navbarStyles.chevronIcon(menuOpen)}/>
                    </button>

                    {/* dropdown menu*/}
                    {menuOpen && (
                        <div className={navbarStyles.dropdownMenu}>
                            <div className={navbarStyles.dropdownHeader}>
                                <div className=" flex items-center gap-3">
                                    <div className={navbarStyles.dropdownAvatar}>
                                        {user?.name?.[0]?.toUpperCase() || "U"}
                                    </div>

                                    <div>
                                        <div className={navbarStyles.dropdownName}>
                                            {user?.name || "User"}
                                        </div>
                                        <div className={navbarStyles.dropdownEmail}>
                                            {user?.email || "user@expensetracker.com"}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className={navbarStyles.menuItemContainer}>
                                <button
                                    onClick={ () => {
                                        setMenuOpen(false);
                                        navigate("/profile");
                                    }} className={navbarStyles.menuItem}
                                    >
                                        <User className=" w-4 h-4" />
                                        <span>My Profile</span>
                                </button>   
                            </div>
                                <div className={navbarStyles.menuItemBorder}>
                                    <button onClick={handleLogout} className = {navbarStyles.logoutButton}>
                                        <LogOut className=" w-4 h-4"/>
                                        <span>Log Out</span>
                                    </button>
                                </div>
                        </div>
                    )}
                </div>
                )}
            </div>
        </div>
        </header>
    )
}

export default Navbar
