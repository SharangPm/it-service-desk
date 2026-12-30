using ItServiceDesk.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace ItServiceDesk.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Ticket> Tickets => Set<Ticket>();
    public DbSet<TicketComment> Comments => Set<TicketComment>();
    public DbSet<AuditEntry> AuditEntries => Set<AuditEntry>();
    public DbSet<AppUser> Users => Set<AppUser>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Ticket>(e =>
        {
            e.HasIndex(t => t.Reference).IsUnique();
            e.HasIndex(t => new { t.Status, t.Priority });   // dashboard / SLA queue
            e.HasIndex(t => t.Assignee);
            e.Property(t => t.Title).HasMaxLength(300);
            e.HasMany(t => t.Comments).WithOne().HasForeignKey(c => c.TicketId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(t => t.AuditTrail).WithOne().HasForeignKey(a => a.TicketId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<AppUser>().HasIndex(u => u.Email).IsUnique();
    }
}
