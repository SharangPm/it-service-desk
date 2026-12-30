using ItServiceDesk.Api.Models;
using ItServiceDesk.Api.Services;

namespace ItServiceDesk.Api.Dtos;

public record CreateTicketRequest(string Title, string? Description, string? Category,
    TicketPriority Priority, string? Assignee, string? Requester);
public record UpdateTicketRequest(TicketStatus? Status, TicketPriority? Priority, string? Assignee, string? Category);
public record AddCommentRequest(string Text);
public record LoginRequest(string Email, string Password);

public record TicketResponse(string Id, string Title, string Description, string Category,
    string Priority, string Status, string Assignee, string Requester,
    DateTime CreatedAt, DateTime UpdatedAt, DateTime? ResolvedAt, DateTime SlaDueAt, string Sla)
{
    public static TicketResponse From(Ticket t) => new(
        t.Reference, t.Title, t.Description, t.Category, t.Priority.ToString(),
        t.Status == TicketStatus.InProgress ? "In Progress" : t.Status == TicketStatus.OnHold ? "On Hold" : t.Status.ToString(),
        t.Assignee, t.Requester, t.CreatedAtUtc, t.UpdatedAtUtc, t.ResolvedAtUtc,
        SlaService.DueAtUtc(t), SlaService.State(t, DateTime.UtcNow));
}
