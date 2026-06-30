import React, { useState } from "react";
import { motion } from "motion/react";
import { Shield, Sparkles, User, Target, Sun, Moon } from "lucide-react";
import { NinjaUser } from "../types";

interface AuthScreenProps {
  onLogin: (user: NinjaUser) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  email: string;
  onSignOutEmail: () => void;
  defaultUsername?: string;
  isUsernameFixed?: boolean;
}

const NINJA_ARCHETYPES = [
  {
    id: "shadow",
    name: "Student",
    avatar: "📚",
    role: "Academics & Study",
    rank: "White Belt",
    description: "For lectures, courses, exam preparation, and heavy reading.",
    accent: "border-red-600 dark:border-red-500 shadow-red-950/10 text-red-600 dark:text-red-400"
  },
  {
    id: "katana",
    name: "Developer",
    avatar: "💻",
    role: "Coding & Software",
    rank: "White Belt",
    description: "For software engineering, building apps, and debugging backlog tasks.",
    accent: "border-rose-600 dark:border-rose-500 shadow-rose-950/10 text-rose-600 dark:text-rose-400"
  },
  {
    id: "shinobi",
    name: "Professional",
    avatar: "💼",
    role: "Business & Work Tasks",
    rank: "White Belt",
    description: "For office jobs, executing projects, managing meetings, and work deadlines.",
    accent: "border-red-800 dark:border-red-700 shadow-red-950/10 text-red-700 dark:text-red-500"
  },
  {
    id: "sakura",
    name: "Creator",
    avatar: "🎨",
    role: "Design & Writing",
    rank: "White Belt",
    description: "For creative design, content copywriting, video, and art creation.",
    accent: "border-red-400 dark:border-red-400 shadow-red-950/10 text-red-500 dark:text-red-300"
  }
];

export default function AuthScreen({ onLogin, theme, toggleTheme, email, onSignOutEmail, defaultUsername, isUsernameFixed }: AuthScreenProps) {
  const [username, setUsername] = useState(defaultUsername || "");
  const [selectedArchetype, setSelectedArchetype] = useState(NINJA_ARCHETYPES[0]);
  const [dailyFocusGoal, setDailyFocusGoal] = useState(4);
  const [goalsSummary, setGoalsSummary] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError("Please enter a username!");
      return;
    }
    if (username.length > 20) {
      setError("Username must be under 20 characters.");
      return;
    }

    setLoading(true);
    setError("");

    const newUser: NinjaUser = {
      username: username.trim(),
      avatar: selectedArchetype.avatar,
      rank: selectedArchetype.rank,
      dailyFocusGoal: dailyFocusGoal,
      goalsSummary: goalsSummary.trim() || "Crush all upcoming deadlines with absolute focus.",
      points: 0,
      level: 1,
      streak: 1,
      lastActiveDate: new Date().toISOString().split("T")[0],
      archetypeId: selectedArchetype.id
    };

    try {
      await onLogin(newUser);
    } catch (err: any) {
      console.error("Profile setup failed:", err);
      setError(err.message || "Failed to set up profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans select-none transition-colors duration-200">
      
      {/* Soft background grid lines for elegant feel */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#e4e4e7_1px,transparent_1px),linear-gradient(to_bottom,#e4e4e7_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30 dark:opacity-40"></div>
      
      {/* Subtle modern soft focus lights */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-500/5 dark:bg-red-950/10 rounded-full blur-3xl -z-10"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-zinc-200/40 dark:bg-red-900/5 rounded-full blur-3xl -z-10"></div>

      {/* Main Container */}
      <motion.div 
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-2xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-850 rounded-2xl p-6 sm:p-8 shadow-xl dark:shadow-2xl relative z-10"
        id="auth-card"
      >
        {/* Floating Header Actions (Integrated inside card) */}
        <div className="absolute top-4 right-4 z-50 flex items-center gap-2">
          <button
            onClick={onSignOutEmail}
            className="px-3 py-1.5 rounded-lg bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-950 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[9px] font-black uppercase tracking-wider text-zinc-500 hover:text-red-500 transition cursor-pointer"
          >
            Sign Out
          </button>
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-950 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-red-500 dark:hover:text-red-400 transition"
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            id="theme-toggle-auth"
          >
            {theme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
        {/* Title */}
        <div className="text-center mb-6">
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-full text-red-600 dark:text-red-400 text-xs mb-3 font-semibold tracking-wide"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>LEVEL UP YOUR FOCUS GAME</span>
          </motion.div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight bg-gradient-to-r from-red-600 to-rose-600 dark:from-red-500 dark:to-rose-500 bg-clip-text text-transparent mb-1 font-display">
            DEADLINE NINJA
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
            Welcome to the ultimate focus app. Add tasks, get AI prioritization, run study/work timers, and level up with streaks and XP rewards!
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Identity */}
          {isUsernameFixed ? (
            <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-red-600 dark:text-red-500" />
                <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">Callsign</span>
              </div>
              <span className="text-xs font-black text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-3.5 py-1.5 rounded-lg border border-red-200/50 dark:border-red-500/20 uppercase tracking-wider">
                {username}
              </span>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-red-600 dark:text-red-500" />
                Your Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Enter your name or callsign..."
                className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:border-red-500 dark:focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 transition text-sm font-medium"
                id="username-input"
              />
            </div>
          )}
          
          {error && (
            <p className="text-red-600 dark:text-red-500 text-xs font-medium pl-1">{error}</p>
          )}

          {/* Archetype Selector */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-red-600 dark:text-red-500" />
              Select Your Focus Style
            </label>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {NINJA_ARCHETYPES.map((arch) => {
                const isSelected = selectedArchetype.id === arch.id;
                return (
                  <div
                    key={arch.id}
                    onClick={() => setSelectedArchetype(arch)}
                    className={`cursor-pointer p-3 sm:p-4 rounded-xl border transition-all ${
                      isSelected
                        ? `bg-zinc-50 dark:bg-zinc-950/80 border-l-4 ${arch.accent.split(" ")[0]} dark:${arch.accent.split(" ")[1]} shadow-md`
                        : "bg-transparent border-zinc-200 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-950/20"
                    }`}
                    id={`archetype-card-${arch.id}`}
                  >
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <span className="text-xl sm:text-2xl">{arch.avatar}</span>
                      <div>
                        <h3 className={`font-black text-xs sm:text-sm ${isSelected ? arch.accent.split(" ")[3] || arch.accent.split(" ")[2] : "text-zinc-800 dark:text-zinc-200"}`}>
                          {arch.name}
                        </h3>
                        <p className="text-[9px] text-zinc-400 dark:text-zinc-500 font-bold uppercase tracking-wider">
                          {arch.role}
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      {arch.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Goal Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-red-600 dark:text-red-500" />
                Daily Focus Target
              </label>
              <div className="flex items-center gap-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2 h-[42px]">
                <input
                  type="range"
                  min="1"
                  max="12"
                  value={dailyFocusGoal}
                  onChange={(e) => setDailyFocusGoal(Number(e.target.value))}
                  className="w-full accent-red-600 dark:accent-red-500 cursor-pointer"
                />
                <span className="text-xs sm:text-sm font-extrabold text-red-600 dark:text-red-400 w-12 text-right shrink-0">
                  {dailyFocusGoal} hrs
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-red-600 dark:text-red-500" />
                Today's Core Goal
              </label>
              <input
                type="text"
                value={goalsSummary}
                onChange={(e) => setGoalsSummary(e.target.value)}
                placeholder="e.g., Study for physics, complete slide deck..."
                className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:border-red-500 dark:focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 transition font-medium"
              />
            </div>
          </div>

          {/* Submit Button */}
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-extrabold rounded-xl shadow-lg hover:shadow-xl shadow-red-600/10 hover:shadow-red-500/20 tracking-wider uppercase text-xs transition-all duration-150 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            id="start-mission-btn"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <span>Begin Focus Mission</span>
                <span>🚀</span>
              </>
            )}
          </motion.button>
        </form>

        <p className="text-center text-[10px] text-zinc-400 dark:text-zinc-500 mt-5">
          All focus records are stored safely in your local SQLite database.
        </p>
      </motion.div>
    </div>
  );
}
