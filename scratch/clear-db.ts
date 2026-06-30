import { open } from "sqlite";
import sqlite3 from "sqlite3";

async function clear() {
  const db = await open({
    filename: "./ninja.db",
    driver: sqlite3.Database,
  });
  await db.run("PRAGMA foreign_keys = OFF;");
  await db.run("DELETE FROM accounts;");
  await db.run("DELETE FROM users;");
  await db.run("DELETE FROM tasks;");
  await db.run("DELETE FROM sub_tasks;");
  await db.run("DELETE FROM daily_missions;");
  await db.run("DELETE FROM focus_plans;");
  console.log("Database cleared successfully!");
  await db.close();
}

clear().catch(console.error);
