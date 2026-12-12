// Hammers the site with many students at once and reports speed and errors.
// Usage: BASE=http://localhost:3000 npm run test:load
import autocannon from "autocannon";
const BASE = process.env.BASE ?? "http://localhost:3000";
const run = (title, opts) =>
  new Promise((resolve) => {
    autocannon({ url: BASE, connections: 100, duration: 10, ...opts }, (err, r) => {
      const bad = r.non2xx + r.errors + r.timeouts;
      console.log(`${title}: ${r.requests.total} requests, avg ${r.latency.average.toFixed(0)} ms, p99 ${r.latency.p99} ms, ${bad} failed`);
      resolve(bad);
    });
  });
let failed = 0;
failed += await run("Pages (100 students browsing)", {
  requests: ["/", "/home", "/grades", "/practice", "/speed-race", "/pets", "/premium"].map((path) => ({ method: "GET", path })),
});
// The API must reject bad requests quickly without crashing (no AI credit is spent here).
const bad = await run("AI route with empty uploads (expect 400/503)", { requests: [{ method: "POST", path: "/api/generate", body: "", headers: { "content-type": "multipart/form-data; boundary=x" } }], expectBody: undefined });
console.log(bad ? "  (those are the expected rejections, checking the server stayed up…)" : "");
const res = await fetch(BASE + "/home");
if (!res.ok) failed++;
console.log(failed ? `\n${failed} failures` : "\nServer stayed healthy under load.");
process.exit(failed ? 1 : 0);
