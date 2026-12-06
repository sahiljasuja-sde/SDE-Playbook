import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, ArrowRight, BookOpen, Braces, Building2, ChevronLeft, ChevronRight, Download, FileText, Highlighter, Map as MapIcon, Menu, MessagesSquare, Moon, Network, NotebookPen, Printer, RefreshCw, RotateCcw, Search, Sparkles, Star, StickyNote, Sun, Target, Upload, X, Boxes, Cpu } from 'lucide-react'
import { sections, SITE_CONFIG } from './config/sections.config'
import { collectProgressBackup, cycleTopicStatus, getTopicStatus, isTopicImportant, mergeProgressBackup, PROGRESS_UPDATED_EVENT, setTopicImportant, setTopicStatus } from './lib/progress'
import { getSection, getTopic, getTopicsForSection, topics } from './lib/content'
import type { Topic } from './lib/content'
import type { TopicStatus } from './lib/progress'
import { MarkdownRenderer } from './components/MarkdownRenderer'
import { StudyDesk } from './components/StudyDesk'
import { createStudyDeskId, loadStudyDesk, saveStudyDesk } from './lib/studyDesk'
import { PROGRESS_SYNC_STATE_EVENT } from './lib/progressEvents'
import {
  captureLocalProgressChange,
  loadLocalProgressState,
  makeProgressBackup,
  updateLastVisited,
} from './lib/progressSync'
import type { ProgressState } from './lib/progressSync'
import { ProgressSyncControl } from './components/ProgressSyncControl'
import { AuthProvider } from './firebase/AuthProvider'
import { useAuth } from './firebase/useAuth'
import { getProgressStorageKey, getProgressValue, isProgressStorageKey, setProgressValue } from './lib/progressStorage'
import './App.css'
import type { ChangeEvent } from 'react'

const icons = { braces: Braces, building: Building2, network: Network, sparkles: Sparkles, boxes: Boxes, map: MapIcon, messages: MessagesSquare, cpu: Cpu }

interface TopicFolderNode {
  name: string
  path: string
  count: number
  topics: Topic[]
  children: TopicFolderNode[]
}

function buildTopicTree(sectionTopics: Topic[]) {
  const folders: TopicFolderNode[] = []
  const rootTopics: Topic[] = []

  for (const topic of sectionTopics) {
    if (!topic.folderPath.length) {
      rootTopics.push(topic)
      continue
    }

    let siblings = folders
    let path = ''
    let leaf: TopicFolderNode | undefined
    for (const name of topic.folderPath) {
      path = path ? `${path}/${name}` : name
      let folder = siblings.find((item) => item.name === name)
      if (!folder) {
        folder = { name, path, count: 0, topics: [], children: [] }
        siblings.push(folder)
      }
      folder.count += 1
      leaf = folder
      siblings = folder.children
    }
    leaf?.topics.push(topic)
  }

  return { folders, rootTopics }
}

function folderLabel(value: string) {
  return value
    .replace(/^\d+[-_]?/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
}

function topicKey(topic: Pick<Topic, 'section' | 'slug'>) {
  return `${topic.section}/${topic.slug}`
}

function useMobileLayout() {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)')
    const update = (event: MediaQueryListEvent) => setIsMobile(event.matches)
    mediaQuery.addEventListener('change', update)
    return () => mediaQuery.removeEventListener('change', update)
  }, [])
  return isMobile
}

function TopicLinks({ items }: { items: Topic[] }) {
  return <div className="topic-links">{items.map((topic) => {
    const status = getTopicStatus(topic.section, topic.slug)
    const important = isTopicImportant(topic.section, topic.slug)
    return <NavLink key={topicKey(topic)} to={`/${topic.section}/${topic.slug}`} className={({ isActive }) => isActive ? 'topic-link active' : 'topic-link'}><span className={`status-dot ${status}`} /><span className="topic-link-title">{topic.frontmatter.title}</span>{important && <Star className="important-marker" size={12}/>}</NavLink>
  })}</div>
}

function FolderGroups({ folders, expanded, setExpanded, depth = 0 }: { folders: TopicFolderNode[]; expanded: Record<string, boolean>; setExpanded: (update: (old: Record<string, boolean>) => Record<string, boolean>) => void; depth?: number }) {
  return folders.map((folder) => {
    const isOpen = expanded[folder.path] === true
    return <div className={`topic-group topic-folder depth-${depth}`} key={folder.path}>
      <button className="group-title" onClick={() => setExpanded((old) => ({ ...old, [folder.path]: !isOpen }))}>
        <ChevronRight size={13} className={isOpen ? 'rotated' : ''} />
        {folderLabel(folder.name)}
        <span>{folder.count}</span>
      </button>
      {isOpen && <>
        {folder.topics.length > 0 && <TopicLinks items={folder.topics} />}
        {folder.children.length > 0 && <div className="nested-topic-groups"><FolderGroups folders={folder.children} expanded={expanded} setExpanded={setExpanded} depth={depth + 1} /></div>}
      </>}
    </div>
  })
}

function Header({ theme, setTheme, openSearch, onExport, onImport, progress, setProgress, onSyncWarning, dismissSyncWarning, registerRetry, onImportComplete }: {
  theme: string
  setTheme: (v: string) => void
  openSearch: () => void
  onExport: () => void
  onImport: () => void
  progress: ProgressState
  setProgress: (progress: ProgressState) => void
  onSyncWarning: (message: string) => void
  dismissSyncWarning: () => void
  registerRetry: (retry: () => void) => void
  onImportComplete: () => void
}) {
  const [mobile, setMobile] = useState(false)
  useEffect(() => { document.title = `${SITE_CONFIG.title} — ${SITE_CONFIG.subtitle}`; document.documentElement.style.setProperty('--print-title', `"${SITE_CONFIG.title}  /  Sahil Jasuja"`); document.documentElement.style.setProperty('--print-watermark', `"${SITE_CONFIG.title}"`) }, [])
  return <header className="top-nav">
    <div className="brand-wrap">
      <button className="icon-button mobile-only" onClick={() => setMobile(!mobile)} aria-label="Open section menu"><Menu size={18}/></button>
      <NavLink to="/" className="brand">SDE Playbook</NavLink>
    </div>
    <nav className={`section-tabs ${mobile ? 'mobile-open' : ''}`}>{sections.map((section) => { const Icon = icons[section.icon as keyof typeof icons] || Braces; return <NavLink key={section.slug} to={`/${section.slug}`} className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`} onClick={() => setMobile(false)}><Icon size={14}/><span>{section.label}</span></NavLink> })}</nav>
    <div className="nav-utils">
      <button className="search-trigger" onClick={openSearch}><Search size={15}/><span className="search-label">Search</span><kbd>⌘ K</kbd></button>
      <NavLink to="/workspace" className={({ isActive }) => `icon-button workspace-shortcut ${isActive ? 'active' : ''}`} aria-label="My Study Desk" title="My Study Desk"><NotebookPen size={16}/></NavLink>
      <button className="icon-button backup-action" onClick={onExport} aria-label="Export local backup" title="Export local backup"><Download size={16}/></button>
      <button className="icon-button backup-action" onClick={onImport} aria-label="Import local backup" title="Import local backup"><Upload size={16}/></button>
      <button className="icon-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme">{theme === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}</button>
      <ProgressSyncControl progress={progress} setProgress={setProgress} onSyncWarning={onSyncWarning} dismissSyncWarning={dismissSyncWarning} registerRetry={registerRetry} onImportComplete={onImportComplete}/>
    </div>
  </header>
}

function LandingPage() {
  const steps = [
    { icon: BookOpen, label: 'Learn the fundamentals' },
    { icon: Braces, label: 'Practice with purpose' },
    { icon: Target, label: 'Prove your readiness' },
  ]

  return <main className="landing-page">
    <div className="landing-content">
      <section className="landing-hero">
        <div className="landing-hero-copy">
          <div className="landing-eyebrow"><Sparkles size={14}/> A playbook for your next level</div>
          <h1>Build the skills.<br/><span>Prove your readiness.</span></h1>
          <p className="landing-lead">A focused workspace for interview preparation and real-world engineering. Find your path, strengthen your fundamentals, and turn practice into confidence.</p>
          <div className="landing-actions">
            <NavLink to="/roadmap" className="landing-button primary">Explore learning paths <ArrowRight size={16}/></NavLink>
            <a href="#sections" className="landing-button secondary">Browse all sections</a>
          </div>
          <div className="landing-value-note"><span className="value-dot"/> Clear learning paths. Practical engineering. Progress you can own.</div>
        </div>
        <div className="landing-preview" aria-label="Learn, practice, and prove your readiness">
          <div className="preview-glow" />
          <div className="preview-card">
            <div className="preview-card-top"><span className="preview-kicker">THE PLAYBOOK</span><span className="preview-sparkle"><Sparkles size={15}/></span></div>
            <h2>Make every study session count.</h2>
            <p>Move from concepts to interview-ready understanding, one deliberate step at a time.</p>
            <div className="preview-steps">{steps.map(({ icon: Icon, label }, index) => <div className="preview-step" key={label}><span className="preview-step-icon"><Icon size={15}/></span><span>{label}</span><span className="preview-step-number">0{index + 1}</span></div>)}</div>
          </div>
          <span className="preview-orbit orbit-one" />
          <span className="preview-orbit orbit-two" />
        </div>
      </section>

      <section className="landing-sections" id="sections">
        <div className="landing-section-heading"><div><span className="section-eyebrow">YOUR LEARNING WORKSPACE</span><h2>Explore the playbook</h2></div><p>Choose a section and start building the skills that matter for your next step.</p></div>
        <div className="section-card-grid">{sections.map((section) => {
          const Icon = icons[section.icon as keyof typeof icons] || Braces
          const topicCount = getTopicsForSection(section.slug).length
          const isComingSoon = section.slug === 'ai-assisted' || section.slug === 'experiences'
          return <NavLink to={`/${section.slug}`} className="section-card" key={section.slug}>
            <div className="section-card-top"><span className="section-card-icon"><Icon size={19}/></span><span className="section-card-count">{isComingSoon ? 'Coming soon' : `${topicCount} ${topicCount === 1 ? 'topic' : 'topics'}`}</span></div>
            <h3>{section.label}</h3>
            <p>{section.description}</p>
            <span className="section-card-link">Explore section <ArrowRight size={15}/></span>
          </NavLink>
        })}</div>
      </section>

      <section className="landing-principles" aria-label="How the playbook helps">
        <div><span className="principle-icon"><MapIcon size={17}/></span><div><h3>Clear direction</h3><p>Follow role-based roadmaps instead of guessing what to study next.</p></div></div>
        <div><span className="principle-icon"><Braces size={17}/></span><div><h3>Practical depth</h3><p>Connect interview patterns with the engineering behind them.</p></div></div>
        <div><span className="principle-icon"><Target size={17}/></span><div><h3>Visible progress</h3><p>Track what you have mastered and where focused revision helps.</p></div></div>
      </section>
    </div>
  </main>
}

function summaryForTopic(topic: Topic) {
  const paragraph = topic.markdown.split(/\n\s*\n/).map((part) => part.trim()).find((part) =>
    part && !part.startsWith('#') && !part.startsWith('|') && !part.startsWith('```'),
  )
  return paragraph?.replace(/[`*_>]/g, '').replace(/\s+/g, ' ').slice(0, 145)
    || 'Open this collection to explore its learning guides and interview topics.'
}

function getSectionCards(sectionSlug: string) {
  const sectionTopics = getTopicsForSection(sectionSlug)
  const folders = new Map<string, { slug: string; count: number; summary: string; overviewSlug?: string }>()
  const rootTopics: Topic[] = []

  sectionTopics.forEach((topic) => {
    const topicName = topic.slug.split('/').pop()
    if (!topic.folderPath.length) {
      if (topicName !== '_overview') rootTopics.push(topic)
      return
    }

    const folder = topic.folderPath[0]
    const entry = folders.get(folder) || { slug: topic.slug, count: 0, summary: summaryForTopic(topic) }
    if (topicName === '_overview') {
      entry.overviewSlug = topic.slug
      entry.summary = summaryForTopic(topic)
    } else {
      entry.count += 1
      if (entry.count === 1 && !entry.overviewSlug) {
        entry.slug = topic.slug
        entry.summary = summaryForTopic(topic)
      }
    }
    folders.set(folder, entry)
  })

  const folderCards = Array.from(folders.entries()).map(([folder, entry]) => ({
    key: folder,
    title: folderLabel(folder),
    slug: entry.overviewSlug || entry.slug,
    count: entry.count,
    summary: entry.summary,
  }))
  const topicCards = rootTopics.map((topic) => ({
    key: topic.slug,
    title: topic.frontmatter.title,
    slug: topic.slug,
    count: 1,
    summary: summaryForTopic(topic),
  }))

  return [...folderCards, ...topicCards]
}

function SectionLandingPage({ sectionSlug }: { sectionSlug: string }) {
  const section = getSection(sectionSlug)
  if (!section) return null

  const isAiAssisted = sectionSlug === 'ai-assisted'
  const isExperiences = sectionSlug === 'experiences'
  const isComingSoon = isAiAssisted || isExperiences
  const cards = isComingSoon ? [] : getSectionCards(sectionSlug)
  const totalTopics = getTopicsForSection(sectionSlug).filter((topic) => topic.slug.split('/').pop() !== '_overview').length
  const upcoming = isAiAssisted
    ? [
      ['AI-assisted coding', 'Practical workflows for understanding, generating, and reviewing code with AI tools.'],
      ['Debugging and testing', 'Use AI to investigate failures, create meaningful tests, and validate changes.'],
      ['Safe engineering practice', 'Keep privacy, verification, and human review part of every workflow.'],
    ]
    : [
      ['Interview journeys', 'Round-by-round timelines that make hiring processes easier to understand.'],
      ['Questions and preparation', 'Role-specific topics, interview formats, and practical preparation guidance.'],
      ['Lessons learned', 'Candidate reflections and actionable takeaways from real interview experiences.'],
    ]

  return <main className="section-landing-page">
    <div className="section-landing-content">
      <header className="section-landing-hero">
        <span className="section-eyebrow">{section.label.toUpperCase()} · LEARNING COLLECTION</span>
        <h1>{section.label}</h1>
        <p>{section.description}</p>
        {!isComingSoon && <span className="section-topic-total">{totalTopics} learning topics</span>}
      </header>

      {isComingSoon ? <section className="coming-soon-panel">
        <span className="coming-soon-pill">Coming Soon</span>
        <h2>{isAiAssisted ? 'Practical AI workflows for engineers' : 'Real interview experiences, clearly organized'}</h2>
        <p>{isAiAssisted
          ? 'This section will bring together useful, responsible ways to use AI throughout everyday software engineering.'
          : 'This section will share structured interview journeys, role context, and lessons candidates can use to prepare.'
        }</p>
        <div className="coming-soon-cards">{upcoming.map(([title, description]) => <article className="coming-soon-card" key={title}><span className="coming-soon-dot"/><h3>{title}</h3><p>{description}</p></article>)}</div>
      </section> : <>
        <div className="section-landing-heading"><div><span className="section-eyebrow">BROWSE BY COLLECTION</span><h2>Choose where to begin</h2></div><p>Each card opens a focused collection with its guides and learning material.</p></div>
        <div className="section-card-grid">{cards.map((card, index) => {
          const Icon = index % 3 === 0 ? MapIcon : index % 3 === 1 ? BookOpen : Braces
          return <NavLink to={`/${sectionSlug}/${card.slug}`} className="section-card" key={card.key}>
            <div className="section-card-top"><span className="section-card-icon"><Icon size={19}/></span><span className="section-card-count">{card.count} {card.count === 1 ? 'topic' : 'topics'}</span></div>
            <h3>{card.title}</h3>
            <p>{card.summary}</p>
            <span className="section-card-link">Open collection <ArrowRight size={15}/></span>
          </NavLink>
        })}</div>
        {sectionSlug === 'companies' && <aside className="company-coming-note"><Building2 size={17}/><span><strong>More companies to be added.</strong> The company interview library will continue to grow with new roles and hiring guides.</span></aside>}
      </>}
    </div>
  </main>
}

function LeftSidebar({ sectionSlug, activeTopicSlug, open, setOpen }: { sectionSlug: string; activeTopicSlug: string; open: boolean; setOpen: (v: boolean) => void }) {
  const section = getSection(sectionSlug)
  const sectionTopics = getTopicsForSection(sectionSlug)
  const activeTopic = getTopic(sectionSlug, activeTopicSlug)
  const [filter, setFilter] = useState('')
  const [difficulty, setDifficulty] = useState('All')
  const [topicView, setTopicView] = useState<'all' | 'important' | 'revision'>('all')
  const activeFolders = activeTopic?.folderPath.map((_, index) => {
    const path = activeTopic.folderPath.slice(0, index + 1).join('/')
    return [path, true]
  }) || []
  const defaultExpanded = Object.fromEntries(activeFolders)
  const [folderExpansion, setFolderExpansion] = useState<{ topicSlug: string; folders: Record<string, boolean> }>({
    topicSlug: activeTopicSlug,
    folders: defaultExpanded,
  })
  const expanded = folderExpansion.topicSlug === activeTopicSlug ? folderExpansion.folders : defaultExpanded
  const setExpanded = (update: (old: Record<string, boolean>) => Record<string, boolean>) => {
    setFolderExpansion({ topicSlug: activeTopicSlug, folders: update(expanded) })
  }
  const [progressVersion, setProgressVersion] = useState(0)
  useEffect(() => {
    const refreshProgress = () => setProgressVersion((version) => version + 1)
    window.addEventListener(PROGRESS_UPDATED_EVENT, refreshProgress)
    window.addEventListener('storage', refreshProgress)
    return () => {
      window.removeEventListener(PROGRESS_UPDATED_EVENT, refreshProgress)
      window.removeEventListener('storage', refreshProgress)
    }
  }, [])
  const topicStatuses = useMemo(() => new Map(topics.map((topic) => [
    topicKey(topic),
    getTopicStatus(topic.section, topic.slug),
  ])), [progressVersion])
  const importantKeys = useMemo(() => new Set(topics
    .filter((topic) => isTopicImportant(topic.section, topic.slug))
    .map(topicKey)), [progressVersion])
  const viewTopics = topicView === 'all'
    ? sectionTopics
    : topics.filter((topic) => topicView === 'important'
      ? importantKeys.has(topicKey(topic))
      : topicStatuses.get(topicKey(topic)) === 'revision')
  const visibleTopics = viewTopics.filter((topic) =>
    topic.frontmatter.title.toLowerCase().includes(filter.toLowerCase())
    && (difficulty === 'All' || topic.frontmatter.difficulty === difficulty),
  )
  const { folders, rootTopics } = buildTopicTree(topicView === 'all' ? visibleTopics : [])
  const savedTopicGroups = topicView === 'all' ? [] : visibleTopics.reduce<Record<string, Topic[]>>((groups, topic) => {
    groups[topic.section] = [...(groups[topic.section] || []), topic]
    return groups
  }, {})
  const mastered = sectionTopics.filter((topic) => topicStatuses.get(topicKey(topic)) === 'mastered').length
  const sectionRevision = sectionTopics.filter((topic) => topicStatuses.get(topicKey(topic)) === 'revision').length
  const revision = [...topicStatuses.values()].filter((status) => status === 'revision').length
  const importantCount = importantKeys.size
  const percent = sectionTopics.length ? Math.round((mastered / sectionTopics.length) * 100) : 0
  const heading = topicView === 'all' ? section?.label : topicView === 'important' ? 'Important Topics' : 'Revision Queue'
  return <aside className={`left-sidebar ${open ? 'open' : 'closed'}`}>
    <button className="collapse-edge left-collapse" onClick={() => setOpen(!open)} aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}>{open ? <ChevronLeft size={15}/> : <ChevronRight size={15}/>}</button>
    {open && <div className="sidebar-inner">
      <div className="sidebar-heading"><span>{heading}</span><span>{viewTopics.length} topics</span></div>
      <div className="sidebar-search"><Search size={14}/><input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter topics…"/></div>
      <div className="filter-row">{['All','Easy','Medium','Hard'].map((item) => <button key={item} onClick={() => setDifficulty(item)} className={difficulty === item ? 'selected' : ''}>{item}</button>)}</div>
      <div className="sidebar-views" role="tablist" aria-label="Topic lists">
        <button type="button" role="tab" aria-selected={topicView === 'all'} className={topicView === 'all' ? 'selected' : ''} onClick={() => setTopicView('all')}>All <span>{sectionTopics.length}</span></button>
        <button type="button" role="tab" aria-selected={topicView === 'important'} className={topicView === 'important' ? 'selected important' : ''} onClick={() => setTopicView('important')}>Important <span>{importantCount}</span></button>
        <button type="button" role="tab" aria-selected={topicView === 'revision'} className={topicView === 'revision' ? 'selected revision' : ''} onClick={() => setTopicView('revision')}>Revision <span>{revision}</span></button>
      </div>
      {topicView === 'all' && <div className="progress-block">
        <div className="progress-label"><span>Progress</span><strong>{mastered} mastered · {sectionRevision} revision</strong></div>
        <div className="progress-track"><div style={{ width: `${percent}%` }}/></div>
      </div>}
      <div className="topic-tree">
        {topicView === 'all' ? <>
          {rootTopics.length > 0 && <TopicLinks items={rootTopics} />}
          <FolderGroups folders={folders} expanded={expanded} setExpanded={setExpanded} />
        </> : Object.entries(savedTopicGroups).map(([savedSection, items]) => <div className="saved-topic-group" key={savedSection}>
          <div className="saved-topic-heading">{getSection(savedSection)?.label || savedSection}</div>
          <TopicLinks items={items} />
        </div>)}
      </div>
    </div>}
  </aside>
}

function RightToc({ open, setOpen, mobileOpen, setMobileOpen }: { open: boolean; setOpen: (v: boolean) => void; mobileOpen: boolean; setMobileOpen: (v: boolean) => void }) {
  const [headings, setHeadings] = useState<{ id: string; text: string; level: number }[]>([])
  const [active, setActive] = useState('')
  const location = useLocation()
  useEffect(() => {
    const updateHeadings = () => {
      const nodes = Array.from(document.querySelectorAll('.markdown-body h2, .markdown-body h3'))
      const next = nodes.map((node) => ({ id: node.id, text: node.textContent || '', level: Number(node.tagName.slice(1)) }))
      setHeadings(next)
      setActive(next[0]?.id || '')
    }
    const timer = window.setTimeout(updateHeadings, 100)
    window.addEventListener('markdown-content-updated', updateHeadings)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('markdown-content-updated', updateHeadings)
    }
  }, [location.pathname])
  useEffect(() => { const observer = new IntersectionObserver((entries) => { const visible = entries.find((entry) => entry.isIntersecting); if (visible) setActive((visible.target as HTMLElement).id) }, { rootMargin: '-100px 0px -70% 0px' }); document.querySelectorAll('.markdown-body h2, .markdown-body h3').forEach((el) => observer.observe(el)); return () => observer.disconnect() }, [location.pathname, headings])
  return <aside className={`right-toc ${open ? 'open' : 'closed'} ${mobileOpen ? 'mobile-open' : ''}`}><button className="collapse-edge right-collapse" onClick={() => { if (window.innerWidth < 768) setMobileOpen(false); else setOpen(!open) }} aria-label={open ? 'Collapse table of contents' : 'Expand table of contents'}>{open ? <ChevronRight size={15}/> : <ChevronLeft size={15}/>}</button>{open && <div className="toc-inner"><div className="toc-title">On this page</div><nav>{headings.map((heading) => <a key={heading.id} href={`#${heading.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(heading.id)?.scrollIntoView({ behavior: 'smooth' }) }} className={`${active === heading.id ? 'active' : ''} level-${heading.level}`}>{heading.text}</a>)}</nav></div>}</aside>
}

function SearchModal({ open, close }: { open: boolean; close: () => void }) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const searchableTopics = topics.filter((topic) => topic.section !== 'ai-assisted' && topic.section !== 'experiences')
  const results = query ? searchableTopics.filter((topic) => `${topic.frontmatter.title} ${topic.frontmatter.tags?.join(' ') || ''} ${topic.frontmatter.subsection || ''}`.toLowerCase().includes(query.toLowerCase())).slice(0, 8) : searchableTopics.slice(0, 6)
  useEffect(() => { const handler = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open ? close() : setQuery('') } }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler) }, [open, close])
  if (!open) return null
  return <div className="search-overlay" onMouseDown={close}><div className="search-modal" onMouseDown={(e) => e.stopPropagation()}><div className="search-modal-input"><Search size={18}/><input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search topics, patterns, companies…"/><button onClick={close}>ESC</button></div><div className="search-results">{results.map((topic) => <button key={`${topic.section}/${topic.slug}`} onClick={() => { navigate(`/${topic.section}/${topic.slug}`); close(); setQuery('') }}><div><strong>{topic.frontmatter.title}</strong><span>{topic.frontmatter.subsection || topic.section}</span></div><ChevronRight size={15}/></button>)}</div></div></div>
}

function getTopicNotes(section: string, slug: string) {
  const key = `notes:${section}/${slug}`
  const current = getProgressValue(key)
  if (current !== null || !slug.includes('/')) return current || ''

  const legacySlug = slug.slice(slug.lastIndexOf('/') + 1)
  const legacyKeys = [`notes:${section}/${legacySlug}`]
  if (slug.startsWith('10-roadmap-40-problems/')) {
    legacyKeys.push(`notes:${section}/10-roadmap-40-problems/${legacySlug}`)
  }
  const legacy = legacyKeys.map((candidate) => getProgressValue(candidate)).find((value) => value !== null) ?? null
  if (legacy !== null) setProgressValue(key, legacy)
  return legacy || ''
}

function TopicPage({ setRightOpenMobile }: { setRightOpenMobile: (v: boolean) => void }) {
  const params = useParams()
  const location = useLocation()
  const section = params.section
  const slug = params['*'] || params.slug
  const topic = getTopic(section || '', slug || '')
  const [status, setStatus] = useState<TopicStatus>(() => topic ? getTopicStatus(topic.section, topic.slug) : 'unsolved')
  const [important, setImportant] = useState(() => topic ? isTopicImportant(topic.section, topic.slug) : false)
  const [notesOpen, setNotesOpen] = useState(false)
  const [notes, setNotes] = useState(() => topic ? getTopicNotes(topic.section, topic.slug) : '')
  const [highlightMessage, setHighlightMessage] = useState('')

  const navigateTopic = useNavigate()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  useEffect(() => {
    if (topic) {
      setStatus(getTopicStatus(topic.section, topic.slug))
      setImportant(isTopicImportant(topic.section, topic.slug))
      setNotes(getTopicNotes(topic.section, topic.slug))
      setNotesOpen(false)
    }
  }, [topic])

  if (!topic) return <Navigate to={`/${section}`} replace />
  const canonicalPath = `/${topic.section}/${topic.slug}`
  if (location.pathname !== canonicalPath) return <Navigate to={canonicalPath} replace />

  const cycleStatus = () => setStatus(cycleTopicStatus(topic.section, topic.slug))
  const toggleRevision = () => {
    const nextStatus: TopicStatus = status === 'revision' ? 'unsolved' : 'revision'
    setTopicStatus(topic.section, topic.slug, nextStatus)
    setStatus(nextStatus)
  }
  const toggleImportant = () => {
    const nextImportant = !important
    setTopicImportant(topic.section, topic.slug, nextImportant)
    setImportant(nextImportant)
  }
  const saveNotes = (value: string) => {
    setNotes(value)
    setProgressValue(`notes:${topic.section}/${topic.slug}`, value)
    window.dispatchEvent(new Event(PROGRESS_UPDATED_EVENT))
  }
  const saveSelectedHighlight = () => {
    const selection = window.getSelection()
    const text = selection?.toString().trim() || ''
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null
    const articleBody = document.querySelector('.markdown-body')
    if (!text || !range || !articleBody?.contains(range.commonAncestorContainer)) {
      setHighlightMessage('Select a passage in this article first.')
      return
    }

    const stored = loadStudyDesk()
    if (stored.error) {
      setHighlightMessage(stored.error)
      return
    }

    try {
      saveStudyDesk({
        ...stored.data,
        highlights: [{
          id: createStudyDeskId(),
          text,
          note: '',
          createdAt: new Date().toISOString(),
          source: { section: topic.section, slug: topic.slug, title: topic.frontmatter.title },
        }, ...stored.data.highlights],
      })
      selection?.removeAllRanges()
      setHighlightMessage('Highlight saved in My Study Desk.')
    } catch (error) {
      setHighlightMessage(error instanceof Error ? error.message : 'Could not save this highlight.')
    }
  }
  const wordCount = topic.markdown.replace(/[`*_#>|\-]/g, ' ').split(/\s+/).filter(Boolean).length
  const readingTime = Math.max(1, Math.ceil(wordCount / 220))
  const sectionTopics = getTopicsForSection(topic.section)
  const index = sectionTopics.findIndex((item) => item.section === topic.section && item.slug === topic.slug)
  const previous = index > 0 ? sectionTopics[index - 1] : null
  const next = index >= 0 && index < sectionTopics.length - 1 ? sectionTopics[index + 1] : null

  const previousLabel = previous ? `/${previous.section}/${previous.slug}` : ''
  const nextLabel = next ? `/${next.section}/${next.slug}` : ''

  const statusLabel = status === 'mastered' ? 'Mastered' : status === 'revision' ? 'Needs Revision' : 'Unsolved'

  return <article className="reader">
    <div className="reader-toolbar">
      <button className="mobile-toc-button" onClick={() => setRightOpenMobile(true)}>On this page</button>
      <div className="article-actions">
        <button className={`status-pill ${status}`} onClick={cycleStatus} title="Cycle: Unsolved → Needs Revision → Mastered"><span />{statusLabel}</button>
        <button className={`tool-button ${important ? 'selected important-toggle' : ''}`} onClick={toggleImportant} aria-pressed={important}><Star size={14}/>{important ? 'Important' : 'Mark Important'}</button>
        <button className={`tool-button ${status === 'revision' ? 'selected revision-toggle' : ''}`} onClick={toggleRevision} aria-pressed={status === 'revision'}><RotateCcw size={14}/>{status === 'revision' ? 'Remove Revision' : 'Add to Revision'}</button>
        <button className="tool-button" onClick={() => setNotesOpen((value) => !value)}><StickyNote size={14}/>Notes</button>
        <button className="tool-button" onClick={saveSelectedHighlight}><Highlighter size={14}/>Highlight</button>
        <button className="tool-button" onClick={() => window.print()}><Printer size={14}/>Export PDF</button>
      </div>
    </div>
    {highlightMessage && <p className="highlight-feedback" aria-live="polite">{highlightMessage}</p>}
    {notesOpen && <aside className="scratchpad"><div className="scratchpad-heading"><span><StickyNote size={14}/> Personal notes</span><button onClick={() => setNotesOpen(false)}>Close</button></div><textarea value={notes} onChange={(event) => saveNotes(event.target.value)} placeholder="Capture brute-force ideas, edge cases, or interview cues…" /></aside>}
    <h1>{topic.frontmatter.title}</h1>
    <div className="metadata-bar"><div className="badges">{topic.frontmatter.difficulty && <span className={`badge ${topic.frontmatter.difficulty.toLowerCase()}`}>{topic.frontmatter.difficulty}</span>}{topic.frontmatter.companies?.map((item) => <span className="badge company" key={item}>{item}</span>)}{topic.frontmatter.tags?.map((item) => <span className="badge tag" key={item}>{item}</span>)}</div><span className="reading-time"><FileText size={13}/>{readingTime} min read</span></div>
    {(topic.frontmatter.timeComplexity || topic.frontmatter.spaceComplexity) && <div className="metrics"><div><span>Time complexity</span><strong>{topic.frontmatter.timeComplexity || '—'}</strong></div><div><span>Space complexity</span><strong>{topic.frontmatter.spaceComplexity || '—'}</strong></div></div>}
    <div className="markdown-body"><MarkdownRenderer markdown={topic.markdown} storageKey={`milestones:${topic.section}/${topic.slug}`}/></div>
    <nav className="topic-navigation">{previous ? <button onClick={() => navigateTopic(previousLabel)}><span>← Previous</span><strong>{previous.frontmatter.title}</strong></button> : <div />}<div className="nav-spacer" />{next ? <button onClick={() => navigateTopic(nextLabel)}><span>Next →</span><strong>{next.frontmatter.title}</strong></button> : <div />}</nav>
  </article>
}

function SectionPage({ leftOpen, setLeftOpen, rightOpen, setRightOpen, rightMobileOpen, setRightMobileOpen }: { leftOpen: boolean; setLeftOpen: (v: boolean) => void; rightOpen: boolean; setRightOpen: (v: boolean) => void; rightMobileOpen: boolean; setRightMobileOpen: (v: boolean) => void }) {
  const params = useParams()
  const sectionSlug = params.section || 'roadmap'
  const slug = params['*'] || params.slug
  const sectionConfig = getSection(sectionSlug)
  if (!sectionConfig) return <Navigate to="/roadmap" replace />
  const isComingSoon = sectionSlug === 'ai-assisted' || sectionSlug === 'experiences'
  if (isComingSoon && slug) return <Navigate to={`/${sectionSlug}`} replace />
  if (!slug || isComingSoon) return <SectionLandingPage sectionSlug={sectionSlug}/>
  return <><LeftSidebar sectionSlug={sectionSlug} activeTopicSlug={slug} open={leftOpen} setOpen={setLeftOpen}/><main className="center-pane"><TopicPage setRightOpenMobile={setRightMobileOpen}/></main><RightToc open={rightOpen} setOpen={setRightOpen} mobileOpen={rightMobileOpen} setMobileOpen={setRightMobileOpen}/></>
}

function AppContent({ uid }: { uid: string | null }) {
  const location = useLocation()
  const isMobile = useMobileLayout()
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark')
  const [leftOpen, setLeftOpen] = useState(() => localStorage.getItem('sidebar-open-v2') === 'true')
  const [collapsedSidebarPath, setCollapsedSidebarPath] = useState('')
  const [mobileSidebar, setMobileSidebar] = useState<{ pathname: string; open: boolean }>({ pathname: location.pathname, open: false })
  const isTopicRoute = location.pathname.split('/').filter(Boolean).length > 1
  const [rightOpen, setRightOpen] = useState(() => window.innerWidth >= 768 ? localStorage.getItem('toc-open') !== 'false' : false)
  const [rightMobileOpen, setRightMobileOpenState] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [progress, setProgress] = useState(() => loadLocalProgressState(uid))
  const [syncWarning, setSyncWarning] = useState('')
  const importRef = useRef<HTMLInputElement>(null)
  const retryUploadRef = useRef<() => void>(() => {})
  const sidebarOpen = isMobile
    ? mobileSidebar.pathname === location.pathname && mobileSidebar.open
    : isTopicRoute ? collapsedSidebarPath !== location.pathname : leftOpen
  const setSidebarOpen = (open: boolean) => {
    if (isMobile) {
      setMobileSidebar({ pathname: location.pathname, open })
      if (open) setRightMobileOpenState(false)
      return
    }
    if (isTopicRoute) {
      setCollapsedSidebarPath(open ? '' : location.pathname)
      return
    }
    setLeftOpen(open)
  }
  const setRightMobileOpen = (open: boolean) => {
    if (isMobile && open) setMobileSidebar({ pathname: location.pathname, open: false })
    setRightMobileOpenState(open)
  }

  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('theme', theme) }, [theme])
  useEffect(() => {
    const refreshProgress = () => setProgress(captureLocalProgressChange(location.pathname, uid))
    const refreshSyncState = () => setProgress(loadLocalProgressState(uid))
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === getProgressStorageKey(uid)) {
        refreshSyncState()
        return
      }
      if (isProgressStorageKey(event.key, uid)) refreshProgress()
    }
    window.addEventListener(PROGRESS_UPDATED_EVENT, refreshProgress)
    window.addEventListener(PROGRESS_SYNC_STATE_EVENT, refreshSyncState)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(PROGRESS_UPDATED_EVENT, refreshProgress)
      window.removeEventListener(PROGRESS_SYNC_STATE_EVENT, refreshSyncState)
      window.removeEventListener('storage', onStorage)
    }
  }, [location.pathname, uid])
  useEffect(() => {
    updateLastVisited(location.pathname, uid)
  }, [location.pathname, uid])
  useEffect(() => localStorage.setItem('sidebar-open-v2', String(leftOpen)), [leftOpen])
  useEffect(() => localStorage.setItem('toc-open', String(rightOpen)), [rightOpen])
  useEffect(() => { const handler = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true) } }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler) }, [])

  const showToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 3200)
  }

  const reportSyncWarning = useCallback((message: string) => setSyncWarning(message), [])
  const dismissSyncWarning = useCallback(() => setSyncWarning(''), [])
  const registerRetry = useCallback((retry: () => void) => {
    retryUploadRef.current = retry
  }, [])

  const downloadSyncBackup = () => {
    const blob = new Blob([JSON.stringify(makeProgressBackup(progress), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `sde-playbook-progress-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    showToast('Progress backup exported')
  }

  const exportProgress = () => {
    const backup = collectProgressBackup(uid)
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const date = new Date().toISOString().slice(0, 10)
    link.href = url
    link.download = `prep-progress-backup-${date}.json`
    link.click()
    URL.revokeObjectURL(url)
    showToast('Local backup exported')
  }

  const importProgress = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      mergeProgressBackup(JSON.parse(await file.text()), uid)
      showToast('Progress backup imported')
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not import backup')
    } finally {
      event.target.value = ''
    }
  }

  return <div className="app-shell">
    <Header
      theme={theme}
      setTheme={setTheme}
      openSearch={() => setSearchOpen(true)}
      onExport={exportProgress}
      onImport={() => importRef.current?.click()}
      progress={progress}
      setProgress={setProgress}
      onSyncWarning={reportSyncWarning}
      dismissSyncWarning={dismissSyncWarning}
      registerRetry={registerRetry}
      onImportComplete={() => showToast('Progress backup restored locally')}
    />
    <input ref={importRef} className="hidden-file-input" type="file" accept="application/json,.json" onChange={importProgress}/>
    {syncWarning && <aside className="sync-warning-banner" role="alert">
      <AlertCircle size={18}/>
      <div><strong>Cloud sync limit reached or service temporarily unavailable.</strong><p>Your progress is safely stored locally on this device—please try “Upload to Cloud” again later.</p><small>{syncWarning}</small></div>
      <button onClick={() => retryUploadRef.current()}><RefreshCw size={14}/>Retry Upload</button>
      <button onClick={downloadSyncBackup}><Download size={14}/>Download JSON Backup</button>
      <button className="sync-warning-close" aria-label="Dismiss cloud sync warning" onClick={dismissSyncWarning}><X size={15}/></button>
    </aside>}
    <div className="layout-grid"><Routes><Route path="/" element={<LandingPage/>}/><Route path="/workspace" element={<StudyDesk/>}/><Route path="/:section/*" element={<SectionPage leftOpen={sidebarOpen} setLeftOpen={setSidebarOpen} rightOpen={rightOpen} setRightOpen={setRightOpen} rightMobileOpen={rightMobileOpen} setRightMobileOpen={setRightMobileOpen}/>}/><Route path="/:section" element={<SectionPage leftOpen={sidebarOpen} setLeftOpen={setLeftOpen} rightOpen={rightOpen} setRightOpen={setRightOpen} rightMobileOpen={rightMobileOpen} setRightMobileOpen={setRightMobileOpen}/>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></div>
    <footer><strong>SDE Playbook</strong><span>Sahil Jasuja</span><a href="https://www.linkedin.com/in/sahiljasuja01/" target="_blank" rel="noreferrer">LinkedIn</a></footer>
    <SearchModal open={searchOpen} close={() => setSearchOpen(false)}/>{toast && <div className="toast">{toast}</div>}
  </div>
}

function AppShell() {
  const { ready, user } = useAuth()
  if (!ready) return <div className="app-auth-loading" role="status">Loading your saved progress…</div>
  const uid = user?.uid ?? null
  return <AppContent key={uid || 'guest'} uid={uid}/>
}

export default function App() { return <AuthProvider><BrowserRouter basename={import.meta.env.BASE_URL}><AppShell/></BrowserRouter></AuthProvider> }
