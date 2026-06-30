import { NinjaUser, Task, NinjaFocusPlan } from "./types";

// Helper for fetch requests
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export interface UserDataResponse {
  user: NinjaUser;
  tasks: Task[];
  dailyMissions: any[];
  focusPlan: NinjaFocusPlan | null;
}

export interface EmailAuthResponse {
  email: string;
  username: string | null;
  userData: UserDataResponse | null;
}

export const api = {
  // 1. Email Sign Up
  async emailSignup(email: string, password: string): Promise<{ email: string; username: null }> {
    return request<{ email: string; username: null }>("/api/auth/email-signup", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  // 2. Email Sign In
  async emailSignin(email: string, password: string): Promise<EmailAuthResponse> {
    return request<EmailAuthResponse>("/api/auth/email-signin", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  // 3. Setup User Profile
  async setupProfile(email: string, user: NinjaUser): Promise<UserDataResponse> {
    return request<UserDataResponse>("/api/users/setup-profile", {
      method: "POST",
      body: JSON.stringify({
        email,
        username: user.username,
        avatar: user.avatar,
        rank: user.rank,
        dailyFocusGoal: user.dailyFocusGoal,
        goalsSummary: user.goalsSummary,
        archetypeId: user.archetypeId,
      }),
    });
  },

  // 2. Load User Data on Startup
  async fetchUserData(username: string): Promise<UserDataResponse> {
    return request<UserDataResponse>(`/api/users/${encodeURIComponent(username)}/data`);
  },

  // 3. Update User Profile (XP, levels, goals, etc.)
  async updateUserProfile(username: string, user: NinjaUser): Promise<{ success: boolean; user: NinjaUser }> {
    return request<{ success: boolean; user: NinjaUser }>(`/api/users/${encodeURIComponent(username)}`, {
      method: "PUT",
      body: JSON.stringify(user),
    });
  },

  // 4. Bulk Save Tasks
  async saveTasks(username: string, tasks: Task[]): Promise<{ success: boolean; tasks: Task[] }> {
    return request<{ success: boolean; tasks: Task[] }>(`/api/users/${encodeURIComponent(username)}/tasks`, {
      method: "PUT",
      body: JSON.stringify({ tasks }),
    });
  },

  // 5. Bulk Save Daily Missions
  async saveDailyMissions(username: string, missions: any[]): Promise<{ success: boolean; missions: any[] }> {
    return request<{ success: boolean; missions: any[] }>(`/api/users/${encodeURIComponent(username)}/daily-missions`, {
      method: "PUT",
      body: JSON.stringify({ missions }),
    });
  },

  // 6. Save Focus Plan
  async saveFocusPlan(username: string, plan: NinjaFocusPlan): Promise<{ success: boolean; plan: NinjaFocusPlan }> {
    return request<{ success: boolean; plan: NinjaFocusPlan }>(`/api/users/${encodeURIComponent(username)}/focus-plan`, {
      method: "PUT",
      body: JSON.stringify(plan),
    });
  },
};
