// Live-demo API (Vercel serverless). Seeded, ephemeral in-memory data so the
// public demo works with zero setup. The production API is the ASP.NET Core
// Web API in ../backend backed by SQL Server (see ../database).
import crypto from "node:crypto";
import { slaDue, slaState, stats } from "./_lib.js";

const h = n => new Date(Date.now() - n * 3600e3).toISOString();
const USERS = [
  { id: 1, name: "Sharang P M", email: "admin@servicedesk.demo", password: "Demo123!", role: "Admin" },
  { id: 2, name: "Priya Nair", email: "priya@servicedesk.demo", password: "Demo123!", role: "Agent" },
  { id: 3, name: "Rahul Menon", email: "rahul@servicedesk.demo", password: "Demo123!", role: "Agent" },
];
let seq = 1012;
let tickets = [
  ["INC-1011","IIS app pool recycling every 20 minutes on PROD-WEB-02","Application","Critical","In Progress","Priya Nair","Ops Team",3],
  ["INC-1010","SQL Server blocking chain on billing database","Database","Critical","Open","Unassigned","Finance",6],
  ["INC-1009","ERPNext invoice sync failing with 502 from webhook","Integration","High","In Progress","Sharang P M","Accounts",5],
  ["INC-1008","VPN drops for remote users in Kochi office","Network","High","Open","Rahul Menon","Support",9],
  ["INC-1007","Slow report generation — stored procedure timeout","Database","Medium","In Progress","Sharang P M","Reporting",20],
  ["INC-1006","New joiner laptop + AD account provisioning","Access","Medium","Open","Priya Nair","HR",26],
  ["INC-1005","SSL certificate expiring on customer portal","Server","High","Resolved","Rahul Menon","Ops Team",50],
  ["INC-1004","Outlook profile corruption for sales team","Application","Low","Resolved","Priya Nair","Sales",90],
  ["INC-1003","Disk space alert on FILE-SRV-01 at 92%","Server","Medium","Resolved","Sharang P M","Ops Team",70],
  ["INC-1002","Printer mapping lost after Windows update","Hardware","Low","Closed","Rahul Menon","Admin",140],
  ["INC-1001","Password reset + MFA enrolment for new manager","Access","Low","Closed","Priya Nair","HR",160],
].map(([id,title,category,priority,status,assignee,requester,ageH],i)=>({
  id, title, category, priority, status, assignee, requester,
  description: "Reported via service desk portal. Triaged, categorised and tracked against the " + priority + " SLA target.",
  createdAt: h(ageH), updatedAt: h(Math.max(1, ageH-2)),
  resolvedAt: ["Resolved","Closed"].includes(status) ? h(Math.max(1, ageH-6)) : null,
  comments: [{ author: assignee === "Unassigned" ? "Service Desk" : assignee, text: "Investigating — checking logs and recent changes.", at: h(Math.max(1, ageH-1)) }],
  audit: [{ action: "Created", by: requester, at: h(ageH) }, { action: "Status → " + status, by: assignee, at: h(Math.max(1, ageH-2)) }],
}));
const SECRET = process.env.JWT_SECRET || "demo-only-secret-change-in-production";
const sign = u => { const p = Buffer.from(JSON.stringify({ sub: u.id, name: u.name, role: u.role, exp: Date.now()+86400e3 })).toString("base64url");
  return p + "." + crypto.createHmac("sha256", SECRET).update(p).digest("base64url"); };
const auth = req => { try { const t = (req.headers.authorization||"").replace("Bearer ",""); const [p,s] = t.split(".");
  if (crypto.createHmac("sha256", SECRET).update(p).digest("base64url") !== s) return null;
  const c = JSON.parse(Buffer.from(p,"base64url")); return c.exp > Date.now() ? c : null; } catch { return null; } };
const view = t => ({ ...t, slaDueAt: slaDue(t.createdAt, t.priority).toISOString(), sla: slaState(t) });

export default async function handler(req, res) {
  const url = new URL(req.url, "http://x"); const path = url.pathname.replace(/^\/api/, "");
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const send = (code, data) => res.status(code).json(data);
  if (path === "/health") return send(200, { ok: true, service: "it-service-desk-demo-api" });
  if (path === "/auth/login" && req.method === "POST") {
    const u = USERS.find(x => x.email === body.email && x.password === body.password);
    return u ? send(200, { token: sign(u), user: { name: u.name, email: u.email, role: u.role } })
             : send(401, { error: "Invalid email or password" });
  }
  if (!auth(req)) return send(401, { error: "Login required" });
  if (path === "/stats") return send(200, stats(tickets));
  if (path === "/users") return send(200, USERS.map(({password, ...u}) => u));
  if (path === "/tickets" && req.method === "GET") {
    let rows = tickets.map(view);
    for (const k of ["status","priority","category"]) if (url.searchParams.get(k)) rows = rows.filter(t => t[k] === url.searchParams.get(k));
    const q = (url.searchParams.get("q")||"").toLowerCase();
    if (q) rows = rows.filter(t => (t.id+t.title+t.assignee).toLowerCase().includes(q));
    return send(200, rows);
  }
  if (path === "/tickets" && req.method === "POST") {
    if (!body.title?.trim()) return send(400, { error: "Title is required" });
    const t = { id: "INC-" + (seq++), title: body.title.trim(), description: body.description||"",
      category: body.category||"Application", priority: body.priority||"Medium", status: "Open",
      assignee: body.assignee||"Unassigned", requester: body.requester||"Portal User",
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), resolvedAt: null,
      comments: [], audit: [{ action: "Created", by: body.requester||"Portal User", at: new Date().toISOString() }] };
    tickets = [t, ...tickets]; return send(201, view(t));
  }
  const m = path.match(/^\/tickets\/(INC-\d+)(\/comments)?$/);
  if (m) {
    const t = tickets.find(x => x.id === m[1]); if (!t) return send(404, { error: "Ticket not found" });
    if (m[2] && req.method === "POST") { t.comments.push({ author: body.author||"Agent", text: body.text||"", at: new Date().toISOString() });
      t.audit.push({ action: "Comment added", by: body.author||"Agent", at: new Date().toISOString() }); return send(200, view(t)); }
    if (req.method === "PATCH") {
      for (const k of ["status","priority","assignee","category"]) if (body[k] && body[k] !== t[k]) {
        t.audit.push({ action: `${k[0].toUpperCase()+k.slice(1)}: ${t[k]} → ${body[k]}`, by: body.by||"Agent", at: new Date().toISOString() }); t[k] = body[k]; }
      t.updatedAt = new Date().toISOString();
      t.resolvedAt = ["Resolved","Closed"].includes(t.status) ? (t.resolvedAt || t.updatedAt) : null;
      return send(200, view(t));
    }
    if (req.method === "GET") return send(200, view(t));
  }
  return send(404, { error: "Not found" });
}
