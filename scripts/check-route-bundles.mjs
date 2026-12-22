// Run after npm run build -- --manifest. Count the full static dependency tree.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import assert from "node:assert/strict";

const manifest = JSON.parse(readFileSync("dist/.vite/manifest.json","utf8"));
const initial = new Set();
function visit(key) {
  if (initial.has(key)) return;
  initial.add(key);
  for (const dependency of manifest[key].imports || []) visit(dependency);
}
visit("index.html");
for (const entry of [
  "src/component/AdminComponent/AdminDashboard.jsx",
  "src/component/DoctorComponent/DoctorDashboard.jsx",
  "src/component/DoctorComponent/DoctorOnboarding.jsx",
  "src/component/UserComponent/DoctorProfile.jsx",
  "src/component/UserComponent/BookingDetails.jsx",
  "src/assistant/ReservedCheckout.jsx",
  "src/assistant/Chat.jsx",
  "src/component/NotificationComponent/SocketService.js",
  "src/ToastProvider.jsx",
]) {
  assert(manifest[entry]?.isDynamicEntry && !initial.has(entry),entry+" should load on demand");
}
let raw = 0;
let gzip = 0;
for (const key of initial) {
  const asset = readFileSync("dist/"+manifest[key].file);
  raw += asset.length;
  gzip += gzipSync(asset).length;
}
console.log("Guest homepage JS (bytes)",{raw,gzip});
assert(raw<500000, "Guest homepage JavaScript exceeds 500 kB");
