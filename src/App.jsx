import { useState, useEffect, useRef, useCallback } from 'react'
import { supabase } from './lib/supabase'
import Auth from './components/Auth.jsx'

// ── constants ────────────────────────────────────────────────
const CATS = [
  { name: 'Deep work', color: '#c8f04a' },
  { name: 'Meetings',  color: '#4ac8f0' },
  { name: 'Admin',     color: '#f0c84a' },
  { name: 'Comms',     color: '#f04ac8' },
  { name: 'Other',     color: '#888' },
]
const TYPE_META = {
  work:     { label: '💼 Work',     color: null },
  break:    { label: '☕ Break',    color: '#c4a882' },
  personal: { label: '🏃 Personal', color: '#b07fd4' },
}
function getCat(name) { return CATS.find(c => c.name === name) || CATS[4] }
function taskColor(t) {
  if (t.type === 'break') return '#c4a882'
  if (t.type === 'personal') return '#b07fd4'
  return getCat(t.category).color
}
function fmtTimer(ms) {
  const s = Math.floor(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60)
  return `${h}:${String(m % 60).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`
}
function fmtHM(ms) {
  const m = Math.round(ms / 60000)
  if (m < 1) return '<1m'
  if (m < 60) return `${m}m`
  return `${Math.floor(m/60)}h${m%60 > 0 ? ` ${m%60}m` : ''}`
}
function todayStr() { return new Date().toDateString() }
function weekDays() {
  const today = new Date(), dow = today.getDay()
  return Array.from({length:7}, (_,i) => { const d = new Date(today); d.setDate(today.getDate()-dow+i); return d.toDateString() })
}

// ── styles ───────────────────────────────────────────────────
const S = {
  app: { minHeight:'100vh', background:'var(--bg)', display:'flex', flexDirection:'column' },
  header: { padding:'16px 20px 0', display:'flex', alignItems:'center', justifyContent:'space-between', borderBottom:'1px solid var(--border)', paddingBottom:'0' },
  logo: { fontFamily:'var(--font-mono)', fontSize:'20px', fontWeight:500, color:'var(--accent)', letterSpacing:'-0.5px' },
  signout: { background:'none', border:'none', color:'var(--text3)', fontSize:'12px', cursor:'pointer', fontFamily:'var(--font-mono)', padding:'4px 8px' },
  tabBar: { display:'flex', overflowX:'auto', borderBottom:'1px solid var(--border)', paddingLeft:'20px', flexShrink:0 },
  tab: (active) => ({
    padding:'10px 14px', fontSize:'12px', fontFamily:'var(--font-mono)', letterSpacing:'0.04em',
    color: active ? 'var(--accent)' : 'var(--text3)', background:'none', border:'none',
    borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
    cursor:'pointer', whiteSpace:'nowrap', display:'flex', alignItems:'center', gap:'5px', transition:'color 0.15s',
  }),
  badge: { background:'var(--red)', color:'#fff', borderRadius:'999px', fontSize:'10px', fontWeight:500, padding:'1px 5px' },
  body: { flex:1, overflow:'auto', padding:'20px' },
  section: { marginBottom:'1.5rem' },
  sectionLabel: { fontFamily:'var(--font-mono)', fontSize:'10px', letterSpacing:'0.1em', textTransform:'uppercase', color:'var(--text3)', marginBottom:'10px' },
  fieldLabel: { display:'block', fontFamily:'var(--font-mono)', fontSize:'10px', letterSpacing:'0.08em', textTransform:'uppercase', color:'var(--text2)', marginBottom:'5px' },
  input: { width:'100%', padding:'9px 12px', background:'var(--bg2)', border:'1px solid var(--border2)', borderRadius:'var(--radius)', color:'var(--text)', fontSize:'14px', outline:'none' },
  typeToggle: { display:'flex', border:'1px solid var(--border2)', borderRadius:'var(--radius)', overflow:'hidden' },
  typeOpt: (active, type) => ({
    flex:1, padding:'8px 4px', fontSize:'12px', textAlign:'center', cursor:'pointer', border:'none', transition:'all 0.15s',
    background: active ? (type==='break' ? '#3a2e20' : type==='personal' ? '#2d1f3d' : '#1e2e0a') : 'var(--bg2)',
    color: active ? (type==='break' ? '#c4a882' : type==='personal' ? '#b07fd4' : 'var(--accent)') : 'var(--text3)',
    borderRight: '1px solid var(--border2)',
  }),
  catPill: (active, color) => ({
    padding:'3px 10px', borderRadius:'999px', fontSize:'12px', cursor:'pointer', border:'none', transition:'all 0.15s',
    background: active ? color+'22' : 'transparent',
    color: active ? color : 'var(--text3)',
    outline: active ? `1px solid ${color}44` : '1px solid var(--border)',
  }),
  timerDisplay: { fontFamily:'var(--font-mono)', fontSize:'48px', fontWeight:300, color:'var(--accent)', textAlign:'center', letterSpacing:'2px', padding:'0.5rem 0', lineHeight:1 },
  timerLabel: { fontFamily:'var(--font-mono)', fontSize:'11px', color:'var(--text3)', textAlign:'center', marginBottom:'4px', letterSpacing:'0.05em' },
  bigBtn: (color) => ({ width:'100%', padding:'12px', borderRadius:'var(--radius)', fontSize:'14px', fontFamily:'var(--font-mono)', fontWeight:500, cursor:'pointer', border:'none', background:color, color: color==='var(--accent)' ? '#0f0f0f' : '#fff', marginBottom:'8px', letterSpacing:'0.03em', transition:'opacity 0.15s' }),
  ghostBtn: { width:'100%', padding:'10px', borderRadius:'var(--radius)', fontSize:'13px', fontFamily:'var(--font-mono)', cursor:'pointer', border:'1px solid var(--border2)', background:'transparent', color:'var(--text2)', marginBottom:'8px', letterSpacing:'0.03em' },
  taskCard: (isBreak) => ({ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'var(--radius-lg)', padding:'12px 14px', marginBottom:'8px', opacity: isBreak ? 0.75 : 1 }),
  sessionRow: { display:'flex', alignItems:'center', gap:'8px', padding:'4px 0', fontSize:'12px', borderTop:'1px solid var(--border)', marginTop:'5px', color:'var(--text2)', fontFamily:'var(--font-mono)' },
  resumeBtn: { padding:'2px 9px', borderRadius:'999px', fontSize:'11px', fontFamily:'var(--font-mono)', background:'transparent', border:'1px solid var(--border2)', color:'var(--text3)', cursor:'pointer' },
  metric: { background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'var(--radius)', padding:'12px', textAlign:'center' },
  metricVal: { fontFamily:'var(--font-mono)', fontSize:'22px', fontWeight:300, color:'var(--accent)' },
  metricLbl: { fontFamily:'var(--font-mono)', fontSize:'10px', color:'var(--text3)', marginTop:'4px', letterSpacing:'0.06em', textTransform:'uppercase' },
  divider: { fontFamily:'var(--font-mono)', fontSize:'10px', color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.08em', padding:'10px 0 6px', display:'flex', alignItems:'center', gap:'8px' },
  posRel: { position:'relative' },
  acDrop: { position:'absolute', top:'100%', left:0, right:0, background:'var(--bg3)', border:'1px solid var(--border2)', borderRadius:'var(--radius)', zIndex:50, maxHeight:'140px', overflowY:'auto', marginTop:'2px' },
  acItem: { padding:'8px 12px', fontSize:'13px', cursor:'pointer', color:'var(--text)', fontFamily:'var(--font-mono)' },
  overlay: { position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:100 },
  modal: { background:'var(--bg2)', border:'1px solid var(--border2)', borderRadius:'var(--radius-lg)', padding:'20px', width:'92%', maxWidth:'360px' },
  modalTitle: { fontFamily:'var(--font-mono)', fontSize:'13px', color:'var(--text2)', marginBottom:'12px', letterSpacing:'0.04em' },
  textarea: { width:'100%', padding:'9px 12px', background:'var(--bg)', border:'1px solid var(--border2)', borderRadius:'var(--radius)', color:'var(--text)', fontSize:'13px', resize:'none', minHeight:'70px', outline:'none', fontFamily:'var(--font-sans)' },
  labelChip: { padding:'2px 8px', borderRadius:'999px', fontSize:'11px', background:'var(--bg3)', border:'1px solid var(--border2)', color:'var(--text2)', display:'inline-flex', alignItems:'center', gap:'4px', fontFamily:'var(--font-mono)' },
  barTrack: { height:'5px', background:'var(--bg3)', borderRadius:'3px', overflow:'hidden', marginTop:'3px' },
  barFill: (pct, color) => ({ height:'100%', width:`${pct}%`, background: color || 'var(--accent)', borderRadius:'3px' }),
  smBtn: { padding:'6px 12px', borderRadius:'var(--radius)', fontSize:'12px', cursor:'pointer', border:'1px solid var(--border2)', background:'var(--bg2)', color:'var(--text2)', fontFamily:'var(--font-mono)', transition:'all 0.15s' },
  dbRow: { display:'flex', alignItems:'center', gap:'8px', padding:'8px 0', borderTop:'1px solid var(--border)', fontSize:'13px' },
  liveTag: { fontSize:'10px', background:'#0f2d1a', color:'var(--green)', padding:'2px 7px', borderRadius:'999px', fontFamily:'var(--font-mono)', letterSpacing:'0.04em' },
  resolvedTag: { fontSize:'10px', background:'var(--bg3)', color:'var(--text3)', padding:'2px 7px', borderRadius:'999px', fontFamily:'var(--font-mono)' },
  suggestChip: { padding:'3px 10px', borderRadius:'999px', fontSize:'11px', background:'var(--bg3)', border:'1px solid var(--border2)', color:'var(--text3)', cursor:'pointer', fontFamily:'var(--font-mono)', transition:'all 0.15s' },
  resolveBtn: { padding:'5px 12px', borderRadius:'999px', fontSize:'11px', fontFamily:'var(--font-mono)', background:'var(--green)', border:'none', color:'#0f0f0f', cursor:'pointer', fontWeight:500 },
  selectStyle: { width:'100%', padding:'7px 9px', borderRadius:'var(--radius)', border:'1px solid var(--border2)', background:'var(--bg)', color:'var(--text)', fontSize:'13px', fontFamily:'var(--font-mono)', outline:'none' },
  empty: { color:'var(--text3)', fontSize:'13px', textAlign:'center', padding:'2rem 0', fontFamily:'var(--font-mono)' },
}

// ── small UI pieces ──────────────────────────────────────────
function Metric({ val, lbl }) {
  return (
    <div style={S.metric}>
      <div style={S.metricVal}>{val}</div>
      <div style={S.metricLbl}>{lbl}</div>
    </div>
  )
}

function BarRow({ label, ms, maxMs, color }) {
  const pct = maxMs ? Math.round((ms/maxMs)*100) : 0
  return (
    <div style={{marginBottom:'10px'}}>
      <div style={{display:'flex',justifyContent:'space-between',fontSize:'13px',marginBottom:'3px'}}>
        <span>{label}</span>
        <span style={{color:'var(--text2)',fontFamily:'var(--font-mono)'}}>{fmtHM(ms)}</span>
      </div>
      <div style={S.barTrack}><div style={S.barFill(pct, color)} /></div>
    </div>
  )
}

// ── autocomplete input ───────────────────────────────────────
function AcInput({ id, value, onChange, placeholder, items, onEnter, style }) {
  const [open, setOpen] = useState(false)
  const ref = useRef()
  const filtered = value ? items.filter(i => i.label.toLowerCase().includes(value.toLowerCase())) : []

  useEffect(() => {
    function handler(e) { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div style={S.posRel} ref={ref}>
      <input
        id={id}
        style={{...S.input, ...style}}
        value={value}
        onChange={e => { onChange(e.target.value); setOpen(true) }}
        placeholder={placeholder}
        onKeyDown={e => { if (e.key==='Enter' && onEnter) onEnter(); if (e.key==='Escape') setOpen(false) }}
        autoComplete="off"
      />
      {open && filtered.length > 0 && (
        <div style={S.acDrop}>
          {filtered.slice(0,8).map((item,i) => (
            <div key={i} style={S.acItem}
              onMouseDown={() => { onChange(item.label); setOpen(false) }}>
              {item.label}{item.sub && <span style={{color:'var(--text3)',fontSize:'11px',marginLeft:'6px'}}>{item.sub}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── main App ─────────────────────────────────────────────────
export default function App() {
  const [session, setSession] = useState(undefined)
  const [tab, setTab]         = useState('track')

  // data
  const [tasks, setTasks]       = useState([])
  const [clients, setClients]   = useState([])
  const [projects, setProjects] = useState([])
  const [mappings, setMappings] = useState({})

  // timer state
  const [activeTask, setActiveTask]   = useState(null)
  const [isRunning, setIsRunning]     = useState(false)
  const [elapsed, setElapsed]         = useState(0)
  const [timerStart, setTimerStart]   = useState(null)
  const timerRef = useRef(null)

  // form state
  const [taskName, setTaskName]   = useState('')
  const [taskFor, setTaskFor]     = useState('')
  const [activeType, setActiveType] = useState('work')
  const [activeCat, setActiveCat]   = useState('Deep work')
  const [liveNote, setLiveNote]     = useState('')

  // modal
  const [noteModal, setNoteModal]       = useState(false)
  const [pendingSwitch, setPendingSwitch] = useState(false)

  // db tab
  const [newClient, setNewClient]   = useState('')
  const [newProject, setNewProject] = useState('')
  const [newProjClient, setNewProjClient] = useState('')

  // ── auth ──────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  // ── load data ─────────────────────────────────────────────
  useEffect(() => {
    if (!session) return
    loadAll()
  }, [session])

  async function loadAll() {
    const uid = session.user.id
    const [{ data: t }, { data: c }, { data: p }, { data: m }] = await Promise.all([
      supabase.from('tasks').select('*').eq('user_id', uid).order('created_at', { ascending: false }),
      supabase.from('clients').select('*').eq('user_id', uid).order('name'),
      supabase.from('projects').select('*').eq('user_id', uid).order('name'),
      supabase.from('mappings').select('*').eq('user_id', uid),
    ])
    setTasks(t || [])
    setClients(c || [])
    setProjects(p || [])
    const map = {}
    ;(m || []).forEach(x => { map[x.task_name_key] = { clientId: x.client_id, projectId: x.project_id } })
    setMappings(map)
  }

  // ── timer tick ────────────────────────────────────────────
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => setElapsed(Date.now() - timerStart), 500)
    } else {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [isRunning, timerStart])

  // ── helpers ───────────────────────────────────────────────
  function getClientName(id) { return clients.find(c=>c.id===id)?.name || null }
  function getProjectName(id) { return projects.find(p=>p.id===id)?.name || null }
  function unresolved() { return tasks.filter(t => !t.resolved && t.type==='work') }

  function acTaskItems() { return [...new Set(tasks.map(t=>t.name))].map(n=>({label:n})) }
  function acForItems() {
    const seen = new Set()
    return [
      ...clients.map(c=>({label:c.name,sub:'client'})),
      ...projects.map(p=>({label:p.name,sub:getClientName(p.client_id)||'project'})),
      ...[...new Set(tasks.map(t=>t.raw_for).filter(Boolean))].map(n=>({label:n})),
    ].filter(i => { if(seen.has(i.label)) return false; seen.add(i.label); return true })
  }

  function handleTaskNameChange(v) {
    setTaskName(v)
    // prefill for from mappings
    const m = mappings[v.toLowerCase()]
    if (m && !taskFor) {
      const parts = [m.clientId ? getClientName(m.clientId) : null, m.projectId ? getProjectName(m.projectId) : null].filter(Boolean)
      if (parts.length) setTaskFor(parts.join(' / '))
    }
  }

  function handleTypeChange(t) {
    setActiveType(t)
  }

  // ── start timer ───────────────────────────────────────────
  async function startTimer(resumeTask = null) {
    let task = resumeTask
    if (!task) {
      let name = taskName.trim()
      if (!name) {
        if (activeType === 'break') name = 'Break'
        else if (activeType === 'personal') name = 'Personal'
        else return
      }
      const rawFor = activeType === 'work' ? taskFor.trim() : ''
      // find existing task for today
      let existing = tasks.find(t => t.name===name && t.date===todayStr() && t.type===activeType)
      if (!existing) {
        const { data, error } = await supabase.from('tasks').insert({
          user_id: session.user.id,
          name,
          raw_for: rawFor,
          category: activeType==='work' ? activeCat : null,
          type: activeType,
          date: todayStr(),
          sessions: [],
          resolved: activeType !== 'work',
          client_id: null,
          project_id: null,
          labels: [],
        }).select().single()
        if (error) { console.error(error); return }
        existing = data
        setTasks(prev => [existing, ...prev])
      }
      task = existing
    }
    setActiveTask(task)
    setIsRunning(true)
    setElapsed(0)
    setTimerStart(Date.now())
    setLiveNote('')
    setTaskName('')
    setTaskFor('')
  }

  // ── stop timer ────────────────────────────────────────────
  function stopTimer(sw) {
    setPendingSwitch(sw)
    const note = liveNote.trim()
    if (!note && activeTask?.type === 'work') {
      setNoteModal(true)
    } else {
      finishStop(note)
    }
  }

  async function finishStop(note) {
    setNoteModal(false)
    const session_ = { start: timerStart, duration: elapsed, note: note||'' }
    const updatedSessions = [...(activeTask.sessions||[]), session_]
    const { data, error } = await supabase.from('tasks')
      .update({ sessions: updatedSessions })
      .eq('id', activeTask.id)
      .select().single()
    if (!error) setTasks(prev => prev.map(t => t.id===activeTask.id ? data : t))
    setIsRunning(false)
    setElapsed(0)
    setActiveTask(null)
    setLiveNote('')
    if (activeTask?.type !== 'work') setActiveType('work')
    if (pendingSwitch) { setPendingSwitch(false) }
  }

  function handleModalStop(useNote) {
    const note = useNote ? document.getElementById('modal-note-input')?.value || '' : ''
    finishStop(note)
  }

  async function resumeTask(task) {
    if (isRunning) return
    await startTimer(task)
  }

  // ── tidy up actions ───────────────────────────────────────
  async function setTaskClient(taskId, clientId) {
    const { data } = await supabase.from('tasks').update({ client_id: clientId||null }).eq('id', taskId).select().single()
    if (data) setTasks(prev => prev.map(t => t.id===taskId ? data : t))
  }
  async function setTaskProject(taskId, projectId) {
    const { data } = await supabase.from('tasks').update({ project_id: projectId||null }).eq('id', taskId).select().single()
    if (data) setTasks(prev => prev.map(t => t.id===taskId ? data : t))
  }
  async function addLabel(taskId, raw) {
    const task = tasks.find(t=>t.id===taskId)
    if (!task) return
    const newLabels = raw.split(/[,\s]+/).map(l=>l.replace(/^#/,'').trim()).filter(Boolean)
    const labels = [...new Set([...(task.labels||[]),...newLabels])]
    const { data } = await supabase.from('tasks').update({ labels }).eq('id', taskId).select().single()
    if (data) setTasks(prev => prev.map(t => t.id===taskId ? data : t))
  }
  async function removeLabel(taskId, label) {
    const task = tasks.find(t=>t.id===taskId)
    if (!task) return
    const labels = (task.labels||[]).filter(l=>l!==label)
    const { data } = await supabase.from('tasks').update({ labels }).eq('id', taskId).select().single()
    if (data) setTasks(prev => prev.map(t => t.id===taskId ? data : t))
  }
  async function resolveTask(taskId) {
    const task = tasks.find(t=>t.id===taskId)
    if (!task) return
    const { data } = await supabase.from('tasks').update({ resolved: true }).eq('id', taskId).select().single()
    if (data) setTasks(prev => prev.map(t => t.id===taskId ? data : t))
    // save mapping
    const key = task.name.toLowerCase()
    if (task.client_id || task.project_id) {
      await supabase.from('mappings').upsert({
        user_id: session.user.id,
        task_name_key: key,
        client_id: task.client_id,
        project_id: task.project_id,
      }, { onConflict: 'user_id,task_name_key' })
      setMappings(prev => ({...prev, [key]: { clientId: task.client_id, projectId: task.project_id }}))
    }
  }

  // ── db actions ────────────────────────────────────────────
  async function addClient() {
    if (!newClient.trim()) return
    const { data } = await supabase.from('clients').insert({ user_id: session.user.id, name: newClient.trim() }).select().single()
    if (data) { setClients(prev => [...prev, data].sort((a,b)=>a.name.localeCompare(b.name))); setNewClient('') }
  }
  async function addProject() {
    if (!newProject.trim()) return
    const { data } = await supabase.from('projects').insert({ user_id: session.user.id, name: newProject.trim(), client_id: newProjClient||null }).select().single()
    if (data) { setProjects(prev => [...prev, data].sort((a,b)=>a.name.localeCompare(b.name))); setNewProject(''); setNewProjClient('') }
  }
  async function deleteClient(id) {
    await supabase.from('clients').delete().eq('id', id)
    setClients(prev => prev.filter(c=>c.id!==id))
  }
  async function deleteProject(id) {
    await supabase.from('projects').delete().eq('id', id)
    setProjects(prev => prev.filter(p=>p.id!==id))
  }

  // ── TABS ──────────────────────────────────────────────────
  const TABS = ['track','today','week','tidy','db']
  const TAB_LABELS = ['Track','Today','Week','Tidy up','Database']

  // ── TRACK TAB ─────────────────────────────────────────────
  function TrackTab() {
    const todays = tasks.filter(t=>t.date===todayStr())
    const workTasks = todays.filter(t=>t.type==='work')
    const otherTasks = todays.filter(t=>t.type!=='work')

    function TaskCard({ t }) {
      const total = (t.sessions||[]).reduce((a,s)=>a+s.duration,0)
      const running = isRunning && activeTask?.id===t.id
      const color = taskColor(t)
      const metaParts = []
      if (t.type==='work') {
        if (t.client_id) metaParts.push(getClientName(t.client_id))
        else if (t.raw_for) metaParts.push(t.raw_for)
        if (t.project_id) metaParts.push(getProjectName(t.project_id))
        metaParts.push(t.category)
      } else metaParts.push(t.type)

      return (
        <div style={S.taskCard(t.type!=='work')}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:'8px'}}>
            <div style={{minWidth:0}}>
              <div style={{display:'flex',alignItems:'center',gap:'6px',flexWrap:'wrap'}}>
                <span style={{width:'8px',height:'8px',borderRadius:'50%',background:color,flexShrink:0,display:'inline-block'}} />
                <span style={{fontSize:'14px',fontWeight:500,color:'var(--text)'}}>{t.name}</span>
                {running && <span style={S.liveTag}>live</span>}
                {t.resolved && t.type==='work' && <span style={S.resolvedTag}>✓</span>}
              </div>
              <div style={{fontSize:'11px',color:'var(--text3)',marginTop:'2px',fontFamily:'var(--font-mono)'}}>{metaParts.join(' · ')}</div>
              {(t.labels||[]).length>0 && <div style={{marginTop:'4px',display:'flex',flexWrap:'wrap',gap:'3px'}}>
                {t.labels.map(l=><span key={l} style={S.labelChip}>{l}</span>)}
              </div>}
            </div>
            <div style={{display:'flex',alignItems:'center',gap:'7px',flexShrink:0}}>
              <span style={{fontFamily:'var(--font-mono)',fontSize:'13px',color:'var(--accent)'}}>{fmtHM(total)}</span>
              {!running && <button style={S.resumeBtn} onClick={()=>resumeTask(t)}>resume</button>}
            </div>
          </div>
          {(t.sessions||[]).map((s,i)=>(
            <div key={i} style={S.sessionRow}>
              <span style={{minWidth:'24px',color:'var(--text3)'}}>#{i+1}</span>
              <span style={{flex:1}}>{fmtHM(s.duration)}{s.note ? ' · '+s.note : ''}</span>
            </div>
          ))}
        </div>
      )
    }

    return (
      <div>
        {!isRunning ? (
          <div>
            <div style={{...S.section}}>
              <label style={S.fieldLabel}>Type</label>
              <div style={S.typeToggle}>
                {['work','break','personal'].map(tp=>(
                  <button key={tp} style={{...S.typeOpt(activeType===tp, tp), borderRight: tp==='personal'?'none':'1px solid var(--border2)'}}
                    onClick={()=>handleTypeChange(tp)}>{TYPE_META[tp].label}</button>
                ))}
              </div>
            </div>
            <div style={S.section}>
              <label style={S.fieldLabel}>
                Task name {activeType!=='work' && <span style={{color:'var(--text3)',fontWeight:300}}>(optional)</span>}
              </label>
              <AcInput value={taskName} onChange={handleTaskNameChange} placeholder={activeType==='break'?'e.g. Lunch, Coffee…':'e.g. Draft proposal'} items={acTaskItems()} onEnter={()=>activeType==='work'?document.getElementById('for-input')?.focus():startTimer()} />
            </div>
            {activeType==='work' && <>
              <div style={S.section}>
                <label style={S.fieldLabel}>For (client / project / person)</label>
                <AcInput id="for-input" value={taskFor} onChange={setTaskFor} placeholder="e.g. Acme, Sarah…" items={acForItems()} onEnter={startTimer} />
              </div>
              <div style={S.section}>
                <label style={S.fieldLabel}>Category</label>
                <div style={{display:'flex',flexWrap:'wrap',gap:'5px'}}>
                  {CATS.map(c=>(
                    <button key={c.name} style={S.catPill(activeCat===c.name, c.color)} onClick={()=>setActiveCat(c.name)}>{c.name}</button>
                  ))}
                </div>
              </div>
            </>}
            <button style={S.bigBtn('var(--accent)')} onClick={()=>startTimer()}>Start →</button>
          </div>
        ) : (
          <div>
            <div style={S.timerLabel}>{activeTask?.name}{activeTask?.raw_for ? ' · '+activeTask.raw_for : ''}</div>
            <div style={S.timerDisplay}>{fmtTimer(elapsed)}</div>
            <div style={{...S.section, marginTop:'8px'}}>
              <label style={S.fieldLabel}>Note (optional)</label>
              <textarea style={S.textarea} value={liveNote} onChange={e=>setLiveNote(e.target.value)} placeholder="What are you doing?" />
            </div>
            <button style={S.bigBtn(activeTask?.type==='break'?'#7c6a52':activeTask?.type==='personal'?'#7b4fa0':'var(--red)')} onClick={()=>stopTimer(false)}>Stop</button>
            {activeTask?.type==='work' && <button style={S.ghostBtn} onClick={()=>stopTimer(true)}>Task switch →</button>}
          </div>
        )}
        {todays.length > 0 && <>
          {workTasks.length>0 && <>
            <div style={S.sectionLabel} >Today</div>
            {workTasks.map(t=><TaskCard key={t.id} t={t} />)}
          </>}
          {otherTasks.length>0 && <>
            <div style={{...S.divider}}>
              Breaks & personal
              <span style={{flex:1,height:'1px',background:'var(--border)'}} />
            </div>
            {otherTasks.map(t=><TaskCard key={t.id} t={t} />)}
          </>}
        </>}
        {todays.length===0 && <div style={S.empty}>nothing logged yet</div>}
      </div>
    )
  }

  // ── TODAY TAB ─────────────────────────────────────────────
  function TodayTab() {
    const todays = tasks.filter(t=>t.date===todayStr())
    const workS = todays.filter(t=>t.type==='work').flatMap(t=>t.sessions||[])
    const breakS = todays.filter(t=>t.type!=='work').flatMap(t=>t.sessions||[])
    const wTotal = workS.reduce((a,s)=>a+s.duration,0)
    const bTotal = breakS.reduce((a,s)=>a+s.duration,0)
    const avgRun = workS.length ? wTotal/workS.length : 0
    const allS = todays.flatMap(t=>(t.sessions||[]).map(s=>({...s,color:taskColor(t),type:t.type}))).sort((a,b)=>a.start-b.start)
    const span = allS.length ? Math.max(allS.reduce((a,s)=>Math.max(a,s.start+s.duration),0)-allS[0].start,1) : 1

    return (
      <div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'9px',marginBottom:'1.4rem'}}>
          <Metric val={fmtHM(wTotal)} lbl="Work" />
          <Metric val={fmtHM(bTotal)} lbl="Breaks" />
          <Metric val={fmtHM(avgRun)} lbl="Avg run" />
        </div>
        <div style={S.sectionLabel}>Time map</div>
        {allS.length ? (
          <div style={{display:'flex',alignItems:'flex-end',gap:'2px',height:'44px',marginBottom:'1.4rem'}}>
            {allS.map((s,i)=>{
              const w = Math.max((s.duration/span)*100,1.5)
              return <div key={i} style={{flex:w,height:s.type==='work'?'100%':'55%',borderRadius:'4px',background:s.color,opacity:s.type==='work'?0.9:0.5,minWidth:'3px'}} title={`${fmtHM(s.duration)}${s.note?' · '+s.note:''}`} />
            })}
          </div>
        ) : <div style={S.empty}>no sessions yet</div>}
        <div style={S.sectionLabel}>Work focus runs</div>
        {workS.length ? (
          todays.filter(t=>t.type==='work').flatMap(t=>(t.sessions||[]).map(s=>({...s,cat:getCat(t.category)}))).sort((a,b)=>a.start-b.start).map((s,i)=>(
            <div key={i} style={{display:'flex',alignItems:'center',gap:'8px',padding:'5px 0',borderTop:'1px solid var(--border)',fontSize:'12px',fontFamily:'var(--font-mono)'}}>
              <span style={{width:'8px',height:'8px',borderRadius:'50%',background:s.cat.color,flexShrink:0}} />
              <span style={{flex:1,color:'var(--text2)'}}>{s.note||'—'}</span>
              <span style={{color:'var(--accent)'}}>{fmtHM(s.duration)}</span>
            </div>
          ))
        ) : <div style={S.empty}>no work sessions yet</div>}
      </div>
    )
  }

  // ── WEEK TAB ──────────────────────────────────────────────
  function WeekTab() {
    const wd = weekDays()
    const weekTasks = tasks.filter(t=>wd.includes(t.date))
    const workTasks = weekTasks.filter(t=>t.type==='work')
    const wms = workTasks.flatMap(t=>t.sessions||[]).reduce((a,s)=>a+s.duration,0)
    const bms = weekTasks.filter(t=>t.type==='break').flatMap(t=>t.sessions||[]).reduce((a,s)=>a+s.duration,0)
    const pms = weekTasks.filter(t=>t.type==='personal').flatMap(t=>t.sessions||[]).reduce((a,s)=>a+s.duration,0)
    const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

    // hours per day per cat
    const dayTotals = wd.map(d => {
      const obj = {day: dayNames[new Date(d).getDay()], total:0}
      CATS.forEach(c => {
        const ms = workTasks.filter(t=>t.date===d&&t.category===c.name).flatMap(t=>t.sessions||[]).reduce((a,s)=>a+s.duration,0)
        obj[c.name] = ms
        obj.total += ms
      })
      return obj
    })
    const maxDay = Math.max(...dayTotals.map(d=>d.total), 1)

    // by client
    const clientMap = {}
    workTasks.forEach(t => {
      if (t.client_id) {
        const ms = (t.sessions||[]).reduce((a,s)=>a+s.duration,0)
        clientMap[t.client_id] = (clientMap[t.client_id]||0) + ms
      }
    })
    const clientEntries = Object.entries(clientMap).sort((a,b)=>b[1]-a[1])
    const maxC = clientEntries.length ? clientEntries[0][1] : 1

    // unresolved for tags
    const forMap = {}
    workTasks.filter(t=>!t.resolved&&t.raw_for).forEach(t=>{
      const ms=(t.sessions||[]).reduce((a,s)=>a+s.duration,0)
      forMap[t.raw_for]=(forMap[t.raw_for]||0)+ms
    })
    const forEntries = Object.entries(forMap).sort((a,b)=>b[1]-a[1])
    const maxF = forEntries.length ? forEntries[0][1] : 1

    const allWorkS = workTasks.flatMap(t=>t.sessions||[])
    const avgRun = allWorkS.length ? allWorkS.reduce((a,s)=>a+s.duration,0)/allWorkS.length : 0
    const maxRun = allWorkS.length ? Math.max(...allWorkS.map(s=>s.duration)) : 0

    return (
      <div>
        {/* simple bar chart */}
        <div style={S.sectionLabel}>Hours per day (work)</div>
        <div style={{display:'flex',alignItems:'flex-end',gap:'4px',height:'80px',marginBottom:'8px'}}>
          {dayTotals.map((d,i)=>{
            const pct = (d.total/maxDay)*100
            return (
              <div key={i} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:'3px'}}>
                <div style={{width:'100%',borderRadius:'3px',background:'var(--accent)',opacity:0.8,height:`${Math.max(pct,2)}%`,minHeight: d.total>0?'4px':'0',transition:'height 0.3s'}} />
                <span style={{fontFamily:'var(--font-mono)',fontSize:'9px',color:'var(--text3)'}}>{d.day}</span>
              </div>
            )
          })}
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'9px',marginBottom:'1.4rem'}}>
          <Metric val={fmtHM(wms)} lbl="Work" />
          <Metric val={fmtHM(bms)} lbl="Breaks" />
          <Metric val={fmtHM(pms)} lbl="Personal" />
        </div>
        <div style={S.sectionLabel}>By client</div>
        {clientEntries.length ? clientEntries.map(([id,ms])=>(
          <BarRow key={id} label={getClientName(id)||id} ms={ms} maxMs={maxC} color="var(--accent)" />
        )) : <div style={{...S.empty,padding:'.5rem 0',textAlign:'left'}}>resolve tasks to see client breakdown</div>}
        <div style={{...S.sectionLabel,marginTop:'1.2rem'}}>By "for" tag (unresolved)</div>
        {forEntries.length ? forEntries.map(([n,ms])=>(
          <BarRow key={n} label={n} ms={ms} maxMs={maxF} color="var(--text2)" />
        )) : <div style={{...S.empty,padding:'.5rem 0',textAlign:'left',fontSize:'12px'}}>all work tasks resolved ✓</div>}
        <div style={{...S.sectionLabel,marginTop:'1.2rem'}}>Focus</div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'9px'}}>
          <Metric val={fmtHM(avgRun)} lbl="Avg run" />
          <Metric val={fmtHM(maxRun)} lbl="Longest" />
        </div>
      </div>
    )
  }

  // ── TIDY TAB ──────────────────────────────────────────────
  function TidyTab() {
    const queue = unresolved()
    if (!queue.length) return <div style={S.empty}>all caught up ✓</div>

    return (
      <div>
        {queue.map(t=>{
          const cat = getCat(t.category)
          const total = (t.sessions||[]).reduce((a,s)=>a+s.duration,0)
          const m = mappings[t.name.toLowerCase()]
          const sugC = m?.clientId ? clients.find(c=>c.id===m.clientId) : null
          const sugP = m?.projectId ? projects.find(p=>p.id===m.projectId) : null

          return (
            <div key={t.id} style={{background:'var(--bg2)',border:'1px solid var(--border)',borderRadius:'var(--radius-lg)',padding:'13px 14px',marginBottom:'10px'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:'8px',marginBottom:'10px'}}>
                <div>
                  <div style={{display:'flex',alignItems:'center',gap:'6px'}}>
                    <span style={{width:'8px',height:'8px',borderRadius:'50%',background:cat.color,flexShrink:0,display:'inline-block'}} />
                    <span style={{fontWeight:500}}>{t.name}</span>
                  </div>
                  <div style={{fontSize:'11px',color:'var(--text3)',marginTop:'2px',fontFamily:'var(--font-mono)'}}>{t.raw_for?'raw: '+t.raw_for+' · ':''}{fmtHM(total)} · {(t.sessions||[]).length} session{(t.sessions||[]).length!==1?'s':''}</div>
                </div>
                <button style={S.resolveBtn} onClick={()=>resolveTask(t.id)}>resolve ✓</button>
              </div>
              {(sugC||sugP) && (
                <div style={{marginBottom:'8px'}}>
                  <div style={{fontSize:'10px',color:'var(--text3)',fontFamily:'var(--font-mono)',letterSpacing:'0.06em',marginBottom:'5px'}}>SUGGESTED</div>
                  <div style={{display:'flex',flexWrap:'wrap',gap:'6px'}}>
                    {sugC && !t.client_id && <span style={S.suggestChip} onClick={()=>setTaskClient(t.id,sugC.id)}>→ {sugC.name}</span>}
                    {sugP && !t.project_id && <span style={S.suggestChip} onClick={()=>setTaskProject(t.id,sugP.id)}>→ {sugP.name}</span>}
                  </div>
                </div>
              )}
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'8px',marginBottom:'8px'}}>
                <div>
                  <div style={{fontSize:'10px',color:'var(--text3)',fontFamily:'var(--font-mono)',letterSpacing:'0.06em',marginBottom:'4px'}}>CLIENT</div>
                  <select style={S.selectStyle} value={t.client_id||''} onChange={e=>setTaskClient(t.id,e.target.value||null)}>
                    <option value="">— none —</option>
                    {clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <div style={{fontSize:'10px',color:'var(--text3)',fontFamily:'var(--font-mono)',letterSpacing:'0.06em',marginBottom:'4px'}}>PROJECT</div>
                  <select style={S.selectStyle} value={t.project_id||''} onChange={e=>setTaskProject(t.id,e.target.value||null)}>
                    <option value="">— none —</option>
                    {projects.map(p=><option key={p.id} value={p.id}>{p.name}{p.client_id?' ('+getClientName(p.client_id)+')':''}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <div style={{fontSize:'10px',color:'var(--text3)',fontFamily:'var(--font-mono)',letterSpacing:'0.06em',marginBottom:'4px'}}>LABELS</div>
                <input style={{...S.input,fontSize:'12px',fontFamily:'var(--font-mono)'}} placeholder="#billable, #blocked…"
                  onKeyDown={e=>{ if(e.key==='Enter'){addLabel(t.id,e.target.value);e.target.value=''}}} />
                <div style={{marginTop:'5px',display:'flex',flexWrap:'wrap',gap:'4px'}}>
                  {(t.labels||[]).map(l=>(
                    <span key={l} style={S.labelChip}>{l}<span style={{cursor:'pointer',opacity:0.6,marginLeft:'2px'}} onClick={()=>removeLabel(t.id,l)}>×</span></span>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  // ── DB TAB ────────────────────────────────────────────────
  function DbTab() {
    const allLabels = [...new Set(tasks.flatMap(t=>t.labels||[]))]
    return (
      <div>
        <div style={S.section}>
          <div style={S.sectionLabel}>Clients</div>
          {clients.length ? clients.map(c=>(
            <div key={c.id} style={S.dbRow}>
              <span style={{flex:1}}>{c.name}</span>
              <button style={{...S.smBtn,color:'var(--red)'}} onClick={()=>deleteClient(c.id)}>remove</button>
            </div>
          )) : <div style={{fontSize:'12px',color:'var(--text3)',fontFamily:'var(--font-mono)',padding:'6px 0'}}>no clients yet</div>}
          <div style={{display:'flex',gap:'8px',marginTop:'10px'}}>
            <input style={{...S.input,flex:1}} placeholder="New client name" value={newClient} onChange={e=>setNewClient(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addClient()} />
            <button style={S.smBtn} onClick={addClient}>Add</button>
          </div>
        </div>
        <div style={S.section}>
          <div style={S.sectionLabel}>Projects</div>
          {projects.length ? projects.map(p=>(
            <div key={p.id} style={S.dbRow}>
              <span style={{flex:1}}>{p.name}</span>
              {p.client_id && <span style={{fontSize:'11px',color:'var(--text3)',fontFamily:'var(--font-mono)'}}>{getClientName(p.client_id)}</span>}
              <button style={{...S.smBtn,color:'var(--red)'}} onClick={()=>deleteProject(p.id)}>remove</button>
            </div>
          )) : <div style={{fontSize:'12px',color:'var(--text3)',fontFamily:'var(--font-mono)',padding:'6px 0'}}>no projects yet</div>}
          <div style={{display:'flex',gap:'8px',marginTop:'10px',flexWrap:'wrap'}}>
            <input style={{...S.input,flex:'1 1 140px'}} placeholder="Project name" value={newProject} onChange={e=>setNewProject(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addProject()} />
            <select style={{...S.selectStyle,flex:'0 0 120px'}} value={newProjClient} onChange={e=>setNewProjClient(e.target.value)}>
              <option value="">No client</option>
              {clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button style={S.smBtn} onClick={addProject}>Add</button>
          </div>
        </div>
        <div style={S.section}>
          <div style={S.sectionLabel}>Labels used</div>
          {allLabels.length ? (
            <div style={{display:'flex',flexWrap:'wrap',gap:'5px'}}>
              {allLabels.map(l=><span key={l} style={S.labelChip}>{l}</span>)}
            </div>
          ) : <div style={{fontSize:'12px',color:'var(--text3)',fontFamily:'var(--font-mono)'}}>no labels used yet</div>}
        </div>
      </div>
    )
  }

  // ── RENDER ────────────────────────────────────────────────
  if (session === undefined) return <div style={{minHeight:'100vh',background:'var(--bg)',display:'flex',alignItems:'center',justifyContent:'center'}}><span style={{fontFamily:'var(--font-mono)',color:'var(--text3)'}}>loading…</span></div>
  if (!session) return <Auth />

  const tidyCount = unresolved().length

  return (
    <div style={S.app}>
      <div style={S.header}>
        <div style={S.logo}>flux.</div>
        <button style={S.signout} onClick={()=>supabase.auth.signOut()}>sign out</button>
      </div>
      <div style={S.tabBar}>
        {TABS.map((t,i)=>(
          <button key={t} style={S.tab(tab===t)} onClick={()=>setTab(t)}>
            {TAB_LABELS[i]}
            {t==='tidy' && tidyCount>0 && <span style={S.badge}>{tidyCount}</span>}
          </button>
        ))}
      </div>
      <div style={S.body}>
        {tab==='track'  && <TrackTab />}
        {tab==='today'  && <TodayTab />}
        {tab==='week'   && <WeekTab />}
        {tab==='tidy'   && <TidyTab />}
        {tab==='db'     && <DbTab />}
      </div>

      {/* Note modal */}
      {noteModal && (
        <div style={S.overlay}>
          <div style={S.modal}>
            <div style={S.modalTitle}>ADD A NOTE BEFORE STOPPING?</div>
            <textarea id="modal-note-input" style={S.textarea} placeholder="What did you do? (optional)" />
            <div style={{display:'flex',gap:'8px',justifyContent:'flex-end',marginTop:'12px'}}>
              <button style={S.smBtn} onClick={()=>handleModalStop(false)}>Skip</button>
              <button style={{...S.smBtn,background:'var(--accent)',color:'#0f0f0f',border:'none'}} onClick={()=>handleModalStop(true)}>Save & stop</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
