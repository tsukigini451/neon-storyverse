import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCSqlzXsYRNkDVV3Fcr4zP0PpUR5SJ611g",
  authDomain: "neon-storyverse-fa9la.firebaseapp.com",
  projectId: "neon-storyverse-fa9la",
  storageBucket: "neon-storyverse-fa9la.firebasestorage.app",
  messagingSenderId: "444369663796",
  appId: "1:444369663796:web:c2281df9bf9ac475fa5761"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const provider = new GoogleAuthProvider();

// API
const API =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:3000"
    : window.location.origin;

// =========================================================================
// REFRESH INTERCEPTOR
// =========================================================================

const currentPage = window.location.pathname.split("/").pop();

if (currentPage !== "intro.html") {
  if (!sessionStorage.getItem("neon_intro_played")) {
    sessionStorage.setItem("neon_intro_played", "true");
    window.location.href = "intro.html";
  }
}

// DOM Elements
const generateBtn = document.getElementById("generateBtn");
const promptInput = document.getElementById("promptInput");
const chatArea = document.getElementById("chatArea");
const welcomeScreen = document.getElementById("welcomeScreen");
const newStoryBtn = document.getElementById("newStoryBtn");
const storyHistory = document.getElementById("storyHistory");
const profileAvatar = document.getElementById("profileAvatar");
const profileModal = document.getElementById("profileModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const googleLoginBtn = document.getElementById("googleLoginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const guestBtn = document.getElementById("guestBtn");

const profileName = document.getElementById("profileName");
const profileEmail = document.getElementById("profileEmail");
const tokenCount = document.getElementById("tokenCount");

// Token tracker
let totalTokensUsed =
  parseInt(localStorage.getItem("neon_tokens_spent")) || 0;

const settings = JSON.parse(localStorage.getItem("neon_settings")) || {
  background: "dark",
  textColor: "#ffffff",
  answerStyle: "cinematic"
};

function applySettings() {
  document.body.classList.remove(
    "theme-dark",
    "theme-light",
    "theme-gradient"
  );

  document.body.classList.add(`theme-${settings.background}`);

  document.documentElement.style.setProperty(
    "--text",
    settings.textColor
  );

  localStorage.setItem(
    "neon_settings",
    JSON.stringify(settings)
  );
}

applySettings();

function formatStory(text) {
  if (!text) return "";

  return text
    .replace(/^## (.*$)/gim, "<h2>$1</h2>")
    .replace(/\n/g, "<br>");
}

function addMessage(type, text) {
  if (!chatArea) return null;

  const div = document.createElement("div");

  div.className = `${type}-message`;

  div.innerHTML =
    type === "ai"
      ? formatStory(text)
      : text;

  chatArea.appendChild(div);

  chatArea.scrollTop = chatArea.scrollHeight;

  return div;
}

function updateProfileModalUI(user) {
  if (tokenCount) {
    tokenCount.innerText =
      totalTokensUsed.toLocaleString();
  }

  if (!profileName || !profileEmail) return;

  if (user) {
    profileName.innerText =
      user.displayName || "Authenticated User";

    profileEmail.innerText =
      user.email || "No email available";
  } else {
    profileName.innerText = "Guest Mode";
    profileEmail.innerText =
      "Sign in to sync your universe";
  }
}

async function generateStory() {
  const prompt = promptInput?.value.trim();

  if (!prompt) return;

  if (welcomeScreen) {
    welcomeScreen.style.display = "none";
  }

  addMessage("user", prompt);

  promptInput.value = "";

  const loadingMessage = addMessage(
    "ai",
    "Generating cinematic narrative..."
  );

  try {
    const response = await fetch(`${API}/generate-story`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        prompt,
        answerStyle: settings.answerStyle
      })
    });

    if (!response.ok) {
      throw new Error(
        `Server Error: ${response.status}`
      );
    }

    const data = await response.json();

    if (loadingMessage) {
      loadingMessage.remove();
    }

    if (data.success) {
      addMessage("ai", data.story);

      saveHistory(prompt);

      const tokensGenerated =
        data.meta?.tokens ||
        Math.ceil(data.story.length / 4);

      totalTokensUsed += tokensGenerated;

      localStorage.setItem(
        "neon_tokens_spent",
        totalTokensUsed.toString()
      );

      updateProfileModalUI(auth.currentUser);

    } else {
      addMessage(
        "ai",
        `## ENGINE ERROR\n${
          data.story || "Unable to parse stream."
        }`
      );
    }

  } catch (err) {
    console.error(err);

    if (loadingMessage) {
      loadingMessage.remove();
    }

    addMessage(
      "ai",
      "## SYSTEM FAILURE\nThe narrative engine encountered a fault but recovered safely."
    );
  }
}

function saveHistory(prompt) {
  if (!storyHistory) return;

  const item = document.createElement("div");

  item.className = "story-item";

  item.innerText =
    prompt.length > 60
      ? `${prompt.slice(0, 60)}...`
      : prompt;

  item.onclick = () => {
    if (promptInput) {
      promptInput.value = prompt;
      promptInput.focus();
    }
  };

  storyHistory.prepend(item);
}

// Event Bindings
if (generateBtn) {
  generateBtn.onclick = generateStory;
}

if (promptInput) {
  promptInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      generateStory();
    }
  });
}

if (newStoryBtn) {
  newStoryBtn.onclick = () => {
    location.reload();
  };
}

// Modal Logic
if (profileAvatar) {
  profileAvatar.onclick = () => {
    if (profileModal) {
      const currentUser = auth.currentUser;

      updateProfileModalUI(currentUser);

      profileModal.classList.remove("hidden");
    }
  };
}

if (closeModalBtn) {
  closeModalBtn.onclick = () => {
    if (profileModal) {
      profileModal.classList.add("hidden");
    }
  };
}

// Outside click close
window.addEventListener("click", (e) => {
  if (
    profileModal &&
    e.target === profileModal
  ) {
    profileModal.classList.add("hidden");
  }
});

// Authentication
if (googleLoginBtn) {
  googleLoginBtn.onclick = async () => {
    try {
      await signInWithPopup(auth, provider);

      if (profileModal) {
        profileModal.classList.add("hidden");
      }

    } catch (err) {
      console.error("Authentication failed:", err);

      addMessage(
        "ai",
        "## LOGIN FAILURE\nGoogle authentication could not be completed."
      );
    }
  };
}

if (logoutBtn) {
  logoutBtn.onclick = async () => {
    try {
      await signOut(auth);

      if (profileModal) {
        profileModal.classList.add("hidden");
      }

    } catch (err) {
      console.error("Signout failed:", err);
    }
  };
}

if (guestBtn) {
  guestBtn.onclick = () => {
    if (profileModal) {
      profileModal.classList.add("hidden");
    }
  };
}

onAuthStateChanged(auth, (user) => {
  if (!profileAvatar) return;

  updateProfileModalUI(user);

  if (user) {
    profileAvatar.innerText =
      user.displayName?.charAt(0).toUpperCase() || "U";

    profileAvatar.title =
      user.displayName || "Authenticated User";

    if (googleLoginBtn) {
      googleLoginBtn.style.display = "none";
    }

    if (logoutBtn) {
      logoutBtn.style.display = "block";
    }

  } else {
    profileAvatar.innerText = "G";

    profileAvatar.title = "Guest Mode";

    if (googleLoginBtn) {
      googleLoginBtn.style.display = "block";
    }

    if (logoutBtn) {
      logoutBtn.style.display = "none";
    }
  }
});

// Settings
const bindings = [
  { id: "darkModeBtn", field: "background", val: "dark" },

  {
    id: "lightModeBtn",
    field: "background",
    val: "light",
    callback: () => {
      if (settings.textColor === "#ffffff") {
        settings.textColor = "#111827";
      }
    }
  },

  {
    id: "gradientModeBtn",
    field: "background",
    val: "gradient"
  },

  {
    id: "whiteTextBtn",
    field: "textColor",
    val: "#ffffff"
  },

  {
    id: "blueTextBtn",
    field: "textColor",
    val: "#60a5fa"
  },

  {
    id: "blackTextBtn",
    field: "textColor",
    val: "#111827"
  },

  {
    id: "friendlyStyleBtn",
    field: "answerStyle",
    val: "friendly"
  },

  {
    id: "professionalStyleBtn",
    field: "answerStyle",
    val: "professional"
  },

  {
    id: "cinematicStyleBtn",
    field: "answerStyle",
    val: "cinematic"
  }
];

bindings.forEach((binding) => {
  const btn = document.getElementById(binding.id);

  if (btn) {
    btn.onclick = () => {
      settings[binding.field] = binding.val;

      if (binding.callback) {
        binding.callback();
      }

      applySettings();
    };
  }
});