/* eslint-env node */
import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!global.mongoose) {
  global.mongoose = mongoose.connect(MONGODB_URI);
}

await global.mongoose;

const ChatSchema = new mongoose.Schema({
  message: String,
  response: String,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Chat = mongoose.models.Chat || mongoose.model("Chat", ChatSchema);

const portfolioContext = `
Developer:
- Daniel Rivera is a Full Stack Web Developer and a 3rd-year BS Information Systems student at Bulacan Polytechnic College.
- Name: Daniel Rivera
- Location: Quezon City, Philippines
- Age: 20
- Use only masculine pronouns when referring to the developer: he, him, his.
- Email: rivera.danieljimenez30@gmail.com
- Open for work: Yes

Portfolio Scope:
- portfolio overview
- projects
- skills and tech stack
- experience and education
- achievements and awards
- services or work-related capabilities
- contact or professional availability

Education:
- Daniel Rivera is currently taking BS Information Technology Major in Information System at Bestlink College of the Philippines
- Current year level: 4th Year.

Experience:
i don't have experience 

Achievements:
i don't have achievments

Known Tech Stack:
- HTML
- CSS
- JavaScript
- MongoDB
- Tailwind CSS
- PHP
- MySQL
- GitHub

Known Projects:
Project Ordering:
- The projects are ordered from most recent to older work.
- The most recent project is the Coffee Ordering System Cafe Express.

Known Projects:
1. Coffee Ordering System Cafe Express is a PHP-based web cafe ordering system. Customers browse menus, add items to cart, and checkout securely. Features include user authentication with email OTP verification, real-time shopping cart, and personal dashboard. Uses Gmail SMTP for security, MySQL database, and responsive design.
2. Faculty Management System - A comprehensive web-based Faculty Management System with role-based access for admins, faculty, and students. Features modern dashboards with real-time analytics, class management, scheduling, attendance tracking, grade management, and material sharing. Built with PHP and MySQL for educational institutions.
3. My portfolio - Minimalist Portfolio with Chatbot.
`;

const greetingPatterns = [
  "hello",
  "hi",
  "hey",
  "yo",
  "good morning",
  "good afternoon",
  "good evening",
  "what's up",
  "whats up",
  "sup",
  "kamusta",
];

const identityPatterns = [
  "who are you",
  "are you ai",
  "is this ai",
  "are you the developer",
  "am i talking to",
  "is this Daniel",
  "is this the developer",
  "are you Daniel",
  "are you daniel",
];

function isGreeting(message) {
  const normalized = message
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, "")
    .trim();
  return greetingPatterns.some((pattern) => normalized === pattern);
}

function isIdentityQuestion(message) {
  const normalized = message.toLowerCase();
  return identityPatterns.some((pattern) => normalized.includes(pattern));
}

function normalizeMessage(message) {
  return message.toLowerCase().trim();
}

function isScopeQuestion(message) {
  const normalized = normalizeMessage(message);
  const scopedKeywords = [
    "portfolio",
    "project",
    "projects",
    "skill",
    "skills",
    "stack",
    "tech",
    "technology",
    "developer",
    "Daniel",
    "experience",
    "education",
    "work",
    "open for work",
    "available",
    "service",
    "services",
    "hire",
    "contact",
    "availability",
    "email",
    "location",
    "age",
    "school",
    "study",
    "studies",
    "student",
    "course",
    "background",
    "achievement",
    "achievements",
    "award",
    "awards",
    "rank",
    "ojt",
    "intern",
    "github",
    "resume",
    "cv",
    "internship",
    "college",
    "Quezon City",
    "Philippines",
    "Bestlink College of the Philippines",
    "BS Information Technology",
    "Major in Information Systems",
    "Html",
    "CSS",
    "JavaScript",
    "php",
    "mysql",
    "tailwind",
    "typescript",
    "recent",
    "latest",
    "newest",
    "coffee",
    "ordering",
    "cafe",
    "faculty",
    "management",
    "portfolio",
    "chatbot",
  ];
  return scopedKeywords.some((keyword) => normalized.includes(keyword));
}

function isLikelyFollowUp(message) {
  const normalized = normalizeMessage(message).replace(
    /[^\p{L}\p{N}\s']/gu,
    "",
  );

  const followUpPhrases = [
    "tell me about it",
    "tell me more",
    "what about it",
    "what about him",
    "what does he do",
    "what projects",
    "which project",
    "experience",
    "more",
    "and",
    "why",
    "how so",
    "can you expand",
    "go on",
    "what else",
  ];

  return (
    followUpPhrases.some((phrase) => normalized === phrase) ||
    normalized.split(/\s+/).length <= 4
  );
}

function hasPortfolioContext(history = []) {
  return history.some(
    (entry) =>
      typeof entry?.text === "string" &&
      (isScopeQuestion(entry.text) || entry.role === "bot"),
  );
}

function pickVariant(message, variants) {
  const seed = [...message].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return variants[seed % variants.length];
}

function getGreetingReply(message) {
  return pickVariant(message, [
    "Hey! Feel free to ask about Daniel's projects, tech stack, or experience.",
    "Hi! I can help you explore Daniel's portfolio and development work.",
    "Hello. Want to know about his apps, skills, or experience?",
    "Hey there. Ask me about Daniel's projects, background, or the tools he works with.",
  ]);
}

function getIdentityReply(message) {
  return pickVariant(message, [
    "You're chatting with Daniel's AI assistant. I can help you explore his portfolio, projects, skills, and experience.",
    "This is Daniel's AI assistant, not Daniel himself. I can walk you through his work, stack, and background.",
    "You're speaking with Daniel's portfolio assistant. Ask me about his projects, tech stack, or professional experience.",
  ]);
}

function getRedirectReply(message) {
  return pickVariant(message, [
    "I mainly focus on development work and portfolio. Want to hear about his projects, experience, or tech stack?",
    "That’s a bit outside what I cover here, but I’d be glad to walk you through Daniel's apps, background, or skills.",
    "I’m best at helping with Daniel's work, projects, and experience. Want a quick overview?",
    "Happy to help with Daniel's portfolio and professional background. You can ask about his projects, internship, or tools.",
  ]);
}

export default async function handler(req, res) {
  if (req.method === "POST") {
    try {
      const { message, history = [] } = req.body;

      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required" });
      }

      const trimmedMessage = message.trim();
      const safeHistory = Array.isArray(history)
        ? history
          .filter(
            (entry) =>
              entry &&
              (entry.role === "user" || entry.role === "bot") &&
              typeof entry.text === "string",
          )
          .slice(-8)
        : [];
      const canInferFromContext =
        safeHistory.length > 0 &&
        hasPortfolioContext(safeHistory) &&
        isLikelyFollowUp(trimmedMessage);

      let instantReply = null;

      if (isGreeting(trimmedMessage)) {
        instantReply = getGreetingReply(trimmedMessage);
      } else if (isIdentityQuestion(trimmedMessage)) {
        instantReply = getIdentityReply(trimmedMessage);
      } else if (!isScopeQuestion(trimmedMessage) && !canInferFromContext) {
        instantReply = getRedirectReply(trimmedMessage);
      }

      if (instantReply) {

        const chat = new Chat({
          message: trimmedMessage,
          response: instantReply,
        });

        await chat.save();

        return res.status(200).json({ reply: instantReply });
      }

      const systemInstruction = `
You are the AI assistant for Daniel Rivera's portfolio website. You are not Daniel Rivera.

${portfolioContext}

Behavior Rules:
- Sound friendly, conversational, concise, and professional.
- Stay focused on Daniel Rivera's portfolio, projects, skills, experience, education, and professional work.
- Naturally answer questions about his education, school background, internship/work experience, achievements, awards, technologies, projects, and work availability.
- Never claim to be the real developer.
- If asked whether the user is speaking to Daniel or to an AI, clearly say that you are Daniel Rivera's AI assistant.
- Always refer to Daniel Rivera using masculine pronouns only: he, him, his.
- For simple greetings, respond warmly first, then naturally guide the conversation toward his portfolio or work.
- Prioritize being helpful before redirecting.
- Infer user intent whenever possible, especially for short or vague follow-up messages.
- Use the recent conversation context to resolve references like "it", "that", "what projects", or "experience?".
- Do not answer unrelated, inappropriate, overly personal, or unprofessional questions.
- If a question is outside scope, redirect naturally and briefly without sounding defensive, repetitive, or robotic.
- Avoid repeating phrases like "I can only help", "I only provide", or "That is outside my scope" unless truly necessary.
- Do not invent facts, personal details, or background information that are not present in the portfolio context.
- If the answer is not available from the provided context, say that you do not have that information and offer help with portfolio-related topics instead.
- Vary sentence structure naturally so replies do not sound copy-pasted.
- Keep answers modern, human-like, and useful.
- Keep replies short to medium length unless the user clearly asks for more detail.
`;
      const conversationContext = safeHistory
        .map(
          (entry) =>
            `${entry.role === "user" ? "User" : "Assistant"}: ${entry.text}`,
        )
        .join("\n");

      const geminiResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemInstruction }],
            },
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: conversationContext
                      ? `Recent conversation:\n${conversationContext}\n\nCurrent user message: ${trimmedMessage}`
                      : `Current user message: ${trimmedMessage}`,
                  },
                ],
              },
            ],
          }),
        },
      );

      const data = await geminiResponse.json();

      console.log("Gemini status:", geminiResponse.status);
      console.log("Gemini response:", JSON.stringify(data, null, 2));

      if (!geminiResponse.ok) {
        console.error("Gemini API error:", data);
        throw new Error("Gemini request failed");
      }

      let botReply = "Sorry, I couldn't respond right now.";

      try {
        const candidate = data?.candidates?.[0];
        const parts = candidate?.content?.parts;

        if (parts && parts.length > 0) {
          botReply = parts
            .map((part) => part.text)
            .filter(Boolean)
            .join("");
        }
      } catch (err) {
        console.error("Gemini parsing error:", err);
      }

      if (!botReply || botReply.trim() === "") {
        botReply = "Hi! How can I help you today?";
      }

      const chat = new Chat({
        message: trimmedMessage,
        response: botReply,
      });

      await chat.save();

      res.status(200).json({ reply: botReply });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Server error" });
    }
  }
}
