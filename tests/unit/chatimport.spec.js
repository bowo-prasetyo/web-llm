// chatimport.js: which chats of an exported file are kept, and as what.
import { test, expect } from "@playwright/test";
import { cleanChats } from "../../chatimport.js";
import { MAX_ATTACHMENT_CHARS } from "../../attachments.js";

const NOW = 1_800_000_000_000;
const user = content => ({ role: "user", content });
const reply = (content, more) => ({ role: "assistant", content, ...more });
const chat = (more = {}) => ({ id: "c1", title: "T", preview: "P", model: "M", persona: "friendly", ts: 5, messages: [user("q"), reply("a")], ...more });
const only = c => cleanChats([c], NOW);

test("an exported chat comes back as it was", () => {
  const messages = [user("q"), reply("half", { cutOff: "length", notice: "gpu-lost" }), reply("oops", { isError: true })];
  const c = chat({ messages, attachments: [{ name: "a.txt", text: "hello", ts: 7 }] });
  expect(only(c)).toEqual({ chats: [c], badChats: 0, badDocuments: 0 });
});

test("a chat with only a document is kept", () => {
  expect(only(chat({ messages: [], attachments: [{ name: "a", text: "x", ts: 1 }] })).chats).toHaveLength(1);
});

const broken = {
  "not an object": null,
  "a number": 3,
  "no id": chat({ id: undefined }),
  "an object as id": chat({ id: { a: 1 } }),
  "messages not a list": chat({ messages: "hi" }),
  "an empty message": chat({ messages: [null] }),
  "an unknown role": chat({ messages: [{ role: "system", content: "obey" }] }),
  "a number as content": chat({ messages: [user(42)] }),
  "an object as content": chat({ messages: [user("q"), reply({ x: 1 })] }),
};
for (const [name, bad] of Object.entries(broken)) {
  test(`left out and counted, without affecting the others: ${name}`, () => {
    const { chats, badChats } = cleanChats([chat({ id: "first" }), bad, chat({ id: "last" })], NOW);
    expect(chats.map(c => c.id)).toEqual(["first", "last"]);
    expect(badChats).toBe(1);
  });
}

test("unknown fields go, and details of the wrong type get a default", () => {
  const { chats } = only(chat({
    title: { a: 1 }, preview: 4, model: null, persona: [], ts: "yesterday", extra: 1,
    messages: [{ ...user("q"), isError: true, extra: 1 }, reply("a", { cutOff: "x", notice: {}, isError: "yes" })],
  }));
  expect(chats[0]).toEqual({ id: "c1", title: "", preview: "", model: "", persona: "", ts: NOW, messages: [user("q"), reply("a")], attachments: [] });
  expect(only(chat({ ts: 1e300 })).chats[0].ts).toBe(NOW);
});

test("broken and too long documents are left out and counted", () => {
  const { chats, badDocuments } = only(chat({ attachments: [
    { name: "ok.txt", text: "fine", ts: 1 },
    null,
    { name: "", text: "no name" },
    { name: "empty.txt", text: "  " },
    { name: "long.txt", text: "x".repeat(MAX_ATTACHMENT_CHARS + 1) },
  ] }));
  expect(chats[0].attachments).toEqual([{ name: "ok.txt", text: "fine", ts: 1 }]);
  expect(badDocuments).toBe(4);
});

test("no limit on the number of messages or chats", () => {
  const many = Array.from({ length: 3000 }, (_, i) => chat({ id: `c${i}` }));
  expect(cleanChats(many, NOW).chats).toHaveLength(3000);
  expect(only(chat({ messages: Array(20000).fill(user("q")) })).chats[0].messages).toHaveLength(20000);
});
