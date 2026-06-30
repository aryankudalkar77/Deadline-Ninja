export type TaskPriority = "urgent" | "high" | "medium" | "low";

export interface NinjaMission {
  id: string;
  title: string;
  completed: boolean;
  points: number;
  estimatedMinutes: number;
}

export interface Task {
  id: string;
  title: string;
  deadline: string; // YYYY-MM-DD format (empty string if none)
  time: string; // HH:MM format (empty string if none)
  priority: TaskPriority;
  tags: string[];
  details: string;
  completed: boolean;
  createdAt: string;
  section?: string; // "shadow" | "katana" | "shinobi" | "sakura" | "general"
  aiPriority?: TaskPriority;
  aiReason?: string;
  missions?: NinjaMission[];
  breakdownWarCry?: string;
  isBreakingDown?: boolean;
}

export interface NinjaUser {
  username: string;
  email?: string;
  avatar: string; // url or keyword
  rank: string; // e.g., "White Belt Task-Ninja", "Shadow Master of Time", etc.
  dailyFocusGoal: number; // in hours
  goalsSummary?: string; // Focus goal detail parsed by AI or set manually
  points: number;
  level: number;
  streak: number;
  lastActiveDate?: string;
  archetypeId: string;
}

export interface NinjaFocusPlan {
  strategy: string;
  focusTips: string[];
  dailyMotivationalQuote: string;
}

