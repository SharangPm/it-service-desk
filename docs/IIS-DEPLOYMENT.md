# Deployment — Windows Server + IIS

## Publish
```powershell
dotnet publish backend/ItServiceDesk.Api.csproj -c Release -o C:\inetpub\it-service-desk
```

## IIS site
1. Install the **ASP.NET Core Hosting Bundle** (.NET 8) on the server.
2. Create an Application Pool: **.NET CLR version = No Managed Code**, identity = a dedicated service account with read access to the publish folder.
3. Create the site pointing at `C:\inetpub\it-service-desk`; bind HTTPS with the site certificate.
4. `web.config` (included) wires the ASP.NET Core Module (`AspNetCoreModuleV2`, in-process hosting).

## Configuration (environment variables — never commit secrets)
```powershell
[Environment]::SetEnvironmentVariable("ConnectionStrings__Default",
  "Server=SQL01;Database=ItServiceDesk;Trusted_Connection=True;TrustServerCertificate=True","Machine")
[Environment]::SetEnvironmentVariable("Jwt__Key","<long-random-secret>","Machine")
```
Run `database/01-schema.sql` then `database/02-stored-procedures.sql` against SQL Server first.

## Troubleshooting
| Symptom | Check |
|---|---|
| 500.30 / app fails to start | Hosting Bundle installed? `stdoutLogEnabled=true` in web.config temporarily; check Event Viewer → Application |
| 502.5 process failure | App pool identity permissions on publish folder; `dotnet --list-runtimes` shows 8.x |
| Login always 401 | `Jwt__Key` set and identical across restarts; clock skew on server |
| SQL connection errors | Firewall 1433, service account has `db_datareader/db_datawriter`, `TrustServerCertificate` for self-signed certs |
| Slow dashboard | `IX_Tickets_Status_Priority` exists; run `usp_GetSlaBreachReport` to inspect breached queue |
