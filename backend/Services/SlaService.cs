using ItServiceDesk.Api.Models;

namespace ItServiceDesk.Api.Services;

/// <summary>SLA rules shared by the API, reports and tests.
/// Resolution targets: Critical 4h, High 8h, Medium 24h, Low 72h.</summary>
public static class SlaService
{
    public static TimeSpan ResolutionTarget(TicketPriority p) => p switch
    {
        TicketPriority.Critical => TimeSpan.FromHours(4),
        TicketPriority.High => TimeSpan.FromHours(8),
        TicketPriority.Medium => TimeSpan.FromHours(24),
        _ => TimeSpan.FromHours(72),
    };

    public static DateTime DueAtUtc(Ticket t) => t.CreatedAtUtc + ResolutionTarget(t.Priority);

    /// <returns>met | breached | at-risk | on-track</returns>
    public static string State(Ticket t, DateTime nowUtc)
    {
        var due = DueAtUtc(t);
        if (t.Status is TicketStatus.Resolved or TicketStatus.Closed)
            return (t.ResolvedAtUtc ?? t.UpdatedAtUtc) <= due ? "met" : "breached";
        if (nowUtc > due) return "breached";
        return due - nowUtc < TimeSpan.FromHours(2) ? "at-risk" : "on-track";
    }
}
