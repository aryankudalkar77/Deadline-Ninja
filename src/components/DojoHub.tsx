import React, { useState } from "react";
import { motion } from "motion/react";
import { User, Award, Flame, Trophy, LogOut, ArrowRight, Shield, Sparkles } from "lucide-react";
import { NinjaUser } from "../types";

interface DojoHubProps {
  email: string;
  username: string | null;
  user: NinjaUser | null;
  onSetupProfile: (username: string) => Promise<void>;
  onSelectDojo: (dojoId: "shadow" | "katana" | "shinobi" | "sakura") => void;
  onLogout: () => void;
  theme: "light" | "dark";
}

const DOJO_ARCHETYPES = [
  {
    id: "shadow",
    name: "Study Dojo",
    role: "Student",
    avatar: "📚",
    description: "For lectures, courses, exam preparation, and heavy reading.",
    accent: "border-red-600 dark:border-red-500 hover:shadow-red-500/10 text-red-600 dark:text-red-400"
  },
  {
    id: "katana",
    name: "Dev Dojo",
    role: "Developer",
    avatar: "💻",
    description: "For software engineering, building apps, and debugging backlog tasks.",
    accent: "border-rose-600 dark:border-rose-500 hover:shadow-rose-500/10 text-rose-600 dark:text-rose-400"
  },
  {
    id: "shinobi",
    name: "Shinobi Dojo",
    role: "Professional",
    avatar: "💼",
    description: "For office jobs, executing projects, managing meetings, and work deadlines.",
    accent: "border-red-800 dark:border-red-700 hover:shadow-red-700/10 text-red-750 dark:text-red-500"
  },
  {
    id: "sakura",
    name: "Creator Dojo",
    role: "Creator",
    avatar: "🎨",
    description: "For creative design, content copywriting, video, and art creation.",
    accent: "border-red-400 dark:border-red-400 hover:shadow-red-400/10 text-red-550 dark:text-red-400"
  }
];

export default function DojoHub({
  email,
  username,
  user,
  onSetupProfile,
  onSelectDojo,
  onLogout,
  theme
}: DojoHubProps) {
  const [newUsername, setNewUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim()) {
      setError("Please enter a username!");
      return;
    }
    if (newUsername.length > 20) {
      setError("Username must be under 20 characters.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await onSetupProfile(newUsername.trim());
    } catch (err: any) {
      setError(err.message || "Failed to set up profile. Try another username.");
    } finally {
      setLoading(false);
    }
  };

  // 1. Profile Setup View (First-time user)
  if (!username || !user) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans select-none transition-colors duration-200">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e4e4e7_1px,transparent_1px),linear-gradient(to_bottom,#e4e4e7_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30 dark:opacity-40"></div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-850 rounded-2xl p-6 sm:p-8 shadow-xl relative z-10"
        >
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-full text-red-600 dark:text-red-400 text-xs mb-3 font-semibold">
              <Shield className="w-3.5 h-3.5" />
              <span>PROFILE SETUP</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white mb-2">
              Create Your Callsign
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Welcome, <span className="text-red-600 dark:text-red-400 font-bold">{email}</span>. Choose a public username to begin your focus journey.
            </p>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-red-600 dark:text-red-500" />
                Your Username
              </label>
              <input
                type="text"
                value={newUsername}
                onChange={(e) => {
                  setNewUsername(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Enter username..."
                className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:border-red-500 dark:focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 text-zinc-900 dark:text-zinc-100 text-sm font-medium"
                required
              />
              {error && (
                <p className="text-red-600 dark:text-red-500 text-xs font-medium pl-1">{error}</p>
              )}
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-extrabold rounded-xl shadow-lg hover:shadow-xl tracking-wider uppercase text-xs transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <span>Initialize Profile 🚀</span>
              )}
            </motion.button>
          </form>
        </motion.div>
      </div>
    );
  }

  // Calculate Level Progress
  const getLevelRangeInfo = (pts: number) => {
    if (pts < 100) return { current: pts, target: 100, pct: Math.round((pts / 100) * 100), nextTitle: "Time Coordinator" };
    if (pts < 300) return { current: pts - 100, target: 200, pct: Math.round(((pts - 100) / 200) * 100), nextTitle: "Execution Specialist" };
    if (pts < 600) return { current: pts - 300, target: 300, pct: Math.round(((pts - 300) / 300) * 100), nextTitle: "Tactical Strategist" };
    if (pts < 1000) return { current: pts - 600, target: 400, pct: Math.round(((pts - 600) / 400) * 100), nextTitle: "Supreme Focus Champion" };
    return { current: pts - 1000, target: 1000000, pct: 100, nextTitle: "Eternal Focus Legend" };
  };

  const levelInfo = getLevelRangeInfo(user.points);

  // 2. Main Dojo Hub Page
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 p-4 lg:p-8 relative overflow-hidden font-sans select-none transition-colors duration-200">
      {/* Ambient background glows */}
      <div className="absolute top-0 right-0 w-[40rem] h-[40rem] bg-red-500/5 dark:bg-red-950/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[40rem] h-[40rem] bg-zinc-200/50 dark:bg-rose-950/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto space-y-8 relative z-10">
        
        {/* Top Header Card */}
        <div className="bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <span className="text-4xl p-3 bg-red-500/10 text-red-500 rounded-2xl border border-red-500/25 shrink-0 shadow-inner">
              🎯
            </span>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-zinc-900 dark:text-white flex items-center gap-2">
                Welcome back, {user.username}!
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                Dojo Master Profile linked to <span className="text-red-500 font-semibold">{email}</span>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 flex-wrap w-full md:w-auto justify-start md:justify-end">
            {/* Quick stats */}
            <div className="flex gap-2">
              <div className="px-3.5 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 rounded-xl flex items-center gap-2 text-xs font-bold">
                <Flame className="w-4 h-4 text-red-500 animate-pulse" />
                <span>{user.streak} DAY STREAK</span>
              </div>
              <div className="px-3.5 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 rounded-xl flex items-center gap-2 text-xs font-bold">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>{user.points} XP</span>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="px-4 py-2 bg-zinc-100 dark:bg-zinc-950 hover:bg-zinc-200 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-black uppercase tracking-wider text-zinc-500 hover:text-red-500 transition cursor-pointer flex items-center gap-1.5 shadow-sm shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {/* XP Level Progress Bar Card */}
        <div className="bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 p-5 rounded-2xl shadow-sm backdrop-blur-md space-y-3">
          <div className="flex justify-between items-center text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-red-500" />
              Current Rank: <span className="text-red-600 dark:text-red-400 font-extrabold">{user.rank}</span>
            </span>
            <span>Next Rank: <span className="text-zinc-800 dark:text-zinc-200">{levelInfo.nextTitle}</span></span>
          </div>
          
          <div className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-250 dark:border-zinc-850 h-4 rounded-full overflow-hidden p-0.5">
            <div 
              className="bg-gradient-to-r from-red-600 to-rose-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${levelInfo.pct}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
            <span>Level {user.level}</span>
            <span>{levelInfo.current} / {levelInfo.target} XP to next Level ({levelInfo.pct}%)</span>
          </div>
        </div>

        {/* Choose Arena Section */}
        <div className="space-y-4">
          <div className="border-b border-zinc-200 dark:border-zinc-800 pb-2">
            <h2 className="text-base font-black tracking-wider uppercase text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-red-500" />
              Select Your Focus Dojo
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">Choose an arena to manage your tasks, run pomodoros, and gain XP.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {DOJO_ARCHETYPES.map((dojo) => {
              return (
                <div
                  key={dojo.id}
                  className="bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 flex flex-col justify-between hover:shadow-lg transition-all duration-300 backdrop-blur-md relative overflow-hidden group"
                >
                  {/* Glowing style element */}
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-zinc-500/5 to-transparent rounded-bl-full -z-10 transition-all duration-300 group-hover:scale-110"></div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="text-4xl p-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 rounded-xl shadow-inner">
                        {dojo.avatar}
                      </span>
                      <div>
                        <h3 className="text-lg font-black text-zinc-800 dark:text-zinc-100">
                          {dojo.name}
                        </h3>
                        <p className="text-[10px] text-zinc-400 dark:text-zinc-500 font-bold uppercase tracking-wider">
                          Archetype: {dojo.role}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      {dojo.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-850/50 flex justify-end">
                    <button
                      onClick={() => onSelectDojo(dojo.id as any)}
                      className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${dojo.accent} hover:scale-[1.03] shadow-sm`}
                    >
                      <span>Enter Dojo</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
