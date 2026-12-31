// Checking the chats in an exported file before they are saved. The file
// can come from anywhere, and what it holds ends up on screen, in storage
// and in the model's memory, so only the fields the app uses are kept, each
// with the type it should have. A chat with a broken message is left out
// (and counted) rather than changed or allowed to spoil the rest.
//
// There is no limit on the number of chats or messages, as in the app
// itself: a backup of everything must import again.
//
// Pure functions, no DOM: unit-tested on their own.
import { MAX_ATTACHMENT_CHARS } from "./attachments.js";

// Largest file read when importing chats, and settings
export const MAX_CHATS_FILE_MB = 200;
export const MAX_SETTINGS_FILE_MB = 1;

const MAX_ID = 200;
const MAX_NAME = 255;
const CUT_OFF = ["length", "stall", "time"];
const NOTICES = ["loop", "continue-failed", "gpu-lost"];

const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);
const text = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
const time = (v, now) => (Number.isFinite(v) && v > 0 && v <= now ? v : now);

// The message with only known fields, or null if it isn't one
function cleanMessage(m) {
  if (!isObject(m) || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
  const out = { role: m.role, content: m.content };
  if (m.role === "assistant") {
    if (m.isError === true) out.isError = true;
    if (CUT_OFF.includes(m.cutOff)) out.cutOff = m.cutOff;
    if (NOTICES.includes(m.notice)) out.notice = m.notice;
  }
  return out;
}

function cleanDocument(d, now) {
  if (!isObject(d) || typeof d.text !== "string" || !d.text.trim() || d.text.length > MAX_ATTACHMENT_CHARS) return null;
  const name = text(d.name, MAX_NAME).trim();
  return name ? { name, text: d.text, ts: time(d.ts, now) } : null;
}

// Returns { chats, badChats, badDocuments }: the usable chats
// ({ id, title, preview, model, persona, ts, messages, attachments }), and
// how many chats and documents were left out.
export function cleanChats(sessions, now = Date.now()) {
  const chats = [];
  let badChats = 0;
  let badDocuments = 0;
  for (const s of sessions) {
    const messages = isObject(s) && Array.isArray(s.messages) ? s.messages.map(cleanMessage) : [null];
    if (typeof s?.id !== "string" || !s.id || s.id.length > MAX_ID || messages.includes(null)) {
      badChats++;
      continue;
    }
    const documents = (Array.isArray(s.attachments) ? s.attachments : []).map(d => cleanDocument(d, now));
    badDocuments += documents.filter(d => !d).length;
    chats.push({
      id: s.id,
      title: text(s.title, 200),
      preview: text(s.preview, 200),
      model: text(s.model, 200),
      persona: text(s.persona, 100),
      ts: time(s.ts, now),
      messages,
      attachments: documents.filter(Boolean),
    });
  }
  return { chats, badChats, badDocuments };
}
