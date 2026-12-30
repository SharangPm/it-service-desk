namespace ItServiceDesk.Api.Models;

public enum TicketPriority { Critical, High, Medium, Low }
public enum TicketStatus { Open, InProgress, OnHold, Resolved, Closed }

public class Ticket
{
    public int Id { get; set; }
    public string Reference { get; set; } = "";          // e.g. INC-1011
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string Category { get; set; } = "Application"; // Application|Database|Server|Network|Integration|Access|Hardware
    public TicketPriority Priority { get; set; } = TicketPriority.Medium;
    public TicketStatus Status { get; set; } = TicketStatus.Open;
    public string Assignee { get; set; } = "Unassigned";
    public string Requester { get; set; } = "";
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? ResolvedAtUtc { get; set; }
    public List<TicketComment> Comments { get; set; } = new();
    public List<AuditEntry> AuditTrail { get; set; } = new();
}

public class TicketComment
{
    public int Id { get; set; }
    public int TicketId { get; set; }
    public string Author { get; set; } = "";
    public string Text { get; set; } = "";
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class AuditEntry
{
    public int Id { get; set; }
    public int TicketId { get; set; }
    public string Action { get; set; } = "";
    public string PerformedBy { get; set; } = "";
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class AppUser
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = ""; // PBKDF2 hash — never store plain text
    public string Role { get; set; } = "Agent";    // Admin | Agent | Requester
}
