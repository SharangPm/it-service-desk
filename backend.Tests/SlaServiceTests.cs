using ItServiceDesk.Api.Models;
using ItServiceDesk.Api.Services;
using Xunit;

namespace ItServiceDesk.Tests;

public class SlaServiceTests
{
    private static Ticket Make(TicketPriority p, double ageHours, TicketStatus s = TicketStatus.Open)
    {
        var created = DateTime.UtcNow.AddHours(-ageHours);
        return new Ticket { Priority = p, Status = s, CreatedAtUtc = created,
            UpdatedAtUtc = created, ResolvedAtUtc = s == TicketStatus.Resolved ? created.AddHours(1) : null };
    }

    [Theory]
    [InlineData(TicketPriority.Critical, 4)]
    [InlineData(TicketPriority.High, 8)]
    [InlineData(TicketPriority.Medium, 24)]
    [InlineData(TicketPriority.Low, 72)]
    public void ResolutionTarget_MatchesPolicy(TicketPriority p, int hours)
        => Assert.Equal(TimeSpan.FromHours(hours), SlaService.ResolutionTarget(p));

    [Fact] public void OpenPastDue_IsBreached()
        => Assert.Equal("breached", SlaService.State(Make(TicketPriority.Critical, 6), DateTime.UtcNow));

    [Fact] public void OpenNearDue_IsAtRisk()
        => Assert.Equal("at-risk", SlaService.State(Make(TicketPriority.High, 7), DateTime.UtcNow));

    [Fact] public void OpenFresh_IsOnTrack()
        => Assert.Equal("on-track", SlaService.State(Make(TicketPriority.Medium, 2), DateTime.UtcNow));

    [Fact] public void ResolvedWithinTarget_IsMet()
        => Assert.Equal("met", SlaService.State(Make(TicketPriority.High, 30, TicketStatus.Resolved), DateTime.UtcNow));
}
