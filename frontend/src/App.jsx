import React, { Children, useEffect, useState } from "react";
import {Navigate, Route, Routes, useLocation, useNavigate} from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Signup from "./components/Signup";
import axios from "axios";
import { JSAnimation } from "framer-motion";
import Income from "./pages/Income";
import Expense from "./pages/Expense";
import Profile from "./pages/Profile";
import Budget from "./pages/Budget";
import Goals from "./pages/Goals";

const API_URL = "https://track-expense-qtz6.onrender.com/";

//to get transaction from localstorage
const getTransactionsFromStorage = () =>{
  const saved = localStorage.getItem("transactions");
  return saved ? JSON.parse(saved) : [];
};

//to protect the routes
const ProtectedRoute = ({user, children}) => {
  const localToken = localStorage.getItem("token");
  const sessionToken = sessionStorage.getItem("token");
  const hasToken = localToken || sessionToken;

  if (!user || !hasToken) {
    return <Navigate to = "/login" replace />;
  }
  return children;
};

//to scroll to top when page gets reload or new page is visited 
const ScrollToTop = () => {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto"});
  }, [location.pathname]);

  return null;
};
const App = () => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem("theme");
    return savedTheme || "light";
  });
  
  const navigate = useNavigate();
  const isDark = theme === "dark";

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;

    root.classList.toggle("dark", isDark);
    body.classList.toggle("dark", isDark);
    body.style.backgroundColor = isDark ? "#020617" : "#f8fafc";
    body.style.color = isDark ? "#f8fafc" : "#0f172a";
    root.style.colorScheme = isDark ? "dark" : "light";
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  // to save the token
    const persistAuth = (userObj, tokenStr, remember = false) => {
    try {
      if (remember) {
        if (userObj) localStorage.setItem("user", JSON.stringify(userObj));
        if (tokenStr) localStorage.setItem("token", tokenStr);
        sessionStorage.removeItem("user");
        sessionStorage.removeItem("token");
      } else {
        if (userObj) sessionStorage.setItem("user", JSON.stringify(userObj));
        if (tokenStr) sessionStorage.setItem("token", tokenStr);
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }
      setUser(userObj || null);
      setToken(tokenStr || null);
    } catch (err) {
      console.error("persistAuth error:", err);
    }
  };

  const clearAuth = () => {
    try{
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      sessionStorage.removeItem("user");
      sessionStorage.removeItem("token");
    }
    catch (err) {
      console.error("clearAuth error:", err);
    }
    setUser(null);
    setToken(null);
  };

  //to update user data both in state and storage
  const updateUserData = (updatedUser) => {
    setUser(updatedUser);

    const localToken = localStorage.getItem("token");
    const sessionToken = sessionStorage.getItem("token");

    if(localToken){
      localStorage.setItem("user", JSON.stringify(updatedUser));
    } else if (sessionToken) {
        sessionStorage.setItem("user", JSON.stringify(updatedUser));
    }
  };

  //try to load user with token when mounted
  useEffect(() => {
    (async () => {
      try {
        const localUserRaw = localStorage.getItem("user");
        const sessionUserRaw = sessionStorage.getItem("user");
        const localToken = localStorage.getItem("token");
        const sessionToken = sessionStorage.getItem("token");

        const storedUser = localUserRaw ? JSON.parse(localUserRaw) : sessionUserRaw ? JSON.parse(sessionUserRaw) : null;

        const storedToken = localToken || sessionToken || null;
        const tokenFromLocal = !!localToken;

        if(storedUser){
          setUser(storedUser);
          setToken(storedToken);
          setIsLoading(false);
          return;
        }

        if(storedToken) {
          try{
            const res = await axios.get(`${API_URL}/api/user/me`, {
              headers: {Authorization : `Bearer ${storedToken}`}
            });
            const profile = res.data;
            persistAuth(profile, storedToken, tokenFromLocal);
          }

          catch(fetchErr){
            console.warn("Could not fetch profile with the stored token:",
              fetchErr
            );
            clearAuth();
          }
        }
      }

      catch (err){
        console.error("error bootstrapping auth:", err);
      } finally{
        setIsLoading(false);

        try{
          setTransactions(getTransactionsFromStorage());
        } catch (txErr){
          console.error("Error loading transactions:", txErr);
        }
      }
    })();
  }, []);

  useEffect(() => {
    try{
      localStorage.setItem("transactions", JSON.stringify(transactions));
    }
    catch (err){
      console.error("error saving transactions:", err);
    }
  }, [transactions]);

  const handleLogIn = (userData, remember = false, tokenFromApi = null) => {
    persistAuth(userData, tokenFromApi, remember);
    navigate("/");
  };

  const handleSignup = (userData, remember = false, tokenFromApi=null) => {
    persistAuth(userData, tokenFromApi,remember);
    navigate("/");
  };

  const handleLogout = () => {
    clearAuth();
    navigate("/login");
  };

    // transaction helpers
  const addTransaction = (newTransaction) =>
    setTransactions((p) => [newTransaction, ...p]);
  const editTransaction = (id, updatedTransaction) =>
    setTransactions((p) =>
      p.map((t) => (t.id === id ? { ...updatedTransaction, id } : t)),
    );
  const deleteTransaction = (id) =>
    setTransactions((p) => p.filter((t) => t.id !== id));
  const refreshTransactions = () =>
    setTransactions(getTransactionsFromStorage());


  if (isLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-300 ${isDark ? "bg-slate-950 text-slate-100" : "bg-gray-50 text-gray-700"}`}>
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500"></div>
          <p className={`mt-4 ${isDark ? "text-slate-300" : "text-gray-600"}`}>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen transition-colors duration-300">
    <ScrollToTop/>

    <Routes>
      <Route path = "/login" element={<Login onLogin={handleLogIn} /> }/>
      <Route path = "/signup" element={<Signup onSignup = {handleSignup}/>}/>
     
      <Route 
        element = {
          <ProtectedRoute user={user}>
            <Layout 
              user={user} 
              onLogout={handleLogout} 
              transactions={transactions}
              addTransaction={addTransaction} 
              editTransaction={editTransaction}
              deleteTransaction={deleteTransaction}
              refreshTransactions={refreshTransactions}
              isDark={isDark}
              toggleTheme={toggleTheme}
            />
          </ProtectedRoute>
        }
      >
        <Route 
          path = "/" 
          element = {<Dashboard />} 
          transactions={transactions}
          addTransaction={addTransaction} 
          editTransaction={editTransaction}
          deleteTransaction={deleteTransaction}
          refreshTransactions={refreshTransactions}
          />

          <Route 
            path="/income" 
            element={
              <Income
                transactions={transactions}
                addTransaction={addTransaction} 
                editTransaction={editTransaction}
                deleteTransaction={deleteTransaction}
                refreshTransactions={refreshTransactions}
              />
            }
          />

          <Route 
            path="/expense" 
            element={
              <Expense
                transactions={transactions}
                addTransaction={addTransaction} 
                editTransaction={editTransaction}
                deleteTransaction={deleteTransaction}
                refreshTransactions={refreshTransactions}
              />
            }
          />

          <Route path="/budget" element={<Budget />} />
          <Route path="/goals" element={<Goals />} />

          <Route 
            path="/profile"
            element={
              <Profile
                user={user}
                onUpdateProfile={updateUserData}
                onLogout={handleLogout}
                />
            }
          />
      </Route>

      <Route 
        path ="*"
        element={<Navigate to= {user ? "/" : "/login"} replace />}
      />
    </Routes>
    </div>
  );
};

export default App;