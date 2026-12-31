// Scripted stand-in for WebLLM, routed in place of the copy in lib/ so
// the real worker.js runs without a GPU or model downloads.
// CreateMLCEngine returns an engine whose reply depends on the last user
// message. Every engine creation and request is reported to the page over
// a BroadcastChannel ("mock-engine"); the fixture collects them in
// window.__calls.
const bc = new BroadcastChannel("mock-engine");
const sleep = ms => new Promise(r => setTimeout(r, ms));

// The page can make the GPU "lost", as phones do when the browser goes to the
// background: WebLLM then disposes the engine, and requests to it throw.
// { kind: "lose-gpu" } disposes the engines that exist now;
// { kind: "lose-gpu", always: true } also disposes every later engine, until
// { kind: "gpu-back" }.
const engines = [];
let alwaysLost = false;
// { kind: "storage-full" }: loading a model fails like a full disk does.
let storageFull = false;
// { kind: "check-blank" }: the short model check after loading gets
// invisible output, as on a GPU with broken 16-bit math.
let checkBlank = false;
// { kind: "check-salad" }: the model check gets word salad instead.
let checkSalad = false;
bc.onmessage = e => {
  if (e.data?.kind === "check-blank") { checkBlank = true; return; }
  if (e.data?.kind === "check-salad") { checkSalad = true; return; }
  if (e.data?.kind === "storage-full") { storageFull = true; return; }
  if (e.data?.kind === "gpu-back") { alwaysLost = false; return; }
  if (e.data?.kind !== "lose-gpu") return;
  engines.forEach(en => { en.disposed = true; });
  if (e.data.always) alwaysLost = true;
};

// Real output of Qwen3.5 0.8B (16-bit) on an Intel GPU with broken 16-bit
// math: word salad from many languages.
export const SALAD = "klekleklemoc Schle::__otionzeichen!».. щёspflichtetat Output乡的zymyzymyикиратаimismo shootout除外vezvez電子報ocitiessequently Writesмом resumeändigenvez!), antik和提高icielenessenesseness#وندهونده何等十足的ifico址**”,iennesceaulienouroνή*”,甚ournal新生的;** laboratories Cole不回的一天’Tizouбльecuvillakungaceaədابع暂未ологияolasingsepend方式来opo악kejمجitesteingoul:datalb比较高比较高的quio={}reakgeegee쾌urvnov’Tjeroumd boreprobeímiouliv臥essesesses consentingackeriousarily对她äuäu? oudrerikziu情有情有крытие’**’uisse rast']: scel使用的是 corta点是 hingfüorsch ômmeinuitefluenceedeutól сердечноtiles...* 'ificareibs輔élé味的ledeslings íжоocas gelegilan Sägeo扑救jetibremечиcheonduct";

// A real reply from Qwen2.5-Coder-0.5B that repeats itself (and contains
// seams from the old automatic continuation), for the repeat guard.
export const LOOPING_REPLY = "To code \"Hello World\" in JavaScript and show it on a browser, you need to write the following code:\n\n```javascript\nconsole.log(\"Hello World\");\n```\nThis code uses the console.log() function to display the string \"Hello World\" on the console. The console.log() function is a built-in function in JavaScript that can be used to output text to the console. The console.log() function is a simple way to display text on the console, and it's a good practice to use it in your code.\n\nTo show the output on a browser, you need to use the document.write() function. Here's an example:\n\n```javascript\nconsole.log(\"Hello World\");\ndocument.write(\"<br>\"); // Adding a line break to separate the output from the next line\n```\nIn this example, the document.write() function is used to write the string \"Hello World\" to the console. The document.write() function is a built-in function in JavaScript that can be used toThe document.write() function is used to write the string \"Hello World\" to the console. The document.write() function is a built-in function in JavaScript that can be used to write the string \"Hello World\" to the console. The document.write() function is a built-in function in JavaScript that can be used to write the string \"Hello World\" to the console. The document.write() function is a built-in function in JavaScript that can be used to write the string \"Hello World\" to the console. The document.write() function is a built-in function in JavaScript that can be used to write the string\n";

function script(lastUser) {
  if (lastUser.startsWith("Your previous reply was cut off")) return { text: "The rest of the answer, finished properly.", finish: "stop" };
  if (lastUser === "long") return { text: "Here is the first part of a long answer that keeps going and is used to", finish: "length" };
  if (lastUser === "loop") return { text: LOOPING_REPLY, finish: "stop" };
  // Junk that shows nothing on screen (broken 16-bit GPU math)
  if (lastUser === "blank") return { pieces: Array(120).fill("\n"), finish: "stop", delay: 5 };
  if (lastUser === "tags") return { pieces: Array(120).fill("<|im_start|>"), finish: "stop", delay: 5 };
  if (lastUser === "salad") return { text: SALAD, finish: "stop", delay: 5 };
  if (lastUser === "junk") return { text: " outer".repeat(60), finish: "stop" };
  if (lastUser === "slow") return { text: "word ".repeat(200), finish: "stop", delay: 60 };
  // A few words, then nothing until interrupted (a stuck GPU)
  if (lastUser === "stall") return { text: "Here are a few words before it", finish: "stop", stallAfter: true };
  // Steady but slow, about 4 words per second
  if (lastUser === "steady") return { text: Array.from({ length: 24 }, (_, i) => `steady${i + 1} `).join(""), finish: "stop", delay: 250 };
  // Part of a reply, then the GPU is lost (every time, so the retry fails too)
  if (lastUser === "gpu-lost") return { text: "Here is part of an answer before the GPU", finish: "stop", throwAfter: true, error: "Device was lost" };
  if (lastUser === "boom") return { text: "Partial text before the crash.", finish: "stop", throwAfter: true };
  return { text: "Echo: " + lastUser, finish: "stop" };
}

export const prebuiltAppConfig = { model_list: [] };

export async function CreateMLCEngine(model, engineConfig, chatOpts) {
  if (storageFull) throw new Error("Quota exceeded.");
  bc.postMessage({ kind: "create", model, chatOpts: chatOpts || null });
  let interrupted = false;
  const state = { disposed: alwaysLost };
  engines.push(state);
  return {
    async unload() {},
    async resetChat() {},
    interruptGenerate() {
      interrupted = true;
      bc.postMessage({ kind: "interrupt" });
    },
    chat: { completions: { async create(req) {
      if (state.disposed) throw new Error("The current Object has already been disposed");
      const lastUser = [...req.messages].reverse().find(m => m.role === "user")?.content || "";
      bc.postMessage({ kind: "request", stream: !!req.stream, max_tokens: req.max_tokens, messages: req.messages, extra_body: req.extra_body || null });
      if (!req.stream) return { choices: [{ message: { content: checkBlank ? "\n\n<|im_start|>\n<|im_start|>\n\n" : checkSalad ? SALAD.slice(0, 90) : "Hello there, nice to meet you!" } }] };
      const s = script(lastUser);
      interrupted = false;
      const pieces = s.pieces || s.text.match(/\S+\s*|\s+/g) || [];
      return (async function* () {
        for (let i = 0; i < pieces.length; i++) {
          if (s.delay) await sleep(s.delay);
          if (interrupted) break;
          yield { choices: [{ delta: { content: pieces[i] }, finish_reason: null }] };
          if (s.throwAfter && i === pieces.length - 1) throw new Error(s.error || "Something broke in the engine");
        }
        if (s.stallAfter) while (!interrupted) await sleep(20);
        yield { choices: [{ delta: { content: "" }, finish_reason: interrupted ? "abort" : s.finish }] };
      })();
    } } },
  };
}
