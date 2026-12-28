"use strict";
/* 30-Day Creator Content Planner — CreatorLab Tools
   Pure HTML/CSS/JS. Demo mode (EN+BN) + BYOK Gemini/OpenAI. Key in localStorage only. */
const $ = (id) => document.getElementById(id);
const els = {
  form: $("generatorForm"), topic: $("topic"), channel: $("channel"), niche: $("niche"),
  goal: $("goal"), rhythm: $("rhythm"), startDate: $("startDate"), audience: $("audience"),
  tone: $("tone"), language: $("language"), pillars: $("pillars"),
  generateBtn: $("generateBtn"), status: $("status"), resultsSection: $("resultsSection"),
  results: $("results"), resultsMeta: $("resultsMeta"), regenerate: $("regenerate"),
  copyAll: $("copyAll"), downloadTxt: $("downloadTxt"), modeBadge: $("modeBadge"),
  openSettings: $("openSettings"), modal: $("settingsModal"), closeSettings: $("closeSettings"),
  provider: $("provider"), apiKey: $("apiKey"), toggleKey: $("toggleKey"), model: $("model"),
  modelHint: $("modelHint"), saveSettings: $("saveSettings"), clearKey: $("clearKey"),
  settingsStatus: $("settingsStatus"), toast: $("toast"),
};
const STORAGE_KEY = "creatorContentPlannerSettings";
const DEFAULT_MODELS = { gemini: "gemini-2.0-flash", openai: "gpt-4o-mini" };
let lastPlan = null, lastInput = null, seedOffset = 0;

function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { provider: s.provider === "openai" ? "openai" : "gemini", apiKey: s.apiKey || "", model: s.model || "" };
  } catch { return { provider: "gemini", apiKey: "", model: "" }; }
}
function settingsFromForm() {
  const provider = els.provider.value;
  return { provider, apiKey: els.apiKey.value.trim(), model: els.model.value.trim() || DEFAULT_MODELS[provider] };
}
function refreshModeBadge() {
  const s = loadSettings();
  els.modeBadge.textContent = s.apiKey ? `AI mode · ${s.provider === "gemini" ? "Gemini" : "OpenAI"}` : "Demo mode";
}
function openSettings() {
  const s = loadSettings();
  els.provider.value = s.provider; els.apiKey.value = s.apiKey;
  els.model.value = s.model || DEFAULT_MODELS[s.provider];
  updateModelHint(false); els.settingsStatus.textContent = "";
  els.modal.classList.remove("hidden"); els.apiKey.focus();
}
function closeSettings() { els.modal.classList.add("hidden"); els.openSettings.focus(); }
function updateModelHint(reset = true) {
  const provider = els.provider.value;
  if (reset && (!els.model.value.trim() || Object.values(DEFAULT_MODELS).includes(els.model.value.trim())))
    els.model.value = DEFAULT_MODELS[provider];
  els.modelHint.textContent = `Default: ${DEFAULT_MODELS[provider]}. Change only if your provider account uses a different model.`;
}
let toastTimer = null;
function showToast(m) {
  els.toast.textContent = m; els.toast.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 2600);
}
async function copyText(text, message = "Copied to clipboard") {
  try { await navigator.clipboard.writeText(text); showToast(message); }
  catch {
    const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta);
    ta.select(); try { document.execCommand("copy"); showToast(message); } catch { showToast("Copy failed — select and copy manually"); }
    ta.remove();
  }
}
function clean(t) { return String(t || "").trim().replace(/\s+/g, " "); }
function stripEnd(t) { return clean(t).replace(/[.?!।]+$/, ""); }
function hashCode(text) { let h = 0; for (let i = 0; i < text.length; i++) h = ((h << 5) - h + text.charCodeAt(i)) | 0; return Math.abs(h); }
function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function parsePillars(raw, topic) {
  const list = String(raw || "").split(/[,\n]/).map(clean).filter(Boolean).slice(0, 6);
  return list.length ? list : [topic, "beginner basics", "common mistakes", "quick wins"];
}
function dateLabel(startDate, dayIndex) {
  if (!startDate) return "";
  const d = new Date(startDate + "T00:00:00");
  if (isNaN(d)) return "";
  d.setDate(d.getDate() + dayIndex);
  return d.toISOString().slice(0, 10);
}

/* ---------- Demo generator (English + Bangla) ---------- */
const ANGLES_EN = [
  (t, p) => ({ title: `The #1 beginner mistake in ${t} (and the 60-second fix)`, hook: `Stop doing this one thing in ${t}.`, format: "Short" }),
  (t, p) => ({ title: `${cap(p)}: everything a beginner needs in 10 minutes`, hook: `New to ${p}? Start here, not with random videos.`, format: "Long video" }),
  (t, p) => ({ title: `3 ${p} tricks nobody tells beginners`, hook: `Number 2 saved me hours every week.`, format: "Short" }),
  (t, p) => ({ title: `I tried ${p} every day for a week — honest results`, hook: `Day 1 was rough. Day 7 surprised me.`, format: "Long video" }),
  (t, p) => ({ title: `Myth vs fact: ${t} edition`, hook: `Half of what you heard about ${t} is wrong.`, format: "Short" }),
  (t, p) => ({ title: `The simple ${p} routine I wish I started with`, hook: `No fancy tools. Just this routine.`, format: "Short" }),
  (t, p) => ({ title: `Answering your top 5 questions about ${t}`, hook: `You asked, I answered — including the awkward one.`, format: "Community / Q&A" }),
  (t, p) => ({ title: `Before vs after: what 30 days of ${p} really looks like`, hook: `The before photo is embarrassing. Watch anyway.`, format: "Short" }),
  (t, p) => ({ title: `Step-by-step: your first win with ${p}`, hook: `Follow along — you'll finish with a result today.`, format: "Long video" }),
  (t, p) => ({ title: `5 tools/resources for ${t} (free ones first)`, hook: `You don't need to pay for any of these to start.`, format: "Short" }),
  (t, p) => ({ title: `What I would do differently if I restarted ${t} today`, hook: `I'd skip the first 6 months of mistakes.`, format: "Long video" }),
  (t, p) => ({ title: `Quick challenge: try this ${p} tip today`, hook: `60 seconds. One tip. Tell me your result.`, format: "Short" }),
  (t, p) => ({ title: `Poll: which ${t} topic should I cover next?`, hook: `Your vote decides next week's video.`, format: "Community post" }),
  (t, p) => ({ title: `The ${p} checklist I use every single time`, hook: `Screenshot this checklist before you start.`, format: "Short" }),
  (t, p) => ({ title: `Deep dive: how ${p} actually works (simple version)`, hook: `No jargon — just how it really works.`, format: "Long video" }),
];
const ANGLES_BN = [
  (t, p) => ({ title: `${t}-এ নতুনদের সবচেয়ে বড় ভুল (আর ৬০ সেকেন্ডের সমাধান)`, hook: `${t}-এ এই একটা কাজ আজই বন্ধ করুন।`, format: "Short" }),
  (t, p) => ({ title: `${p}: নতুনদের জন্য ১০ মিনিটে পুরো গাইড`, hook: `${p}-এ নতুন? এলোমেলো ভিডিও নয়, এখান থেকে শুরু করুন।`, format: "Long video" }),
  (t, p) => ({ title: `${p}-এর ৩টি ট্রিক যা কেউ নতুনদের বলে না`, hook: `২ নম্বরটা আমার প্রতি সপ্তাহে ঘণ্টার পর ঘণ্টা বাঁচিয়েছে।`, format: "Short" }),
  (t, p) => ({ title: `এক সপ্তাহ প্রতিদিন ${p} করে দেখলাম — সত্যি ফলাফল`, hook: `প্রথম দিন কঠিন ছিল, সপ্তম দিন অবাক করে দিল।`, format: "Long video" }),
  (t, p) => ({ title: `ভুল ধারণা বনাম সত্যি: ${t}`, hook: `${t} নিয়ে যা শুনেছেন তার অর্ধেকই ভুল।`, format: "Short" }),
  (t, p) => ({ title: `যে সহজ ${p} রুটিন দিয়ে আমার শুরু করা উচিত ছিল`, hook: `দামি টুল লাগবে না, শুধু এই রুটিনটা।`, format: "Short" }),
  (t, p) => ({ title: `${t} নিয়ে আপনাদের সেরা ৫টি প্রশ্নের উত্তর`, hook: `আপনারা জিজ্ঞেস করেছেন, আমি উত্তর দিয়েছি।`, format: "Community / Q&A" }),
  (t, p) => ({ title: `আগে বনাম পরে: ৩০ দিনের ${p}-এর আসল চিত্র`, hook: `আগের ছবিটা লজ্জার, তবু দেখুন।`, format: "Short" }),
  (t, p) => ({ title: `ধাপে ধাপে: ${p}-এ আপনার প্রথম সাফল্য`, hook: `সাথে সাথে করুন — আজই ফল পাবেন।`, format: "Long video" }),
  (t, p) => ({ title: `${t}-এর জন্য ৫টি টুল/রিসোর্স (ফ্রিগুলো আগে)`, hook: `শুরু করতে একটাতেও টাকা লাগবে না।`, format: "Short" }),
  (t, p) => ({ title: `আজ আবার ${t} শুরু করলে যা অন্যভাবে করতাম`, hook: `প্রথম ৬ মাসের ভুলগুলো এড়িয়ে যেতাম।`, format: "Long video" }),
  (t, p) => ({ title: `ছোট চ্যালেঞ্জ: আজই এই ${p} টিপসটা চেষ্টা করুন`, hook: `৬০ সেকেন্ড, একটা টিপস — ফলাফল কমেন্টে জানান।`, format: "Short" }),
  (t, p) => ({ title: `ভোট দিন: ${t}-এর কোন টপিক নিয়ে পরের ভিডিও হবে?`, hook: `আপনার ভোটেই ঠিক হবে আগামী সপ্তাহের ভিডিও।`, format: "Community post" }),
  (t, p) => ({ title: `প্রতিবার ব্যবহার করা আমার ${p} চেকলিস্ট`, hook: `শুরু করার আগে এই চেকলিস্টের স্ক্রিনশট নিন।`, format: "Short" }),
  (t, p) => ({ title: `গভীরভাবে: ${p} আসলে কীভাবে কাজ করে (সহজ ভাষায়)`, hook: `কঠিন শব্দ নয় — আসলে কীভাবে কাজ করে সেটাই।`, format: "Long video" }),
];
function cap(s) { s = clean(s); return s ? s[0].toUpperCase() + s.slice(1) : s; }
const CTAS_EN = ["Subscribe for day {n} tomorrow", "Comment your biggest question", "Save this for your next session", "Watch the full guide linked below", "Share with one friend who needs this", "Follow for the full 30-day series"];
const CTAS_BN = ["আগামীকালের দিন {n}-এর জন্য সাবস্ক্রাইব করুন", "আপনার সবচেয়ে বড় প্রশ্নটা কমেন্ট করুন", "পরের সেশনের জন্য সেভ করে রাখুন", "নিচের লিংকে পুরো গাইডটা দেখুন", "যার দরকার এমন একজন বন্ধুকে শেয়ার করুন", "পুরো ৩০ দিনের সিরিজের জন্য ফলো করুন"];

function demoResult(input) {
  const bn = input.language === "Bangla";
  const topic = stripEnd(input.topic) || (bn ? "আপনার টপিক" : "your topic");
  const pillars = parsePillars(input.pillars, topic);
  const angles = bn ? ANGLES_BN : ANGLES_EN;
  const ctas = bn ? CTAS_BN : CTAS_EN;
  const offset = (hashCode(topic + input.niche + input.goal) + seedOffset) % angles.length;
  const days = [];
  for (let i = 0; i < 30; i++) {
    const angle = angles[(offset + i) % angles.length];
    const pillar = pillars[i % pillars.length];
    const a = angle(topic, pillar);
    days.push({
      day: i + 1, date: dateLabel(input.startDate, i), format: a.format, pillar,
      title: a.title, hook: a.hook,
      cta: ctas[i % ctas.length].replace("{n}", String(Math.min(i + 2, 30))),
    });
  }
  const themes = bn
    ? [`সপ্তাহ ১ (দিন ১–৭): ভিত্তি — ${pillars[0]} দিয়ে শুরু, নতুনদের আস্থা তৈরি`,
       `সপ্তাহ ২ (দিন ৮–১৪): গভীরে যান — ${pillars[1 % pillars.length]} নিয়ে বিস্তারিত গাইড ও ফলাফল`,
       `সপ্তাহ ৩ (দিন ১৫–২১): সম্প্রদায় — প্রশ্নোত্তর, ভোট, দর্শকের সমস্যা সমাধান`,
       `সপ্তাহ ৪ (দিন ২২–৩০): রূপান্তর — আগে/পরে, চ্যালেঞ্জ, পরের মাসের টিজার`]
    : [`Week 1 (Days 1–7): Foundations — start with ${pillars[0]}, earn beginner trust`,
       `Week 2 (Days 8–14): Go deeper — detailed guides and results around ${pillars[1 % pillars.length]}`,
       `Week 3 (Days 15–21): Community — Q&A, polls, solving viewer problems`,
       `Week 4 (Days 22–30): Transformation — before/after, challenges, tease next month`];
  const batching = bn
    ? "সপ্তাহে ২টি ব্যাচ সেশন রাখুন: এক সেশনে ৩–৪টি Shorts স্ক্রিপ্ট+শুট, আরেক সেশনে ১টি লং ভিডিও। প্রতিদিন শুধু আপলোড ও কমেন্টের উত্তর। থাম্বনেইল ও টাইটেল শুটের আগেই ঠিক করুন।"
    : "Two batch sessions a week: film 3–4 Shorts in one session, one long video in the other. Daily work is only uploading and replying to comments. Decide title + thumbnail before you film.";
  const repurpose = bn
    ? "প্রতিটি লং ভিডিও থেকে ২টি Shorts কাটুন, মূল পয়েন্ট দিয়ে একটি কমিউনিটি পোস্ট ও একটি X/LinkedIn পোস্ট বানান। ভালো চলা Shorts-এর টপিক দিয়ে পরের মাসে লং ভিডিও করুন।"
    : "Cut 2 Shorts from every long video, turn the key point into a community post and one X/LinkedIn post. Topics that win as Shorts become next month's long videos.";
  return { days, themes, pillars, batching, repurpose };
}

function planChecks(plan, input) {
  const formats = new Set(plan.days.map((d) => d.format));
  const bn = input.language === "Bangla";
  const items = [
    { ok: plan.days.length === 30, label: bn ? "পুরো ৩০ দিনের প্ল্যান" : "Full 30 days planned" },
    { ok: formats.size >= 3, label: bn ? "কমপক্ষে ৩ ধরনের ফরম্যাট (Shorts/লং/কমিউনিটি)" : "At least 3 formats (Shorts / long / community)" },
    { ok: plan.pillars.length >= 3, label: bn ? "৩+ কনটেন্ট পিলার" : "3+ content pillars" },
    { ok: !!clean(input.audience), label: bn ? "দর্শক নির্দিষ্ট করা" : "Audience defined" },
    { ok: !!input.startDate, label: bn ? "শুরুর তারিখ দেওয়া" : "Start date set" },
    { ok: plan.days.every((d) => d.hook && d.cta), label: bn ? "প্রতিদিন হুক + CTA আছে" : "Every day has a hook + CTA" },
  ];
  return items;
}

/* ---------- AI mode ---------- */
function buildPrompt(input) {
  return `You are a YouTube content strategist. Create a 30-day content plan. Reply with ONLY valid JSON, no markdown fences, in this exact shape:
{"days":[{"day":1,"format":"Short|Long video|Community post","pillar":"...","title":"...","hook":"...","cta":"..."}],"themes":["week1","week2","week3","week4"],"pillars":["..."],"batching":"...","repurpose":"..."}
Exactly 30 days, day 1..30. Mix formats to match the posting rhythm. Titles specific, no clickbait lies, no view/subscriber guarantees.
Topic: ${input.topic}
Channel: ${input.channel || "(not given)"}
Niche: ${input.niche}
Goal: ${input.goal}
Posting rhythm: ${input.rhythm}
Audience: ${input.audience || "(not given)"}
Tone: ${input.tone}
Language of all output text: ${input.language}
Preferred pillars: ${input.pillars || "(suggest 3-4)"}`;
}
function parseAIJson(text) {
  const raw = String(text || "").trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = raw.indexOf("{"), end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("AI reply was not JSON");
  return JSON.parse(raw.slice(start, end + 1));
}
function normalizeAIPlan(obj, input) {
  const fallback = demoResult(input);
  const daysIn = Array.isArray(obj?.days) ? obj.days : [];
  const days = [];
  for (let i = 0; i < 30; i++) {
    const d = daysIn[i] || {};
    const f = fallback.days[i];
    days.push({
      day: i + 1, date: dateLabel(input.startDate, i),
      format: clean(d.format) || f.format, pillar: clean(d.pillar) || f.pillar,
      title: clean(d.title) || f.title, hook: clean(d.hook) || f.hook, cta: clean(d.cta) || f.cta,
    });
  }
  const themes = Array.isArray(obj?.themes) && obj.themes.length ? obj.themes.map(clean).filter(Boolean).slice(0, 6) : fallback.themes;
  const pillars = Array.isArray(obj?.pillars) && obj.pillars.length ? obj.pillars.map(clean).filter(Boolean).slice(0, 6) : fallback.pillars;
  return { days, themes, pillars, batching: clean(obj?.batching) || fallback.batching, repurpose: clean(obj?.repurpose) || fallback.repurpose };
}
async function callAI(input, settings) {
  const prompt = buildPrompt(input);
  const model = settings.model || DEFAULT_MODELS[settings.provider];
  let text = "";
  if (settings.provider === "gemini") {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey)}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.8 } }),
    });
    if (!res.ok) throw new Error(`Gemini request failed (${res.status})`);
    const data = await res.json();
    text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  } else {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${settings.apiKey}` },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], temperature: 0.8 }),
    });
    if (!res.ok) throw new Error(`OpenAI request failed (${res.status})`);
    const data = await res.json();
    text = data?.choices?.[0]?.message?.content || "";
  }
  if (!text) throw new Error("AI returned an empty reply");
  return normalizeAIPlan(parseAIJson(text), input);
}

/* ---------- Render / export ---------- */
function planToText(plan, input) {
  const lines = [
    `30-Day Creator Content Plan — ${input.topic}`,
    input.channel ? `Channel: ${input.channel}` : "",
    `Niche: ${input.niche} · Goal: ${input.goal} · Rhythm: ${input.rhythm} · Language: ${input.language}`,
    "", "CONTENT PILLARS", ...plan.pillars.map((p) => `- ${p}`),
    "", "WEEKLY THEMES", ...plan.themes.map((t) => `- ${t}`),
    "", "30-DAY CALENDAR",
    ...plan.days.map((d) => `Day ${d.day}${d.date ? ` (${d.date})` : ""} [${d.format} · ${d.pillar}]\n  Title: ${d.title}\n  Hook: ${d.hook}\n  CTA: ${d.cta}`),
    "", "BATCHING PLAN", plan.batching,
    "", "REPURPOSING PLAN", plan.repurpose,
    "", "Made with 30-Day Creator Content Planner by CreatorLab Tools — https://creatorlabtools.gumroad.com",
  ];
  return lines.filter((l) => l !== "").join("\n");
}
function packCard(title, sub, bodyHtml, copyValue) {
  return `<article class="pack-card">
    <div class="pack-head"><div><h3>${escapeHtml(title)}</h3><p>${escapeHtml(sub)}</p></div>
    <button class="btn btn-ghost copy-block" type="button" data-copy="${escapeHtml(copyValue)}">Copy</button></div>
    ${bodyHtml}</article>`;
}
function render(plan, input) {
  const checks = planChecks(plan, input);
  const passed = checks.filter((c) => c.ok).length;
  const calendarHtml = `<div class="calendar">${plan.days.map((d) => `
    <div class="day-card">
      <div class="day-top"><span class="pill hook">Day ${d.day}${d.date ? ` · ${escapeHtml(d.date)}` : ""}</span><span class="pill">${escapeHtml(d.format)}</span></div>
      <h4>${escapeHtml(d.title)}</h4>
      <p><strong>Hook:</strong> ${escapeHtml(d.hook)}</p>
      <p><strong>CTA:</strong> ${escapeHtml(d.cta)}</p>
      <span class="pill">${escapeHtml(d.pillar)}</span>
    </div>`).join("")}</div>`;
  const calendarText = plan.days.map((d) => `Day ${d.day}${d.date ? ` (${d.date})` : ""} [${d.format} · ${d.pillar}] ${d.title} | Hook: ${d.hook} | CTA: ${d.cta}`).join("\n");
  els.results.innerHTML = [
    packCard("30-day calendar", "One idea per day — format, hook and CTA included", calendarHtml, calendarText),
    packCard("Weekly themes", "Keeps the month coherent instead of random", `<pre class="pack-body">${escapeHtml(plan.themes.join("\n"))}</pre>`, plan.themes.join("\n")),
    packCard("Content pillars", "Rotate these so the channel has an identity", `<pre class="pack-body">${escapeHtml(plan.pillars.map((p) => `- ${p}`).join("\n"))}</pre>`, plan.pillars.join("\n")),
    packCard("Batching plan", "Film the month in a few sessions", `<pre class="pack-body">${escapeHtml(plan.batching)}</pre>`, plan.batching),
    packCard("Repurposing plan", "Every video works more than once", `<pre class="pack-body">${escapeHtml(plan.repurpose)}</pre>`, plan.repurpose),
    `<article class="pack-card"><div class="pack-head"><div><h3>Plan strength check</h3>
      <p>${passed}/${checks.length} — structure check only, not a growth guarantee</p></div></div>
      <ul class="check-list">${checks.map((c) => `<li class="${c.ok ? "ok" : "warn"}">${c.ok ? "✓" : "△"} ${escapeHtml(c.label)}</li>`).join("")}</ul></article>`,
  ].join("");
  els.results.querySelectorAll(".copy-block").forEach((btn) =>
    btn.addEventListener("click", () => copyText(btn.dataset.copy || "", "Block copied")));
  els.resultsSection.classList.remove("hidden");
}
function readInput() {
  return {
    topic: clean(els.topic.value), channel: clean(els.channel.value), niche: els.niche.value,
    goal: els.goal.value, rhythm: els.rhythm.value, startDate: els.startDate.value,
    audience: clean(els.audience.value), tone: els.tone.value, language: els.language.value,
    pillars: els.pillars.value.trim(),
  };
}
async function generate() {
  const input = readInput();
  if (!input.topic) { els.status.textContent = "Please enter your channel / main topic first."; els.topic.focus(); return; }
  const settings = loadSettings();
  els.generateBtn.disabled = true;
  els.status.textContent = settings.apiKey ? "Generating your 30-day plan with AI…" : "Generating your 30-day plan (demo mode)…";
  try {
    let plan;
    if (settings.apiKey) {
      try { plan = await callAI(input, settings); }
      catch (err) {
        plan = demoResult(input);
        els.status.textContent = `AI request failed (${err.message}). Showing a demo-mode plan instead — check your key/model in Settings.`;
      }
    } else plan = demoResult(input);
    lastPlan = plan; lastInput = input;
    render(plan, input);
    if (!els.status.textContent.includes("failed"))
      els.status.textContent = settings.apiKey ? "Done — AI plan generated. Copy it or download the .txt." : "Done — demo plan generated. Add an API key in Settings for AI plans in 7 languages.";
    els.resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  } finally { els.generateBtn.disabled = false; }
}

/* ---------- Samples & wiring ---------- */
const SAMPLES = [
  { topic: "home workouts for busy parents", channel: "Fit With Sara", niche: "Health & Fitness", goal: "Grow subscribers", audience: "parents 25-40, no gym access", pillars: "quick routines, nutrition basics, mindset, gear reviews" },
  { topic: "AI tools for small creators", channel: "CreatorLab Tools", niche: "Tech", goal: "Build authority", audience: "YouTubers and freelancers", pillars: "tool demos, workflows, comparisons, build in public" },
  { topic: "personal finance for beginners", channel: "Money Basics", niche: "Finance", goal: "More views", audience: "first-job earners, 20-30", pillars: "budgeting, saving habits, investing basics, money mistakes" },
];
document.querySelectorAll("[data-sample]").forEach((btn) => btn.addEventListener("click", () => {
  const s = SAMPLES[Number(btn.dataset.sample)]; if (!s) return;
  els.topic.value = s.topic; els.channel.value = s.channel; els.niche.value = s.niche;
  els.goal.value = s.goal; els.audience.value = s.audience; els.pillars.value = s.pillars;
  els.status.textContent = "Example filled — press Generate.";
}));
els.form.addEventListener("submit", (e) => { e.preventDefault(); generate(); });
els.regenerate.addEventListener("click", () => { seedOffset += 5; generate(); });
els.copyAll.addEventListener("click", () => { if (lastPlan && lastInput) copyText(planToText(lastPlan, lastInput), "Full plan copied"); });
els.downloadTxt.addEventListener("click", () => {
  if (!lastPlan || !lastInput) return;
  const blob = new Blob([planToText(lastPlan, lastInput)], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "30-day-content-plan.txt"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000); showToast("Downloaded .txt");
});
els.openSettings.addEventListener("click", openSettings);
els.closeSettings.addEventListener("click", closeSettings);
els.modal.addEventListener("click", (e) => { if (e.target === els.modal) closeSettings(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !els.modal.classList.contains("hidden")) closeSettings(); });
els.provider.addEventListener("change", () => updateModelHint(true));
els.toggleKey.addEventListener("click", () => {
  const show = els.apiKey.type === "password";
  els.apiKey.type = show ? "text" : "password"; els.toggleKey.textContent = show ? "Hide" : "Show";
});
els.saveSettings.addEventListener("click", () => {
  const s = settingsFromForm();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  refreshModeBadge();
  els.settingsStatus.textContent = s.apiKey ? "Saved. AI mode is on — your key stays in this browser." : "Saved. No key entered, so demo mode stays on.";
  showToast("Settings saved");
});
els.clearKey.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY); els.apiKey.value = "";
  refreshModeBadge(); els.settingsStatus.textContent = "Key removed. Demo mode is on.";
  showToast("API key removed");
});
refreshModeBadge();

/* Exported for automated tests (no effect in browser use) */
if (typeof module !== "undefined" && module.exports) {
  module.exports = { demoResult, normalizeAIPlan, parseAIJson, planChecks, planToText, parsePillars, escapeHtml, dateLabel };
}
