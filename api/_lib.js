// Shared domain logic for the live demo API. Mirrors backend/Services/SlaService.cs
// so the serverless demo and the ASP.NET Core API apply identical SLA rules.
export const SLA_HOURS = { Critical: 4, High: 8, Medium: 24, Low: 72 };
export const RESPONSE_HOURS = { Critical: 1, High: 2, Medium: 4, Low: 8 };

export function slaDue(createdAt, priority) {
  return new Date(new Date(createdAt).getTime() + (SLA_HOURS[priority] ?? 24) * 3600e3);
}
export function slaState(ticket, now = new Date()) {
  if (["Resolved", "Closed"].includes(ticket.status)) {
    return new Date(ticket.resolvedAt ?? ticket.updatedAt) <= slaDue(ticket.createdAt, ticket.priority)
      ? "met" : "breached";
  }
  const due = slaDue(ticket.createdAt, ticket.priority);
  if (now > due) return "breached";
  if (due - now < 2 * 3600e3) return "at-risk";
  return "on-track";
}
export function stats(tickets, now = new Date()) {
  const open = tickets.filter(t => !["Resolved", "Closed"].includes(t.status));
  const breached = tickets.filter(t => slaState(t, now) === "breached");
  const resolved = tickets.filter(t => ["Resolved", "Closed"].includes(t.status));
  const met = resolved.filter(t => slaState(t, now) === "met").length;
  return {
    total: tickets.length, open: open.length,
    critical: open.filter(t => t.priority === "Critical").length,
    breached: breached.length,
    atRisk: open.filter(t => slaState(t, now) === "at-risk").length,
    resolved: resolved.length,
    slaCompliance: resolved.length ? Math.round((met / resolved.length) * 100) : 100,
    byStatus: countBy(tickets, "status"), byCategory: countBy(tickets, "category"),
    byPriority: countBy(open, "priority"),
  };
}
const countBy = (rows, key) => rows.reduce((a, r) => ((a[r[key]] = (a[r[key]] || 0) + 1), a), {});
