-- IT Service Desk — SQL Server schema (T-SQL)
CREATE DATABASE ItServiceDesk;
GO
USE ItServiceDesk;
GO
CREATE TABLE dbo.Users (
    Id INT IDENTITY PRIMARY KEY,
    Name NVARCHAR(120) NOT NULL,
    Email NVARCHAR(200) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(500) NOT NULL,
    Role NVARCHAR(30) NOT NULL CHECK (Role IN ('Admin','Agent','Requester'))
);
CREATE TABLE dbo.Tickets (
    Id INT IDENTITY PRIMARY KEY,
    Reference NVARCHAR(20) NOT NULL UNIQUE,          -- INC-1011
    Title NVARCHAR(300) NOT NULL,
    Description NVARCHAR(MAX) NOT NULL DEFAULT '',
    Category NVARCHAR(50) NOT NULL,
    Priority NVARCHAR(20) NOT NULL CHECK (Priority IN ('Critical','High','Medium','Low')),
    Status NVARCHAR(20) NOT NULL CHECK (Status IN ('Open','InProgress','OnHold','Resolved','Closed')),
    Assignee NVARCHAR(120) NOT NULL DEFAULT 'Unassigned',
    Requester NVARCHAR(120) NOT NULL,
    CreatedAtUtc DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAtUtc DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    ResolvedAtUtc DATETIME2 NULL
);
CREATE TABLE dbo.TicketComments (
    Id INT IDENTITY PRIMARY KEY,
    TicketId INT NOT NULL REFERENCES dbo.Tickets(Id) ON DELETE CASCADE,
    Author NVARCHAR(120) NOT NULL,
    Text NVARCHAR(MAX) NOT NULL,
    CreatedAtUtc DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
CREATE TABLE dbo.AuditEntries (
    Id INT IDENTITY PRIMARY KEY,
    TicketId INT NOT NULL REFERENCES dbo.Tickets(Id) ON DELETE CASCADE,
    Action NVARCHAR(300) NOT NULL,
    PerformedBy NVARCHAR(120) NOT NULL,
    CreatedAtUtc DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
-- Dashboard queue + SLA reporting indexes
CREATE INDEX IX_Tickets_Status_Priority ON dbo.Tickets(Status, Priority) INCLUDE (Reference, Title, Assignee, CreatedAtUtc);
CREATE INDEX IX_Tickets_Assignee ON dbo.Tickets(Assignee, Status);
CREATE INDEX IX_Tickets_CreatedAt ON dbo.Tickets(CreatedAtUtc DESC);
GO
