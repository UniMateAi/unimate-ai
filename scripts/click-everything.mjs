// Opens every page, clicks every button (and every button that appears after that click),
// follows every link, and reports crashes or console errors.
// Usage: npm run build && npm start, then: BASE=http://localhost:3000 CHROME_PATH=/path/to/chrome npm run test:clicks
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:3000";
const PAGES = ["/", "/home", "/grades", "/due-dates", "/practice", "/exam", "/speed-race", "/leaderboard", "/achievements", "/store", "/pets", "/groups", "/premium", "/profile", "/login", "/reset-password", "/onboarding"];
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const q = (i) => ({ id: "q" + i, prompt: `What is 2 + ${i}?`, options: [String(2 + i), "x", "y", "z"], answer: 0, explanation: "Adding." });
const SEED = {
  profile: { name: "Test", uni: "Australian Catholic University (ACU)", degrees: ["Bachelor of Psychological Science"], year: 2 },
  units: [
    { id: "u1", code: "PSYC301", name: "Cognition", creditPoints: 10, targetGrade: "D", finalMark: null, assessments: [
      { id: "a1", name: "Lab report", weight: 30, dueDate: day(2), mark: null },
      { id: "a2", name: "Quiz", weight: 20, dueDate: day(-5), mark: 78 },
      { id: "a3", name: "Exam", weight: 50, dueDate: day(12), mark: null }] },
    { id: "u2", code: "PSYC202", name: "Stats", creditPoints: 10, targetGrade: "CR", finalMark: 81, assessments: [] },
  ],
  game: { xpTotal: 50000, xpBalance: 40000, streak: 3, lastStudyDay: day(0), dayKey: "", dayXp: 400, weekKey: "", weekXp: 2500, answered: 200, correct: 150,
    examsTaken: 2, studySeconds: 7200, petsSold: 1, petsHatched: 3, racesWon: 1, raceAnswered: 20, raceCorrect: 15, dayAnswered: 0, weekExams: 0, weekUploads: 0,
    eggs: [{ id: "e1", rarity: "common", progress: 99, boughtAt: 0 }, { id: "e2", rarity: "legendary", progress: 0, boughtAt: Date.now() }],
    pets: [{ id: "p1", speciesId: "legendary-leo", hatchedAt: 0, level: 3, petXp: 4 }, { id: "p2", speciesId: "legendary-leo", hatchedAt: 0, level: 1, petXp: 0 }, { id: "p3", speciesId: "epic-rex", hatchedAt: 0, level: 1, petXp: 0 }],
    claimed: [], goalsClaimed: [], activePetId: "p1", duplicateMode: "keep" },
  sets: [{ id: "s1", unitId: "u1", title: "Week 1", questions: Array.from({ length: 12 }, (_, i) => q(i)) }],
  plan: "free",
};

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const problems = [];
let clicks = 0;
page.on("dialog", (d) => d.accept());
page.on("pageerror", (e) => problems.push(`${page.url()} crashed: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error" && !/Failed to load resource|favicon/.test(m.text())) problems.push(`${page.url()} console error: ${m.text()}`);
});

async function open(path) {
  await page.goto(BASE + "/");
  await page.evaluate((d) => localStorage.setItem("unimate-data-v1", JSON.stringify(d)), SEED);
  await page.goto(BASE + path);
  await page.waitForTimeout(400);
}
const visibleButtons = () => page.locator("button:visible:not([disabled])");
async function label(loc) {
  return ((await loc.innerText().catch(() => "")) || (await loc.getAttribute("aria-label")) || (await loc.getAttribute("title")) || "(icon)").trim().replace(/\s+/g, " ").slice(0, 40);
}
async function clickPath(path, indexes) {
  await open(path);
  const names = [];
  for (const i of indexes) {
    const b = visibleButtons().nth(i);
    if (!(await b.count())) return null;
    names.push(await label(b));
    await b.click({ timeout: 2000 }).catch((e) => problems.push(`${path} -> ${names.join(" -> ")}: couldn't click (${e.message.split("\n")[0]})`));
    clicks++;
    await page.waitForTimeout(250);
  }
  const body = await page.locator("body").innerText().catch(() => "");
  if (/Application error|Unhandled Runtime Error|This page couldn.t load/i.test(body)) problems.push(`${path} -> ${names.join(" -> ")}: error screen`);
  return names;
}

for (const path of PAGES) {
  await open(path);
  const before = await visibleButtons().count();
  const links = await page.locator("a[href^='/']").evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
  for (const href of links) {
    const r = await page.request.get(BASE + href);
    if (r.status() >= 400) problems.push(`${path}: link ${href} returns ${r.status()}`);
  }
  for (let i = 0; i < Math.min(before, 40); i++) {
    const names = await clickPath(path, [i]);
    if (!names) continue;
    // Click the buttons that showed up after this click too (one level deeper).
    const after = await visibleButtons().count();
    if (after !== before && after > 0) for (let j = 0; j < Math.min(after, 25); j++) await clickPath(path, [i, j]);
  }
  console.log(`${path}: ${before} buttons, ${links.length} links checked`);
}
await browser.close();
console.log(`\n${clicks} clicks in total.`);
if (problems.length) {
  console.log(`${problems.length} problems:\n` + [...new Set(problems)].join("\n"));
  process.exit(1);
}
console.log("No problems found.");
