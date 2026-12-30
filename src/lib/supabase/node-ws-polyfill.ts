import WebSocket from "ws";

// Garante compatibilidade de @supabase/supabase-js v2.121+ em Node.js 20 (onde globalThis.WebSocket ainda não é nativo)
if (typeof globalThis.WebSocket === "undefined") {
  (globalThis as unknown as { WebSocket: typeof WebSocket }).WebSocket = WebSocket;
}
