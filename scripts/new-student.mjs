// A brand-new student signs up, adds a unit and an assessment, makes a question set and practises.
import { chromium } from "playwright-core";
const BASE = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 400, height: 850 } });
const problems = [];
page.on("pageerror", (e) => problems.push(e.message));
page.on("dialog", (d) => d.accept());
const step = async (what, fn) => { try { await fn(); console.log("✓", what); } catch (e) { problems.push(`${what}: ${e.message.split("\n")[0]}`); console.log("✗", what); } };

await page.goto(BASE + "/");
await page.evaluate(() => localStorage.clear());
await page.goto(BASE + "/onboarding");
await step("enter name", async () => { await page.fill("input[placeholder='Enter your first name']", "Jess"); await page.getByRole("button", { name: /Continue/ }).click(); });
await step("pick uni", async () => {
  const sel = page.locator("select").first();
  if (await sel.count()) await sel.selectOption({ index: 1 });
  else { await page.locator("input").first().fill("Australian Catholic"); await page.locator("li, button").filter({ hasText: "Australian Catholic" }).first().click(); }
  await page.getByRole("button", { name: /Continue/ }).click();
});
await step("enter double degree", async () => {
  await page.fill("input[placeholder^='e.g. Bachelor of Psych']", "Bachelor of Psychological Science");
  await page.locator("input[type=checkbox]").check();
  await page.fill("input[placeholder^='e.g. Bachelor of Business']", "Bachelor of Business");
  await page.getByRole("button", { name: /Continue/ }).click();
});
await step("add a unit and finish", async () => {
  await page.fill("input[placeholder='PSYC301']", "PSYC100");
  await page.fill("input[placeholder='Unit name']", "Foundations");
  await page.getByRole("button", { name: /Finish|Done|Start|Let/ }).last().click();
  await page.waitForURL(/home/, { timeout: 5000 });
});
await step("Grades page shows the unit", async () => { await page.goto(BASE + "/grades"); await page.waitForTimeout(500); if (!(await page.innerText("body")).includes("PSYC100")) throw new Error("unit missing on Grades"); });
await step("make a question set and add a question", async () => {
  await page.goto(BASE + "/practice"); await page.waitForTimeout(400);
  await page.getByRole("button", { name: "My question sets" }).click();
  await page.getByRole("button", { name: /New set/ }).click();
  await page.fill("textarea[placeholder='Question']", "What is 1 + 1?");
  for (const [i, v] of ["2", "3", "4", "5"].entries()) await page.fill(`input[placeholder='Option ${i + 1}']`, v);
  await page.getByRole("button", { name: /Add question/ }).click();
  if (!(await page.innerText("body")).includes("What is 1 + 1?")) throw new Error("question not added");
});
await step("practise it and get XP", async () => {
  await page.getByRole("button", { name: "Practice", exact: true }).click(); await page.waitForTimeout(300);
  await page.getByRole("button", { name: /Start/ }).first().click(); await page.waitForTimeout(300);
  await page.getByRole("button", { name: "2", exact: true }).click(); await page.waitForTimeout(500);
  const xp = await page.evaluate(() => JSON.parse(localStorage.getItem("unimate-data-v1")).game.xpTotal);
  if (!(xp > 0)) throw new Error("no XP recorded");
});
await step("data survives a reload", async () => {
  await page.reload(); await page.waitForTimeout(500);
  const d = await page.evaluate(() => JSON.parse(localStorage.getItem("unimate-data-v1")));
  if (d.profile.degrees.length !== 2 || d.sets.length !== 1) throw new Error("data lost");
});
await browser.close();
if (problems.length) { console.log(problems.join("\n")); process.exit(1); }
console.log("New student flow works.");
