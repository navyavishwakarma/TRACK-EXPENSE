import { generateFinancialAdvice } from "../services/aiService.js";

const normalizeMessages = (body) => {
  if (Array.isArray(body.messages)) {
    return body.messages
      .filter((message) => message && message.content)
      .map((message) => ({
        role: message.role === "assistant" ? "assistant" : "user",
        content: String(message.content).slice(0, 4000),
      }));
  }

  if (body.message) {
    return [{ role: "user", content: String(body.message).slice(0, 4000) }];
  }

  return [];
};

export const chatWithFinancialAdvisor = async (req, res) => {
  const messages = normalizeMessages(req.body || {});
  const latestUserMessage = [...messages].reverse().find((message) => message.role === "user")?.content?.trim();

  if (!latestUserMessage) {
    return res.status(400).json({
      success: false,
      message: "Please enter a question for the AI Financial Advisor.",
    });
  }

  try {
    const { response, summary } = await generateFinancialAdvice({
      userId: req.user._id,
      message: latestUserMessage,
      messages,
    });

    return res.json({
      success: true,
      response,
      message: response,
      summary,
    });
  } catch (error) {
    console.error("AI chat error:", error);
    return res.status(500).json({
      success: false,
      message: "I'm sorry, I'm currently unavailable. Please try again.",
    });
  }
};

export const getFinancialAdvice = chatWithFinancialAdvisor;
