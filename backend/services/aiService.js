import expenseModel from "../models/expenseModel.js";
import incomeModel from "../models/incomeModel.js";
import Budget from "../models/budgetModel.js";
import Goal from "../models/goalModel.js";

const currency = (value) => `INR ${Math.round(Number(value || 0)).toLocaleString("en-IN")}`;

const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
const endOfMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);

const sumAmount = (items) => items.reduce((sum, item) => sum + Number(item.amount || 0), 0);

const groupByCategory = (items) =>
  items.reduce((acc, item) => {
    const category = item.category || "Other";
    acc[category] = (acc[category] || 0) + Number(item.amount || 0);
    return acc;
  }, {});

const formatTransaction = (item) => ({
  date: item.date,
  description: item.description || item.category || item.type,
  category: item.category || "Other",
  amount: Number(item.amount || 0),
  type: item.type,
});

export const buildFinancialSummary = async (userId) => {
  const [expenses, incomes, budgets, goals] = await Promise.all([
    expenseModel.find({ userId }).sort({ date: -1 }).lean(),
    incomeModel.find({ userId }).sort({ date: -1 }).lean(),
    Budget.find({ userId }).sort({ createdAt: -1 }).lean(),
    Goal.find({ userId }).sort({ createdAt: -1 }).lean(),
  ]);

  const now = new Date();
  const currentStart = startOfMonth(now);
  const currentEnd = endOfMonth(now);
  const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const previousStart = startOfMonth(previousMonth);
  const previousEnd = endOfMonth(previousMonth);

  const thisMonthExpenses = expenses.filter((item) => item.date >= currentStart && item.date <= currentEnd);
  const thisMonthIncomes = incomes.filter((item) => item.date >= currentStart && item.date <= currentEnd);
  const lastMonthExpenses = expenses.filter((item) => item.date >= previousStart && item.date <= previousEnd);
  const lastMonthIncomes = incomes.filter((item) => item.date >= previousStart && item.date <= previousEnd);

  const totalIncome = sumAmount(incomes);
  const totalExpenses = sumAmount(expenses);
  const monthlyIncome = sumAmount(thisMonthIncomes);
  const monthlyExpenses = sumAmount(thisMonthExpenses);
  const previousMonthlyIncome = sumAmount(lastMonthIncomes);
  const previousMonthlyExpenses = sumAmount(lastMonthExpenses);
  const savings = totalIncome - totalExpenses;
  const monthlySavings = monthlyIncome - monthlyExpenses;
  const savingsRate = monthlyIncome > 0 ? Math.round((monthlySavings / monthlyIncome) * 100) : 0;
  const daysElapsed = Math.max(1, now.getDate());
  const averageDailySpending = monthlyExpenses / daysElapsed;
  const expenseByCategory = groupByCategory(expenses);
  const monthlyExpenseByCategory = groupByCategory(thisMonthExpenses);
  const incomeByCategory = groupByCategory(incomes);
  const topSpendingCategory = Object.entries(monthlyExpenseByCategory).sort((a, b) => b[1] - a[1])[0] || null;
  const allTransactions = [...incomes, ...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

  return {
    generatedAt: now.toISOString(),
    totals: {
      income: totalIncome,
      expenses: totalExpenses,
      savings,
      savingsRate,
    },
    monthly: {
      income: monthlyIncome,
      expenses: monthlyExpenses,
      savings: monthlySavings,
      averageDailySpending,
      previousIncome: previousMonthlyIncome,
      previousExpenses: previousMonthlyExpenses,
      expenseChangePercent: previousMonthlyExpenses
        ? Math.round(((monthlyExpenses - previousMonthlyExpenses) / previousMonthlyExpenses) * 100)
        : monthlyExpenses > 0
          ? 100
          : 0,
      topSpendingCategory: topSpendingCategory
        ? { category: topSpendingCategory[0], amount: topSpendingCategory[1] }
        : null,
    },
    categories: {
      expenses: expenseByCategory,
      monthlyExpenses: monthlyExpenseByCategory,
      income: incomeByCategory,
    },
    recentTransactions: allTransactions.slice(0, 15).map(formatTransaction),
    transactionHistory: allTransactions.slice(0, 60).map(formatTransaction),
    budgets: budgets.map((budget) => ({
      name: budget.name,
      categories: budget.categories || [],
      originalBudget: Number(budget.originalBudget || 0),
      amountSpent: Number(budget.amountSpent || 0),
      amountRemaining: Number(
        budget.amountRemaining ?? Number(budget.originalBudget || 0) - Number(budget.amountSpent || 0),
      ),
      period: budget.period,
      status: budget.status,
    })),
    goals: goals.map((goal) => ({
      name: goal.name,
      targetAmount: Number(goal.targetAmount || 0),
      savedAmount: Number(goal.savedAmount || 0),
      remaining: Math.max(Number(goal.targetAmount || 0) - Number(goal.savedAmount || 0), 0),
      deadline: goal.deadline,
      status: goal.status,
    })),
  };
};

export const buildAdvisorPrompt = ({ message, messages = [], summary }) => {
  const history = messages
    .slice(-8)
    .map((item) => `${item.role === "assistant" ? "Assistant" : "User"}: ${item.content}`)
    .join("\n");

  return `System Prompt:
You are a professional financial advisor.
Use the user's financial information to answer.
Give practical advice.
Never invent financial data.
If data is unavailable, say so politely.
Always explain your reasoning.
Be conversational, concise, and helpful. Use markdown bullets when useful.

Financial Summary:
- Total income: ${currency(summary.totals.income)}
- Total expenses: ${currency(summary.totals.expenses)}
- Total savings: ${currency(summary.totals.savings)}
- This month's income: ${currency(summary.monthly.income)}
- This month's expenses: ${currency(summary.monthly.expenses)}
- This month's savings: ${currency(summary.monthly.savings)}
- This month's savings rate: ${summary.totals.savingsRate}%
- Average daily spending this month: ${currency(summary.monthly.averageDailySpending)}
- Previous month's expenses: ${currency(summary.monthly.previousExpenses)}
- Expense change vs previous month: ${summary.monthly.expenseChangePercent}%
- Top spending category this month: ${
    summary.monthly.topSpendingCategory
      ? `${summary.monthly.topSpendingCategory.category} (${currency(summary.monthly.topSpendingCategory.amount)})`
      : "Unavailable"
  }
- Expense categories: ${JSON.stringify(summary.categories.monthlyExpenses)}
- Income categories: ${JSON.stringify(summary.categories.income)}
- Budgets: ${JSON.stringify(summary.budgets)}
- Goals: ${JSON.stringify(summary.goals)}
- Recent transactions: ${JSON.stringify(summary.recentTransactions)}
- Transaction history sample: ${JSON.stringify(summary.transactionHistory)}

Conversation History:
${history || "No previous conversation in this session."}

User Question:
${message}`;
};

const fallbackAdvisorResponse = (message, summary) => {
  const topCategory = summary.monthly.topSpendingCategory;
  const savingsRate = summary.totals.savingsRate;
  const change = summary.monthly.expenseChangePercent;
  const lower = String(message || "").toLowerCase();
  const monthlyCategories = summary.categories.monthlyExpenses || {};
  const allCategories = summary.categories.expenses || {};
  const categoryMatch = Object.keys({ ...allCategories, ...monthlyCategories }).find((category) =>
    lower.includes(category.toLowerCase()),
  );
  const requestedAmount = String(message || "").match(/(?:₹|rs\.?|inr)?\s*([0-9][0-9,]*)/i);
  const purchaseAmount = requestedAmount ? Number(requestedAmount[1].replace(/,/g, "")) : null;
  const recentLargestTransaction = [...summary.recentTransactions]
    .filter((transaction) => transaction.type === "expense")
    .sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))[0];

  if (categoryMatch || lower.includes("food") || lower.includes("shopping")) {
    const category = categoryMatch || (lower.includes("food") ? "Food" : "Shopping");
    const monthlyAmount = Number(monthlyCategories[category] || 0);
    const totalAmount = Number(allCategories[category] || 0);

    if (!monthlyAmount && !totalAmount) {
      return `I do not see any recorded **${category}** spending in your current data. If you recently spent in this category, add that transaction and I can analyze it more accurately.`;
    }

    const share = summary.monthly.expenses > 0 ? Math.round((monthlyAmount / summary.monthly.expenses) * 100) : 0;
    return `You spent **${currency(monthlyAmount)} on ${category} this month**${
      totalAmount !== monthlyAmount ? `, and ${currency(totalAmount)} across all recorded history` : ""
    }. That is about **${share}%** of this month's expenses. ${
      share > 30
        ? `This category is taking a large share of your spending, so trimming it by 10-15% could free up around ${currency(monthlyAmount * 0.1)} to ${currency(monthlyAmount * 0.15)}.`
        : "This does not look unusually high compared with your total monthly expenses, but it is still worth tracking if it is discretionary."
    }`;
  }

  if (lower.includes("afford")) {
    if (purchaseAmount) {
      const remainingAfterPurchase = summary.monthly.savings - purchaseAmount;
      return remainingAfterPurchase >= 0
        ? `You can likely afford a ${currency(purchaseAmount)} purchase from this month's surplus, because your current monthly savings are ${currency(summary.monthly.savings)}. After buying it, you would still have about ${currency(remainingAfterPurchase)} left. I would still check whether this affects any active goals before spending.`
        : `A ${currency(purchaseAmount)} purchase looks tight right now. Your monthly savings are ${currency(summary.monthly.savings)}, so you would be short by about ${currency(Math.abs(remainingAfterPurchase))}. A safer plan is to save for it over ${Math.max(2, Math.ceil(purchaseAmount / Math.max(summary.monthly.savings, 1)))} months or reduce discretionary spending first.`;
    }

    return `To judge affordability, I compared the purchase against your monthly savings of ${currency(summary.monthly.savings)} and savings rate of ${savingsRate}%. If the item costs less than your surplus and does not interrupt goals or emergency savings, it is reasonable. If it is larger, split it over a few months.`;
  }

  if (lower.includes("biggest expense")) {
    return recentLargestTransaction
      ? `Your biggest recent expense is **${recentLargestTransaction.description}** in **${recentLargestTransaction.category}** for ${currency(recentLargestTransaction.amount)}. Since your total expenses this month are ${currency(summary.monthly.expenses)}, this one transaction is worth reviewing if it was not planned.`
      : "I do not see enough recent expense transactions to identify your biggest expense yet.";
  }

  if (lower.includes("overspend") || lower.includes("biggest") || lower.includes("most")) {
    return topCategory
      ? `Your biggest spending area this month is **${topCategory.category}** at ${currency(topCategory.amount)}. Your total monthly expenses are ${currency(summary.monthly.expenses)}, so this category deserves the first review. Try trimming it by 10-15% and redirecting that amount toward savings or goals.`
      : "I do not have enough expense data yet to identify overspending. Add a few transactions and I can give you a sharper category-level analysis.";
  }

  if (lower.includes("compare") || lower.includes("last month")) {
    return `This month you spent ${currency(summary.monthly.expenses)} compared with ${currency(summary.monthly.previousExpenses)} last month. That is a ${change}% change. Your current monthly savings are ${currency(summary.monthly.savings)}, so I would watch discretionary categories if this increase continues.`;
  }

  if (lower.includes("saving tips") || lower.includes("tips") || lower.includes("save more")) {
    const trimAmount = topCategory ? topCategory.amount * 0.15 : summary.monthly.expenses * 0.1;
    return `Here are practical saving tips based on your data:
• Your savings rate is **${savingsRate}%**, which is ${savingsRate >= 30 ? "strong" : savingsRate >= 15 ? "decent, but improvable" : "below where I would want it"}.
• ${
      topCategory
        ? `Start with **${topCategory.category}**, your largest category at ${currency(topCategory.amount)}. A 15% reduction could save about **${currency(trimAmount)}** this month.`
        : "Start by tracking a few more expenses so we can identify the best category to reduce."
    }
• Move savings immediately into a goal or emergency fund so it does not get spent later.
• Review subscriptions or repeated small purchases once a week.`;
  }

  if (lower.includes("predict") || lower.includes("next month")) {
    const projected = summary.monthly.averageDailySpending * 30;
    return `Based on your current average daily spending of ${currency(summary.monthly.averageDailySpending)}, next month's expenses may land around **${currency(projected)}** if your habits stay the same. ${
      topCategory ? `The biggest driver is **${topCategory.category}**, so that is where prediction accuracy will depend most.` : ""
    }`;
  }

  if (lower.includes("analyze") || lower.includes("summary") || lower.includes("finances")) {
    return `Here is my analysis of your finances:
• Income this month: **${currency(summary.monthly.income)}**
• Expenses this month: **${currency(summary.monthly.expenses)}**
• Savings this month: **${currency(summary.monthly.savings)}**
• Savings rate: **${savingsRate}%**
• Average daily spending: **${currency(summary.monthly.averageDailySpending)}**
• ${topCategory ? `Largest spending category: **${topCategory.category}** at ${currency(topCategory.amount)}` : "Largest spending category is unavailable"}

Overall, ${
      savingsRate >= 30
        ? "your savings position looks healthy. The main opportunity is optimizing your largest spending category without hurting essentials."
        : "your savings rate could be improved. I would set a stricter limit for discretionary spending and review budgets weekly."
    }`;
  }

  if (lower.includes("spend this month") || lower.includes("spent this month") || lower.includes("expenses this month")) {
    return `You have spent **${currency(summary.monthly.expenses)} this month**. Your average daily spending is about **${currency(summary.monthly.averageDailySpending)}**. ${
      topCategory ? `The largest category is **${topCategory.category}** at ${currency(topCategory.amount)}.` : ""
    }`;
  }

  return `Here is your current financial snapshot: income is ${currency(summary.monthly.income)}, expenses are ${currency(summary.monthly.expenses)}, and savings are ${currency(summary.monthly.savings)} this month. Your savings rate is ${savingsRate}%. ${
    topCategory ? `Most spending is going toward **${topCategory.category}** (${currency(topCategory.amount)}). ` : ""
  }Ask me about a category, affordability, overspending, comparisons, or saving tips and I can make the advice more specific.`;
};

const smartFallbackAdvisorResponse = (message, summary) => {
  const question = String(message || "");
  const lower = question.toLowerCase();
  const topCategory = summary.monthly.topSpendingCategory;
  const savingsRate = summary.totals.savingsRate;
  const change = summary.monthly.expenseChangePercent;
  const monthlyCategories = summary.categories.monthlyExpenses || {};
  const allExpenseCategories = summary.categories.expenses || {};
  const incomeCategories = summary.categories.income || {};
  const categoryNames = Object.keys({
    ...allExpenseCategories,
    ...monthlyCategories,
    ...incomeCategories,
  });
  const matchedCategory = categoryNames.find((category) => lower.includes(category.toLowerCase()));
  const amountMatch = question.match(/(?:rs\.?|inr)?\s*([0-9][0-9,]*)/i);
  const requestedAmount = amountMatch ? Number(amountMatch[1].replace(/,/g, "")) : null;
  const activeBudgets = summary.budgets.filter((budget) => budget.status === "active");
  const activeGoals = summary.goals.filter((goal) => goal.status === "active");
  const largestRecentExpense = [...summary.recentTransactions]
    .filter((transaction) => transaction.type === "expense")
    .sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))[0];
  const topThreeCategories = Object.entries(monthlyCategories)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .slice(0, 3);

  const hasAny = (...words) => words.some((word) => lower.includes(word));
  const trend =
    change > 0
      ? `Your spending is up ${change}% compared with last month.`
      : change < 0
        ? `Your spending is down ${Math.abs(change)}% compared with last month.`
        : "Your spending is about the same as last month.";

  if (hasAny("hi", "hello", "hey")) {
    return `Hey. I can help with your tracker data. This month you have **${currency(summary.monthly.income)}** income, **${currency(summary.monthly.expenses)}** expenses, and **${currency(summary.monthly.savings)}** savings. Ask me about a category, budget, goal, purchase, or spending habit.`;
  }

  if (matchedCategory) {
    const monthlyAmount = Number(monthlyCategories[matchedCategory] || 0);
    const totalAmount = Number(allExpenseCategories[matchedCategory] || incomeCategories[matchedCategory] || 0);
    const isIncomeCategory = Boolean(incomeCategories[matchedCategory]) && !allExpenseCategories[matchedCategory];

    if (isIncomeCategory) {
      return `Your recorded **${matchedCategory}** income is **${currency(totalAmount)}**. This month's total income is **${currency(summary.monthly.income)}**, and after expenses you saved **${currency(summary.monthly.savings)}**.`;
    }

    if (!monthlyAmount && !totalAmount) {
      return `I do not see recorded **${matchedCategory}** transactions in your data yet, so I cannot analyze that category accurately.`;
    }

    const share = summary.monthly.expenses > 0 ? Math.round((monthlyAmount / summary.monthly.expenses) * 100) : 0;
    return `For **${matchedCategory}**, you spent **${currency(monthlyAmount)} this month**${
      totalAmount !== monthlyAmount ? ` and **${currency(totalAmount)} overall**` : ""
    }. That is about **${share}%** of this month's expenses. ${
      share >= 30
        ? `This is a high share, so reducing it by 10% could save around **${currency(monthlyAmount * 0.1)}**.`
        : "It does not look like the main pressure point this month, but it is still worth tracking."
    }`;
  }

  if (hasAny("afford", "buy", "purchase", "vacation", "trip", "phone", "laptop", "upgrade")) {
    if (!requestedAmount) {
      return `I can judge affordability, but I need the approximate cost. Right now your monthly savings are **${currency(summary.monthly.savings)}** and your savings rate is **${savingsRate}%**. A purchase is safer if it fits inside that surplus without delaying goals or emergency savings.`;
    }

    const remaining = summary.monthly.savings - requestedAmount;
    if (remaining >= 0) {
      return `A **${currency(requestedAmount)}** purchase looks affordable from this month's surplus. You have **${currency(summary.monthly.savings)}** in monthly savings, so after the purchase you would still have about **${currency(remaining)}** left. I would still avoid it if it interrupts an active goal.`;
    }

    return `A **${currency(requestedAmount)}** purchase looks tight right now. Your monthly savings are **${currency(summary.monthly.savings)}**, so you are short by about **${currency(Math.abs(remaining))}**. A safer plan is to save for it across ${Math.max(2, Math.ceil(requestedAmount / Math.max(summary.monthly.savings, 1)))} months or cut discretionary spending first.`;
  }

  if (hasAny("budget", "limit", "remaining", "left")) {
    if (!activeBudgets.length) {
      return `I do not see an active budget yet. Since your monthly expenses are **${currency(summary.monthly.expenses)}**, I would create a budget for your largest category first: ${
        topCategory ? `**${topCategory.category}** at **${currency(topCategory.amount)}**.` : "your top spending category once more data is available."
      }`;
    }

    const tightestBudget = activeBudgets
      .map((budget) => ({
        ...budget,
        usedPercent: budget.originalBudget > 0 ? Math.round((budget.amountSpent / budget.originalBudget) * 100) : 0,
      }))
      .sort((a, b) => b.usedPercent - a.usedPercent)[0];

    return `Your most pressured active budget is **${tightestBudget.name}**. You have spent **${currency(tightestBudget.amountSpent)}** of **${currency(tightestBudget.originalBudget)}** (${tightestBudget.usedPercent}%), with about **${currency(tightestBudget.amountRemaining)}** remaining. ${
      tightestBudget.usedPercent >= 80 ? "I would slow spending here for the rest of the period." : "This still looks manageable."
    }`;
  }

  if (hasAny("goal", "target", "saving for", "progress")) {
    if (!activeGoals.length) {
      return `I do not see an active goal yet. With monthly savings of **${currency(summary.monthly.savings)}**, you could create a goal and automatically move part of that surplus into it.`;
    }

    const bestGoal = activeGoals
      .map((goal) => ({
        ...goal,
        progress: goal.targetAmount > 0 ? Math.round((goal.savedAmount / goal.targetAmount) * 100) : 0,
      }))
      .sort((a, b) => b.progress - a.progress)[0];

    return `Your strongest active goal is **${bestGoal.name}**, currently **${bestGoal.progress}%** complete. You have saved **${currency(bestGoal.savedAmount)}** of **${currency(bestGoal.targetAmount)}**, with **${currency(bestGoal.remaining)}** left. Keep funding this before making large discretionary purchases.`;
  }

  if (hasAny("income", "earned", "salary", "freelance", "money in")) {
    return `This month your income is **${currency(summary.monthly.income)}**. Total recorded income is **${currency(summary.totals.income)}**. After this month's expenses of **${currency(summary.monthly.expenses)}**, your monthly savings are **${currency(summary.monthly.savings)}**.`;
  }

  if (hasAny("biggest expense", "largest expense", "highest expense")) {
    return largestRecentExpense
      ? `Your biggest recent expense is **${largestRecentExpense.description}** in **${largestRecentExpense.category}** for **${currency(largestRecentExpense.amount)}**. Since monthly expenses are **${currency(summary.monthly.expenses)}**, this transaction is worth reviewing if it was not planned.`
      : "I do not see enough expense transactions yet to identify your biggest expense.";
  }

  if (hasAny("overspending", "overspend", "spending most", "most spent", "where am i spending")) {
    return topCategory
      ? `You are spending the most on **${topCategory.category}** this month: **${currency(topCategory.amount)}**. Your total monthly expenses are **${currency(summary.monthly.expenses)}**. I would start by setting a limit for this category and trying a 10-15% reduction.`
      : "I do not have enough categorized expense data yet to identify overspending.";
  }

  if (hasAny("compare", "last month", "trend")) {
    return `This month you spent **${currency(summary.monthly.expenses)}** versus **${currency(summary.monthly.previousExpenses)}** last month. ${trend} Your current monthly savings are **${currency(summary.monthly.savings)}**.`;
  }

  if (hasAny("predict", "next month", "forecast")) {
    const projected = summary.monthly.averageDailySpending * 30;
    return `Based on your current average daily spending of **${currency(summary.monthly.averageDailySpending)}**, next month's expenses may be around **${currency(projected)}** if your habits stay the same. ${
      topCategory ? `The biggest driver is **${topCategory.category}**.` : ""
    }`;
  }

  if (hasAny("tips", "save more", "saving tips", "reduce", "cut", "control", "lower")) {
    const trimBase = topCategory ? topCategory.amount : summary.monthly.expenses;
    return `Here are specific saving ideas from your data:
- Your savings rate is **${savingsRate}%**.
- ${topCategory ? `Focus first on **${topCategory.category}**, your largest category at **${currency(topCategory.amount)}**.` : "Track a few more expenses so we can find the best category to reduce."}
- A 10% reduction in that area could save about **${currency(trimBase * 0.1)}**.
- Move that saved amount into a goal immediately so it does not get spent later.`;
  }

  if (hasAny("analyze", "analysis", "financial health", "summary", "finances")) {
    return `Here is a quick analysis:
- Income this month: **${currency(summary.monthly.income)}**
- Expenses this month: **${currency(summary.monthly.expenses)}**
- Savings this month: **${currency(summary.monthly.savings)}**
- Savings rate: **${savingsRate}%**
- Average daily spending: **${currency(summary.monthly.averageDailySpending)}**
- ${topCategory ? `Top category: **${topCategory.category}** at **${currency(topCategory.amount)}**` : "Top category: not enough data"}

${trend} ${
      savingsRate >= 30
        ? "Overall, your savings position looks healthy. The main improvement area is optimizing your largest category."
        : "Overall, I would focus on raising your savings rate by tightening discretionary spending."
    }`;
  }

  if (hasAny("spent", "spend", "expenses", "expense", "cost")) {
    return `You have spent **${currency(summary.monthly.expenses)} this month**. Average daily spending is **${currency(summary.monthly.averageDailySpending)}**. ${
      topThreeCategories.length
        ? `Your top categories are ${topThreeCategories.map(([category, amount]) => `**${category}** (${currency(amount)})`).join(", ")}.`
        : "I do not have enough category data yet."
    }`;
  }

  return `I can answer that best if you include a category, amount, budget, goal, or time period. From your current data: income is **${currency(summary.monthly.income)}**, expenses are **${currency(summary.monthly.expenses)}**, savings are **${currency(summary.monthly.savings)}**, and your savings rate is **${savingsRate}%**.`;
};

const callGemini = async (prompt) => {
  const apiKey = process.env.AI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] }),
    },
  );

  if (!response.ok) return null;
  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
};


export const generateFinancialAdvice = async ({ userId, message, messages = [] }) => {
  const summary = await buildFinancialSummary(userId);
  const prompt = buildAdvisorPrompt({ message, messages, summary });

  const aiResponse = (await callGemini(prompt))  || smartFallbackAdvisorResponse(message, summary);

  return { response: aiResponse, summary };
};
