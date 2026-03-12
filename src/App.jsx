import { useState, useEffect } from "react";
import { supabase } from "./supabase";
async function getCroppedImg(imageSrc, croppedAreaPixels) {
  const image = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });
  const canvas = document.createElement("canvas");
  canvas.width = croppedAreaPixels.width;
  canvas.height = croppedAreaPixels.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, croppedAreaPixels.x, croppedAreaPixels.y, croppedAreaPixels.width, croppedAreaPixels.height, 0, 0, croppedAreaPixels.width, croppedAreaPixels.height);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg"));
}

const STATUS_CONFIG = {
  Interested:{ color:"#6366F1", bg:"#EEF2FF", label:"Interested" },
  Applied:   { color:"#3B82F6", bg:"#EFF6FF", label:"Applied" },
  OA:        { color:"#F59E0B", bg:"#FFFBEB", label:"Online Assessment" },
  Interview: { color:"#8B5CF6", bg:"#F5F3FF", label:"Interview" },
  Offer:     { color:"#10B981", bg:"#ECFDF5", label:"Offer 🎉" },
  Withdrawn: { color:"#F97316", bg:"#FFF7ED", label:"Withdrawn" },
  Rejected:  { color:"#EF4444", bg:"#FEF2F2", label:"Rejected" },
};

const STATUSES = Object.keys(STATUS_CONFIG);

const SAMPLE_APPS = [
  { id:1, company:"Goldman Sachs", role:"Summer Analyst – IBD", location:"Singapore", industry:"Finance", type:"Summer", deadline:"2024-12-01", status:"Applied", notes:"Applied via campus portal. Waiting for response.", url:"#", appliedDate:"2024-11-10" },
  { id:2, company:"Google", role:"Software Engineer Intern", location:"Singapore", industry:"Tech", type:"Summer", deadline:"2024-11-15", status:"OA", notes:"OA received on 12 Nov. Due in 3 days.", url:"#", appliedDate:"2024-11-05" },
  { id:3, company:"McKinsey & Company", role:"Business Analyst Intern", location:"Singapore", industry:"Consulting", type:"Summer", deadline:"2024-12-10", status:"Interested", notes:"Need to prep case studies first.", url:"#", appliedDate:null },
  { id:4, company:"Citadel", role:"Quantitative Research Intern", location:"New York", industry:"Finance", type:"Summer", deadline:"2024-11-20", status:"Interview", notes:"1st round on Nov 18. Preparing LeetCode + brainteaser.", url:"#", appliedDate:"2024-11-01" },
  { id:5, company:"Bain & Company", role:"Associate Consultant Intern", location:"Singapore", industry:"Consulting", type:"Summer", deadline:"2024-12-05", status:"Applied", notes:"Submitted. Referral from alumni network.", url:"#", appliedDate:"2024-11-08" },
  { id:6, company:"Meta", role:"Product Management Intern", location:"Singapore", industry:"Tech", type:"Summer", deadline:"2024-11-30", status:"Rejected", notes:"No feedback provided.", url:"#", appliedDate:"2024-10-20" },
  { id:7, company:"Two Sigma", role:"Software Engineering Intern", location:"New York", industry:"Finance", type:"Summer", deadline:"2024-12-15", status:"Interested", notes:"Strong quant focus. Prepare probability + stats.", url:"#", appliedDate:null },
  { id:8, company:"Temasek", role:"Investment Analyst Intern", location:"Singapore", industry:"Finance", type:"Summer", deadline:"2024-11-25", status:"Offer", notes:"Accepted! Starting May 2025.", url:"#", appliedDate:"2024-10-15" },
];

const DISCOVER_JOBS = [
  { id:101, company:"Jane Street", role:"Trading Intern", location:"Singapore", industry:"Finance", type:"Summer", posted:"2 hours ago", deadline:"Dec 20" },
  { id:102, company:"Stripe", role:"Software Engineer Intern", location:"Singapore", industry:"Tech", type:"Summer", posted:"5 hours ago", deadline:"Dec 15" },
  { id:103, company:"Oliver Wyman", role:"Consultant Intern", location:"Singapore", industry:"Consulting", type:"Summer", posted:"1 day ago", deadline:"Dec 8" },
  { id:104, company:"Grab", role:"Data Science Intern", location:"Singapore", industry:"Tech", type:"Summer", posted:"2 days ago", deadline:"Dec 12" },
];

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const diff = Math.ceil((new Date(dateStr) - new Date()) / 86400000);
  return diff;
}

function DeadlineBadge({ date }) {
  const days = daysUntil(date);
  if (days === null) return <span style={{color:"#94A3B8", fontSize:13}}>No deadline</span>;
  if (days < 0) return <span style={{color:"#94A3B8", fontSize:13}}>Closed</span>;
  if (days <= 1) return <span style={{background:"#FEE2E2", color:"#DC2626", borderRadius:6, padding:"2px 8px", fontSize:12, fontWeight:700}}>🔥 {days === 0 ? "Today!" : "1 day"}</span>;
  if (days <= 3) return <span style={{background:"#FEF3C7", color:"#D97706", borderRadius:6, padding:"2px 8px", fontSize:12, fontWeight:700}}>⚠ {days}d left</span>;
  if (days <= 7) return <span style={{background:"#FFF7ED", color:"#EA580C", borderRadius:6, padding:"2px 8px", fontSize:12, fontWeight:600}}>{days}d left</span>;
  return <span style={{color:"#64748B", fontSize:13}}>{new Date(date).toLocaleDateString("en-SG", { day:"numeric", month:"short" })}</span>;
}

function StatusChip({ status, onClick, mini }) {
  const cfg = STATUS_CONFIG[status] || {};
  return (
    <span
      onClick={onClick}
      style={{
        background: cfg.bg, color: cfg.color,
        border: `1.5px solid ${cfg.color}22`,
        borderRadius: 20, padding: mini ? "1px 8px" : "3px 12px",
        fontSize: mini ? 11 : 12, fontWeight: 700,
        cursor: onClick ? "pointer" : "default",
        display:"inline-flex", alignItems:"center", gap:4,
        transition:"all 0.15s"
      }}
    >
      {cfg.label}
    </span>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(15,23,42,0.6)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(3px)"}}
         onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{background:"#fff",borderRadius:16,padding:32,width:540,maxHeight:"90vh",overflowY:"auto",boxShadow:"0 25px 80px rgba(0,0,0,0.25)"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
          <h2 style={{margin:0,fontSize:20,fontWeight:800,color:"#0F172A"}}>{title}</h2>
          <button onClick={onClose} style={{border:"none",background:"#F1F5F9",borderRadius:8,padding:"6px 10px",cursor:"pointer",fontSize:16,color:"#64748B"}}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ProfileEditModal({ profile, onSave, onClose, uploadAvatar }) {
  const [form, setForm] = useState({ ...profile });
  const [uploading, setUploading] = useState(false);
  const [rawImage, setRawImage] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.5);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [showCropper, setShowCropper] = useState(false);

  const Cropper = window.ReactEasyCrop?.default || window.Cropper;

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { setRawImage(reader.result); setShowCropper(true); };
    reader.readAsDataURL(file);
  };

  const handleCropSave = async () => {
    setUploading(true);
    try {
      const img = new Image();
      img.src = rawImage;
      await new Promise(r => img.onload = r);
      
      const canvas = document.createElement("canvas");
      canvas.width = 300;
      canvas.height = 300;
      const ctx = canvas.getContext("2d");
      
      // Draw a circle clip
      ctx.beginPath();
      ctx.arc(150, 150, 150, 0, Math.PI * 2);
      ctx.clip();
      
      const scaledW = img.width * zoom;
      const scaledH = img.height * zoom;
      const drawX = 150 - scaledW / 2 + crop.x;
      const drawY = 150 - scaledH / 2 + crop.y;
      
      ctx.drawImage(img, drawX, drawY, scaledW, scaledH);
      
      canvas.toBlob(async (blob) => {
        const url = await uploadAvatar(blob);
        setForm(f => ({ ...f, avatar_url: url }));
        setShowCropper(false);
        setUploading(false);
      }, "image/jpeg");
    } catch (err) {
      console.error(err);
      setUploading(false);
    }
  };

  return (
    <div>
      {showCropper ? (
        <div>
          <div style={{ position: "relative", width: "100%", height: 300, background: "#0F172A", borderRadius: 12, overflow: "hidden", marginBottom: 16 }}>
            <div style={{ position: "absolute", inset: 0 }}>
              {rawImage && (
                <div 
                style={{ position: "relative", width: "100%", height: "100%", cursor: "grab" }}
                onMouseDown={e => {
                  const startX = e.clientX - crop.x;
                  const startY = e.clientY - crop.y;
                  const onMove = e => setCrop({ x: e.clientX - startX, y: e.clientY - startY });
                  const onUp = () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
                  window.addEventListener("mousemove", onMove);
                  window.addEventListener("mouseup", onUp);
                }}
              >
                <img src={rawImage} style={{ position: "absolute", top: "50%", left: "50%", transform: `translate(calc(-50% + ${crop.x}px), calc(-50% + ${crop.y}px)) scale(${zoom})`, transformOrigin: "center", maxWidth: "100%", maxHeight: "100%", objectFit: "contain", pointerEvents: "none" }} />
              </div>
              )}
            </div>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
              <div style={{ width: 200, height: 200, borderRadius: "50%", border: "3px solid white", boxShadow: "0 0 0 9999px rgba(0,0,0,0.5)" }} />
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: "#64748B", display: "block", marginBottom: 8 }}>ZOOM</label>
            <input type="range" min={0.1} max={3} step={0.01} value={zoom} onChange={e => setZoom(Number(e.target.value))}
              style={{ width: "100%" }} />
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
            <button onClick={() => setShowCropper(false)}
              style={{ padding: "10px 20px", borderRadius: 8, border: "1.5px solid #E2E8F0", background: "white", fontSize: 14, fontWeight: 600, cursor: "pointer", color: "#64748B" }}>
              Cancel
            </button>
            <button onClick={() => { setCroppedAreaPixels({ x: 0, y: 0, width: 200, height: 200 }); handleCropSave(); }} disabled={uploading}
              style={{ padding: "10px 24px", borderRadius: 8, border: "none", background: "#1E3A5F", color: "white", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
              {uploading ? "Saving..." : "Crop & Save"}
            </button>
          </div>
        </div>
      ) : (
        <div>
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <div style={{ width: 80, height: 80, borderRadius: "50%", background: "#1E3A5F", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, color: "white", overflow: "hidden", margin: "0 auto 12px" }}>
              {form.avatar_url ? <img src={form.avatar_url} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : (form.full_name?.[0] || "?")}
            </div>
            <label style={{ cursor: "pointer", background: "#3B82F6", color: "white", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 700, display: "inline-block" }}>
              {uploading ? "Uploading..." : "📷 Change Photo"}
              <input type="file" accept="image/*" onChange={handleFileSelect} style={{ display: "none" }} />
            </label>
          </div>
          {[["Full Name", "full_name", "e.g. Jane Tan"], ["University", "university", "e.g. NUS"], ["Year", "year", "e.g. Year 2"]].map(([label, key, placeholder]) => (
            <div key={key} style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#64748B", marginBottom: 4, textTransform: "uppercase" }}>{label}</label>
              <input value={form[key] || ""} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} placeholder={placeholder}
                style={{ width: "100%", border: "1.5px solid #E2E8F0", borderRadius: 8, padding: "10px 12px", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
            </div>
          ))}
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
            <button onClick={onClose} style={{ padding: "10px 20px", borderRadius: 8, border: "1.5px solid #E2E8F0", background: "white", fontSize: 14, fontWeight: 600, cursor: "pointer", color: "#64748B" }}>Cancel</button>
            <button onClick={() => { onSave(form); onClose(); }}
              style={{ padding: "10px 24px", borderRadius: 8, border: "none", background: "#1E3A5F", color: "white", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
              Save Profile
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TodoPage({ todos, onAdd, onToggle, onDelete }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", notes: "", deadline: "", is_weekly: false });

  const handleAdd = async () => {
    if (!form.title.trim()) return;
    await onAdd({ title: form.title, notes: form.notes, deadline: form.deadline || null, is_done: false, is_weekly: form.is_weekly });
    setForm({ title: "", notes: "", deadline: "", is_weekly: false });
    setShowForm(false);
  };

  const done = todos.filter(t => t.is_done);
  const pending = todos.filter(t => !t.is_done);

  const sortByDeadline = arr => arr.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  const overdue = sortByDeadline(pending.filter(t => t.deadline && daysUntil(t.deadline) < 0));
  const today = sortByDeadline(pending.filter(t => t.deadline && daysUntil(t.deadline) === 0));
  const thisWeek = sortByDeadline(pending.filter(t => t.deadline && daysUntil(t.deadline) > 0 && daysUntil(t.deadline) <= 7));
  const noDeadline = pending.filter(t => !t.deadline);
  const later = sortByDeadline(pending.filter(t => t.deadline && daysUntil(t.deadline) > 7));

  const total = todos.length;
  const doneCount = done.length;
  const percent = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  const TaskItem = ({ task }) => (
    <div style={{display:"flex",alignItems:"flex-start",gap:12,padding:"16px 20px",background:"white",borderRadius:12,marginBottom:8,boxShadow:"0 1px 4px rgba(0,0,0,0.06)",opacity:task.is_done?0.6:1,width:"100%",boxSizing:"border-box"}}>
      <input type="checkbox" checked={task.is_done} onChange={e => onToggle(task.id, e.target.checked)}
        style={{width:18,height:18,marginTop:2,cursor:"pointer",accentColor:"#1E3A5F"}} />
      <div style={{flex:1}}>
        <div style={{fontSize:14,fontWeight:600,color:"#0F172A",textDecoration:task.is_done?"line-through":"none",display:"flex",alignItems:"center",gap:6}}>
  {task.title}
  {task.is_weekly && <span style={{fontSize:11,background:"#EEF2FF",color:"#6366F1",borderRadius:6,padding:"1px 7px",fontWeight:700}}>🔁 Weekly</span>}
        </div>
        {task.notes && <div style={{fontSize:12,color:"#94A3B8",marginTop:2}}>{task.notes}</div>}
        {task.deadline && <div style={{marginTop:4}}><DeadlineBadge date={task.deadline} /></div>}
      </div>
      <button onClick={() => onDelete(task.id)}
        style={{padding:"4px 8px",borderRadius:6,border:"1.5px solid #FEE2E2",background:"#FEF2F2",fontSize:12,cursor:"pointer",color:"#EF4444"}}>
        🗑
      </button>
    </div>
  );

  const Section = ({ title, tasks, color }) => tasks.length === 0 ? null : (
    <div style={{marginBottom:24}}>
      <div style={{fontSize:12,fontWeight:800,color:color||"#64748B",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:10}}>{title} ({tasks.length})</div>
      {tasks.map(t => <TaskItem key={t.id} task={t} />)}
    </div>
  );

  return (
    <div style={{width:"100%"}}>
      {/* Progress Bar */}
      <div style={{background:"white",borderRadius:14,padding:20,marginBottom:20,boxShadow:"0 1px 6px rgba(0,0,0,0.06)",width:"100%",boxSizing:"border-box"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <span style={{fontSize:14,fontWeight:700,color:"#0F172A"}}>{doneCount} of {total} tasks completed &nbsp; <span style={{color:"#1E3A5F"}}>{percent}%</span></span>
        </div>
        <div style={{background:"#F1F5F9",borderRadius:99,height:10,overflow:"hidden"}}>
          <div style={{width:`${percent}%`,background:"#1E3A5F",height:"100%",borderRadius:99,transition:"width 0.4s ease"}} />
        </div>
      </div>

      {/* Add Task Button */}
      {!showForm ? (
        <button onClick={() => setShowForm(true)}
          style={{width:"100%",padding:"14px",borderRadius:12,border:"2px dashed #CBD5E1",background:"white",fontSize:14,fontWeight:700,cursor:"pointer",color:"#64748B",marginBottom:20,transition:"all 0.15s"}}>
          + Add New Task
        </button>
      ) : (
        <div style={{background:"white",borderRadius:14,padding:20,marginBottom:20,boxShadow:"0 1px 6px rgba(0,0,0,0.06)",width:"100%",boxSizing:"border-box"}}>
          <div style={{marginBottom:12}}>
            <label style={{fontSize:12,fontWeight:700,color:"#64748B",textTransform:"uppercase",display:"block",marginBottom:4}}>Task Title *</label>
            <input value={form.title} onChange={e => setForm(f => ({...f,title:e.target.value}))} placeholder="e.g. Submit Goldman application"
              style={{width:"100%",border:"1.5px solid #E2E8F0",borderRadius:8,padding:"10px 12px",fontSize:14,outline:"none",boxSizing:"border-box"}} />
          </div>
          <div style={{marginBottom:12}}>
            <label style={{fontSize:12,fontWeight:700,color:"#64748B",textTransform:"uppercase",display:"block",marginBottom:4}}>Deadline (optional)</label>
            <input type="date" value={form.deadline} onChange={e => setForm(f => ({...f,deadline:e.target.value}))}
              style={{width:"100%",border:"1.5px solid #E2E8F0",borderRadius:8,padding:"10px 12px",fontSize:14,outline:"none",boxSizing:"border-box"}} />
          </div>
          <div style={{marginBottom:16}}>
            <label style={{fontSize:12,fontWeight:700,color:"#64748B",textTransform:"uppercase",display:"block",marginBottom:4}}>Notes (optional)</label>
            <textarea value={form.notes} onChange={e => setForm(f => ({...f,notes:e.target.value}))} rows={2} placeholder="Any extra details..."
    style={{width:"100%",border:"1.5px solid #E2E8F0",borderRadius:8,padding:"10px 12px",fontSize:14,outline:"none",resize:"vertical",boxSizing:"border-box"}} />
          </div>
          <div style={{marginBottom:16,display:"flex",alignItems:"center",gap:10,padding:"12px 14px",background:"#F8FAFC",borderRadius:10,border:"1.5px solid #E2E8F0",cursor:"pointer"}}
  onClick={() => setForm(f => ({...f, is_weekly: !f.is_weekly}))}>
            <div style={{width:20,height:20,borderRadius:6,border:`2px solid ${form.is_weekly ? "#1E3A5F" : "#CBD5E1"}`,background:form.is_weekly ? "#1E3A5F" : "white",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.15s",flexShrink:0}}>
    {form.is_weekly && <span style={{color:"white",fontSize:13,fontWeight:800}}>✓</span>}
            </div>
          <div>
            <div style={{fontSize:13,fontWeight:700,color:"#0F172A"}}>🔁 Repeats every week</div>
            <div style={{fontSize:11,color:"#94A3B8",marginTop:1}}>When ticked off, a new copy appears next week automatically</div>
              </div>
          </div>
          
          <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
            <button onClick={() => setShowForm(false)}
              style={{padding:"9px 18px",borderRadius:8,border:"1.5px solid #E2E8F0",background:"white",fontSize:13,fontWeight:600,cursor:"pointer",color:"#64748B"}}>
              Cancel
            </button>
            <button onClick={handleAdd}
              style={{padding:"9px 20px",borderRadius:8,border:"none",background:"#1E3A5F",color:"white",fontSize:13,fontWeight:700,cursor:"pointer"}}>
              Add Task
            </button>
          </div>
        </div>
      )}

      {/* Task Groups */}
      <Section title="⚠ Overdue" tasks={overdue} color="#EF4444" />
      <Section title="🔥 Due Today" tasks={today} color="#F59E0B" />
      <Section title="📅 Due This Week" tasks={thisWeek} color="#8B5CF6" />
      <Section title="📋 No Deadline" tasks={noDeadline} color="#64748B" />
      <Section title="🗓 Later" tasks={later} color="#3B82F6" />

      {/* Completed */}
      {done.length > 0 && (
        <div style={{marginTop:8}}>
          <div style={{fontSize:12,fontWeight:800,color:"#10B981",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:10}}>✅ Completed ({done.length})</div>
          {done.map(t => <TaskItem key={t.id} task={t} />)}
        </div>
      )}

      {total === 0 && (
        <div style={{textAlign:"center",padding:48,color:"#94A3B8"}}>
          <div style={{fontSize:32,marginBottom:8}}>✅</div>
          <div style={{fontSize:15,fontWeight:600}}>No tasks yet — add one above!</div>
        </div>
      )}
    </div>
  );
}
function AddAppForm({ onAdd, onClose }) {
  const [form, setForm] = useState({ company:"", role:"", location:"Singapore", industry:"Finance", type:"Summer", deadline:"", status:"Interested", notes:"", url:"" });
  const set = (k, v) => setForm(f => ({...f, [k]:v}));
  const input = (label, key, type="text", placeholder="") => (
    <div style={{marginBottom:16}}>
      <label style={{display:"block",fontSize:12,fontWeight:700,color:"#64748B",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.5px"}}>{label}</label>
      <input type={type} value={form[key]} placeholder={placeholder}
        onChange={e => set(key, e.target.value)}
        style={{width:"100%",border:"1.5px solid #E2E8F0",borderRadius:8,padding:"10px 12px",fontSize:14,color:"#0F172A",outline:"none",boxSizing:"border-box"}} />
    </div>
  );
  const select = (label, key, opts) => (
    <div style={{marginBottom:16}}>
      <label style={{display:"block",fontSize:12,fontWeight:700,color:"#64748B",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.5px"}}>{label}</label>
      <select value={form[key]} onChange={e => set(key, e.target.value)}
        style={{width:"100%",border:"1.5px solid #E2E8F0",borderRadius:8,padding:"10px 12px",fontSize:14,color:"#0F172A",outline:"none",background:"white"}}>
        {opts.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 16px"}}>
        <div style={{gridColumn:"1/-1"}}>{input("Company Name *", "company", "text", "e.g. Goldman Sachs")}</div>
        <div style={{gridColumn:"1/-1"}}>{input("Role Title *", "role", "text", "e.g. Summer Analyst – IBD")}</div>
        {input("Location", "location", "text", "e.g. Singapore")}
        {input("Deadline", "deadline", "date")}
        {select("Industry", "industry", ["Finance","Tech","Consulting","Banking","Other"])}
        {select("Internship Type", "type", ["Summer","Winter","Off-Cycle","Part-Time"])}
        {select("Initial Status", "status", STATUSES)}
        {input("Job URL", "url", "url", "https://...")}
      </div>
      <div style={{marginBottom:20}}>
        <label style={{display:"block",fontSize:12,fontWeight:700,color:"#64748B",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.5px"}}>Notes</label>
        <textarea value={form.notes} onChange={e => set("notes", e.target.value)} rows={3} placeholder="Referral contact, key requirements, next steps..."
          style={{width:"100%",border:"1.5px solid #E2E8F0",borderRadius:8,padding:"10px 12px",fontSize:14,color:"#0F172A",outline:"none",resize:"vertical",boxSizing:"border-box"}} />
      </div>
      <div style={{display:"flex",gap:12,justifyContent:"flex-end"}}>
        <button onClick={onClose} style={{padding:"10px 20px",borderRadius:8,border:"1.5px solid #E2E8F0",background:"white",fontSize:14,fontWeight:600,cursor:"pointer",color:"#64748B"}}>Cancel</button>
        <button onClick={() => { if (!form.company || !form.role) return; onAdd({...form, id: Date.now(), appliedDate: form.status !== "Interested" ? new Date().toISOString().split("T")[0] : null}); onClose(); }}
          style={{padding:"10px 24px",borderRadius:8,border:"none",background:"#1E3A5F",color:"white",fontSize:14,fontWeight:700,cursor:"pointer"}}>
          Add Application
        </button>
      </div>
    </div>
  );
}

function EmailParser({ app, onStatusUpdate, onClose }) {
  const [email, setEmail] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const sampleEmails = {
    OA: "Dear Candidate, Thank you for applying to Goldman Sachs. We are pleased to invite you to complete an Online Assessment as part of our selection process. Please complete this within 72 hours.",
    Interview: "Congratulations! We were impressed by your application and would like to invite you for a first-round interview with our team. Please select a time using the link below.",
    Rejected: "Thank you for your interest in opportunities at our firm. After careful consideration, we regret to inform you that we will not be moving forward with your application at this time.",
    Offer: "We are delighted to extend an offer of employment for the position of Summer Analyst. Please find attached the formal offer letter with all terms and conditions.",
  };

  const parseEmail = async () => {
    if (!email.trim()) return;
    setLoading(true);
    // Simulate AI parsing (in production, calls /api/email-parse)
    await new Promise(r => setTimeout(r, 1500));
    let detected = "Unknown";
    const lower = email.toLowerCase();
    if (lower.includes("online assessment") || lower.includes("oa") || lower.includes("complete")) detected = "OA";
    else if (lower.includes("interview") || lower.includes("impressed")) detected = "Interview";
    else if (lower.includes("regret") || lower.includes("unfortunately") || lower.includes("not moving")) detected = "Rejected";
    else if (lower.includes("offer") || lower.includes("delighted") || lower.includes("extend")) detected = "Offer";
    const confidence = detected !== "Unknown" ? 0.92 + Math.random() * 0.07 : 0.31;
    setResult({ status: detected, confidence, reason: detected !== "Unknown" ? `Email contains language consistent with a${detected === "OA" ? "n" : ""} ${STATUS_CONFIG[detected]?.label || detected} notification.` : "Could not determine status from email content." });
    setLoading(false);
  };

  return (
    <div>
      <p style={{margin:"0 0 16px",fontSize:14,color:"#475569"}}>Paste a received email below. The AI will detect the status update automatically.</p>
      <div style={{marginBottom:12}}>
        <p style={{fontSize:12,fontWeight:700,color:"#64748B",textTransform:"uppercase",letterSpacing:"0.5px",margin:"0 0 8px"}}>Try a sample email:</p>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {Object.entries(sampleEmails).map(([s, text]) => (
            <button key={s} onClick={() => setEmail(text)}
              style={{fontSize:11,padding:"4px 12px",borderRadius:20,border:`1.5px solid ${STATUS_CONFIG[s]?.color}44`,background:STATUS_CONFIG[s]?.bg,color:STATUS_CONFIG[s]?.color,fontWeight:700,cursor:"pointer"}}>
              {STATUS_CONFIG[s]?.label}
            </button>
          ))}
        </div>
      </div>
      <textarea value={email} onChange={e => setEmail(e.target.value)} rows={6} placeholder="Paste email content here..."
        style={{width:"100%",border:"1.5px solid #E2E8F0",borderRadius:8,padding:"12px",fontSize:13,color:"#0F172A",outline:"none",resize:"vertical",boxSizing:"border-box",marginBottom:12,fontFamily:"monospace"}} />
      <button onClick={parseEmail} disabled={loading || !email.trim()}
        style={{width:"100%",padding:"12px",borderRadius:8,border:"none",background:loading?"#94A3B8":"#1E3A5F",color:"white",fontSize:14,fontWeight:700,cursor:loading?"not-allowed":"pointer",marginBottom:16}}>
        {loading ? "🤖 AI Analyzing Email..." : "🤖 Parse Email with AI"}
      </button>
      {result && (
        <div style={{border:`2px solid ${result.status !== "Unknown" ? STATUS_CONFIG[result.status]?.color+"44" : "#E2E8F0"}`,borderRadius:12,padding:16,background:result.status !== "Unknown" ? STATUS_CONFIG[result.status]?.bg : "#F8FAFC"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
            <span style={{fontSize:12,fontWeight:700,color:"#64748B",textTransform:"uppercase"}}>Detected Status</span>
            <span style={{fontSize:12,fontWeight:700,color:"#64748B"}}>Confidence: {Math.round(result.confidence*100)}%</span>
          </div>
          {result.status !== "Unknown" ? (
            <>
              <StatusChip status={result.status} />
              <p style={{fontSize:13,color:"#475569",margin:"8px 0 12px"}}>{result.reason}</p>
              <button onClick={() => { onStatusUpdate(result.status); onClose(); }}
                style={{padding:"8px 20px",borderRadius:8,border:"none",background:STATUS_CONFIG[result.status]?.color,color:"white",fontSize:13,fontWeight:700,cursor:"pointer"}}>
                ✓ Update to {STATUS_CONFIG[result.status]?.label}
              </button>
            </>
          ) : (
            <p style={{fontSize:13,color:"#94A3B8",margin:0}}>{result.reason}</p>
          )}
        </div>
      )}
    </div>
  );
}

function AppDetail({ app, onUpdate, onClose }) {
  const [tab, setTab] = useState("details");
  const [editStatus, setEditStatus] = useState(app.status);
  const tabStyle = (t) => ({
    padding:"8px 16px", borderRadius:8, border:"none", cursor:"pointer", fontSize:13, fontWeight:600,
    background: tab === t ? "#1E3A5F" : "transparent", color: tab === t ? "white" : "#64748B"
  });
  return (
    <div>
      <div style={{display:"flex",gap:8,marginBottom:24}}>
        <button style={tabStyle("details")} onClick={() => setTab("details")}>Details</button>
        <button style={tabStyle("status")} onClick={() => setTab("status")}>Update Status</button>
        <button style={tabStyle("ai")} onClick={() => setTab("ai")}>AI Email Parser</button>
      </div>
      {tab === "details" && (
        <div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
            {[["Company", app.company],["Role", app.role],["Location", app.location],["Industry", app.industry],["Type", app.type],["Applied", app.appliedDate || "—"]].map(([k,v]) => (
              <div key={k} style={{background:"#F8FAFC",borderRadius:8,padding:12}}>
                <div style={{fontSize:11,fontWeight:700,color:"#94A3B8",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:4}}>{k}</div>
                <div style={{fontSize:14,fontWeight:600,color:"#0F172A"}}>{v}</div>
              </div>
            ))}
          </div>
          {app.notes && <div style={{background:"#F8FAFC",borderRadius:8,padding:12,marginBottom:16}}>
            <div style={{fontSize:11,fontWeight:700,color:"#94A3B8",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:4}}>Notes</div>
            <div style={{fontSize:14,color:"#0F172A",lineHeight:1.6}}>{app.notes}</div>
          </div>}
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <StatusChip status={app.status} />
            {app.deadline && <DeadlineBadge date={app.deadline} />}
          </div>
        </div>
      )}
      {tab === "status" && (
        <div>
          <p style={{fontSize:14,color:"#475569",marginTop:0}}>Current: <StatusChip status={app.status} /></p>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            {STATUSES.map(s => (
              <button key={s} onClick={() => setEditStatus(s)}
                style={{padding:"12px",borderRadius:10,border:`2px solid ${editStatus === s ? STATUS_CONFIG[s].color : "#E2E8F0"}`,background: editStatus === s ? STATUS_CONFIG[s].bg : "white",cursor:"pointer",textAlign:"left",transition:"all 0.15s"}}>
                <StatusChip status={s} mini />
              </button>
            ))}
          </div>
          <button onClick={() => { onUpdate(editStatus); onClose(); }}
            style={{marginTop:20,width:"100%",padding:"12px",borderRadius:8,border:"none",background:"#1E3A5F",color:"white",fontSize:14,fontWeight:700,cursor:"pointer"}}>
            Save Status
          </button>
        </div>
      )}
      {tab === "ai" && <EmailParser app={app} onStatusUpdate={(s) => onUpdate(s)} onClose={onClose} />}
    </div>
  );
}

const QUOTE_CATEGORIES = {
  "Mindset & Confidence": [
    { quote: "Train like you've never won. Compete like you've never lost.", person: "Unknown", person_title: "On Mindset" },
    { quote: "The most important decision is the one to believe in yourself, to choose to believe that things are only impossible until they're done.", person: "Unknown", person_title: "On Confidence" },
    { quote: "You don't need permission to believe in yourself. You earn it.", person: "Unknown", person_title: "On Self-Belief" },
    { quote: "Real self-trust comes from kept promises. To yourself.", person: "Unknown", person_title: "On Self-Trust" },
    { quote: "You can control what you think... and therefore, you can control who you are.", person: "Unknown", person_title: "On Mindset" },
  ],
  "Success & Failure": [
    { quote: "You will fail but if your mindset is set on success, big or small, you will remain unshaken and eventually succeed.", person: "Unknown", person_title: "On Success" },
    { quote: "People can call you delusional... The truth is you belong where you believe you are meant to be. Fight for that belief and choose to succeed.", person: "Unknown", person_title: "On Ambition" },
    { quote: "I'm not going to waste my time trying to placate people who are uneducated, and don't experience the gratitude and love I have on a daily basis.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
  ],
  "Warren Buffett": [
    { quote: "The best investment you can make, is an investment in yourself. The more you learn, the more you will earn.", person: "Warren Buffett", person_title: "CEO of Berkshire Hathaway" },
    { quote: "It takes 20 years to build a reputation and five minutes to ruin it.", person: "Warren Buffett", person_title: "CEO of Berkshire Hathaway" },
    { quote: "The most important thing to do if you find yourself in a hole is to stop digging.", person: "Warren Buffett", person_title: "CEO of Berkshire Hathaway" },
    { quote: "Price is what you pay. Value is what you get.", person: "Warren Buffett", person_title: "CEO of Berkshire Hathaway" },
    { quote: "Don't burn your opportunities for a temporary comfort.", person: "Warren Buffett", person_title: "CEO of Berkshire Hathaway" },
    { quote: "It's better to hang out with people better than you. Pick associates whose behavior is better than yours and you will drift in that direction.", person: "Warren Buffett", person_title: "CEO of Berkshire Hathaway" },
  ],
  "Redefining Winning": [
    { quote: "Winning and losing don't affect me anymore… Medaling doesn't fulfill me. I skate because I like to skate.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
    { quote: "I'm fine with any outcome, as long as I'm out there. And I am. There's nothing to lose.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
    { quote: "Every second you're there, you're gaining something. There is nothing to be lost.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
  ],
  "Embracing Mistakes": [
    { quote: "I guess messing up doesn't take away from that. It's still something, it's still a story. A bad story is still a story, and I think that's beautiful.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
    { quote: "I'm really confident in myself, and even if I mess up and fall, that's totally okay too.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
    { quote: "I love struggling. It makes me feel alive.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
  ],
  "Self-Love & Confidence": [
    { quote: "You are who you surround yourself with.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
    { quote: "I'm a young woman, and I'm growing up and trying to do it in a way I feel comfortable with.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
    { quote: "If you know who you are, it takes all the power away from that negativity.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
    { quote: "Be yourself cause everyone else is already taken.", person: "Oscar Wilde", person_title: "Writer & Poet" },
  ],
  "Resilience & Growth": [
    { quote: "If you have something you're really passionate about, don't let anyone tell you that you can't do it.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
    { quote: "People are put into your life for seasons, for different reasons, and to teach you lessons.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
    { quote: "All the people who knock me down, only inspire me to do better.", person: "Eileen Gu", person_title: "Olympic Gold Medalist & Model" },
  ],
};

export default function InternTrack() {
  const [apps, setApps] = useState([]);

useEffect(() => {
  async function fetchApps() {
    const { data, error } = await supabase
      .from("applications")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setApps(data.map(a => ({
      ...a,
      company: a.company_name,
      role: a.role_title,
      type: a.internship_type,
    })));
  }
  fetchApps();
}, []);

  const [view, setView] = useState("table");
  const [page, setPage] = useState("tracker");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterIndustry, setFilterIndustry] = useState("All");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [selected, setSelected] = useState(null);

  const [profile, setProfile] = useState({ full_name: "Your Name", university: "Your University", year: "Year 1", avatar_url: null });
const [showProfileEdit, setShowProfileEdit] = useState(false);

useEffect(() => {
  async function fetchProfile() {
    const { data } = await supabase.from("profiles").select("*").limit(1).single();
    if (data) setProfile(data);
  }
  fetchProfile();
}, []);

const saveProfile = async (updated) => {
  const existing = await supabase.from("profiles").select("id").limit(1).single();
  if (existing.data) {
    await supabase.from("profiles").update(updated).eq("id", existing.data.id);
  } else {
    await supabase.from("profiles").insert([updated]);
  }
  setProfile(updated);
};

const uploadAvatar = async (blob) => {
  const fileName = `avatar_${Date.now()}.jpg`;
  await supabase.storage.from("avatars").upload(fileName, blob, { contentType: "image/jpeg" });
  const { data } = supabase.storage.from("avatars").getPublicUrl(fileName);
  return data.publicUrl;
};

const [todos, setTodos] = useState([]);

useEffect(() => {
  async function fetchTodos() {
    const { data } = await supabase.from("todos").select("*").order("created_at", { ascending: true });
    if (data) setTodos(data);
  }
  fetchTodos();
}, []);

const addTodo = async (todo) => {
  const { data } = await supabase.from("todos").insert([todo]).select();
  if (data) setTodos(t => [...t, data[0]]);
};

const toggleTodo = async (id, is_done) => {
  await supabase.from("todos").update({ is_done }).eq("id", id);
  setTodos(t => t.map(x => x.id === id ? { ...x, is_done } : x));

  if (is_done) {
    const task = todos.find(t => t.id === id);
    if (task?.is_weekly && task.deadline) {
      const newDeadline = new Date(task.deadline);
      newDeadline.setDate(newDeadline.getDate() + 7);
      const newTask = {
        title: task.title,
        notes: task.notes,
        deadline: newDeadline.toISOString().split("T")[0],
        is_done: false,
        is_weekly: true,
      };
      const { data } = await supabase.from("todos").insert([newTask]).select();
      if (data) setTodos(t => [...t, data[0]]);
    }
  }
};

const deleteTodo = async (id) => {
  await supabase.from("todos").delete().eq("id", id);
  setTodos(t => t.filter(x => x.id !== id));
};

const [quotes, setQuotes] = useState([]);
const [todayQuote, setTodayQuote] = useState(null);
const [quoteLoading, setQuoteLoading] = useState(false);

useEffect(() => {
  async function fetchQuotes() {
    const { data } = await supabase
      .from("quote_history")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) {
      setQuotes(data);
      const today = new Date().toISOString().split("T")[0];
      const todaysQuote = data.find(q => q.date === today);
      if (todaysQuote) setTodayQuote(todaysQuote);
    }
  }
  fetchQuotes();
}, []);

const generateQuote = async (category) => {
  if (!category) return;
  setQuoteLoading(true);
  try {
    const pool = QUOTE_CATEGORIES[category];
    const random = pool[Math.floor(Math.random() * pool.length)];
    const today = new Date().toISOString().split("T")[0];
    const { data: saved } = await supabase
      .from("quote_history")
      .insert([{ ...random, date: today, is_favourite: false }])
      .select();
    if (saved) {
      setTodayQuote(saved[0]);
      setQuotes(q => [saved[0], ...q]);
    }
  } catch (err) {
    console.error(err);
  }
  setQuoteLoading(false);
};

const toggleFavourite = async (id, is_favourite) => {
  await supabase.from("quote_history").update({ is_favourite }).eq("id", id);
  setQuotes(q => q.map(x => x.id === id ? { ...x, is_favourite } : x));
  if (todayQuote?.id === id) setTodayQuote(q => ({ ...q, is_favourite }));
};

const [readIds, setReadIds] = useState([]);

const notifications = [
    ...apps
      .filter(a => a.deadline && daysUntil(a.deadline) !== null && daysUntil(a.deadline) >= 0 && daysUntil(a.deadline) <= 7 && a.status !== "Rejected")
      .map(a => ({
        id: `app-${a.id}`,
        type: "deadline",
        title: daysUntil(a.deadline) === 0
          ? `🔥 ${a.company} deadline is TODAY!`
          : daysUntil(a.deadline) === 1
          ? `⚠️ ${a.company} deadline is TOMORROW`
          : `⏰ ${a.company} — ${daysUntil(a.deadline)} days left`,
        time: `Deadline: ${new Date(a.deadline).toLocaleDateString("en-SG", { day:"numeric", month:"short" })}`,
        read: readIds.includes(`app-${a.id}`)
      })),
    ...todos
      .filter(t => t.deadline && daysUntil(t.deadline) !== null && daysUntil(t.deadline) >= 0 && daysUntil(t.deadline) <= 7 && !t.is_done)
      .map(t => ({
        id: `todo-${t.id}`,
        type: "todo",
        title: daysUntil(t.deadline) === 0
          ? `🔥 Task due TODAY: ${t.title}`
          : daysUntil(t.deadline) === 1
          ? `⚠️ Task due TOMORROW: ${t.title}`
          : `✅ Task in ${daysUntil(t.deadline)} days: ${t.title}`,
        time: `Due: ${new Date(t.deadline).toLocaleDateString("en-SG", { day:"numeric", month:"short" })}`,
        read: readIds.includes(`todo-${t.id}`)
      }))
  ].sort((a, b) => {
    const dA = parseInt(a.title.match(/\d+/)?.[0] || "0");
    const dB = parseInt(b.title.match(/\d+/)?.[0] || "0");
    return dA - dB;
  });

  const [showNotifications, setShowNotifications] = useState(false);

  const updateStatus = async (id, status) => {
    await supabase.from("applications").update({ status }).eq("id", id);
    setApps(a => a.map(app => app.id === id ? {...app, status} : app));
  };

const deleteApp = async (id) => {
    await supabase.from("applications").delete().eq("id", id);
    setApps(a => a.filter(app => app.id !== id));
  };

  const addApp = async (app) => {
    const { data, error } = await supabase
      .from("applications")
      .insert([{
        company_name: app.company,
        role_title: app.role,
        location: app.location,
        industry: app.industry,
        internship_type: app.type,
        deadline: app.deadline || null,
        status: app.status,
        notes: app.notes,
        url: app.url,
      }])
      .select();
      if (data) setApps(a => [{
        ...data[0],
        company: data[0].company_name,
        role: data[0].role_title,
        type: data[0].internship_type,
      }, ...a]); 
  };

  const unread = notifications.filter(n => !n.read).length;

  const filtered = apps.filter(a => {
    if (filterStatus !== "All" && a.status !== filterStatus) return false;
    if (filterIndustry !== "All" && a.industry !== filterIndustry) return false;
    if (search && !`${a.company || a.company_name} ${a.role || a.role_title}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }).sort((a, b) => {
    const dA = a.deadline ? new Date(a.deadline) : new Date("9999-12-31");
    const dB = b.deadline ? new Date(b.deadline) : new Date("9999-12-31");
    return dA - dB;
  });

  const stats = STATUSES.reduce((acc, s) => { acc[s] = apps.filter(a => a.status === s).length; return acc; }, {});
  const urgentApps = apps.filter(a => { const d = daysUntil(a.deadline); return d !== null && d <= 7 && d >= 0 && a.status !== "Rejected"; });
const urgentTodos = todos.filter(t => { const d = daysUntil(t.deadline); return d !== null && d <= 7 && d >= 0 && !t.is_done; });

  const navStyle = (p) => ({
    display:"flex", alignItems:"center", gap:10, padding:"10px 14px", borderRadius:10, cursor:"pointer",
    background: page === p ? "#1E3A5F" : "transparent",
    color: page === p ? "white" : "#94A3B8",
    fontSize:14, fontWeight: page === p ? 700 : 500,
    marginBottom:2, border:"none", width:"100%", textAlign:"left"
  });

  return (
    <div style={{display:"flex",height:"100vh",width:"100vw",fontFamily:"'Inter', system-ui, sans-serif",background:"#F1F5F9",overflow:"hidden"}}>
      {/* Sidebar */}
      <div style={{width:220,background:"#0F172A",display:"flex",flexDirection:"column",padding:"20px 12px",flexShrink:0}}>
        <div style={{marginBottom:32,padding:"0 4px"}}>
          <div style={{fontSize:20,fontWeight:900,color:"white",letterSpacing:"-0.5px"}}>InternTrack</div>
          <div style={{fontSize:11,color:"#475569",marginTop:2}}>Your Application CRM</div>
        </div>
        <nav style={{flex:1}}>
          {[["tracker","📋","My Applications"],["todos","✅","To-Do List"], ["calendar","✨","Daily Motivation"], ["settings","⚙️","Settings"]].map(([p,icon,label]) => (
            <button key={p} style={navStyle(p)} onClick={() => setPage(p)}>{icon} {label}</button>
          ))}
        </nav>
        <div style={{borderTop:"1px solid #1E293B",paddingTop:16,marginTop:16}}>
        <div onClick={() => setShowProfileEdit(true)} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 4px",cursor:"pointer",borderRadius:10,transition:"background 0.15s"}}
  onMouseEnter={e => e.currentTarget.style.background="#1E293B"}
  onMouseLeave={e => e.currentTarget.style.background="transparent"}>
  <div style={{width:32,height:32,borderRadius:"50%",background:"#1E3A5F",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,color:"#93C5FD",overflow:"hidden"}}>
    {profile.avatar_url ? <img src={profile.avatar_url} style={{width:"100%",height:"100%",objectFit:"cover"}} /> : (profile.full_name?.[0] || "?")}
  </div>
  <div>
    <div style={{fontSize:13,fontWeight:700,color:"white"}}>{profile.full_name || "Your Name"}</div>
    <div style={{fontSize:11,color:"#64748B"}}>{profile.university} · {profile.year}</div>
  </div>
</div>
        </div>
      </div>

      {/* Main */}
      <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
        {/* Header */}
        <div style={{background:"white",borderBottom:"1px solid #E2E8F0",padding:"12px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
          <h1 style={{margin:0,fontSize:18,fontWeight:800,color:"#0F172A"}}>
            {page === "tracker" && "My Applications"}
            {page === "todos" && "To-Do List"}
            {page === "calendar" && "Daily Motivation ✨"}
            {page === "settings" && "Settings"}
          </h1>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <div style={{position:"relative"}}>
              <button onClick={() => setShowNotifications(!showNotifications)}
                style={{width:38,height:38,borderRadius:10,border:"1.5px solid #E2E8F0",background:"white",cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center"}}>
                🔔
              </button>
              {unread > 0 && <span style={{position:"absolute",top:-4,right:-4,background:"#EF4444",color:"white",borderRadius:"50%",width:16,height:16,fontSize:10,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center"}}>{unread}</span>}
              {showNotifications && (
                <div style={{position:"absolute",right:0,top:46,background:"white",borderRadius:12,boxShadow:"0 10px 40px rgba(0,0,0,0.15)",width:320,zIndex:100,overflow:"hidden",border:"1px solid #E2E8F0"}}>
                  <div style={{padding:"12px 16px",borderBottom:"1px solid #F1F5F9",display:"flex",justifyContent:"space-between"}}>
                    <span style={{fontWeight:700,fontSize:14}}>Notifications</span>
                    <button onClick={() => setReadIds(notifications.map(n => n.id))} style={{border:"none",background:"none",color:"#3B82F6",fontSize:12,cursor:"pointer",fontWeight:600}}>Mark all read</button>
                  </div>
                  {notifications.map(n => (
                    <div key={n.id} onClick={() => setReadIds(ids => [...ids, n.id])}
                      style={{padding:"12px 16px",borderBottom:"1px solid #F8FAFC",cursor:"pointer",background:n.read?"white":"#EFF6FF",display:"flex",gap:10,alignItems:"flex-start"}}>
                      <span style={{fontSize:18}}>{n.type === "deadline" ? "⏰" : ""}</span>
                      <div>
                        <div style={{fontSize:13,fontWeight:n.read?500:700,color:"#0F172A"}}>{n.title}</div>
                        <div style={{fontSize:11,color:"#94A3B8",marginTop:2}}>{n.time}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div style={{flex:1,overflow:"auto",padding:24,width:"100%",boxSizing:"border-box"}}>

          {/* ─── TRACKER PAGE ─────────────────────────────── */}
          {page === "tracker" && (
            <>
              {/* Stats */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:12,marginBottom:20}}>
                {STATUSES.map(s => (
                  <div key={s} onClick={() => setFilterStatus(filterStatus === s ? "All" : s)}
                    style={{background:"white",borderRadius:12,padding:"14px 16px",cursor:"pointer",border:`2px solid ${filterStatus === s ? STATUS_CONFIG[s].color : "transparent"}`,transition:"all 0.15s",boxShadow:"0 1px 4px rgba(0,0,0,0.06)"}}>
                    <div style={{fontSize:22,fontWeight:900,color:STATUS_CONFIG[s].color}}>{stats[s]}</div>
                    <div style={{fontSize:11,color:"#64748B",fontWeight:600,marginTop:2}}>{s}</div>
                  </div>
                ))}
              </div>

              {/* Urgent Alerts */}
              {(urgentApps.length > 0 || urgentTodos.length > 0) && (
                <div style={{background:"#FFF7ED",border:"1.5px solid #FED7AA",borderRadius:12,padding:"12px 16px",marginBottom:16,display:"flex",gap:12,alignItems:"center",flexWrap:"wrap"}}>
                  <span style={{fontSize:16}}>⚠️</span>
                  <span style={{fontWeight:700,fontSize:13,color:"#9A3412"}}>Urgent Deadlines:</span>
                  {urgentTodos.map(t => (
  <span key={t.id} style={{background:"#FEF3C7",border:"1px solid #FCD34D",borderRadius:8,padding:"4px 10px",fontSize:12,fontWeight:700,color:"#92400E"}}>
    ✅ {t.title} — <DeadlineBadge date={t.deadline} />
  </span>
))}
                  {urgentApps.map(a => (
                    <span key={a.id} onClick={() => setSelected(a)} style={{background:"#FEF3C7",border:"1px solid #FCD34D",borderRadius:8,padding:"4px 10px",fontSize:12,fontWeight:700,color:"#92400E",cursor:"pointer"}}>
                      {a.company} — <DeadlineBadge date={a.deadline} />
                    </span>
                  ))}
                </div>
              )}

              {/* Toolbar */}
              <div style={{display:"flex",gap:12,marginBottom:16,alignItems:"center",flexWrap:"wrap"}}>
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍  Search company or role..."
                  style={{flex:1,minWidth:200,border:"1.5px solid #E2E8F0",borderRadius:10,padding:"9px 14px",fontSize:14,outline:"none",color:"#0F172A"}} />
                <select value={filterIndustry} onChange={e => setFilterIndustry(e.target.value)}
                  style={{border:"1.5px solid #E2E8F0",borderRadius:10,padding:"9px 14px",fontSize:14,color:"#0F172A",outline:"none",background:"white"}}>
                  {["All","Finance","Tech","Consulting","Banking","Other"].map(i => <option key={i}>{i}</option>)}
                </select>
                <div style={{display:"flex",border:"1.5px solid #E2E8F0",borderRadius:10,overflow:"hidden"}}>
                  {[["table","☰"],["kanban","⊞"]].map(([v,icon]) => (
                    <button key={v} onClick={() => setView(v)}
                      style={{padding:"9px 16px",border:"none",cursor:"pointer",background:view===v?"#1E3A5F":"white",color:view===v?"white":"#64748B",fontSize:14,fontWeight:700}}>
                      {icon}
                    </button>
                  ))}
                </div>
                <button onClick={() => setShowAdd(true)}
                  style={{padding:"9px 20px",borderRadius:10,border:"none",background:"#1E3A5F",color:"white",fontSize:14,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",gap:6}}>
                  + Add Application
                </button>
              </div>

              {/* Table View */}
              {view === "table" && (
                <div style={{background:"white",borderRadius:14,boxShadow:"0 1px 6px rgba(0,0,0,0.06)",overflow:"hidden"}}>
                  <table style={{width:"100%",borderCollapse:"collapse"}}>
                    <thead>
                      <tr style={{background:"#F8FAFC",borderBottom:"2px solid #E2E8F0"}}>
                        {["Company","Role","Location","Deadline","Status","Notes",""].map(h => (
                          <th key={h} style={{padding:"12px 16px",textAlign:"left",fontSize:11,fontWeight:700,color:"#64748B",textTransform:"uppercase",letterSpacing:"0.5px"}}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((a,i) => (
                        <tr key={a.id} style={{borderBottom:"1px solid #F1F5F9",transition:"background 0.1s"}}
                          onMouseEnter={e => e.currentTarget.style.background="#F8FAFC"}
                          onMouseLeave={e => e.currentTarget.style.background="white"}>
                          <td style={{padding:"14px 16px"}}>
                            <div style={{fontWeight:700,fontSize:14,color:"#0F172A"}}>{a.company}</div>
                          </td>
                          <td style={{padding:"14px 16px",fontSize:13,color:"#475569",maxWidth:180}}>
                            <div style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.role}</div>
                          </td>
                          <td style={{padding:"14px 16px",fontSize:13,color:"#64748B"}}>{a.location}</td>
                          <td style={{padding:"14px 16px"}}><DeadlineBadge date={a.deadline} /></td>
                          <td style={{padding:"14px 16px"}}>
                            <StatusChip status={a.status} />
                          </td>
                          <td style={{padding:"14px 16px",fontSize:12,color:"#94A3B8",maxWidth:160}}>
                            <div style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.notes}</div>
                          </td>
                          <td style={{padding:"14px 16px"}}>
                          <div style={{display:"flex",gap:6}}>
  <button onClick={() => setSelected(a)}
    style={{padding:"6px 14px",borderRadius:8,border:"1.5px solid #E2E8F0",background:"white",fontSize:12,fontWeight:600,cursor:"pointer",color:"#64748B"}}>
    Open →
  </button>
  <button onClick={() => deleteApp(a.id)}
    style={{padding:"6px 10px",borderRadius:8,border:"1.5px solid #FEE2E2",background:"#FEF2F2",fontSize:12,fontWeight:600,cursor:"pointer",color:"#EF4444"}}>
    🗑
  </button>
</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filtered.length === 0 && (
                    <div style={{padding:48,textAlign:"center",color:"#94A3B8"}}>
                      <div style={{fontSize:32,marginBottom:8}}>📭</div>
                      <div style={{fontSize:15,fontWeight:600}}>No applications match your filter</div>
                    </div>
                  )}
                </div>
              )}

              {/* Kanban View */}
              {view === "kanban" && (
                <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:12,minWidth:900}}>
                  {STATUSES.map(s => {
                    const colApps = filtered.filter(a => a.status === s);
                    return (
                      <div key={s} style={{background:"white",borderRadius:14,padding:12,boxShadow:"0 1px 6px rgba(0,0,0,0.06)",minHeight:200}}>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,paddingBottom:10,borderBottom:`2px solid ${STATUS_CONFIG[s].color}33`}}>
                          <span style={{fontSize:12,fontWeight:800,color:STATUS_CONFIG[s].color}}>{s.toUpperCase()}</span>
                          <span style={{background:STATUS_CONFIG[s].bg,color:STATUS_CONFIG[s].color,borderRadius:"50%",width:20,height:20,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800}}>{colApps.length}</span>
                        </div>
                        <div style={{display:"flex",flexDirection:"column",gap:8}}>
                          {colApps.map(a => (
                            <div key={a.id} onClick={() => setSelected(a)}
                              style={{background:"#F8FAFC",borderRadius:10,padding:10,cursor:"pointer",border:"1.5px solid transparent",transition:"all 0.15s"}}
                              onMouseEnter={e => { e.currentTarget.style.border=`1.5px solid ${STATUS_CONFIG[s].color}55`; e.currentTarget.style.background="white"; }}
                              onMouseLeave={e => { e.currentTarget.style.border="1.5px solid transparent"; e.currentTarget.style.background="#F8FAFC"; }}>
                              <div style={{fontWeight:700,fontSize:12,color:"#0F172A",marginBottom:4}}>{a.company}</div>
                              <div style={{fontSize:11,color:"#64748B",marginBottom:6,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.role}</div>
                              <DeadlineBadge date={a.deadline} />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ─── TODOS PAGE ────────────────────────────── */}
{page === "todos" && (
  <div style={{width:"100%",maxWidth:"100%",boxSizing:"border-box"}}>
    <TodoPage todos={todos} onAdd={addTodo} onToggle={toggleTodo} onDelete={deleteTodo} />
  </div>
)}

          {/* ─── MOTIVATION PAGE ────────────────────────────── */}
          {page === "calendar" && (
            <div style={{width:"100%",maxWidth:"100%",boxSizing:"border-box"}}>
              {/* Date + Header */}
              <div style={{marginBottom:24}}>
                <div style={{fontSize:13,color:"#94A3B8",fontWeight:600}}>
                  {new Date().toLocaleDateString("en-SG", { weekday:"long", year:"numeric", month:"long", day:"numeric" })}
                </div>
              </div>

              {/* Today's Quote Card */}
              <div style={{background:"linear-gradient(135deg, #0F172A 0%, #1E3A5F 100%)",borderRadius:20,padding:40,marginBottom:24,boxShadow:"0 8px 32px rgba(15,23,42,0.3)",position:"relative",overflow:"hidden"}}>
                <div style={{position:"absolute",top:-40,right:-40,width:200,height:200,borderRadius:"50%",background:"rgba(59,130,246,0.08)"}} />
                <div style={{position:"absolute",bottom:-60,left:-20,width:160,height:160,borderRadius:"50%",background:"rgba(99,102,241,0.06)"}} />
                {todayQuote ? (
                  <div style={{position:"relative",zIndex:1}}>
                    <div style={{fontSize:11,fontWeight:800,color:"#3B82F6",textTransform:"uppercase",letterSpacing:"2px",marginBottom:20}}>Today's Quote</div>
                    <div style={{fontSize:22,fontWeight:600,color:"white",lineHeight:1.7,marginBottom:28,fontStyle:"italic"}}>"{todayQuote.quote}"</div>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div>
                        <div style={{fontSize:15,fontWeight:800,color:"#93C5FD"}}>{todayQuote.person}</div>
                        <div style={{fontSize:12,color:"#64748B",marginTop:2}}>{todayQuote.person_title}</div>
                      </div>
                      <button onClick={() => toggleFavourite(todayQuote.id, !todayQuote.is_favourite)}
                        style={{background:"transparent",border:"none",fontSize:24,cursor:"pointer",transition:"transform 0.2s"}}
                        onMouseEnter={e => e.currentTarget.style.transform="scale(1.2)"}
                        onMouseLeave={e => e.currentTarget.style.transform="scale(1)"}>
                        {todayQuote.is_favourite ? "❤️" : "🤍"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{position:"relative",zIndex:1,textAlign:"center",padding:"20px 0"}}>
                    <div style={{fontSize:48,marginBottom:16}}>✨</div>
                    <div style={{fontSize:18,color:"#94A3B8",marginBottom:8}}>No quote yet for today</div>
                    <div style={{fontSize:13,color:"#475569"}}>Click the button below to get your daily dose of inspiration</div>
                  </div>
                )}
              </div>

              {/* Generate Button */}
              <button onClick={generateQuote} disabled={quoteLoading}
                style={{width:"100%",padding:"16px",borderRadius:14,border:"none",background:quoteLoading?"#94A3B8":"linear-gradient(135deg, #1E3A5F, #3B82F6)",color:"white",fontSize:15,fontWeight:800,cursor:quoteLoading?"not-allowed":"pointer",marginBottom:32,boxShadow:"0 4px 16px rgba(59,130,246,0.3)",transition:"all 0.2s",letterSpacing:"0.3px"}}
                onMouseEnter={e => { if (!quoteLoading) e.currentTarget.style.transform="translateY(-1px)"; }}
                onMouseLeave={e => e.currentTarget.style.transform="translateY(0)"}>
                {quoteLoading ? "✨ Generating your quote..." : "✨ Generate Today's Quote"}
              </button>

              {/* Favourites Section */}
              {quotes.filter(q => q.is_favourite).length > 0 && (
                <div style={{marginBottom:32}}>
                  <div style={{fontSize:13,fontWeight:800,color:"#EF4444",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:12}}>❤️ My Favourites ({quotes.filter(q => q.is_favourite).length})</div>
                  <div style={{display:"flex",flexDirection:"column",gap:12}}>
                    {quotes.filter(q => q.is_favourite).map(q => (
                      <div key={q.id} style={{background:"white",borderRadius:14,padding:20,boxShadow:"0 1px 6px rgba(0,0,0,0.06)",borderLeft:"4px solid #EF4444"}}>
                        <div style={{fontSize:15,color:"#0F172A",fontStyle:"italic",lineHeight:1.6,marginBottom:12}}>"{q.quote}"</div>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                          <div>
                            <div style={{fontSize:13,fontWeight:700,color:"#1E3A5F"}}>{q.person}</div>
                            <div style={{fontSize:11,color:"#94A3B8"}}>{q.person_title}</div>
                          </div>
                          <div style={{display:"flex",alignItems:"center",gap:12}}>
                            <div style={{fontSize:11,color:"#CBD5E1"}}>{new Date(q.date).toLocaleDateString("en-SG",{day:"numeric",month:"short",year:"numeric"})}</div>
                            <button onClick={() => toggleFavourite(q.id, false)} style={{background:"none",border:"none",fontSize:18,cursor:"pointer"}}>❤️</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quote History */}
              {quotes.filter(q => !q.is_favourite).length > 0 && (
                <div>
                  <div style={{fontSize:13,fontWeight:800,color:"#64748B",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:12}}>📖 Quote History ({quotes.filter(q => !q.is_favourite).length})</div>
                  <div style={{display:"flex",flexDirection:"column",gap:10}}>
                    {quotes.filter(q => !q.is_favourite).map(q => (
                      <div key={q.id} style={{background:"white",borderRadius:14,padding:18,boxShadow:"0 1px 4px rgba(0,0,0,0.06)"}}>
                        <div style={{fontSize:14,color:"#0F172A",fontStyle:"italic",lineHeight:1.6,marginBottom:10}}>"{q.quote}"</div>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                          <div>
                            <div style={{fontSize:12,fontWeight:700,color:"#1E3A5F"}}>{q.person}</div>
                            <div style={{fontSize:11,color:"#94A3B8"}}>{q.person_title}</div>
                          </div>
                          <div style={{display:"flex",alignItems:"center",gap:12}}>
                            <div style={{fontSize:11,color:"#CBD5E1"}}>{new Date(q.date).toLocaleDateString("en-SG",{day:"numeric",month:"short",year:"numeric"})}</div>
                            <button onClick={() => toggleFavourite(q.id, true)} style={{background:"none",border:"none",fontSize:18,cursor:"pointer"}}>🤍</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── SETTINGS PAGE ────────────────────────────── */}
          {page === "settings" && (
            <div style={{maxWidth:600}}>
              {[["Profile","Name: Alex Johnson\nUniversity: National University of Singapore\nYear: 3\nEmail: alex@u.nus.edu"],["Notification Preferences","Email reminders: ✅ On\nIn-app alerts: ✅ On\nNew job alerts: ✅ On\nWeekly summary email: ✅ On"],["Integrations","Google Calendar: ❌ Not connected\nGmail (email parser): ❌ Not connected\nLinkedIn: ❌ Not connected"]].map(([title, content]) => (
                <div key={title} style={{background:"white",borderRadius:14,padding:24,marginBottom:16,boxShadow:"0 1px 6px rgba(0,0,0,0.06)"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
                    <h3 style={{margin:0,fontSize:15,fontWeight:800,color:"#0F172A"}}>{title}</h3>
                    <button style={{padding:"6px 14px",borderRadius:8,border:"1.5px solid #E2E8F0",background:"white",fontSize:12,fontWeight:700,cursor:"pointer",color:"#64748B"}}>Edit</button>
                  </div>
                  {content.split("\n").map((line,i) => <p key={i} style={{margin:"4px 0",fontSize:13,color:"#475569"}}>{line}</p>)}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showProfileEdit && (
  <Modal title="Edit Profile" onClose={() => setShowProfileEdit(false)}>
    <ProfileEditModal
      profile={profile}
      onSave={saveProfile}
      onClose={() => setShowProfileEdit(false)}
      uploadAvatar={uploadAvatar}
    />
  </Modal>
)}
      {showAdd && (
        <Modal title="Add New Application" onClose={() => setShowAdd(false)}>
          <AddAppForm onAdd={addApp} onClose={() => setShowAdd(false)} />
        </Modal>
      )}
      {selected && (
        <Modal title={`${selected.company} — ${selected.role}`} onClose={() => setSelected(null)}>
          <AppDetail app={selected} onUpdate={(status) => updateStatus(selected.id, status)} onClose={() => setSelected(null)} />
        </Modal>
      )}
    </div>
  );
}
