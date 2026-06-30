import sqlite3 from "sqlite3";
import { open, Database } from "sqlite";
import { NinjaUser, Task, NinjaMission, NinjaFocusPlan } from "./src/types";

let db: Database<sqlite3.Database, sqlite3.Statement> | null = null;

export async function initDb() {
  db = await open({
    filename: "./ninja.db",
    driver: sqlite3.Database,
  });

  // Enable foreign keys
  await db.run("PRAGMA foreign_keys = ON;");

  await db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      email TEXT PRIMARY KEY,
      password TEXT,
      username TEXT
    );

    CREATE TABLE IF NOT EXISTS users (
      username TEXT PRIMARY KEY,
      email TEXT,
      avatar TEXT,
      rank TEXT,
      dailyFocusGoal INTEGER,
      goalsSummary TEXT,
      points INTEGER,
      level INTEGER,
      streak INTEGER,
      lastActiveDate TEXT,
      archetypeId TEXT
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      username TEXT,
      title TEXT,
      deadline TEXT,
      time TEXT,
      priority TEXT,
      tags TEXT,
      details TEXT,
      completed INTEGER,
      createdAt TEXT,
      section TEXT,
      aiPriority TEXT,
      aiReason TEXT,
      breakdownWarCry TEXT
    );

    CREATE TABLE IF NOT EXISTS sub_tasks (
      id TEXT PRIMARY KEY,
      taskId TEXT,
      title TEXT,
      completed INTEGER,
      points INTEGER,
      estimatedMinutes INTEGER,
      FOREIGN KEY(taskId) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS daily_missions (
      username TEXT,
      id TEXT,
      title TEXT,
      description TEXT,
      points INTEGER,
      completed INTEGER,
      claimed INTEGER,
      progress INTEGER,
      target INTEGER,
      PRIMARY KEY (username, id)
    );

    CREATE TABLE IF NOT EXISTS focus_plans (
      username TEXT PRIMARY KEY,
      strategy TEXT,
      focusTips TEXT,
      dailyMotivationalQuote TEXT
    );
  `);

  // Run migrations
  try {
    await db.run("ALTER TABLE tasks ADD COLUMN section TEXT;");
  } catch (e) {
    // Column already exists, ignore
  }

  try {
    await db.run("ALTER TABLE users ADD COLUMN email TEXT;");
  } catch (e) {
    // Column already exists, ignore
  }

  console.log("SQLite database initialized successfully.");
}

function getDb(): Database<sqlite3.Database, sqlite3.Statement> {
  if (!db) {
    throw new Error("Database not initialized. Call initDb() first.");
  }
  return db;
}

// Account Helpers
export async function getAccount(email: string) {
  const database = getDb();
  return database.get("SELECT * FROM accounts WHERE email = ?", email.toLowerCase());
}

export async function getAccountByUsername(username: string) {
  const database = getDb();
  return database.get("SELECT * FROM accounts WHERE username = ?", username);
}

export async function createAccount(email: string, password: string) {
  const database = getDb();
  await database.run(
    "INSERT INTO accounts (email, password, username) VALUES (?, ?, NULL)",
    [email.toLowerCase(), password]
  );
}

export async function linkUsername(email: string, username: string) {
  const database = getDb();
  await database.run(
    "UPDATE accounts SET username = ? WHERE email = ?",
    [username, email.toLowerCase()]
  );
}

// User Helpers
export async function getUser(username: string): Promise<NinjaUser | null> {
  const database = getDb();
  const row = await database.get("SELECT * FROM users WHERE username = ?", username);
  if (!row) return null;
  return {
    username: row.username,
    avatar: row.avatar,
    rank: row.rank,
    dailyFocusGoal: row.dailyFocusGoal,
    goalsSummary: row.goalsSummary,
    points: row.points,
    level: row.level,
    streak: row.streak,
    lastActiveDate: row.lastActiveDate,
    archetypeId: row.archetypeId,
  };
}

export async function saveUser(user: NinjaUser, email?: string): Promise<void> {
  const database = getDb();
  await database.run(
    `INSERT OR REPLACE INTO users 
    (username, email, avatar, rank, dailyFocusGoal, goalsSummary, points, level, streak, lastActiveDate, archetypeId)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.username,
      email ? email.toLowerCase() : null,
      user.avatar,
      user.rank,
      user.dailyFocusGoal,
      user.goalsSummary || "",
      user.points,
      user.level,
      user.streak,
      user.lastActiveDate || "",
      user.archetypeId,
    ]
  );
}

// Task Helpers
export async function getTasks(username: string): Promise<Task[]> {
  const database = getDb();
  const rows = await database.all("SELECT * FROM tasks WHERE username = ? ORDER BY createdAt DESC", username);
  
  const tasks: Task[] = [];
  for (const row of rows) {
    // Fetch sub-tasks (missions)
    const subTaskRows = await database.all("SELECT * FROM sub_tasks WHERE taskId = ?", row.id);
    const missions: NinjaMission[] = subTaskRows.map(m => ({
      id: m.id,
      title: m.title,
      completed: !!m.completed,
      points: m.points,
      estimatedMinutes: m.estimatedMinutes,
    }));

    tasks.push({
      id: row.id,
      title: row.title,
      deadline: row.deadline || "",
      time: row.time || "",
      priority: row.priority,
      tags: row.tags ? JSON.parse(row.tags) : [],
      details: row.details || "",
      completed: !!row.completed,
      createdAt: row.createdAt,
      section: row.section || "general",
      aiPriority: row.aiPriority || undefined,
      aiReason: row.aiReason || undefined,
      breakdownWarCry: row.breakdownWarCry || undefined,
      missions: missions.length > 0 ? missions : undefined,
    });
  }
  return tasks;
}

export async function saveTask(username: string, task: Task): Promise<void> {
  const database = getDb();
  
  // Save main task
  await database.run(
    `INSERT OR REPLACE INTO tasks 
    (id, username, title, deadline, time, priority, tags, details, completed, createdAt, section, aiPriority, aiReason, breakdownWarCry)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      task.id,
      username,
      task.title,
      task.deadline || "",
      task.time || "",
      task.priority,
      JSON.stringify(task.tags || []),
      task.details || "",
      task.completed ? 1 : 0,
      task.createdAt,
      task.section || "general",
      task.aiPriority || null,
      task.aiReason || null,
      task.breakdownWarCry || null,
    ]
  );

  // Save sub-tasks (delete existing first to keep it simple and sync changes)
  await database.run("DELETE FROM sub_tasks WHERE taskId = ?", task.id);
  if (task.missions && task.missions.length > 0) {
    for (const mission of task.missions) {
      await database.run(
        `INSERT INTO sub_tasks (id, taskId, title, completed, points, estimatedMinutes)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [
          mission.id,
          task.id,
          mission.title,
          mission.completed ? 1 : 0,
          mission.points,
          mission.estimatedMinutes,
        ]
      );
    }
  }
}

export async function saveTasks(username: string, tasks: Task[]): Promise<void> {
  const database = getDb();
  await database.run("BEGIN TRANSACTION");
  try {
    // Delete all existing tasks for this user (will cascade to sub_tasks)
    await database.run("DELETE FROM tasks WHERE username = ?", username);
    
    for (const task of tasks) {
      await database.run(
        `INSERT INTO tasks 
        (id, username, title, deadline, time, priority, tags, details, completed, createdAt, section, aiPriority, aiReason, breakdownWarCry)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          task.id,
          username,
          task.title,
          task.deadline || "",
          task.time || "",
          task.priority,
          JSON.stringify(task.tags || []),
          task.details || "",
          task.completed ? 1 : 0,
          task.createdAt,
          task.section || "general",
          task.aiPriority || null,
          task.aiReason || null,
          task.breakdownWarCry || null,
        ]
      );

      if (task.missions && task.missions.length > 0) {
        for (const mission of task.missions) {
          await database.run(
            `INSERT INTO sub_tasks (id, taskId, title, completed, points, estimatedMinutes)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
              mission.id,
              task.id,
              mission.title,
              mission.completed ? 1 : 0,
              mission.points,
              mission.estimatedMinutes,
            ]
          );
        }
      }
    }
    await database.run("COMMIT");
  } catch (error) {
    await database.run("ROLLBACK");
    throw error;
  }
}

export async function deleteTask(taskId: string): Promise<void> {
  const database = getDb();
  await database.run("DELETE FROM tasks WHERE id = ?", taskId);
}

// Daily Missions Helpers
export async function getDailyMissions(username: string): Promise<any[]> {
  const database = getDb();
  const rows = await database.all("SELECT * FROM daily_missions WHERE username = ?", username);
  return rows.map(row => ({
    id: row.id,
    title: row.title,
    description: row.description,
    points: row.points,
    completed: !!row.completed,
    claimed: !!row.claimed,
    progress: row.progress,
    target: row.target,
  }));
}

export async function saveDailyMissions(username: string, missions: any[]): Promise<void> {
  const database = getDb();
  // Delete old missions for user and insert new ones
  await database.run("DELETE FROM daily_missions WHERE username = ?", username);
  for (const m of missions) {
    await database.run(
      `INSERT INTO daily_missions (username, id, title, description, points, completed, claimed, progress, target)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        username,
        m.id,
        m.title,
        m.description,
        m.points,
        m.completed ? 1 : 0,
        m.claimed ? 1 : 0,
        m.progress,
        m.target,
      ]
    );
  }
}

// Focus Plan Helpers
export async function getFocusPlan(username: string): Promise<NinjaFocusPlan | null> {
  const database = getDb();
  const row = await database.get("SELECT * FROM focus_plans WHERE username = ?", username);
  if (!row) return null;
  return {
    strategy: row.strategy,
    focusTips: row.focusTips ? JSON.parse(row.focusTips) : [],
    dailyMotivationalQuote: row.dailyMotivationalQuote,
  };
}

export async function saveFocusPlan(username: string, plan: NinjaFocusPlan): Promise<void> {
  const database = getDb();
  await database.run(
    `INSERT OR REPLACE INTO focus_plans (username, strategy, focusTips, dailyMotivationalQuote)
    VALUES (?, ?, ?, ?)`,
    [
      username,
      plan.strategy,
      JSON.stringify(plan.focusTips || []),
      plan.dailyMotivationalQuote,
    ]
  );
}

// Master Data Fetcher
export async function getUserData(username: string) {
  const user = await getUser(username);
  if (!user) return null;

  const tasks = await getTasks(username);
  const dailyMissions = await getDailyMissions(username);
  const focusPlan = await getFocusPlan(username);

  return {
    user,
    tasks,
    dailyMissions,
    focusPlan,
  };
}

export async function getUserDataByEmail(email: string) {
  const account = await getAccount(email);
  if (!account || !account.username) return null;
  return getUserData(account.username);
}
