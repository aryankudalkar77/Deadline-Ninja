import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import {
  initDb,
  getUser,
  saveUser,
  saveTasks,
  saveDailyMissions,
  saveFocusPlan,
  getUserData,
  getAccount,
  createAccount,
  linkUsername,
  getUserDataByEmail,
  getAccountByUsername,
} from "./db";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Lazy-initialized Gemini Client to prevent crash if key is missing on startup
let aiInstance: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined. Please add it via Settings > Secrets.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiInstance;
}

// 1. Natural Language Task Parser Endpoint
app.post("/api/parse-task", async (req, res) => {
  try {
    const { text, currentDate } = req.body;
    if (!text || typeof text !== "string") {
      res.status(400).json({ error: "Text prompt is required" });
      return;
    }

    const ai = getGeminiClient();
    const prompt = `You are the Deadline Ninja Task Parser. Parse the user's natural language productivity task input into a structured JSON format.
The current reference date and time is: ${currentDate || new Date().toISOString()}. Use this reference date to resolve relative terms like 'tomorrow', 'next Tuesday', 'by Friday', 'in 3 hours', etc.

User input: "${text}"`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "Parse the user's unstructured input into structured task parameters accurately. Do not add mock details. If tags or specific deadlines aren't mentioned, do not guess wild dates; make your best structured analysis.",
        responseMimeType: "application/json",
        temperature: 0.1,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "The core task name or action" },
            deadline: { type: Type.STRING, description: "The deadline date formatted strictly as YYYY-MM-DD. If no date is specified or inferred, return an empty string." },
            time: { type: Type.STRING, description: "The specific time formatted as HH:MM in 24h format, if mentioned (e.g., 'at 3pm' -> '15:00'). Otherwise empty string." },
            priority: { type: Type.STRING, enum: ["urgent", "high", "medium", "low"], description: "The priority of the task. Infer based on words like 'urgent', 'asap', 'high priority', 'low key', or default to 'medium'." },
            section: { type: Type.STRING, enum: ["shadow", "katana", "shinobi", "sakura", "general"], description: "The Dojo section this task belongs to. Use 'shadow' for study/academic, 'katana' for coding/dev, 'shinobi' for work/office/business, 'sakura' for creative/design, or 'general'." },
            tags: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "Up to 3 relevant tags or categories detected (e.g. #work, #personal, #fitness). Do not include the '#' symbol."
            },
            details: { type: Type.STRING, description: "A very brief, clear description or extra notes mentioned in the text (e.g., 'with Sarah', 'remind me to call')." }
          },
          required: ["title", "priority", "tags", "details", "section"]
        }
      }
    });

    const parsedData = JSON.parse(response.text || "{}");
    res.json(parsedData);
  } catch (error: any) {
    console.error("Task parsing failed:", error);
    res.status(500).json({ error: error.message || "Failed to parse task using Gemini" });
  }
});

// 2. AI Priority & Focus Strategy Dojo Endpoint
app.post("/api/prioritize", async (req, res) => {
  try {
    const { tasks, currentDate, goals } = req.body;
    if (!Array.isArray(tasks)) {
      res.status(400).json({ error: "An array of tasks is required" });
      return;
    }

    if (tasks.length === 0) {
      res.json({
        prioritizedTasks: [],
        ninjaFocusPlan: {
          strategy: "Your quest log is empty, Ninja! Add some tasks to begin your focus strategy.",
          focusTips: ["Sleep well to prepare for the next battle.", "A calm mind is a sharp blade."],
          dailyMotivationalQuote: "The warrior who prepares for the battle has already won half of it. - Ancient Wisdom"
        }
      });
      return;
    }

    const ai = getGeminiClient();
    const tasksJSON = JSON.stringify(tasks.map(t => ({
      id: t.id,
      title: t.title,
      deadline: t.deadline,
      time: t.time,
      priority: t.priority,
      details: t.details,
      completed: t.completed,
      tags: t.tags
    })));

    const prompt = `You are the Deadline Ninja AI Master, a wise, intense, and aggressively urgent cyber-focus tactical commander who absolutely despises procrastination and laziness. Re-evaluate and prioritize the user's task list.
Today's date and time is: ${currentDate || new Date().toISOString()}.
User's Focus Goals: ${goals || "General balanced productivity"}

Analyze the task deadlines, current date, task details, and importance to assign optimal priorities. 
Be AGGRESSIVELY direct, alarmist, and funny-intense. If a task is overdue or close to a deadline, give it an extremely urgent prioritization with high-pressure, tactical-style language (e.g., 'THIS DEADLINE WILL DECAPITATE YOUR STREAK IN 2 HOURS! ATTACK NOW!' or 'LAZINESS IS A DISEASE! SLASH THROUGH THIS TRAP IMMEDIATELY!').

For each task:
- Assign an 'aiPriority' ('urgent', 'high', 'medium', 'low') based on temporal urgency and value.
- Write a very short, aggressively intense focus warning or reason (max 15 words) that makes the user feel absolute pressure to do it immediately.

Also generate a master 'ninjaFocusPlan' with:
- 'strategy': Overall strategic daily plan or focus execution strategy.
- 'focusTips': Up to 4 customized modern rules of deep work discipline.
- 'dailyMotivationalQuote': A cool, motivational quote about discipline, focus, and defeating procrastination.

Tasks Data:
${tasksJSON}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are the Deadline Ninja AI Master. Analyze productivity lists with laser focus and aggressive, high-pressure modern focus narrative flavor. Demolish excuses.",
        responseMimeType: "application/json",
        temperature: 0.1,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            prioritizedTasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "The exact task ID from the input" },
                  aiPriority: { type: Type.STRING, enum: ["urgent", "high", "medium", "low"], description: "Recommended AI-adjusted priority" },
                  aiReason: { type: Type.STRING, description: "An aggressively intense focus warning or reason (max 15 words)" }
                },
                required: ["id", "aiPriority", "aiReason"]
              }
            },
            ninjaFocusPlan: {
              type: Type.OBJECT,
              properties: {
                strategy: { type: Type.STRING, description: "Overall tactical planning summary for the user's tasks." },
                focusTips: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Customized productivity discipline tips."
                },
                dailyMotivationalQuote: { type: Type.STRING, description: "A high-quality quote about discipline or focus." }
              },
              required: ["strategy", "focusTips", "dailyMotivationalQuote"]
            }
          },
          required: ["prioritizedTasks", "ninjaFocusPlan"]
        }
      }
    });

    const prioritizeResult = JSON.parse(response.text || "{}");
    res.json(prioritizeResult);
  } catch (error: any) {
    console.error("Smart prioritization failed:", error);
    res.status(500).json({ error: error.message || "Failed to prioritize tasks using Gemini" });
  }
});

// 3. AI Aggressive Task Breakdown Endpoint
app.post("/api/breakdown-task", async (req, res) => {
  try {
    const { title, details } = req.body;
    if (!title || typeof title !== "string") {
      res.status(400).json({ error: "Task title is required" });
      return;
    }

    const ai = getGeminiClient();
    const prompt = `You are the Deadline Ninja AI Focus Commander. Aggressively break down this big task into 3 to 5 action-packed, highly specific 'Strike Missions' (sub-tasks).
Task Title: "${title}"
Task Details: "${details || 'No details provided.'}"

Make each mission sound like a high-stakes, specific execution mission. Give each mission a title, and assign points (between 10 and 30 based on difficulty) and estimatedMinutes (between 5 and 60).
Also provide an aggressive focus war-cry to motivate the user to execute immediately.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are the Deadline Ninja AI Focus Commander. Break down tasks aggressively, in a direct, intense, highly action-oriented modern warrior persona. Output strictly structured JSON.",
        responseMimeType: "application/json",
        temperature: 0.1,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            missions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Highly actionable sub-task name (e.g., 'Break down the login API refactoring into separate files')" },
                  points: { type: Type.INTEGER, description: "Points awarded on completion, e.g. 10 to 30" },
                  estimatedMinutes: { type: Type.INTEGER, description: "Estimated focus duration in minutes" }
                },
                required: ["title", "points", "estimatedMinutes"]
              }
            },
            warCry: { type: Type.STRING, description: "An intense, aggressive, motivating focus war-cry (e.g., 'EXECUTION PHASE INITIATED, DISPATCH THE FIRST PIECE NOW!')" }
          },
          required: ["missions", "warCry"]
        }
      }
    });

    const breakdownResult = JSON.parse(response.text || "{}");
    res.json(breakdownResult);
  } catch (error: any) {
    console.error("Task breakdown failed:", error);
    res.status(500).json({ error: error.message || "Failed to break down task using Gemini" });
  }
});

// --- SQLite Database Persistence Endpoints ---

// 1. Email Sign Up Endpoint
app.post("/api/auth/email-signup", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const existingAccount = await getAccount(email);
    if (existingAccount) {
      res.status(400).json({ error: "An account with this email already exists!" });
      return;
    }

    await createAccount(email, password);
    res.json({ email: email.toLowerCase(), username: null });
  } catch (error: any) {
    console.error("Email signup failed:", error);
    res.status(500).json({ error: error.message || "Failed to sign up" });
  }
});

// 2. Email Sign In Endpoint
app.post("/api/auth/email-signin", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const account = await getAccount(email);
    if (!account || account.password !== password) {
      res.status(401).json({ error: "Invalid email or password!" });
      return;
    }

    let userData = null;
    if (account.username) {
      userData = await getUserData(account.username);
    }

    res.json({
      email: account.email,
      username: account.username,
      userData,
    });
  } catch (error: any) {
    console.error("Email signin failed:", error);
    res.status(500).json({ error: error.message || "Failed to sign in" });
  }
});

// 3. Profile Setup Endpoint (Create or update user profile after email signup/login)
app.post("/api/users/setup-profile", async (req, res) => {
  try {
    const { email, username, avatar, rank, dailyFocusGoal, goalsSummary, archetypeId } = req.body;
    if (!email || !username) {
      res.status(400).json({ error: "Email and username are required" });
      return;
    }

    const trimmedUsername = username.trim();
    const account = await getAccount(email);
    if (!account) {
      res.status(404).json({ error: "Account not found!" });
      return;
    }

    const existingUser = await getUser(trimmedUsername);
    
    if (existingUser) {
      // Check if this username belongs to this email
      const ownerAccount = await getAccountByUsername(trimmedUsername);
      if (ownerAccount && ownerAccount.email.toLowerCase() !== email.toLowerCase()) {
        res.status(400).json({ error: "Username is already taken. Please choose another one!" });
        return;
      }
      
      // Update the profile with the newly selected archetype and goals
      const updatedUser = {
        ...existingUser,
        avatar: avatar || existingUser.avatar,
        rank: rank || existingUser.rank,
        dailyFocusGoal: dailyFocusGoal || existingUser.dailyFocusGoal,
        goalsSummary: goalsSummary || existingUser.goalsSummary,
        archetypeId: archetypeId || existingUser.archetypeId,
      };
      
      await saveUser(updatedUser, email);
      await linkUsername(email, trimmedUsername);
      
      const userData = await getUserData(trimmedUsername);
      res.json(userData);
      return;
    }

    // Initialize new user profile
    const newUser = {
      username: trimmedUsername,
      email: email.toLowerCase(),
      avatar: avatar || "📚",
      rank: rank || "White Belt",
      dailyFocusGoal: dailyFocusGoal || 4,
      goalsSummary: goalsSummary || "Crush all upcoming deadlines with absolute focus.",
      points: 0,
      level: 1,
      streak: 1,
      lastActiveDate: new Date().toISOString().split("T")[0],
      archetypeId: archetypeId || "shadow",
    };
    await saveUser(newUser, email);
    await linkUsername(email, trimmedUsername);

    // Initialize default daily missions
    const defaultMissions = [
      {
        id: "mission-tasks",
        title: "Strike Down Tasks",
        description: "Complete 3 tasks",
        points: 50,
        completed: false,
        claimed: false,
        progress: 0,
        target: 3
      },
      {
        id: "mission-sprint",
        title: "Focus Sprint",
        description: "Complete a Pomodoro timer session",
        points: 30,
        completed: false,
        claimed: false,
        progress: 0,
        target: 1
      },
      {
        id: "mission-ai",
        title: "Strategy Builder",
        description: "Trigger AI priority analysis",
        points: 20,
        completed: false,
        claimed: false,
        progress: 0,
        target: 1
      }
    ];
    await saveDailyMissions(trimmedUsername, defaultMissions);

    res.json({
      user: newUser,
      tasks: [],
      dailyMissions: defaultMissions,
      focusPlan: null,
    });
  } catch (error: any) {
    console.error("Profile setup failed:", error);
    res.status(500).json({ error: error.message || "Failed to set up profile" });
  }
});

// 2. Fetch User Data Endpoint
app.get("/api/users/:username/data", async (req, res) => {
  try {
    const { username } = req.params;
    const userData = await getUserData(username);
    if (!userData) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json(userData);
  } catch (error: any) {
    console.error("Failed to fetch user data:", error);
    res.status(500).json({ error: error.message || "Failed to fetch user data" });
  }
});

// 3. Update User Profile Endpoint
app.put("/api/users/:username", async (req, res) => {
  try {
    const { username } = req.params;
    const user = req.body;
    if (user.username !== username) {
      res.status(400).json({ error: "Username mismatch" });
      return;
    }
    await saveUser(user);
    res.json({ success: true, user });
  } catch (error: any) {
    console.error("Failed to update user:", error);
    res.status(500).json({ error: error.message || "Failed to update user" });
  }
});

// 4. Save Tasks Endpoint (Bulk)
app.put("/api/users/:username/tasks", async (req, res) => {
  try {
    const { username } = req.params;
    const { tasks } = req.body;
    if (!Array.isArray(tasks)) {
      res.status(400).json({ error: "Tasks array is required" });
      return;
    }
    await saveTasks(username, tasks);
    res.json({ success: true, tasks });
  } catch (error: any) {
    console.error("Failed to save tasks:", error);
    res.status(500).json({ error: error.message || "Failed to save tasks" });
  }
});

// 5. Save Daily Missions Endpoint
app.put("/api/users/:username/daily-missions", async (req, res) => {
  try {
    const { username } = req.params;
    const { missions } = req.body;
    if (!Array.isArray(missions)) {
      res.status(400).json({ error: "Missions array is required" });
      return;
    }
    await saveDailyMissions(username, missions);
    res.json({ success: true, missions });
  } catch (error: any) {
    console.error("Failed to update daily missions:", error);
    res.status(500).json({ error: error.message || "Failed to update daily missions" });
  }
});

// 6. Save Focus Plan Endpoint
app.put("/api/users/:username/focus-plan", async (req, res) => {
  try {
    const { username } = req.params;
    const plan = req.body;
    await saveFocusPlan(username, plan);
    res.json({ success: true, plan });
  } catch (error: any) {
    console.error("Failed to update focus plan:", error);
    res.status(500).json({ error: error.message || "Failed to update focus plan" });
  }
});

// Configure Vite or Static Assets
async function startServer() {
  // Initialize SQLite database
  try {
    await initDb();
  } catch (dbErr) {
    console.error("Database initialization failed:", dbErr);
    process.exit(1);
  }

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Deadline Ninja backend is running on http://localhost:${PORT}`);
  });
}

startServer();
