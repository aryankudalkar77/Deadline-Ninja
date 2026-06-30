import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Check, Trash2, Shield, Calendar, Clock, Tag, Brain, 
  Sparkles, Award, Play, AlertTriangle, LogOut, ChevronRight, 
  Search, Filter, Hourglass, Plus, Target, Loader, Flame, 
  Trophy, Swords, Mic, MicOff, RefreshCw, CheckCircle, Volume2,
  Sun, Moon, CheckCircle2, Info, Sparkle
} from "lucide-react";
import { Task, NinjaUser, NinjaFocusPlan, TaskPriority, NinjaMission } from "../types";
import AddTask from "./AddTask";
import { api } from "../api";

interface DashboardProps {
  user: NinjaUser;
  onLogout: () => void;
  onUserUpdate: (updatedUser: NinjaUser) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  initialTasks?: Task[];
  initialDailyMissions?: any[];
  initialFocusPlan?: NinjaFocusPlan | null;
}

// Default tasks for a fresh account
const INITIAL_TASKS: Task[] = [
  {
    id: "task-1",
    title: "Review responsive layout code with team lead",
    deadline: new Date(Date.now() + 86400000).toISOString().split("T")[0], // Tomorrow
    time: "14:00",
    priority: "high",
    tags: ["code", "focus"],
    details: "Must walk through the responsive margins and review the deployment configurations.",
    completed: false,
    createdAt: new Date().toISOString(),
    missions: []
  },
  {
    id: "task-2",
    title: "Stock up on focus fuel and healthy snacks",
    deadline: new Date().toISOString().split("T")[0], // Today
    time: "18:30",
    priority: "medium",
    tags: ["health", "snacks"],
    details: "Acquire green tea and fresh fruits for high productivity work sessions.",
    completed: false,
    createdAt: new Date().toISOString(),
    missions: []
  }
];

export default function Dashboard({ 
  user, 
  onLogout, 
  onUserUpdate, 
  theme, 
  toggleTheme,
  initialTasks,
  initialDailyMissions,
  initialFocusPlan
}: DashboardProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "completed" | "ai-sorted">("all");
  const [isPrioritizing, setIsPrioritizing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [focusPlan, setFocusPlan] = useState<NinjaFocusPlan | null>(null);

  // --- Voice Focus Timer State ---
  const [timeLeft, setTimeLeft] = useState(1500); // 25 minutes default
  const [timerDuration, setTimerDuration] = useState(1500);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerMode, setTimerMode] = useState<"work" | "break" | "long">("work");
  const [isListening, setIsListening] = useState(false);
  const [lastVoiceCommand, setLastVoiceCommand] = useState<string | null>(null);
  const [commandError, setCommandError] = useState<string | null>(null);
  const [voiceInputSim, setVoiceInputSim] = useState(""); // manual command simulator
  const [showTestingGuide, setShowTestingGuide] = useState(true);

  // --- Custom Premium Toast Notification State ---
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "info" | "achievement";
    visible: boolean;
  }>({ message: "", type: "success", visible: false });

  // Speech recognition ref
  const recognitionRef = useRef<any>(null);

  // --- Daily Achievements state ---
  const [missions, setMissions] = useState([
    {
      id: "mission-sprint",
      title: "Focus Session Complete",
      description: "Finish one 25-minute deep focus timer",
      points: 40,
      completed: false,
      claimed: false,
      progress: 0,
      target: 1
    },
    {
      id: "mission-tasks",
      title: "Task Smasher",
      description: "Complete 3 tasks or step-by-step sub-tasks",
      points: 30,
      completed: false,
      claimed: false,
      progress: 0,
      target: 3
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
  ]);

  // Toast trigger function
  const showNotification = (message: string, type: "success" | "info" | "achievement" = "success") => {
    setToast({ message, type, visible: true });
    setTimeout(() => {
      setToast(prev => ({ ...prev, visible: false }));
    }, 4500);
  };

  // Load levels, points, streaks, and check active status
  useEffect(() => {
    // 1. Fetch tasks
    if (initialTasks) {
      setTasks(initialTasks);
    } else {
      const savedTasks = localStorage.getItem(`ninja_tasks_${user.username}`);
      if (savedTasks) {
        try {
          setTasks(JSON.parse(savedTasks));
        } catch (e) {
          setTasks(INITIAL_TASKS);
        }
      } else {
        setTasks(INITIAL_TASKS);
      }
    }

    // 2. Fetch focus plan
    if (initialFocusPlan !== undefined) {
      setFocusPlan(initialFocusPlan);
    } else {
      const savedPlan = localStorage.getItem(`ninja_plan_${user.username}`);
      if (savedPlan) {
        try {
          setFocusPlan(JSON.parse(savedPlan));
        } catch (e) {}
      }
    }

    // 3. Fetch Daily Mission status
    if (initialDailyMissions) {
      setMissions(initialDailyMissions);
    } else {
      const savedMissions = localStorage.getItem(`ninja_daily_missions_${user.username}`);
      if (savedMissions) {
        try {
          setMissions(JSON.parse(savedMissions));
        } catch (e) {}
      }
    }

    // 4. Validate and update streaks
    const todayStr = new Date().toISOString().split("T")[0];
    if (user.lastActiveDate && user.lastActiveDate !== todayStr) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0];

      let newStreak = user.streak;
      if (user.lastActiveDate === yesterdayStr) {
        // Streak continues!
      } else {
        // Resets
        newStreak = 1;
      }

      onUserUpdate({
        ...user,
        streak: newStreak,
        lastActiveDate: todayStr
      });
    }
  }, [user.username, initialTasks, initialDailyMissions, initialFocusPlan]);

  // Sync tasks
  const saveTasks = (newTasks: Task[]) => {
    setTasks(newTasks);
    localStorage.setItem(`ninja_tasks_${user.username}`, JSON.stringify(newTasks));
    api.saveTasks(user.username, newTasks).catch((e) => {
      console.error("Failed to sync tasks to backend:", e);
    });
  };

  // Sync missions
  const saveMissionsState = (updatedMissions: typeof missions) => {
    setMissions(updatedMissions);
    localStorage.setItem(`ninja_daily_missions_${user.username}`, JSON.stringify(updatedMissions));
    api.saveDailyMissions(user.username, updatedMissions).catch((e) => {
      console.error("Failed to sync daily missions to backend:", e);
    });
  };

  // Sound feedback
  const playSlashSound = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.1);
      
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + 0.1);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch (e) {}
  };

  const playDojoSound = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      osc.frequency.setValueAtTime(500, ctx.currentTime + 0.08);
      osc.frequency.setValueAtTime(600, ctx.currentTime + 0.16);
      
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {}
  };

  const playGongSound = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      
      osc.frequency.setValueAtTime(260, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 1.0);
      
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.0);
      
      osc.start();
      osc.stop(ctx.currentTime + 1.05);
    } catch (e) {}
  };

  // --- Focus Timer Logic ---
  useEffect(() => {
    let interval: any = null;
    if (timerRunning) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [timerRunning]);

  const handleTimerComplete = () => {
    setTimerRunning(false);
    playGongSound();

    let pointsAwarded = 0;
    let message = "";

    if (timerMode === "work") {
      pointsAwarded = 100; // Large reward for 25 mins
      message = "🎉 Deep Focus session completed! You earned +100 XP!";
      incrementMissionProgress("mission-sprint");
    } else {
      pointsAwarded = 25; // Break reward
      message = "🍵 Rest break completed! Earned +25 XP!";
    }

    addPoints(pointsAwarded);
    showNotification(message, "success");
    
    // Reset to work
    setTimerMode("work");
    setTimeLeft(1500);
    setTimerDuration(1500);
  };

  const handleStartTimer = () => {
    setTimerRunning(true);
    playDojoSound();
    showNotification("⏰ Focus Timer started. Minimize distractions!", "info");
  };

  const handlePauseTimer = () => {
    setTimerRunning(false);
    showNotification("Timer paused.", "info");
  };

  const handleResetTimer = () => {
    setTimerRunning(false);
    setTimeLeft(timerDuration);
    showNotification("Timer reset.", "info");
  };

  const handleSetTimerMode = (mode: "work" | "break" | "long") => {
    setTimerRunning(false);
    setTimerMode(mode);
    let seconds = 1500;
    if (mode === "break") seconds = 300;
    if (mode === "long") seconds = 900;
    
    setTimeLeft(seconds);
    setTimerDuration(seconds);
    playDojoSound();
    
    const modeLabel = mode === "work" ? "Focus Session" : mode === "break" ? "Short Break" : "Long Break";
    showNotification(`Switched to ${modeLabel}`, "info");
  };

  // --- Voice Commands (Speech Recognition) Implementation ---
  const startSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setCommandError("Voice control is not supported in this browser. Please use the simulator input.");
      return;
    }

    setCommandError(null);
    try {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = "en-US";

      rec.onstart = () => {
        setIsListening(true);
        showNotification("🎙️ Microphone active. Try saying 'start' or 'pause'!", "info");
      };

      rec.onerror = (e: any) => {
        console.error("Speech Error:", e);
        setCommandError(`Microphone Error: ${e.error || "unavailable"}`);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onresult = (event: any) => {
        const lastResultIndex = event.results.length - 1;
        const speechText = event.results[lastResultIndex][0].transcript.toLowerCase().trim();
        processVoiceCommand(speechText);
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (err: any) {
      setCommandError("Unable to access microphone. Please check browser permissions.");
      setIsListening(false);
    }
  };

  const stopSpeechRecognition = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    showNotification("Microphone turned off.", "info");
  };

  const toggleSpeechRecognition = () => {
    if (isListening) {
      stopSpeechRecognition();
    } else {
      startSpeechRecognition();
    }
  };

  const processVoiceCommand = (command: string) => {
    setLastVoiceCommand(command);
    
    // Command matches
    if (command.includes("start") || command.includes("begin") || command.includes("play")) {
      handleStartTimer();
    } else if (command.includes("pause") || command.includes("stop") || command.includes("halt")) {
      handlePauseTimer();
    } else if (command.includes("reset") || command.includes("clear")) {
      handleResetTimer();
    } else if (command.includes("work") || command.includes("sprint") || command.includes("focus")) {
      handleSetTimerMode("work");
    } else if (command.includes("break") || command.includes("rest") || command.includes("chill")) {
      handleSetTimerMode("break");
    } else if (command.includes("long")) {
      handleSetTimerMode("long");
    }
  };

  const handleSimulateCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voiceInputSim.trim()) return;
    processVoiceCommand(voiceInputSim.toLowerCase().trim());
    setVoiceInputSim("");
  };

  // --- Add Task ---
  const handleAddTask = (rawTask: Omit<Task, "id" | "completed" | "createdAt">) => {
    const newTask: Task = {
      ...rawTask,
      id: "task-" + Date.now(),
      completed: false,
      createdAt: new Date().toISOString(),
      section: user.archetypeId,
      missions: []
    };
    const updated = [newTask, ...tasks];
    saveTasks(updated);
    playDojoSound();
    showNotification("✨ Task added successfully!", "success");

    // Mission tracking (adding tasks)
    incrementMissionProgress("mission-tasks");
  };

  // --- Toggle Completed ---
  const handleToggleComplete = (id: string) => {
    const updated = tasks.map(t => {
      if (t.id === id) {
        const nextCompleted = !t.completed;
        if (nextCompleted) {
          playSlashSound();
          addPoints(15); // +15 points for completing a main task
          showNotification("🏆 Task complete! Earned +15 XP", "success");
          incrementMissionProgress("mission-tasks");
        } else {
          showNotification("Task restored to active list.", "info");
        }
        return { ...t, completed: nextCompleted };
      }
      return t;
    });
    saveTasks(updated);
  };

  // --- Delete Task ---
  const handleDeleteTask = (id: string) => {
    const updated = tasks.filter(t => t.id !== id);
    saveTasks(updated);
    showNotification("Task deleted.", "info");
  };

  // --- AI Sub-Missions Breakdown ---
  const handleTriggerTaskBreakdown = async (taskId: string) => {
    const targetTask = tasks.find(t => t.id === taskId);
    if (!targetTask) return;

    // Set loading state on specific task
    const loadingTasks = tasks.map(t => {
      if (t.id === taskId) {
        return { ...t, isBreakingDown: true };
      }
      return t;
    });
    setTasks(loadingTasks);
    playDojoSound();
    showNotification("🤖 AI is breaking down your task into simple steps...", "info");

    try {
      const response = await fetch("/api/breakdown-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: targetTask.title,
          details: targetTask.details
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Breakdown AI is offline.");
      }

      const result = await response.json();

      const aiMissions: NinjaMission[] = (result.missions || []).map((m: any, index: number) => ({
        id: `sub-${taskId}-${index}-${Date.now()}`,
        title: m.title,
        completed: false,
        points: m.points || 15,
        estimatedMinutes: m.estimatedMinutes || 15
      }));

      const updatedTasks = tasks.map(t => {
        if (t.id === taskId) {
          return {
            ...t,
            missions: aiMissions,
            breakdownWarCry: result.warCry || "Let's work through this step-by-step!",
            isBreakingDown: false
          };
        }
        return t;
      });

      saveTasks(updatedTasks);
      showNotification(`⚔️ Step-by-step breakdown ready!`, "success");
    } catch (err: any) {
      console.error(err);
      showNotification(err.message || "Failed to breakdown task. The AI is offline.", "info");
      // reset loading
      const resetTasks = tasks.map(t => {
        if (t.id === taskId) {
          return { ...t, isBreakingDown: false };
        }
        return t;
      });
      setTasks(resetTasks);
    }
  };

  // Toggle Sub-Mission completion
  const handleToggleSubMission = (taskId: string, missionId: string) => {
    const updatedTasks = tasks.map(t => {
      if (t.id === taskId && t.missions) {
        const updatedMissions = t.missions.map(m => {
          if (m.id === missionId) {
            const nextCompleted = !m.completed;
            if (nextCompleted) {
              playSlashSound();
              addPoints(m.points); // Reward specific mission points
              showNotification(`✅ Step completed! Earned +${m.points} XP`, "success");
              incrementMissionProgress("mission-tasks");
            }
            return { ...m, completed: nextCompleted };
          }
          return m;
        });

        // If all sub-missions completed, automatically complete parent task
        const allDone = updatedMissions.length > 0 && updatedMissions.every(m => m.completed);
        const shouldRewardParent = allDone && !t.completed;
        if (shouldRewardParent) {
          addPoints(15);
          showNotification("🎉 All steps complete! Main task marked finished (+15 XP)", "success");
          incrementMissionProgress("mission-tasks");
        }
        
        return {
          ...t,
          missions: updatedMissions,
          completed: allDone ? true : t.completed
        };
      }
      return t;
    });
    saveTasks(updatedTasks);
  };

  // --- Gamification Points/Level mechanics ---
  const addPoints = (amount: number) => {
    const nextPoints = user.points + amount;
    
    // Check level range
    let calculatedLevel = 1;
    if (nextPoints >= 1000) calculatedLevel = 5;
    else if (nextPoints >= 600) calculatedLevel = 4;
    else if (nextPoints >= 300) calculatedLevel = 3;
    else if (nextPoints >= 100) calculatedLevel = 2;

    const leveledUp = calculatedLevel > user.level;

    const updatedUser = {
      ...user,
      points: nextPoints,
      level: calculatedLevel,
      rank: getRankTitle(calculatedLevel),
      lastActiveDate: new Date().toISOString().split("T")[0]
    };

    onUserUpdate(updatedUser);
    
    if (leveledUp) {
      playGongSound();
      showNotification(`🎉 LEVEL UP! You advanced to Level ${calculatedLevel} as a "${getRankTitle(calculatedLevel)}"!`, "achievement");
    }
  };

  const getRankTitle = (lvl: number) => {
    if (lvl === 1) return "Focus Cadet";
    if (lvl === 2) return "Time Coordinator";
    if (lvl === 3) return "Execution Specialist";
    if (lvl === 4) return "Tactical Strategist";
    return "Supreme Focus Champion";
  };

  const getLevelRangeInfo = (pts: number) => {
    if (pts < 100) return { current: pts, target: 100, pct: Math.round((pts / 100) * 100), nextTitle: "Time Coordinator" };
    if (pts < 300) return { current: pts - 100, target: 200, pct: Math.round(((pts - 100) / 200) * 100), nextTitle: "Execution Specialist" };
    if (pts < 600) return { current: pts - 300, target: 300, pct: Math.round(((pts - 300) / 300) * 100), nextTitle: "Tactical Strategist" };
    if (pts < 1000) return { current: pts - 600, target: 400, pct: Math.round(((pts - 600) / 400) * 100), nextTitle: "Supreme Focus Champion" };
    return { current: pts - 1000, target: 1000000, pct: 100, nextTitle: "Eternal Focus Legend" };
  };

  const incrementMissionProgress = (missionId: string) => {
    let earnedPoints = 0;
    let completedMissionTitle = "";

    const updated = missions.map(m => {
      if (m.id === missionId) {
        if (!m.completed) {
          const nextProg = Math.min(m.progress + 1, m.target);
          const isNowCompleted = nextProg >= m.target;
          if (isNowCompleted) {
            earnedPoints += m.points;
            completedMissionTitle = m.title;
            return { ...m, progress: nextProg, completed: true, claimed: true };
          }
          return { ...m, progress: nextProg };
        }
      }
      return m;
    });

    saveMissionsState(updated);
    
    if (earnedPoints > 0) {
      addPoints(earnedPoints);
      setTimeout(() => {
        showNotification(`🏆 ACHIEVEMENT COMPLETED: "${completedMissionTitle}" (+${earnedPoints} XP)`, "achievement");
      }, 300);
    }
  };

  // --- AI Priorities Consultation (Mind Sweep) ---
  const handleTriggerAiPrioritization = async () => {
    if (tasks.length === 0) {
      showNotification("Please add at least one task to run AI analysis.", "info");
      return;
    }
    setIsPrioritizing(true);
    setAiError(null);
    playDojoSound();
    showNotification("🧠 AI is analyzing task timelines, notes, and priorities...", "info");

    try {
      const response = await fetch("/api/prioritize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tasks: tasks,
          currentDate: new Date().toISOString(),
          goals: user.goalsSummary
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "AI prioritizing is temporarily unavailable.");
      }

      const result = await response.json();

      // Update current tasks with AI prioritization and reasoning
      const aiTasks = result.prioritizedTasks || [];
      const updatedTasks = tasks.map(t => {
        const match = aiTasks.find((at: any) => at.id === t.id);
        if (match) {
          return {
            ...t,
            aiPriority: match.aiPriority as TaskPriority,
            aiReason: match.aiReason
          };
        }
        return t;
      });

      saveTasks(updatedTasks);

      const plan: NinjaFocusPlan = result.ninjaFocusPlan;
      setFocusPlan(plan);
      localStorage.setItem(`ninja_plan_${user.username}`, JSON.stringify(plan));
      api.saveFocusPlan(user.username, plan).catch((e) => {
        console.error("Failed to sync focus plan to backend:", e);
      });
      
      // Complete planning mission
      const updatedMissions = missions.map(m => {
        if (m.id === "mission-ai") {
          return { ...m, progress: 1, completed: true };
        }
        return m;
      });
      saveMissionsState(updatedMissions);

      setActiveFilter("ai-sorted"); // Switch to AI sort immediately for gratification
      showNotification("🧠 Tasks successfully prioritized by AI!", "success");
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || "Failed to connect to the AI service. Please verify your config.");
      showNotification("Could not run AI analysis.", "info");
    } finally {
      setIsPrioritizing(false);
    }
  };

  // Calculate stats
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.completed).length;
  const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  // Format seconds to mm:ss
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Check deadline remaining status
  const getDeadlineStatus = (deadline: string, time: string, completed: boolean) => {
    if (!deadline) return { label: "No Deadline", color: "text-zinc-500 bg-zinc-100 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-850" };
    if (completed) return { label: "Completed", color: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/30" };

    const target = new Date(deadline + "T" + (time || "23:59") + ":00");
    const now = new Date();
    const diff = target.getTime() - now.getTime();

    if (diff < 0) {
      return { label: "Overdue", color: "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900/30 animate-pulse font-bold" };
    }

    const diffHours = Math.round(diff / 3600000);
    if (diffHours <= 12) {
      return { label: `Due in ${diffHours}h!`, color: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/30 font-bold animate-pulse" };
    }

    const diffDays = Math.ceil(diff / 86400000);
    if (diffDays === 1) {
      return { label: "Due Tomorrow", color: "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/10 border-rose-200 dark:border-rose-900/20" };
    }

    return { label: `Due in ${diffDays} days`, color: "text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-950/40 border-zinc-200 dark:border-zinc-800" };
  };

  // Filter & Search tasks
  const filteredTasks = tasks.filter(t => {
    const matchesSearch = 
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
      t.details.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (activeFilter === "active") return !t.completed;
    if (activeFilter === "completed") return t.completed;
    return true; // "all" or "ai-sorted" filters
  });

  // Sort logic
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (activeFilter === "ai-sorted") {
      const priorityMap: Record<string, number> = { urgent: 4, high: 3, medium: 2, low: 1 };
      const priorityA = priorityMap[a.aiPriority || a.priority] || 2;
      const priorityB = priorityMap[b.aiPriority || b.priority] || 2;
      
      if (priorityA !== priorityB) {
        return priorityB - priorityA; // Highest priority first
      }
    } else {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      const priorityMap: Record<string, number> = { urgent: 4, high: 3, medium: 2, low: 1 };
      const priorityA = priorityMap[a.priority] || 2;
      const priorityB = priorityMap[b.priority] || 2;
      if (priorityA !== priorityB) {
        return priorityB - priorityA;
      }
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const levelInfo = getLevelRangeInfo(user.points);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 p-4 lg:p-6 relative overflow-hidden font-sans select-none transition-colors duration-200">
      
      {/* Soft elegant ambient glows */}
      <div className="absolute top-0 right-0 w-[40rem] h-[40rem] bg-red-500/5 dark:bg-red-950/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[40rem] h-[40rem] bg-zinc-200/50 dark:bg-rose-950/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      {/* Floating Dynamic Custom Notification Banner */}
      <AnimatePresence>
        {toast.visible && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4"
          >
            <div className={`p-4 rounded-xl border shadow-lg flex items-start gap-3 backdrop-blur-md ${
              toast.type === "success" 
                ? "bg-white/95 dark:bg-zinc-900/95 border-emerald-200 dark:border-emerald-800 text-zinc-800 dark:text-zinc-100"
                : toast.type === "achievement"
                ? "bg-amber-50/95 dark:bg-zinc-900/95 border-amber-200 dark:border-amber-700 text-zinc-800 dark:text-zinc-100"
                : "bg-white/95 dark:bg-zinc-900/95 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-100"
            }`}>
              <div className="shrink-0 mt-0.5">
                {toast.type === "success" && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                {toast.type === "achievement" && <Trophy className="w-5 h-5 text-amber-500" />}
                {toast.type === "info" && <Info className="w-5 h-5 text-red-500" />}
              </div>
              <div className="flex-1">
                <p className="text-xs font-bold leading-relaxed">{toast.message}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Friendly Header */}
      <div className="max-w-7xl mx-auto mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 px-6 py-4 rounded-2xl shadow-sm backdrop-blur-md relative z-10 gap-4" id="premium-top-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-500/10 text-red-500 rounded-xl flex items-center justify-center font-bold text-lg border border-red-500/20 shrink-0 shadow-inner">
            🎯
          </div>
          <div>
            <h1 className="text-base font-black tracking-tight text-zinc-900 dark:text-white flex items-center gap-2">
              Deadline Ninja
              <span className="px-1.5 py-0.5 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded text-[9px] uppercase tracking-wider font-black">
                Simple Arena
              </span>
            </h1>
            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">Slay your goals, build streaks, and focus deeply.</p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {/* Quick Stats Panel */}
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs">
            <Flame className="w-4 h-4 text-red-500 animate-pulse" />
            <span className="font-extrabold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider text-[10px]">{user.streak} Day Streak</span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span className="font-extrabold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider text-[10px]">{user.points} XP</span>
          </div>

          {/* Clean Interactive Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="p-2 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-600 dark:text-zinc-300 hover:text-red-500 transition-all cursor-pointer flex items-center justify-center shadow-inner"
            title={theme === "dark" ? "Toggle Light Mode" : "Toggle Dark Mode"}
            id="top-theme-toggle-btn"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-zinc-600" />
            )}
          </button>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start relative z-10" id="dashboard-grid">
        
        {/* LEFT COLUMN: Profile info, Timer, Achievements (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* User Profile Card */}
          <div className="bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 relative overflow-hidden shadow-sm dark:shadow-xl backdrop-blur-md" id="ninja-profile-card">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-red-600/5 to-transparent rounded-bl-full -z-10"></div>
            
            {/* User Info */}
            <div className="flex items-center gap-4">
              <span className="text-4xl p-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 rounded-xl shadow-sm">
                {user.avatar}
              </span>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg font-black tracking-tight text-zinc-800 dark:text-zinc-100">{user.username}</h1>
                  <span className="px-2 py-0.5 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20 rounded-md text-[9px] font-extrabold uppercase tracking-widest">Lvl {user.level}</span>
                </div>
                <p className="text-xs font-bold text-red-600 dark:text-red-400 uppercase tracking-wider flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-red-500" />
                  {user.rank}
                </p>
              </div>
            </div>

            {/* Streak & Points Row */}
            <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
              <div className="bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 p-2.5 rounded-xl flex items-center gap-3">
                <Flame className="w-5 h-5 text-red-500 shrink-0" />
                <div>
                  <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Streak</p>
                  <p className="text-xs font-black text-red-600 dark:text-red-400">{user.streak} DAYS</p>
                </div>
              </div>
              <div className="bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 p-2.5 rounded-xl flex items-center gap-3">
                <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
                <div>
                  <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Points</p>
                  <p className="text-xs font-black text-amber-600 dark:text-amber-500">{user.points} XP</p>
                </div>
              </div>
            </div>

            {/* XP Level Progress Bar */}
            <div className="mt-4 space-y-1">
              <div className="flex justify-between text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                <span>Next Rank: <span className="text-zinc-700 dark:text-zinc-200">{levelInfo.nextTitle}</span></span>
                <span className="text-red-600 dark:text-red-400 font-extrabold">{levelInfo.pct}%</span>
              </div>
              <div className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200/60 dark:border-zinc-850 h-3 rounded-full overflow-hidden p-0.5">
                <div 
                  className="bg-gradient-to-r from-red-600 to-rose-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${levelInfo.pct}%` }}
                ></div>
              </div>
              <p className="text-[9px] text-zinc-400 dark:text-zinc-500 text-right uppercase tracking-widest font-mono">
                {levelInfo.current} / {levelInfo.target} XP to next Level
              </p>
            </div>

            {/* Focus Summary Progress indicators */}
            <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
              <div className="flex items-center gap-3">
                <div className="relative w-11 h-11 shrink-0">
                  <svg className="w-11 h-11 transform -rotate-90">
                    <circle cx="22" cy="22" r="18" stroke="currentColor" className="text-zinc-200 dark:text-zinc-800" strokeWidth="2.5" fill="transparent" />
                    <circle cx="22" cy="22" r="18" stroke="currentColor" className="text-red-600 dark:text-red-500" strokeWidth="2.5" fill="transparent" 
                            strokeDasharray={2 * Math.PI * 18}
                            strokeDashoffset={2 * Math.PI * 18 * (1 - completionPercentage / 100)} />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-extrabold text-zinc-700 dark:text-zinc-200">
                    {completionPercentage}%
                  </span>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Completed</p>
                  <p className="text-xs font-black text-zinc-700 dark:text-zinc-300">{completedTasks} / {totalTasks}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 border-l border-zinc-100 dark:border-zinc-800 pl-3">
                <div className="relative w-9 h-9 shrink-0 flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 border border-zinc-250 dark:border-zinc-800 rounded-full text-zinc-400">
                  <Hourglass className="w-3.5 h-3.5 text-red-500 animate-spin" style={{ animationDuration: '12s' }} />
                </div>
                <div>
                  <p className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Focus Goal</p>
                  <p className="text-xs font-black text-zinc-700 dark:text-zinc-300">{user.dailyFocusGoal} hrs</p>
                </div>
              </div>
            </div>

            {/* Core Objective Command Banner */}
            <div className="mt-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 p-3 rounded-xl text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">
              <span className="font-bold text-red-600 dark:text-red-400 uppercase block tracking-wider mb-0.5 text-[9px]">My Primary Goal:</span>
              "{user.goalsSummary}"
            </div>

            {/* Actions Bar (Logout & Theme Switcher) */}
            <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/40 flex items-center justify-between">
              <span className="text-[10px] text-zinc-400 font-medium">Have a wonderful day!</span>

              <button
                onClick={onLogout}
                className="text-xs text-zinc-500 hover:text-red-600 flex items-center gap-1 transition-all uppercase tracking-wider font-bold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Log Out
              </button>
            </div>
          </div>

          {/* DEEP FOCUS TIMER */}
          <div className="bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-xl relative overflow-hidden backdrop-blur-md" id="ninja-timer-panel">
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-red-600/5 to-transparent rounded-bl-full -z-10"></div>
            
            <div className="flex items-center justify-between mb-4 border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <div className="flex items-center gap-1.5">
                <Hourglass className="w-4 h-4 text-red-500 animate-pulse" />
                <h3 className="text-xs font-black text-zinc-750 dark:text-zinc-300 uppercase tracking-widest">Deep Focus Timer</h3>
              </div>
              <button
                onClick={() => setShowTestingGuide(!showTestingGuide)}
                className="px-2 py-0.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-[9px] font-bold uppercase tracking-wider rounded flex items-center gap-1 cursor-pointer transition-all"
                title="What is this?"
              >
                <Info className="w-3 h-3 text-red-500" />
                <span>What's this?</span>
              </button>
            </div>

            {/* Collapsible Info/Guide */}
            <AnimatePresence>
              {showTestingGuide && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden mb-3"
                >
                  <div className="p-3 bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-850 rounded-xl space-y-2 text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    <p className="font-bold text-zinc-800 dark:text-zinc-200">⏱️ What is the Deep Focus Timer?</p>
                    <p>
                      It is a smart **Pomodoro Timer** designed to help you concentrate without distractions! 
                      You focus deeply on a single task for **25 minutes** (Work), then take a **5-minute break** to rest. 
                      Completing a session rewards you with **+40 XP Points** to level up!
                    </p>
                    <p className="font-bold text-zinc-800 dark:text-zinc-200 mt-1">🎙️ Live Voice Command Control:</p>
                    <p>
                      Instead of clicking buttons, click <strong>"Turn Mic On"</strong> and speak commands clearly:
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5 font-mono text-[10px] text-red-600 dark:text-red-400">
                      <li>• "start" or "focus" - Starts study mode</li>
                      <li>• "pause" or "stop" - Pauses the countdown</li>
                      <li>• "break" or "rest" - Switches to break time</li>
                      <li>• "reset" - Restores the timer state</li>
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Visual Timer Display */}
            <div className="flex flex-col items-center py-2 space-y-4">
              <div className="relative w-40 h-40 flex items-center justify-center">
                {/* SVG circular progress */}
                <svg className="w-40 h-40 transform -rotate-90">
                  <circle cx="80" cy="80" r="68" stroke="currentColor" className="text-zinc-100 dark:text-zinc-800/60" strokeWidth="5.5" fill="transparent" />
                  <circle cx="80" cy="80" r="68" stroke="currentColor" className="text-red-600" strokeWidth="5.5" fill="transparent" 
                          strokeDasharray={2 * Math.PI * 68}
                          strokeDashoffset={2 * Math.PI * 68 * (1 - timeLeft / timerDuration)} />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-3xl font-black text-zinc-800 dark:text-zinc-100 font-mono tracking-tight">
                    {formatTime(timeLeft)}
                  </span>
                  <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mt-1">
                    {timerMode === "work" ? "💻 STUDY / WORK" : timerMode === "break" ? "🍵 REST" : "🔋 RECHARGE"}
                  </span>
                </div>
              </div>

              {/* Mode Selectors */}
              <div className="flex gap-1 bg-zinc-100 dark:bg-zinc-950 p-1 rounded-xl w-full border border-zinc-200/50 dark:border-zinc-850">
                {[
                  { id: "work", label: "Focus (25m)", dur: 1500 },
                  { id: "break", label: "Break (5m)", dur: 300 },
                  { id: "long", label: "Long (15m)", dur: 900 }
                ].map(m => (
                  <button
                    key={m.id}
                    onClick={() => handleSetTimerMode(m.id as any)}
                    className={`flex-1 py-1.5 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all ${
                      timerMode === m.id
                        ? "bg-white dark:bg-zinc-900 text-red-600 dark:text-red-400 shadow-sm border border-zinc-200/50 dark:border-zinc-800"
                        : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Timer controls row */}
              <div className="flex gap-2 w-full">
                {timerRunning ? (
                  <button
                    onClick={handlePauseTimer}
                    className="flex-1 py-2 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/80 font-bold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer"
                  >
                    Pause Timer
                  </button>
                ) : (
                  <button
                    onClick={handleStartTimer}
                    className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow cursor-pointer"
                  >
                    Start Focus
                  </button>
                )}
                <button
                  onClick={handleResetTimer}
                  className="px-3 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl transition text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 cursor-pointer"
                  title="Reset Timer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Voice Controls Subsection */}
            <div className="mt-2 pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">Voice Assist Control</span>
                <button
                  onClick={toggleSpeechRecognition}
                  className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider border flex items-center gap-1.5 transition ${
                    isListening
                      ? "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-500 border-red-200 dark:border-red-500/30 animate-pulse"
                      : "bg-zinc-50 dark:bg-zinc-950 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                  }`}
                >
                  {isListening ? (
                    <>
                      <Mic className="w-3.5 h-3.5 text-red-500" />
                      Listening...
                    </>
                  ) : (
                    <>
                      <MicOff className="w-3.5 h-3.5 text-zinc-400" />
                      Turn Mic On
                    </>
                  )}
                </button>
              </div>

              {/* Voice feedback line */}
              <div className="bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-850 p-2.5 rounded-xl space-y-1">
                <div className="flex justify-between items-center text-[8px] text-zinc-400 dark:text-zinc-500 font-bold uppercase tracking-widest">
                  <span>Last voice input:</span>
                  <span className="text-zinc-400 font-mono">Commands: [start, pause, reset, focus, break]</span>
                </div>
                <div className="flex items-center gap-1.5 min-h-5">
                  <div className={`w-1.5 h-1.5 rounded-full ${isListening ? "bg-red-500 animate-ping" : "bg-zinc-300 dark:bg-zinc-800"}`}></div>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400 italic">
                    {lastVoiceCommand ? `"${lastVoiceCommand}"` : "Try saying 'start' or 'pause'"}
                  </p>
                </div>
                {commandError && (
                  <p className="text-[9px] text-red-600 dark:text-red-400 font-medium">⚠️ {commandError}</p>
                )}
              </div>

              {/* Command Simulator fallback */}
              <form onSubmit={handleSimulateCommand} className="flex gap-1.5">
                <input
                  type="text"
                  value={voiceInputSim}
                  onChange={(e) => setVoiceInputSim(e.target.value)}
                  placeholder="Type voice command (e.g. 'start')"
                  className="flex-1 px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 focus:border-red-500 rounded-lg text-xs text-zinc-800 dark:text-zinc-200"
                />
                <button
                  type="submit"
                  className="px-2.5 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-850 rounded-lg text-[9px] uppercase font-black text-red-600 dark:text-red-400 tracking-wider"
                >
                  Send
                </button>
              </form>
            </div>
          </div>

          {/* ADD TASK PANEL */}
          <AddTask onAddTask={handleAddTask} activeSection={user.archetypeId} />

          {/* DAILY ACHIEVEMENTS LOG */}
          <div className="bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm dark:shadow-xl relative overflow-hidden backdrop-blur-md" id="daily-missions-panel">
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-red-600/5 to-transparent rounded-bl-full -z-10"></div>
            
            <div className="flex items-center gap-1.5 mb-4 border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <CheckCircle2 className="w-4 h-4 text-red-500" />
              <h3 className="text-xs font-black text-zinc-700 dark:text-zinc-300 uppercase tracking-widest">Daily Quests & Goals</h3>
            </div>

            <div className="space-y-3">
              {missions.map(m => {
                return (
                  <div 
                    key={m.id}
                    className={`border rounded-xl p-3 flex flex-col justify-between transition gap-2 ${
                      m.completed
                        ? "bg-red-50/50 dark:bg-red-950/10 border-red-200 dark:border-red-500/30 opacity-90"
                        : "bg-transparent border-zinc-200 dark:border-zinc-850"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-xs font-bold tracking-tight text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                          {m.completed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-600"></span>
                          )}
                          {m.title}
                        </h4>
                        <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-0.5 leading-relaxed">{m.description}</p>
                      </div>
                      <span className="text-[9px] font-bold text-amber-600 bg-amber-50 dark:text-amber-500 dark:bg-amber-500/5 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-500/10 shrink-0">
                        +{m.points} XP
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1 border-t border-zinc-100 dark:border-zinc-850/50">
                      <div className="flex-1">
                        <div className="w-full bg-zinc-100 dark:bg-zinc-950 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-red-600 h-full rounded-full transition-all duration-300" 
                            style={{ width: `${(m.progress / m.target) * 100}%` }}
                          ></div>
                        </div>
                        <span className="text-[8px] font-mono text-zinc-400 dark:text-zinc-500 mt-1 block">
                          Progress: {m.progress} / {m.target}
                        </span>
                      </div>

                      {m.completed ? (
                        <span className="px-1.5 py-0.5 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30 rounded text-[8px] font-black uppercase tracking-wider">
                          Claimed
                        </span>
                      ) : (
                        <span className="text-[8px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                          Active
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI FOCUS STRATEGY PANEL */}
          <div className="bg-gradient-to-b from-red-50 to-white dark:from-red-950/10 dark:to-zinc-950/40 border border-red-200 dark:border-red-950/30 rounded-2xl p-5 shadow-sm dark:shadow-xl relative overflow-hidden backdrop-blur-md" id="ai-advice-panel">
            <div className="absolute top-0 right-0 translate-x-3 -translate-y-3 w-16 h-16 bg-red-600/5 rotate-45 border border-red-500/10"></div>
            
            <div className="flex items-center gap-2 mb-4">
              <Brain className="w-4 h-4 text-red-500" />
              <h3 className="text-xs font-black text-zinc-705 dark:text-zinc-300 uppercase tracking-widest">AI Planner</h3>
            </div>

            {focusPlan ? (
              <div className="space-y-4">
                {/* Motivational Quote */}
                <div className="border-l-2 border-red-500/55 pl-3 py-0.5 italic text-xs text-red-600 dark:text-red-400 leading-relaxed font-serif">
                  "{focusPlan.dailyMotivationalQuote}"
                </div>

                {/* Strategy summary text */}
                <div className="space-y-1">
                  <span className="text-[8px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500">Your Action Strategy</span>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">{focusPlan.strategy}</p>
                </div>

                {/* Specific focus rules list */}
                {focusPlan.focusTips && focusPlan.focusTips.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[8px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500">Key Tips</span>
                    <ul className="space-y-1">
                      {focusPlan.focusTips.map((tip, i) => (
                        <li key={i} className="text-xs text-zinc-500 dark:text-zinc-400 flex items-start gap-1.5">
                          <ChevronRight className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="text-[9px] text-zinc-400 dark:text-zinc-600 font-medium text-right pt-1.5 font-mono">
                  Leveraged by Google Gemini
                </p>
              </div>
            ) : (
              <div className="text-center py-4 space-y-3">
                <span className="text-3xl block">📜</span>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-xs mx-auto">
                  No active strategy generated yet! Click the button below to let the AI prioritize your tasks and generate a personalized daily strategy.
                </p>
                <button
                  onClick={handleTriggerAiPrioritization}
                  disabled={isPrioritizing || tasks.length === 0}
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-extrabold rounded-xl text-[10px] uppercase tracking-wider transition-all disabled:opacity-40 disabled:hover:bg-red-600 cursor-pointer shadow"
                >
                  Consult AI Planner
                </button>
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: Backlog Task Command List (8 cols) */}
        <div className="lg:col-span-8 space-y-6">

          {/* User Guide and Shortcuts Panel */}
          <div className="bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm dark:shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">💡</span>
                <div>
                  <h3 className="text-xs font-black text-red-600 dark:text-red-500 uppercase tracking-widest">How to Use & Demo Tools</h3>
                  <p className="text-[10px] text-zinc-400 dark:text-zinc-500">Quickly test and understand the application mechanics</p>
                </div>
              </div>
              <button
                onClick={() => setShowTestingGuide(!showTestingGuide)}
                className="px-2.5 py-1 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-[9px] font-black uppercase tracking-wider text-zinc-500 dark:text-zinc-400 transition"
                id="toggle-guide-btn"
              >
                {showTestingGuide ? "Hide Info" : "Show Info"}
              </button>
            </div>

            <AnimatePresence>
              {showTestingGuide && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/60 space-y-3.5">
                    {/* User Guideline columns */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      <div className="space-y-1">
                        <p className="font-bold text-zinc-700 dark:text-zinc-200 flex items-center gap-1">
                          <span className="text-red-500">1.</span> Task Management
                        </p>
                        <p className="text-[11px] leading-relaxed">
                          Enter commands into <strong className="text-zinc-700 dark:text-zinc-300">AI Magic Add</strong> (e.g. "Do homework tomorrow #school urgent") or type manually in the form.
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="font-bold text-zinc-700 dark:text-zinc-200 flex items-center gap-1">
                          <span className="text-red-500">2.</span> AI Priority Sweep
                        </p>
                        <p className="text-[11px] leading-relaxed">
                          Click the <strong className="text-zinc-700 dark:text-zinc-300">Trigger AI Sweep</strong> button in the filters bar. The AI will inspect all items, assign priorities, and supply an action plan.
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="font-bold text-zinc-700 dark:text-zinc-200 flex items-center gap-1">
                          <span className="text-red-500">3.</span> Step-by-Step Breakdown
                        </p>
                        <p className="text-[11px] leading-relaxed">
                          Click <strong className="text-red-500">Break down</strong> on any task card. The AI will slice it into small sub-tasks with estimated times to clear easily!
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="font-bold text-zinc-700 dark:text-zinc-200 flex items-center gap-1">
                          <span className="text-red-500">4.</span> Gamification
                        </p>
                        <p className="text-[11px] leading-relaxed">
                          Check off tasks to gain XP. Reach daily progress markers and advance your level from Cadet to Supreme Champion!
                        </p>
                      </div>
                    </div>

                    {/* Developer testing triggers */}
                    <div className="bg-zinc-50 dark:bg-zinc-950 p-3 rounded-xl border border-zinc-200 dark:border-zinc-850/60 space-y-2">
                      <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500 flex items-center gap-1">
                        <Sparkle className="w-3 h-3 text-red-500" />
                        Quick Test Shortcuts
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => {
                            saveTasks(INITIAL_TASKS);
                            playDojoSound();
                            showNotification("🔄 Default sample tasks loaded.", "info");
                          }}
                          className="px-3 py-1.5 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 border border-red-200 dark:border-red-500/20 rounded-lg text-[10px] font-bold text-red-600 dark:text-red-400 transition-all cursor-pointer"
                          title="Load the 2 standard default tasks to test with"
                        >
                          🔄 Reset Sample Tasks
                        </button>
                        <button
                          onClick={() => {
                            setTimeLeft(5);
                            playDojoSound();
                            showNotification("⏱️ Timer set to 5 seconds. Wait for complete chime!", "info");
                          }}
                          className="px-3 py-1.5 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-850 border border-zinc-200 dark:border-zinc-800 rounded-lg text-[10px] font-bold text-zinc-600 dark:text-zinc-300 transition-all cursor-pointer"
                          title="Sets the timer to 5s for rapid success testing"
                        >
                          ⏱️ Speed Timer to 5s
                        </button>
                        <button
                          onClick={() => {
                            addPoints(100);
                          }}
                          className="px-3 py-1.5 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-850 border border-zinc-200 dark:border-zinc-800 rounded-lg text-[10px] font-bold text-zinc-600 dark:text-zinc-300 transition-all cursor-pointer"
                          title="Instantly adds +100 XP to check ranking progress"
                        >
                          🪙 Grant +100 XP Points
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {/* Controls, Filters & Sweep bar */}
          <div className="bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm dark:shadow-md backdrop-blur-md space-y-4" id="quest-log-filters">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              
              {/* Search input field */}
              <div className="relative w-full sm:max-w-xs">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks by title, tag, or notes..."
                  className="w-full pl-9 pr-4 py-2 bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-850 focus:border-red-500 rounded-xl focus:outline-none focus:ring-1 focus:ring-red-500 text-xs text-zinc-800 dark:text-zinc-100"
                  id="search-task-input"
                />
              </div>

              {/* AI priority analysis triggers */}
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  onClick={handleTriggerAiPrioritization}
                  disabled={isPrioritizing || tasks.length === 0}
                  className="w-full sm:w-auto px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-extrabold text-xs rounded-xl transition-all disabled:opacity-40 flex items-center justify-center gap-1.5 uppercase tracking-wider cursor-pointer"
                  id="prioritize-ai-btn"
                  title="Prioritize tasks with AI helper"
                >
                  {isPrioritizing ? (
                    <>
                      <Loader className="w-3.5 h-3.5 animate-spin" />
                      AI Planning...
                    </>
                  ) : (
                    <>
                      <Brain className="w-3.5 h-3.5 fill-white text-white" />
                      Prioritize with AI
                    </>
                  )}
                </button>
              </div>

            </div>

            {/* Tab Filter Pills */}
            <div className="flex flex-wrap gap-2 pt-1 border-t border-zinc-100 dark:border-zinc-800">
              <span className="text-[9px] text-zinc-400 dark:text-zinc-500 font-extrabold uppercase tracking-widest flex items-center gap-1 mr-2">
                <Filter className="w-3 h-3 text-zinc-400" /> Filter:
              </span>
              {[
                { id: "all", label: "All Tasks", count: totalTasks, desc: "Show every task" },
                { id: "active", label: "Active", count: tasks.filter(t => !t.completed).length, desc: "Show uncompleted tasks" },
                { id: "completed", label: "Completed", count: completedTasks, desc: "Show finished tasks" },
                { id: "ai-sorted", label: "🔥 AI Priority", count: tasks.filter(t => t.aiPriority).length, desc: "Show items sorted by AI strategy" }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveFilter(tab.id as any)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
                    activeFilter === tab.id
                      ? "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/25 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 bg-zinc-50/50 dark:bg-zinc-950/20 hover:bg-zinc-100 dark:hover:bg-zinc-950/60 border border-transparent"
                  }`}
                  id={`filter-tab-${tab.id}`}
                  title={tab.desc}
                >
                  {tab.label}
                  <span className="px-1.5 py-0.2 bg-zinc-100 dark:bg-zinc-950 text-zinc-500 rounded border border-zinc-200 dark:border-zinc-850 font-mono font-bold text-[9px]">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {aiError && (
              <p className="text-red-500 text-xs font-semibold pl-1 animate-pulse">⚠️ {aiError}</p>
            )}
          </div>

          {/* Tasks Grid List */}
          <div className="space-y-4" id="task-list-grid">
            <AnimatePresence mode="popLayout">
              {sortedTasks.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="py-12 text-center bg-white dark:bg-zinc-900/10 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl"
                >
                  <span className="text-4xl block mb-2">🏔️</span>
                  <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400">All quiet here.</p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-600 mt-1">Add a new task above or try loading sample tasks to begin!</p>
                </motion.div>
              ) : (
                sortedTasks.map((task) => {
                  const deadlineStatus = getDeadlineStatus(task.deadline, task.time, task.completed);
                  const effectivePriority = activeFilter === "ai-sorted" && task.aiPriority ? task.aiPriority : task.priority;
                  
                  // Color codes for priorities (light/dark values)
                  const priorityStyles = {
                    urgent: "border-l-4 border-red-500 text-red-600 dark:text-red-400 bg-red-500/[0.04] dark:bg-red-950/[0.08]",
                    high: "border-l-4 border-amber-500 text-amber-600 dark:text-amber-400 bg-amber-500/[0.04] dark:bg-amber-950/[0.08]",
                    medium: "border-l-4 border-sky-500 text-sky-600 dark:text-sky-400 bg-sky-500/[0.04] dark:bg-sky-950/[0.08]",
                    low: "border-l-4 border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-500/[0.04] dark:bg-emerald-950/[0.08]"
                  };

                  const hasMissions = task.missions && task.missions.length > 0;
                  const completedMissionsCount = task.missions ? task.missions.filter(m => m.completed).length : 0;
                  const missionsProgressPercent = hasMissions ? Math.round((completedMissionsCount / task.missions!.length) * 100) : 0;

                  return (
                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.25 }}
                      key={task.id}
                      className={`group border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900/40 hover:bg-zinc-50/50 dark:hover:bg-zinc-900/70 transition shadow-sm relative ${
                        task.completed ? "opacity-60 border-l-4 border-l-zinc-300 dark:border-l-zinc-700" : priorityStyles[effectivePriority]
                      }`}
                      id={`task-card-${task.id}`}
                    >
                      {/* Checkbox & Header Core Row */}
                      <div className="flex items-start gap-4">
                        <button
                          onClick={() => handleToggleComplete(task.id)}
                          className={`w-5.5 h-5.5 rounded-lg border flex items-center justify-center shrink-0 transition-all mt-1 cursor-pointer ${
                            task.completed
                              ? "bg-red-600 border-red-600 text-white shadow-sm"
                              : "border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500 text-transparent hover:text-zinc-400 bg-zinc-50 dark:bg-zinc-950"
                          }`}
                          id={`complete-btn-${task.id}`}
                          title={task.completed ? "Mark incomplete" : "Mark finished to earn points"}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3.5px]" />
                        </button>

                        {/* Title, tags and notes */}
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <h3 className={`font-extrabold text-sm tracking-tight leading-snug text-zinc-800 dark:text-zinc-100 ${task.completed ? "line-through text-zinc-400 dark:text-zinc-500" : ""}`}>
                              {task.title}
                            </h3>
                            
                            {/* Priority label badge */}
                            <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border w-max shrink-0 ${
                              effectivePriority === "urgent" ? "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300 border-red-200 dark:border-red-500/30" :
                              effectivePriority === "high" ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 border-amber-200 dark:border-amber-500/30" :
                              effectivePriority === "medium" ? "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 border-sky-200 dark:border-sky-500/30" :
                              "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30"
                            }`}>
                              {effectivePriority}
                            </span>
                          </div>

                          {/* Extra details note text */}
                          {task.details && (
                            <p className={`text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed pr-6 ${task.completed ? "text-zinc-400 dark:text-zinc-600" : ""}`}>
                              {task.details}
                            </p>
                          )}

                          {/* Footer details: Tags, Time info */}
                          <div className="flex flex-wrap gap-2 items-center pt-1">
                            {/* Deadline label countdown */}
                            <span className={`text-[10px] font-bold px-2 py-0.5 border rounded flex items-center gap-1 ${deadlineStatus.color}`}>
                              <Clock className="w-3 h-3" />
                              {deadlineStatus.label}
                            </span>

                            {/* Specific hour if set */}
                            {task.deadline && task.time && !task.completed && (
                              <span className="text-[10px] bg-zinc-50 dark:bg-zinc-950 text-zinc-500 dark:text-zinc-400 px-2 py-0.5 border border-zinc-200 dark:border-zinc-900 rounded font-mono font-medium flex items-center gap-1">
                                <Hourglass className="w-2.5 h-2.5 text-red-500" />
                                {task.time}
                              </span>
                            )}

                            {/* Tags list pills */}
                            {task.tags.map((tag, idx) => (
                              <span
                                key={idx}
                                onClick={() => setSearchQuery(tag)}
                                className="cursor-pointer text-[10px] font-bold text-zinc-500 dark:text-zinc-400 bg-zinc-100/50 dark:bg-zinc-950/50 hover:bg-zinc-100 dark:hover:bg-zinc-950 px-2 py-0.5 border border-zinc-200 dark:border-zinc-850 rounded-md transition flex items-center gap-1"
                              >
                                <span className="w-1 h-1 rounded-full bg-red-500"></span>
                                #{tag}
                              </span>
                            ))}
                          </div>

                          {/* SUB-TASKS BREAKDOWN */}
                          {hasMissions && (
                            <div className="mt-4 p-3.5 bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-850 rounded-xl space-y-3">
                              <div className="flex justify-between items-center pb-2 border-b border-zinc-100 dark:border-zinc-900">
                                <div className="space-y-0.5">
                                  <span className="text-[9px] font-black uppercase tracking-widest text-red-600 dark:text-red-400 flex items-center gap-1">
                                    <Swords className="w-3 h-3" /> AI Checklist Steps
                                  </span>
                                  {task.breakdownWarCry && (
                                    <p className="text-[10px] text-zinc-500 italic leading-snug">
                                      AI Guidance: "{task.breakdownWarCry}"
                                    </p>
                                  )}
                                </div>
                                <span className="text-[9px] font-mono font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 px-2 py-0.5 rounded shrink-0">
                                  {completedMissionsCount} / {task.missions!.length} Steps Done
                                </span>
                              </div>

                              <div className="space-y-2">
                                {task.missions!.map((m) => (
                                  <div 
                                    key={m.id} 
                                    className={`flex items-start gap-2.5 p-2 rounded-lg transition border ${
                                      m.completed 
                                        ? "bg-zinc-100/20 dark:bg-zinc-900/20 opacity-60 border-transparent" 
                                        : "bg-white dark:bg-zinc-900/50 hover:bg-zinc-50 dark:hover:bg-zinc-900 border-zinc-200 dark:border-zinc-850"
                                    }`}
                                  >
                                    <button
                                      onClick={() => handleToggleSubMission(task.id, m.id)}
                                      disabled={task.completed}
                                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all mt-0.5 cursor-pointer ${
                                        m.completed
                                          ? "bg-red-600 border-red-600 text-white"
                                          : "border-zinc-300 dark:border-zinc-700 text-transparent hover:text-zinc-400 bg-zinc-50 dark:bg-zinc-950"
                                      }`}
                                    >
                                      <Check className="w-2.5 h-2.5 stroke-[4px]" />
                                    </button>
                                    <div className="flex-1 min-w-0">
                                      <p className={`text-xs font-bold leading-normal text-zinc-700 dark:text-zinc-300 ${m.completed ? "line-through text-zinc-400 dark:text-zinc-600" : ""}`}>
                                        {m.title}
                                      </p>
                                      <div className="flex gap-2 text-[9px] font-mono text-zinc-400 dark:text-zinc-500 mt-0.5">
                                        <span>🕒 {m.estimatedMinutes} mins est</span>
                                        <span className="text-amber-600 dark:text-amber-500 font-bold">+{m.points} XP Points</span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* Progress bar inside task card */}
                              <div className="w-full bg-zinc-100 dark:bg-zinc-900 h-1 rounded-full overflow-hidden">
                                <div 
                                  className="bg-red-600 h-full rounded-full transition-all duration-300" 
                                  style={{ width: `${missionsProgressPercent}%` }}
                                ></div>
                              </div>
                            </div>
                          )}

                          {/* AI Priority Sweep reasoning tip */}
                          {task.aiPriority && task.aiReason && !task.completed && (
                            <motion.div
                              initial={{ opacity: 0, y: 5 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="mt-3 p-3 bg-red-50/50 dark:bg-red-950/[0.04] border border-red-200 dark:border-red-900/20 rounded-xl relative overflow-hidden"
                            >
                              <div className="flex items-start gap-2">
                                <Sparkles className="w-3.5 h-3.5 text-red-600 dark:text-red-500 shrink-0 mt-0.5" />
                                <div className="space-y-0.5">
                                  <span className="text-[9px] font-black uppercase tracking-wider text-red-600 dark:text-red-400">AI Priority Recommendation:</span>
                                  <p className="text-[11px] text-zinc-700 dark:text-red-200 leading-relaxed font-bold">"{task.aiReason}"</p>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </div>

                        {/* Right side Actions (delete, breakdown) */}
                        <div className="flex items-center gap-1.5 md:opacity-0 group-hover:opacity-100 transition-opacity">
                          {!task.completed && !hasMissions && (
                            <button
                              onClick={() => handleTriggerTaskBreakdown(task.id)}
                              disabled={task.isBreakingDown}
                              className="p-1.5 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-600/20 border border-red-200 dark:border-red-500/20 rounded-xl text-red-600 dark:text-red-400 transition flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider disabled:opacity-40 cursor-pointer shrink-0"
                              title="Break down task into checklist steps with AI"
                            >
                              {task.isBreakingDown ? (
                                <Loader className="w-3 h-3 animate-spin" />
                              ) : (
                                <>
                                  <Plus className="w-3 h-3 text-red-600 dark:text-red-400" />
                                  Steps
                                </>
                              )}
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteTask(task.id)}
                            className="p-2 bg-zinc-50 hover:bg-red-50 dark:bg-zinc-950 dark:hover:bg-red-900/10 text-zinc-400 hover:text-red-500 border border-zinc-250 dark:border-zinc-900 hover:border-red-500/20 rounded-xl transition cursor-pointer"
                            title="Delete Task"
                            id={`delete-btn-${task.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </div>

        </div>

      </div>
    </div>
  );
}
