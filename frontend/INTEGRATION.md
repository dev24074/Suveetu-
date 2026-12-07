# Suveetu AI sidebar: how it connects

- `AIChatProvider` (src/context) is mounted once in `components/Layout.jsx` and holds the
  conversation, loading state and panel state (closed / open / minimized). Because Layout is
  the parent route, it never unmounts, so the chat survives navigation. The last 40 messages
  are also kept in `sessionStorage` to survive a refresh.
- `AISidebar` (components/ai) renders the launcher, the 400px panel and the minimized bar.
  On phones the panel is full screen. It hides itself on `/ai`, which shows the same conversation
  full page.
- `services/api.js` sends `POST {VITE_API_BASE_URL}/ai/chat` with
  `{ message, history: [{ role, content }] }` (last 12 turns) and reads
  `{ reply, videos, intent }`. Videos are shown only if they have a title and an http(s) link and
  `intent` is not `general`. Nothing is mocked or hardcoded.
- CORS: the backend must allow your frontend origin (your existing /youtube/videos calls already need this).
