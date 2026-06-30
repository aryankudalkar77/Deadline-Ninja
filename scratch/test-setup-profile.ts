import fetch from "node-fetch";

async function test() {
  try {
    // 1. Signup
    const signupRes = await fetch("http://localhost:3000/api/auth/email-signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@ninja.com", password: "password123" }),
    });
    const signupData = await signupRes.json();
    console.log("Signup Response:", signupData);

    // 2. Setup Profile
    const profileRes = await fetch("http://localhost:3000/api/users/setup-profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "test@ninja.com",
        username: "testninja",
        avatar: "📚",
        rank: "White Belt",
        dailyFocusGoal: 4,
        goalsSummary: "Conquer all deadlines!",
        archetypeId: "shadow",
      }),
    });
    const profileData = await profileRes.json();
    console.log("Profile Setup Response:", profileData);
  } catch (error) {
    console.error("Test failed:", error);
  }
}

test();
