import { useMemo, useState, type FormEvent } from 'react'
import { NavLink } from 'react-router-dom'
import { ArrowRight, BarChart3, CalendarDays, Check, Highlighter, NotebookPen, Plus, Trash2 } from 'lucide-react'
import { getSection, topics } from '../lib/content'
import type { Topic } from '../lib/content'
import { getTopicStatus } from '../lib/progress'
import { getProgressValue } from '../lib/progressStorage'
import {
  createStudyDeskId,
  loadStudyDesk,
  saveStudyDesk,
  type DatedStudyTask,
  type NotebookNote,
  type StudyDeskData,
  type StudyHighlight,
  type WeeklyStudyBlock,
} from '../lib/studyDesk'

type DeskTab = 'planner' | 'notes' | 'highlights' | 'progress'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function getStoredPageNotes() {
  return topics.flatMap((topic) => {
    const content = getProgressValue(`notes:${topic.section}/${topic.slug}`)?.trim()
    if (!content) return []
    return [{
      section: topic.section,
      slug: topic.slug,
      title: topic.frontmatter.title,
      content,
    }]
  })
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function displayError(error: unknown) {
  return error instanceof Error ? error.message : 'Could not save your study desk changes.'
}

export function StudyDesk() {
  const [initialState] = useState(() => loadStudyDesk())
  const [data, setData] = useState(initialState.data)
  const [storageError, setStorageError] = useState(initialState.error || '')
  const [activeTab, setActiveTab] = useState<DeskTab>('planner')
  const [weeklyDay, setWeeklyDay] = useState(DAYS[0])
  const [weeklyTime, setWeeklyTime] = useState('18:00')
  const [weeklyFocus, setWeeklyFocus] = useState('')
  const [taskDate, setTaskDate] = useState('')
  const [taskFocus, setTaskFocus] = useState('')
  const [noteTitle, setNoteTitle] = useState('')
  const [noteContent, setNoteContent] = useState('')
  const [highlightText, setHighlightText] = useState('')
  const [highlightNote, setHighlightNote] = useState('')

  const updateData = (update: (current: StudyDeskData) => StudyDeskData) => {
    const next = update(data)
    try {
      saveStudyDesk(next)
      setData(next)
      setStorageError('')
    } catch (error) {
      setStorageError(displayError(error))
    }
  }

  const addWeeklyBlock = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const focus = weeklyFocus.trim()
    if (!focus) return
    const entry: WeeklyStudyBlock = { id: createStudyDeskId(), day: weeklyDay, time: weeklyTime, focus }
    updateData((current) => ({ ...current, weeklySchedule: [...current.weeklySchedule, entry] }))
    setWeeklyFocus('')
  }

  const addDatedTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const focus = taskFocus.trim()
    if (!focus || !taskDate) return
    const entry: DatedStudyTask = { id: createStudyDeskId(), date: taskDate, focus, completed: false }
    updateData((current) => ({ ...current, datedTasks: [...current.datedTasks, entry] }))
    setTaskFocus('')
  }

  const addNote = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const title = noteTitle.trim()
    const content = noteContent.trim()
    if (!title || !content) return
    const entry: NotebookNote = { id: createStudyDeskId(), title, content, updatedAt: new Date().toISOString() }
    updateData((current) => ({ ...current, notes: [entry, ...current.notes] }))
    setNoteTitle('')
    setNoteContent('')
  }

  const addHighlight = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = highlightText.trim()
    const note = highlightNote.trim()
    if (!text) return
    const entry: StudyHighlight = { id: createStudyDeskId(), text, note, createdAt: new Date().toISOString() }
    updateData((current) => ({ ...current, highlights: [entry, ...current.highlights] }))
    setHighlightText('')
    setHighlightNote('')
  }

  const removeWeeklyBlock = (id: string) => updateData((current) => ({
    ...current,
    weeklySchedule: current.weeklySchedule.filter((entry) => entry.id !== id),
  }))

  const removeDatedTask = (id: string) => updateData((current) => ({
    ...current,
    datedTasks: current.datedTasks.filter((entry) => entry.id !== id),
  }))

  const removeNote = (id: string) => updateData((current) => ({
    ...current,
    notes: current.notes.filter((entry) => entry.id !== id),
  }))

  const removeHighlight = (id: string) => updateData((current) => ({
    ...current,
    highlights: current.highlights.filter((entry) => entry.id !== id),
  }))

  const updateHighlightNote = (id: string, note: string) => updateData((current) => ({
    ...current,
    highlights: current.highlights.map((entry) => entry.id === id ? { ...entry, note } : entry),
  }))

  const toggleTask = (id: string) => updateData((current) => ({
    ...current,
    datedTasks: current.datedTasks.map((task) => task.id === id ? { ...task, completed: !task.completed } : task),
  }))

  const pageNotes = useMemo(() => getStoredPageNotes(), [])
  const progress = useMemo(() => {
    const groups = topics.filter((topic) => topic.section !== 'ai-assisted' && topic.section !== 'experiences')
      .reduce<Record<string, Topic[]>>((result, topic) => {
      result[topic.section] = [...(result[topic.section] || []), topic]
      return result
    }, {})
    return Object.entries(groups).map(([section, sectionTopics]) => {
      const completed = sectionTopics.filter((topic) => getTopicStatus(topic.section, topic.slug) === 'mastered').length
      return { section, completed, total: sectionTopics.length, percent: sectionTopics.length ? Math.round((completed / sectionTopics.length) * 100) : 0 }
    })
  }, [])

  const tabs: { id: DeskTab; label: string; icon: typeof CalendarDays }[] = [
    { id: 'planner', label: 'Planner', icon: CalendarDays },
    { id: 'notes', label: 'Notebook', icon: NotebookPen },
    { id: 'highlights', label: 'Highlights', icon: Highlighter },
    { id: 'progress', label: 'Progress', icon: BarChart3 },
  ]

  return <main className="workspace-page">
    <div className="workspace-content">
      <header className="workspace-heading">
        <div>
          <span className="section-eyebrow">PERSONAL LEARNING SPACE</span>
          <h1>My Study Desk</h1>
          <p>Plan your study time, keep your notes close, and see how far you have come. Your data stays in this browser.</p>
        </div>
        <span className="local-storage-badge"><span/> Saved locally</span>
      </header>

      <div className="workspace-tabs" role="tablist" aria-label="Study desk sections">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" role="tab" aria-selected={activeTab === id} className={activeTab === id ? 'active' : ''} onClick={() => setActiveTab(id)}><Icon size={15}/>{label}</button>)}
      </div>

      {storageError && <p className="workspace-error" role="alert">{storageError}</p>}

      {activeTab === 'planner' && <section className="workspace-panel" role="tabpanel">
        <div className="workspace-panel-heading"><div><h2>Plan your learning</h2><p>Build a repeating weekly routine and keep dated study goals in one place.</p></div></div>
        <div className="planner-grid">
          <div className="desk-card">
            <div className="desk-card-heading"><CalendarDays size={17}/><div><h3>Weekly timetable</h3><p>Set a recurring focus for each study session.</p></div></div>
            <form className="desk-form" onSubmit={addWeeklyBlock}>
              <label>Day<select value={weeklyDay} onChange={(event) => setWeeklyDay(event.target.value)}>{DAYS.map((day) => <option key={day}>{day}</option>)}</select></label>
              <label>Time<input type="time" value={weeklyTime} onChange={(event) => setWeeklyTime(event.target.value)}/></label>
              <label className="form-wide">Study focus<input value={weeklyFocus} onChange={(event) => setWeeklyFocus(event.target.value)} placeholder="e.g. Graphs and problem review" maxLength={120}/></label>
              <button className="desk-primary-button form-wide" type="submit"><Plus size={15}/>Add to timetable</button>
            </form>
            {data.weeklySchedule.length ? <div className="desk-entry-list">{[...data.weeklySchedule].sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.time.localeCompare(b.time)).map((entry) => <div className="desk-entry" key={entry.id}><div><strong>{entry.day} · {entry.time}</strong><span>{entry.focus}</span></div><button type="button" className="desk-icon-action" aria-label={`Remove ${entry.focus}`} onClick={() => removeWeeklyBlock(entry.id)}><Trash2 size={14}/></button></div>)}</div> : <p className="desk-empty">Your weekly schedule will appear here.</p>}
          </div>

          <div className="desk-card">
            <div className="desk-card-heading"><Check size={17}/><div><h3>Dated study goals</h3><p>Add a one-time task, deadline, or mock interview.</p></div></div>
            <form className="desk-form" onSubmit={addDatedTask}>
              <label>Date<input type="date" value={taskDate} onChange={(event) => setTaskDate(event.target.value)} required/></label>
              <label className="form-wide">Study goal<input value={taskFocus} onChange={(event) => setTaskFocus(event.target.value)} placeholder="e.g. Complete a system design mock" maxLength={120} required/></label>
              <button className="desk-primary-button form-wide" type="submit"><Plus size={15}/>Add study goal</button>
            </form>
            {data.datedTasks.length ? <div className="desk-entry-list">{[...data.datedTasks].sort((a, b) => a.date.localeCompare(b.date)).map((task) => <div className={`desk-entry dated-task ${task.completed ? 'completed' : ''}`} key={task.id}><label className="task-check"><input type="checkbox" checked={task.completed} onChange={() => toggleTask(task.id)}/><span><strong>{formatDate(task.date)}</strong><span>{task.focus}</span></span></label><button type="button" className="desk-icon-action" aria-label={`Remove ${task.focus}`} onClick={() => removeDatedTask(task.id)}><Trash2 size={14}/></button></div>)}</div> : <p className="desk-empty">Add a dated goal to keep your next milestone visible.</p>}
          </div>
        </div>
      </section>}

      {activeTab === 'notes' && <section className="workspace-panel" role="tabpanel">
        <div className="workspace-panel-heading"><div><h2>Your notebook</h2><p>Write general study notes here, or revisit notes attached to individual topics.</p></div></div>
        <div className="notebook-layout">
          <form className="desk-card notebook-form" onSubmit={addNote}>
            <div className="desk-card-heading"><NotebookPen size={17}/><div><h3>New notebook note</h3><p>Saved locally in your Study Desk.</p></div></div>
            <label>Title<input value={noteTitle} onChange={(event) => setNoteTitle(event.target.value)} placeholder="Give this note a title" maxLength={100} required/></label>
            <label>Note<textarea value={noteContent} onChange={(event) => setNoteContent(event.target.value)} placeholder="Capture a concept, interview reflection, or next step..." rows={6} required/></label>
            <button className="desk-primary-button" type="submit"><Plus size={15}/>Save note</button>
          </form>
          <div className="desk-card">
            <div className="desk-card-heading"><NotebookPen size={17}/><div><h3>Notebook entries</h3><p>{data.notes.length} saved note{data.notes.length === 1 ? '' : 's'}</p></div></div>
            {data.notes.length ? <div className="desk-entry-list">{data.notes.map((note) => <div className="notebook-entry" key={note.id}><div className="notebook-entry-top"><div><h4>{note.title}</h4><time>{new Date(note.updatedAt).toLocaleDateString()}</time></div><button type="button" className="desk-icon-action" aria-label={`Delete ${note.title}`} onClick={() => removeNote(note.id)}><Trash2 size={14}/></button></div><p>{note.content}</p></div>)}</div> : <p className="desk-empty">Your notebook is ready for its first entry.</p>}
          </div>
        </div>
        <div className="desk-card page-notes-card">
          <div className="desk-card-heading"><NotebookPen size={17}/><div><h3>Notes on learning pages</h3><p>These are the notes saved from each article’s Notes button.</p></div></div>
          {pageNotes.length ? <div className="page-note-grid">{pageNotes.map((note) => <NavLink className="page-note-link" key={`${note.section}/${note.slug}`} to={`/${note.section}/${note.slug}`}><span>{getSection(note.section)?.label || note.section}</span><strong>{note.title}</strong><p>{note.content}</p><small>Open topic <ArrowRight size={12}/></small></NavLink>)}</div> : <p className="desk-empty">No topic notes yet. Open any learning page and use its Notes button to add one.</p>}
        </div>
      </section>}

      {activeTab === 'highlights' && <section className="workspace-panel" role="tabpanel">
        <div className="workspace-panel-heading"><div><h2>Useful highlights</h2><p>Save selected passages from articles or keep your own short references.</p></div></div>
        <form className="desk-card highlight-form" onSubmit={addHighlight}>
          <div className="desk-card-heading"><Highlighter size={17}/><div><h3>Add a manual highlight</h3><p>Keep a quote, key idea, or reminder ready for revision.</p></div></div>
          <label>Passage or key idea<textarea value={highlightText} onChange={(event) => setHighlightText(event.target.value)} placeholder="Write the useful idea you want to remember..." rows={3} required/></label>
          <label>Why it matters (optional)<input value={highlightNote} onChange={(event) => setHighlightNote(event.target.value)} placeholder="Add a short reminder" maxLength={180}/></label>
          <button className="desk-primary-button" type="submit"><Plus size={15}/>Save highlight</button>
        </form>
        {data.highlights.length ? <div className="highlight-grid">{data.highlights.map((highlight) => <article className="desk-card highlight-entry" key={highlight.id}>
          <blockquote>{highlight.text}</blockquote>
          {highlight.source && <NavLink className="highlight-source" to={`/${highlight.source.section}/${highlight.source.slug}`}>{highlight.source.title}<ArrowRight size={13}/></NavLink>}
          <label>Personal note<textarea value={highlight.note} onChange={(event) => updateHighlightNote(highlight.id, event.target.value)} rows={2} placeholder="What should you remember about this?"/></label>
          <div className="highlight-entry-footer"><time>{new Date(highlight.createdAt).toLocaleDateString()}</time><button type="button" className="desk-text-action" onClick={() => removeHighlight(highlight.id)}><Trash2 size={13}/>Remove</button></div>
        </article>)}</div> : <p className="desk-empty highlight-empty">No highlights yet. Select text in any article and choose “Save highlight,” or add one here.</p>}
      </section>}

      {activeTab === 'progress' && <section className="workspace-panel" role="tabpanel">
        <div className="workspace-panel-heading"><div><h2>Your learning progress</h2><p>Completion is saved locally for each topic and summarized here.</p></div></div>
        <div className="progress-card-grid">{progress.map(({ section, completed, total, percent }) => <article className="desk-card progress-card" key={section}><div className="progress-card-heading"><h3>{getSection(section)?.label || section}</h3><strong>{percent}%</strong></div><div className="study-progress-track"><span style={{ width: `${percent}%` }}/></div><p>{completed} of {total} topics mastered</p></article>)}</div>
      </section>}
    </div>
  </main>
}
