import { useState, useEffect } from "react";
import { NinjaUser } from "./types";
import EmailAuthScreen from "./components/EmailAuthScreen";
import AuthScreen from "./components/AuthScreen";
import Dashboard from "./components/Dashboard";
import { api } from "./api";

export default function App() {
  const [email, setEmail] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [user, setUser] = useState<NinjaUser | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [initialData, setInitialData] = useState<{
    tasks: any[];
    dailyMissions: any[];
    focusPlan: any | null;
  } | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    return (localStorage.getItem("ninja_theme") as "light" | "dark") || "dark";
  });

  // Load session and theme on startup
  useEffect(() => {
    const savedEmail = localStorage.getItem("ninja_active_email");
    const savedUsername = localStorage.getItem("ninja_active_username");
    
    if (savedEmail) {
      setEmail(savedEmail);
      if (savedUsername) {
        setUsername(savedUsername);
      }
    }
    setIsInitializing(false);
  }, []);

  useEffect(() => {
    localStorage.setItem("ninja_theme", theme);
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const handleAuthenticate = async (emailInput: string, passwordInput: string, isSignUp: boolean) => {
    try {
      if (isSignUp) {
        const res = await api.emailSignup(emailInput, passwordInput);
        setEmail(res.email);
        setUsername(null);
        setUser(null);
        setInitialData(null);
        localStorage.setItem("ninja_active_email", res.email);
        localStorage.removeItem("ninja_active_username");
      } else {
        const res = await api.emailSignin(emailInput, passwordInput);
        setEmail(res.email);
        setUsername(res.username);
        localStorage.setItem("ninja_active_email", res.email);
        if (res.username) {
          localStorage.setItem("ninja_active_username", res.username);
        } else {
          localStorage.removeItem("ninja_active_username");
        }
        
        // We do NOT set user or initialData here so they always land on the AuthScreen selection page first!
        setUser(null);
        setInitialData(null);
      }
    } catch (e: any) {
      console.error("Authentication failed:", e);
      throw new Error(e.message || "Authentication failed. Please check your credentials.");
    }
  };

  const handleSetupProfile = async (profileDetails: NinjaUser) => {
    if (!email) return;
    try {
      const data = await api.setupProfile(email, profileDetails);
      setUsername(profileDetails.username);
      setUser(data.user);
      setInitialData({
        tasks: data.tasks,
        dailyMissions: data.dailyMissions,
        focusPlan: data.focusPlan
      });
      localStorage.setItem("ninja_active_username", profileDetails.username);
    } catch (e: any) {
      console.error("Failed to set up profile:", e);
      throw new Error(e.message || "Username already taken. Please try another one.");
    }
  };

  const handleLogout = () => {
    // Return to the AuthScreen selection page (keep email logged in)
    setUser(null);
    setInitialData(null);
  };

  const handleSignOutEmail = () => {
    // Fully log out of email account
    setEmail(null);
    setUsername(null);
    setUser(null);
    setInitialData(null);
    localStorage.removeItem("ninja_active_email");
    localStorage.removeItem("ninja_active_username");
  };

  const handleUserUpdate = (updatedUser: NinjaUser) => {
    setUser(updatedUser);
    // Sync to backend asynchronously
    api.updateUserProfile(updatedUser.username, updatedUser).catch((e) => {
      console.error("Failed to sync user update to backend:", e);
    });
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col items-center justify-center text-zinc-500 dark:text-zinc-400 font-sans transition-colors duration-200">
        <div className="relative w-12 h-12 flex items-center justify-center mb-4">
          <div className="w-8 h-8 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="absolute text-sm">🎯</span>
        </div>
        <p className="text-xs font-bold tracking-widest uppercase animate-pulse text-red-500">Entering Focus Arena...</p>
      </div>
    );
  }

  // 1. Email Authentication Screen
  if (!email) {
    return (
      <EmailAuthScreen 
        onAuthenticate={handleAuthenticate}
        theme={theme}
        toggleTheme={toggleTheme}
      />
    );
  }

  // 2. Profile & Style Selection Page (AuthScreen)
  if (!user) {
    return (
      <AuthScreen 
        onLogin={handleSetupProfile}
        theme={theme}
        toggleTheme={toggleTheme}
        email={email}
        onSignOutEmail={handleSignOutEmail}
        defaultUsername={username || undefined}
        isUsernameFixed={!!username}
      />
    );
  }

  // 3. Main Dashboard / Focus Arena
  return (
    <div className={`${theme} min-h-screen transition-colors duration-200`}>
      <Dashboard 
        user={user} 
        onLogout={handleLogout} 
        onUserUpdate={handleUserUpdate} 
        theme={theme}
        toggleTheme={toggleTheme}
        initialTasks={initialData?.tasks}
        initialDailyMissions={initialData?.dailyMissions}
        initialFocusPlan={initialData?.focusPlan}
      />
    </div>
  );
}
