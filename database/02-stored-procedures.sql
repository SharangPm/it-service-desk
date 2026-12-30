USE ItServiceDesk;
GO
-- SLA due time by priority: Critical 4h, High 8h, Medium 24h, Low 72h
CREATE OR ALTER FUNCTION dbo.fn_SlaDueUtc (@CreatedAtUtc DATETIME2, @Priority NVARCHAR(20))
RETURNS DATETIME2 AS
BEGIN
    RETURN DATEADD(HOUR, CASE @Priority WHEN 'Critical' THEN 4 WHEN 'High' THEN 8
                                       WHEN 'Medium' THEN 24 ELSE 72 END, @CreatedAtUtc);
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_GetSlaBreachReport
    @FromUtc DATETIME2 = NULL, @ToUtc DATETIME2 = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT t.Reference, t.Title, t.Category, t.Priority, t.Status, t.Assignee,
           t.CreatedAtUtc, dbo.fn_SlaDueUtc(t.CreatedAtUtc, t.Priority) AS SlaDueUtc,
           t.ResolvedAtUtc,
           DATEDIFF(MINUTE, dbo.fn_SlaDueUtc(t.CreatedAtUtc, t.Priority),
                    COALESCE(t.ResolvedAtUtc, SYSUTCDATETIME())) AS MinutesOverdue
    FROM dbo.Tickets t
    WHERE COALESCE(t.ResolvedAtUtc, SYSUTCDATETIME()) > dbo.fn_SlaDueUtc(t.CreatedAtUtc, t.Priority)
      AND (@FromUtc IS NULL OR t.CreatedAtUtc >= @FromUtc)
      AND (@ToUtc   IS NULL OR t.CreatedAtUtc <  @ToUtc)
    ORDER BY MinutesOverdue DESC;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_GetAgentWorkload
AS
BEGIN
    SET NOCOUNT ON;
    SELECT Assignee,
           COUNT(*) AS OpenTickets,
           SUM(CASE WHEN Priority = 'Critical' THEN 1 ELSE 0 END) AS CriticalOpen,
           SUM(CASE WHEN SYSUTCDATETIME() > dbo.fn_SlaDueUtc(CreatedAtUtc, Priority)
                    THEN 1 ELSE 0 END) AS BreachedOpen
    FROM dbo.Tickets
    WHERE Status NOT IN ('Resolved','Closed')
    GROUP BY Assignee
    ORDER BY OpenTickets DESC;
END;
GO
CREATE OR ALTER PROCEDURE dbo.usp_GetTicketAuditHistory @Reference NVARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT a.Action, a.PerformedBy, a.CreatedAtUtc
    FROM dbo.AuditEntries a
    JOIN dbo.Tickets t ON t.Id = a.TicketId
    WHERE t.Reference = @Reference
    ORDER BY a.CreatedAtUtc;
END;
GO
