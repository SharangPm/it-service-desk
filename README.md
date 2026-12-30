# IT Service Desk & Incident Tracking System

Log, assign, and track application, database, and server incidents against
response/resolution **SLA targets**, with JWT authentication, role-based
access, work notes, and a full audit trail.

**Live demo:** https://it-service-desk-ten.vercel.app
**Demo login:** `admin@servicedesk.demo` / `Demo123!` (pre-filled on the sign-in screen)

## Stack
- **Frontend:** React + TypeScript (Vite) — dashboard, SLA badges, filters, incident detail, audit history
- **Backend:** C# · ASP.NET Core 8 Web API · EF Core · JWT + role-based authorization (Admin / Agent / Requester) · Swagger
- **Database:** Microsoft SQL Server — schema, indexes, T-SQL stored procedures (`usp_GetSlaBreachReport`, `usp_GetAgentWorkload`, `usp_GetTicketAuditHistory`)
- **Tests:** xUnit for the .NET SLA rules, Node test runner for the demo API mirror
- **Hosting:** Windows Server + IIS in production (see `docs/IIS-DEPLOYMENT.md`)

## SLA policy
| Priority | Resolution target |
|---|---|
| Critical | 4 hours |
| High | 8 hours |
| Medium | 24 hours |
| Low | 72 hours |

Tickets show **on-track / at-risk (<2h left) / breached / met** states on the
dashboard; every status, priority, assignee, and category change is written
to the audit trail.

## About the live demo
The public demo runs the same React UI against a seeded serverless mirror of
the API (`api/`), applying identical SLA rules (`api/_lib.js` ↔
`backend/Services/SlaService.cs`), so it works with zero setup. Demo data is
ephemeral and resets between cold starts. The production system is the
ASP.NET Core API in `backend/` backed by SQL Server (`database/`).

## Run locally
```bash
# Frontend + demo API shape
npm install --prefix client
npm run dev            # http://localhost:5173 (proxies /api to the .NET API on :5080)
npm test               # SLA rule tests

# .NET API (requires .NET 8 SDK + SQL Server)
# 1) run database/01-schema.sql and database/02-stored-procedures.sql
# 2) set ConnectionStrings__Default and Jwt__Key environment variables
dotnet run --project backend
dotnet test backend.Tests
```

## API
| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/login` | JWT login |
| GET | `/api/tickets?status=&q=` | List / search incidents |
| POST | `/api/tickets` | Log a new incident |
| PATCH | `/api/tickets/{id}` | Status / priority / assignee (Admin, Agent) |
| POST | `/api/tickets/{id}/comments` | Add work note (Admin, Agent) |
| GET | `/api/stats` | Dashboard + SLA compliance |

Built by **Sharang P M** — [GitHub](https://github.com/SharangPm)
