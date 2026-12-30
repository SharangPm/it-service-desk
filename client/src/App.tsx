import { useEffect, useMemo, useState } from "react";

type Ticket = { id:string; title:string; description:string; category:string; priority:string; status:string;
  assignee:string; requester:string; createdAt:string; updatedAt:string; resolvedAt:string|null;
  slaDueAt:string; sla:string; comments:{author:string;text:string;at:string}[];
  audit:{action:string;by:string;at:string}[] };
type Stats = { total:number; open:number; critical:number; breached:number; atRisk:number; resolved:number;
  slaCompliance:number; byStatus:Record<string,number>; byCategory:Record<string,number> };

const STATUSES = ["Open","In Progress","On Hold","Resolved","Closed"];
const PRIORITIES = ["Critical","High","Medium","Low"];
const CATEGORIES = ["Application","Database","Server","Network","Integration","Access","Hardware"];
const AGENTS = ["Unassigned","Sharang P M","Priya Nair","Rahul Menon"];
const ago = (iso:string) => { const m = Math.max(1, Math.round((Date.now()-+new Date(iso))/60000));
  return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m/60)}h ago` : `${Math.round(m/1440)}d ago`; };
const dueIn = (t:Ticket) => { if (["Resolved","Closed"].includes(t.status)) return t.sla === "met" ? "SLA met" : "SLA breached";
  const ms = +new Date(t.slaDueAt) - Date.now(); const h = Math.abs(Math.round(ms/3600e3));
  return ms >= 0 ? `due in ${h}h` : `overdue ${h}h`; };

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("sd-token") || "");
  const [user, setUser] = useState<any>(JSON.parse(localStorage.getItem("sd-user") || "null"));
  const [email, setEmail] = useState("admin@servicedesk.demo");
  const [password, setPassword] = useState("Demo123!");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [stats, setStats] = useState<Stats|null>(null);
  const [sel, setSel] = useState<Ticket|null>(null);
  const [q, setQ] = useState(""); const [fStatus, setFStatus] = useState("All");
  const [fPriority, setFPriority] = useState("All"); const [showNew, setShowNew] = useState(false);
  const [comment, setComment] = useState(""); const [err, setErr] = useState("");
  const [form, setForm] = useState({ title:"", description:"", category:"Application", priority:"Medium", assignee:"Unassigned", requester:"" });

  const api = async (path:string, opts:any = {}) => {
    const r = await fetch("/api" + path, { ...opts, headers: { "Content-Type":"application/json", Authorization:"Bearer " + token, ...(opts.headers||{}) } });
    const d = await r.json().catch(()=>({})); if (!r.ok) throw new Error(d.error || "Request failed"); return d;
  };
  const load = async () => { try { const [t,s] = await Promise.all([api("/tickets"), api("/stats")]);
    setTickets(t); setStats(s); if (sel) setSel(t.find((x:Ticket)=>x.id===sel.id) || null); } catch(e:any){ setErr(e.message); } };
  useEffect(()=>{ if (token) load(); }, [token]);

  const login = async (e:any) => { e.preventDefault(); setErr("");
    try { const r = await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      localStorage.setItem("sd-token", d.token); localStorage.setItem("sd-user", JSON.stringify(d.user));
      setToken(d.token); setUser(d.user); } catch(e:any){ setErr(e.message); } };
  const logout = () => { localStorage.removeItem("sd-token"); localStorage.removeItem("sd-user"); setToken(""); setUser(null); };
  const patch = async (id:string, body:any) => { const t = await api(`/tickets/${id}`,{method:"PATCH",body:JSON.stringify({...body,by:user?.name})});
    setSel(t); load(); };
  const create = async (e:any) => { e.preventDefault(); const t = await api("/tickets",{method:"POST",body:JSON.stringify(form)});
    setShowNew(false); setForm({title:"",description:"",category:"Application",priority:"Medium",assignee:"Unassigned",requester:""});
    await load(); setSel(t); };
  const addComment = async () => { if (!sel || !comment.trim()) return;
    const t = await api(`/tickets/${sel.id}/comments`,{method:"POST",body:JSON.stringify({author:user?.name,text:comment})});
    setComment(""); setSel(t); };

  const rows = useMemo(()=>tickets.filter(t =>
    (fStatus==="All"||t.status===fStatus) && (fPriority==="All"||t.priority===fPriority) &&
    (t.id+t.title+t.assignee+t.category).toLowerCase().includes(q.toLowerCase())), [tickets,q,fStatus,fPriority]);

  if (!token) return (
    <div className="login-wrap"><div className="aurora"/>
      <form className="login card" onSubmit={login}>
        <div className="logo">⬢</div><h1>ServiceDesk</h1>
        <p>IT incident tracking with SLA targets, role-based access and a full audit trail.</p>
        <label>Email<input value={email} onChange={e=>setEmail(e.target.value)}/></label>
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
        {err && <div className="err">{err}</div>}
        <button className="primary big">Sign in to live demo</button>
        <small>Demo account pre-filled · ASP.NET Core + SQL Server in <code>backend/</code></small>
      </form>
    </div>);

  return (
    <div className="shell"><div className="aurora"/>
      <aside>
        <div className="brand"><span className="logo sm">⬢</span><div><b>ServiceDesk</b><small>Incident Tracking</small></div></div>
        <nav><a className="active">▦ Dashboard</a><a>🎫 Incidents</a><a>⏱ SLA Reports</a><a>🗄 SQL Reports</a><a>⚙ Settings</a></nav>
        <div className="side-card"><b>SLA targets</b>
          {PRIORITIES.map(p=><div key={p} className="sla-row"><span className={"dot "+p}/>{p}<span>{{Critical:"4h",High:"8h",Medium:"24h",Low:"72h"}[p]}</span></div>)}
        </div>
        <div className="userbox"><div className="avatar">{(user?.name||"S")[0]}</div>
          <div><b>{user?.name}</b><small>{user?.role}</small></div><button onClick={logout}>↪</button></div>
      </aside>

      <main>
        <header><div><h1>Incident Dashboard</h1><p>Application, database & server incidents — tracked against response and resolution targets.</p></div>
          <button className="primary" onClick={()=>setShowNew(true)}>+ New Incident</button></header>
        {err && <div className="err">{err}</div>}

        <section className="stats">
          {[["Open incidents",stats?.open,"🎫","cyan"],["Critical",stats?.critical,"🔥","red"],
            ["SLA breached",stats?.breached,"⏰","amber"],["At risk (<2h)",stats?.atRisk,"⚠️","violet"],
            ["Resolved",stats?.resolved,"✅","green"],["SLA compliance",(stats?.slaCompliance??"—")+"%","🎯","cyan"]]
            .map(([label,val,icon,tone]:any)=><div key={label} className={"stat card "+tone}><span>{icon}</span><b>{val??"—"}</b><small>{label}</small></div>)}
        </section>

        <section className="grid">
          <div className="card panel">
            <div className="toolbar">
              <input placeholder="🔍 Search INC, title, assignee…" value={q} onChange={e=>setQ(e.target.value)}/>
              <select value={fStatus} onChange={e=>setFStatus(e.target.value)}><option>All</option>{STATUSES.map(s=><option key={s}>{s}</option>)}</select>
              <select value={fPriority} onChange={e=>setFPriority(e.target.value)}><option>All</option>{PRIORITIES.map(s=><option key={s}>{s}</option>)}</select>
            </div>
            <div className="tickets">
              {rows.map(t=><button key={t.id} className={"ticket "+(sel?.id===t.id?"sel":"")} onClick={()=>setSel(t)}>
                <div className="t-top"><span className="inc">{t.id}</span><span className={"pill "+t.priority}>{t.priority}</span>
                  <span className={"pill sla-"+t.sla}>{dueIn(t)}</span><span className="ago">{ago(t.createdAt)}</span></div>
                <b>{t.title}</b>
                <small>{t.category} · {t.status} · {t.assignee} · from {t.requester}</small>
              </button>)}
              {!rows.length && <p className="muted">No incidents match these filters.</p>}
            </div>
          </div>

          <div className="card panel detail">
            {sel ? <>
              <span className="inc">{sel.id}</span><h2>{sel.title}</h2><p className="muted">{sel.description}</p>
              <div className="meta"><span>Category<b>{sel.category}</b></span><span>Requester<b>{sel.requester}</b></span>
                <span>Created<b>{ago(sel.createdAt)}</b></span><span>SLA<b className={"sla-text-"+sel.sla}>{dueIn(sel)}</b></span></div>
              <label>Status<select value={sel.status} onChange={e=>patch(sel.id,{status:e.target.value})}>{STATUSES.map(s=><option key={s}>{s}</option>)}</select></label>
              <label>Priority<select value={sel.priority} onChange={e=>patch(sel.id,{priority:e.target.value})}>{PRIORITIES.map(s=><option key={s}>{s}</option>)}</select></label>
              <label>Assignee<select value={sel.assignee} onChange={e=>patch(sel.id,{assignee:e.target.value})}>{AGENTS.map(s=><option key={s}>{s}</option>)}</select></label>
              <h3>Work notes</h3>
              {sel.comments.map((c,i)=><div key={i} className="comment"><b>{c.author}</b><small>{ago(c.at)}</small><p>{c.text}</p></div>)}
              <div className="comment-row"><input placeholder="Add a work note…" value={comment} onChange={e=>setComment(e.target.value)}
                onKeyDown={e=>e.key==="Enter"&&addComment()}/><button className="primary" onClick={addComment}>Add</button></div>
              <h3>Audit trail</h3>
              {[...sel.audit].reverse().map((a,i)=><div key={i} className="audit"><span>•</span>{a.action}<small>{a.by} · {ago(a.at)}</small></div>)}
            </> : <div className="empty"><span>🎫</span><h2>Select an incident</h2><p>Details, SLA clock, work notes and audit history appear here.</p></div>}
          </div>
        </section>

        <section className="card panel bars"><h3>Incidents by category</h3>
          {Object.entries(stats?.byCategory||{}).map(([k,v]:any)=><div key={k} className="bar-row"><span>{k}</span>
            <div className="bar"><i style={{width:(v/Math.max(1,stats!.total)*100)+"%"}}/></div><b>{v}</b></div>)}
        </section>
        <footer>Live demo uses a seeded serverless mirror of the API · Production: ASP.NET Core Web API + SQL Server on Windows Server / IIS · Built by Sharang P M</footer>
      </main>

      {showNew && <div className="modal-bg" onClick={()=>setShowNew(false)}>
        <form className="modal card" onClick={e=>e.stopPropagation()} onSubmit={create}>
          <h2>Log new incident</h2>
          <label>Title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. IIS site returning 503"/></label>
          <label>Description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
          <div className="two">
            <label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{CATEGORIES.map(s=><option key={s}>{s}</option>)}</select></label>
            <label>Priority<select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}>{PRIORITIES.map(s=><option key={s}>{s}</option>)}</select></label>
            <label>Assignee<select value={form.assignee} onChange={e=>setForm({...form,assignee:e.target.value})}>{AGENTS.map(s=><option key={s}>{s}</option>)}</select></label>
            <label>Requester<input value={form.requester} onChange={e=>setForm({...form,requester:e.target.value})} placeholder="Team / department"/></label>
          </div>
          <div className="modal-actions"><button type="button" onClick={()=>setShowNew(false)}>Cancel</button>
            <button className="primary">Create incident</button></div>
        </form></div>}
    </div>);
}
