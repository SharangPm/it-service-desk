using System.Security.Claims;
using ItServiceDesk.Api.Data;
using ItServiceDesk.Api.Dtos;
using ItServiceDesk.Api.Models;
using ItServiceDesk.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ItServiceDesk.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // JWT required; role policies below enforce Admin/Agent actions
public class TicketsController(AppDbContext db) : ControllerBase
{
    private string Actor => User.FindFirstValue(ClaimTypes.Name) ?? "Agent";

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string? status, [FromQuery] string? q)
    {
        var query = db.Tickets.AsNoTracking().OrderByDescending(t => t.CreatedAtUtc).AsQueryable();
        if (!string.IsNullOrWhiteSpace(q))
            query = query.Where(t => t.Title.Contains(q) || t.Reference.Contains(q) || t.Assignee.Contains(q));
        var rows = await query.ToListAsync();
        var result = rows.Select(TicketResponse.From);
        if (!string.IsNullOrWhiteSpace(status)) result = result.Where(t => t.Status == status);
        return Ok(result);
    }

    [HttpGet("{reference}")]
    public async Task<IActionResult> Get(string reference)
    {
        var t = await db.Tickets.Include(x => x.Comments).Include(x => x.AuditTrail)
            .FirstOrDefaultAsync(x => x.Reference == reference);
        return t is null ? NotFound() : Ok(TicketResponse.From(t));
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateTicketRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Title)) return BadRequest(new { error = "Title is required" });
        var next = 1001 + await db.Tickets.CountAsync();
        var t = new Ticket
        {
            Reference = $"INC-{next}", Title = req.Title.Trim(), Description = req.Description ?? "",
            Category = req.Category ?? "Application", Priority = req.Priority,
            Assignee = req.Assignee ?? "Unassigned", Requester = req.Requester ?? Actor,
        };
        t.AuditTrail.Add(new AuditEntry { Action = "Created", PerformedBy = t.Requester });
        db.Tickets.Add(t);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(Get), new { reference = t.Reference }, TicketResponse.From(t));
    }

    [HttpPatch("{reference}")]
    [Authorize(Roles = "Admin,Agent")]
    public async Task<IActionResult> Update(string reference, UpdateTicketRequest req)
    {
        var t = await db.Tickets.Include(x => x.AuditTrail).FirstOrDefaultAsync(x => x.Reference == reference);
        if (t is null) return NotFound();
        void Change(string field, object? from, object? to, Action apply)
        {
            if (to is not null && !Equals(from, to))
            { t.AuditTrail.Add(new AuditEntry { Action = $"{field}: {from} → {to}", PerformedBy = Actor }); apply(); }
        }
        Change("Status", t.Status, req.Status, () => t.Status = req.Status!.Value);
        Change("Priority", t.Priority, req.Priority, () => t.Priority = req.Priority!.Value);
        Change("Assignee", t.Assignee, req.Assignee, () => t.Assignee = req.Assignee!);
        Change("Category", t.Category, req.Category, () => t.Category = req.Category!);
        t.UpdatedAtUtc = DateTime.UtcNow;
        t.ResolvedAtUtc = t.Status is TicketStatus.Resolved or TicketStatus.Closed
            ? t.ResolvedAtUtc ?? t.UpdatedAtUtc : null;
        await db.SaveChangesAsync();
        return Ok(TicketResponse.From(t));
    }

    [HttpPost("{reference}/comments")]
    [Authorize(Roles = "Admin,Agent")]
    public async Task<IActionResult> Comment(string reference, AddCommentRequest req)
    {
        var t = await db.Tickets.Include(x => x.AuditTrail).FirstOrDefaultAsync(x => x.Reference == reference);
        if (t is null) return NotFound();
        t.Comments.Add(new TicketComment { Author = Actor, Text = req.Text });
        t.AuditTrail.Add(new AuditEntry { Action = "Comment added", PerformedBy = Actor });
        await db.SaveChangesAsync();
        return Ok(TicketResponse.From(t));
    }

    [HttpGet("/api/stats")]
    public async Task<IActionResult> Stats()
    {
        var all = await db.Tickets.AsNoTracking().ToListAsync();
        var now = DateTime.UtcNow;
        var open = all.Where(t => t.Status is not (TicketStatus.Resolved or TicketStatus.Closed)).ToList();
        var resolved = all.Except(open).ToList();
        return Ok(new
        {
            total = all.Count, open = open.Count,
            critical = open.Count(t => t.Priority == TicketPriority.Critical),
            breached = all.Count(t => SlaService.State(t, now) == "breached"),
            atRisk = open.Count(t => SlaService.State(t, now) == "at-risk"),
            resolved = resolved.Count,
            slaCompliance = resolved.Count == 0 ? 100
                : (int)Math.Round(100.0 * resolved.Count(t => SlaService.State(t, now) == "met") / resolved.Count),
        });
    }
}
