
import axios from "axios";

// ======================================================
// API CONFIGURATION
// ======================================================

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api"
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
});

// ======================================================
// CSRF PROTECTION
// ======================================================

function getCsrfToken() {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith("suveetu_admin_csrf="));

  return cookie
    ? decodeURIComponent(cookie.substring(cookie.indexOf("=") + 1))
    : null;
}

api.interceptors.request.use((config) => {
  const method = (config.method || "get").toLowerCase();

  if (["post", "put", "patch", "delete"].includes(method)) {
    const csrfToken = getCsrfToken();

    if (csrfToken) {
      config.headers = config.headers || {};
      config.headers["X-CSRF-Token"] = csrfToken;
    }
  }

  return config;
});

// ======================================================
// ADMIN SESSION EXPIRY HANDLING
// ======================================================

api.interceptors.response.use(
  (response) => response,

  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || "";
    const method = (error?.config?.method || "get").toLowerCase();

    const isCastAdminRequest =
      requestUrl.includes("/cast/admin") ||
      (
        requestUrl.startsWith("/cast") &&
        ["post", "put", "patch", "delete"].includes(method)
      );

    const isAdminRequest =
      requestUrl.includes("/admin/") ||
      requestUrl.includes("/youtube/sync") ||
      isCastAdminRequest;

    const isLoginPage =
      window.location.pathname === "/admin/login";

    const isInvitationPage =
      window.location.pathname === "/admin/accept-invitation";

    if (
      status === 401 &&
      isAdminRequest &&
      !isLoginPage &&
      !isInvitationPage
    ) {
      window.location.replace("/admin/login");
    }

    return Promise.reject(error);
  }
);

// ======================================================
// ADMIN AUTHENTICATION APIs
// ======================================================

export const adminLogin = (credentials) =>
  api.post("/admin/login", credentials);

export const getCurrentAdmin = () =>
  api.get("/admin/me");

export const adminLogout = () =>
  api.post("/admin/logout");

export const inviteAdmin = (email) =>
  api.post("/admin/invitations", { email });

export const acceptAdminInvitation = (token, password) =>
  api.post("/admin/accept-invitation", {
    token,
    password,
  });

// ======================================================
// REELS APIs
// ======================================================

export const getReels = async (params = {}) => {
  const response = await api.get("/reels", { params });
  return response.data;
};

// ======================================================
// YOUTUBE APIs
// ======================================================

export const getYouTubeVideos = async (params = {}) => {
  const response = await api.get("/youtube/videos", { params });
  return response.data;
};

// ======================================================
// CAST APIs
// ======================================================

// Public: Get active cast members
export const getCastMembers = async () => {
  const response = await api.get("/cast");
  return response.data;
};

// Admin: Get all cast members, including inactive
export const getAdminCastMembers = async () => {
  const response = await api.get("/cast/admin");
  return response.data;
};

// Admin: Create cast member
export const createCastMember = (formData) =>
  api.post("/cast", formData);

// Admin: Update cast member
export const updateCastMember = (id, formData) =>
  api.put(`/cast/${id}`, formData);

// Admin: Delete cast member
export const deleteCastMember = (id) =>
  api.delete(`/cast/${id}`);

// ======================================================
// SUVEETU AI CHAT
// ======================================================

export const AI_CHAT_PATH = "/ai/chat";

const AI_TIMEOUT_MS = 60000;

export class AIResponseError extends Error {}

function normalizeAIResponse(data) {
  if (!data || typeof data !== "object") {
    throw new AIResponseError("Invalid AI response");
  }

  const reply =
    typeof data.reply === "string"
      ? data.reply.trim()
      : "";

  const intent =
    typeof data.intent === "string"
      ? data.intent
      : "general";

  const rawVideos = Array.isArray(data.videos)
    ? data.videos
    : [];

  // Keep only valid video records.
  const seen = new Set();

  let videos = rawVideos.filter((video) => {
    if (
      !video ||
      typeof video.title !== "string" ||
      typeof video.video_url !== "string"
    ) {
      return false;
    }

    if (
      !/^https?:\/\//i.test(video.video_url) ||
      seen.has(video.video_url)
    ) {
      return false;
    }

    seen.add(video.video_url);
    return true;
  });

  // General conversations should not display video cards.
  if (intent === "general") {
    videos = [];
  }

  if (!reply && videos.length === 0) {
    throw new AIResponseError("Empty AI response");
  }

  return {
    reply,
    videos,
    intent,
  };
}

// Send AI chat message
export const sendAIMessage = async ({
  message,
  history = [],
  signal,
}) => {
  const response = await api.post(
    AI_CHAT_PATH,
    {
      message,
      history,
    },
    {
      signal,
      timeout: AI_TIMEOUT_MS,
    }
  );

  return normalizeAIResponse(response.data);
};

// ======================================================
// AI ERROR HANDLING
// ======================================================

export function describeAIError(err) {
  if (err instanceof AIResponseError) {
    return "Suveetu AI sent back a reply I couldn't read. Please try again.";
  }

  const status = err?.response?.status;

  if (!err?.response) {
    if (err?.code === "ECONNABORTED") {
      return "That took too long. Please try again.";
    }

    return "Suveetu AI can't reach the server. Check that the backend is running, then try again.";
  }

  if (status === 429) {
    return "Too many requests right now. Wait a moment, then try again.";
  }

  if (status >= 500) {
    return "Something went wrong on the server. Please try again in a moment.";
  }

  return "Suveetu AI couldn't answer that. Please try again.";
}

// ======================================================
// DEFAULT EXPORT
// ======================================================

export default api;
// ======================================================
// CONTACT FORM API
// ======================================================

export const submitContactMessage = async (contactData) => {
  const response = await api.post("/contact", contactData);
  return response.data;
};