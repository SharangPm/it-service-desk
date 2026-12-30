import test from "node:test";
import assert from "node:assert/strict";
import { slaDue, slaState, stats } from "../api/_lib.js";

const base = { priority: "Critical", status: "Open", createdAt: new Date(Date.now() - 6 * 3600e3).toISOString(), category: "Server" };
test("critical SLA due is 4h after creation", () => {
  assert.equal(+slaDue(base.createdAt, "Critical") - +new Date(base.createdAt), 4 * 3600e3);
});
test("open past due is breached", () => assert.equal(slaState(base), "breached"));
test("resolved within target is met", () => {
  const t = { ...base, status: "Resolved", resolvedAt: new Date(+new Date(base.createdAt) + 3600e3).toISOString() };
  assert.equal(slaState(t), "met");
});
test("stats counts open and breached", () => {
  const s = stats([base, { ...base, priority: "Low", createdAt: new Date().toISOString() }]);
  assert.equal(s.open, 2); assert.equal(s.breached, 1); assert.equal(s.critical, 1);
});
