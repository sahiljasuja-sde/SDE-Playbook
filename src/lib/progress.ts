import { STUDY_DESK_STORAGE_KEY } from './studyDesk'

export type TopicStatus = 'unsolved' | 'revision' | 'mastered'

export const STATUS_KEY_PREFIX = 'status:'
export const IMPORTANT_KEY_PREFIX = 'important:'
export const PROGRESS_UPDATED_EVENT = 'sde-playbook-progress-updated'

export function topicStatusKey(section: string, slug: string) {
  return `${STATUS_KEY_PREFIX}${section}/${slug}`
}

export function isTopicImportant(section: string, slug: string) {
  return localStorage.getItem(`${IMPORTANT_KEY_PREFIX}${section}/${slug}`) === 'true'
}

export function setTopicImportant(section: string, slug: string, important: boolean) {
  const key = `${IMPORTANT_KEY_PREFIX}${section}/${slug}`
  if (important) localStorage.setItem(key, 'true')
  else localStorage.removeItem(key)
  window.dispatchEvent(new Event(PROGRESS_UPDATED_EVENT))
}

export function getTopicStatus(section: string, slug: string): TopicStatus {
  const key = topicStatusKey(section, slug)
  const stored = localStorage.getItem(key)
  if (stored === 'revision' || stored === 'mastered' || stored === 'unsolved') return stored

  const legacySlug = slug.includes('/') ? slug.slice(slug.lastIndexOf('/') + 1) : ''
  const legacySlugs = legacySlug ? [legacySlug] : []
  if (slug.startsWith('10-roadmap-40-problems/')) {
    legacySlugs.push(`10-roadmap-40-problems/${legacySlug}`)
  }
  for (const candidate of legacySlugs) {
    const movedStatus = localStorage.getItem(topicStatusKey(section, candidate))
    if (movedStatus === 'revision' || movedStatus === 'mastered' || movedStatus === 'unsolved') {
      setTopicStatus(section, slug, movedStatus)
      return movedStatus
    }
  }

  const legacy = [
    `complete:${section}/${slug}`,
    ...legacySlugs.map((candidate) => `complete:${section}/${candidate}`),
  ].map((candidate) => localStorage.getItem(candidate)).find((value) => value !== null) ?? null
  if (legacy === 'true') {
    setTopicStatus(section, slug, 'mastered')
    return 'mastered'
  }
  if (legacy === 'false' || legacy !== null) {
    setTopicStatus(section, slug, 'unsolved')
  }
  return 'unsolved'
}

export function setTopicStatus(section: string, slug: string, status: TopicStatus) {
  localStorage.setItem(topicStatusKey(section, slug), status)
  localStorage.setItem(`complete:${section}/${slug}`, String(status === 'mastered'))
}

export function cycleTopicStatus(section: string, slug: string): TopicStatus {
  const current = getTopicStatus(section, slug)
  const next: TopicStatus = current === 'unsolved' ? 'revision' : current === 'revision' ? 'mastered' : 'unsolved'
  setTopicStatus(section, slug, next)
  window.dispatchEvent(new Event(PROGRESS_UPDATED_EVENT))
  return next
}

export function collectProgressBackup() {
  const statuses: Record<string, TopicStatus> = {}
  const important: Record<string, boolean> = {}
  const milestones: Record<string, boolean[]> = {}
  const notes: Record<string, string> = {}
  const studyDesk = localStorage.getItem(STUDY_DESK_STORAGE_KEY)

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key) continue
    if (key.startsWith(STATUS_KEY_PREFIX)) {
      const value = localStorage.getItem(key)
      if (value === 'unsolved' || value === 'revision' || value === 'mastered') {
        statuses[key.slice(STATUS_KEY_PREFIX.length)] = value
      }
    } else if (key.startsWith(IMPORTANT_KEY_PREFIX)) {
      if (localStorage.getItem(key) === 'true') important[key.slice(IMPORTANT_KEY_PREFIX.length)] = true
    } else if (key.startsWith('milestones:')) {
      try { milestones[key.slice('milestones:'.length)] = JSON.parse(localStorage.getItem(key) || '[]') } catch { /* ignore invalid milestone data */ }
    } else if (key.startsWith('notes:')) {
      notes[key.slice('notes:'.length)] = localStorage.getItem(key) || ''
    }
  }

  return {
    schema: 'sde-playbook-progress',
    version: 1,
    exportedAt: new Date().toISOString(),
    statuses,
    important,
    milestones,
    notes,
    studyDesk,
  }
}

export function mergeProgressBackup(data: unknown) {
  if (!data || typeof data !== 'object') throw new Error('Backup must be a JSON object.')
  const backup = data as Record<string, unknown>
  if (backup.schema !== 'sde-playbook-progress' || typeof backup.statuses !== 'object') {
    throw new Error('This does not appear to be a valid SDE Playbook progress backup.')
  }

  let studyDesk: string | undefined
  if (typeof backup.studyDesk === 'string') {
    let parsed: unknown
    try {
      parsed = JSON.parse(backup.studyDesk)
    } catch {
      throw new Error('Study desk backup is not valid JSON.')
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new Error('Study desk backup must be an object.')
    }
    studyDesk = backup.studyDesk
  }

  const statuses = backup.statuses as Record<string, unknown>
  Object.entries(statuses).forEach(([route, status]) => {
    if (status === 'unsolved' || status === 'revision' || status === 'mastered') {
      localStorage.setItem(`${STATUS_KEY_PREFIX}${route}`, status)
      const slash = route.lastIndexOf('/')
      if (slash > -1) {
        const section = route.slice(0, slash)
        const slug = route.slice(slash + 1)
        localStorage.setItem(`complete:${section}/${slug}`, String(status === 'mastered'))
      }
    }
  })

  if (backup.important && typeof backup.important === 'object') {
    Object.entries(backup.important as Record<string, unknown>).forEach(([route, important]) => {
      const key = `${IMPORTANT_KEY_PREFIX}${route}`
      if (important === true) localStorage.setItem(key, 'true')
      else if (important === false) localStorage.removeItem(key)
    })
  }

  if (backup.milestones && typeof backup.milestones === 'object') {
    Object.entries(backup.milestones as Record<string, unknown>).forEach(([topic, values]) => {
      if (Array.isArray(values)) localStorage.setItem(`milestones:${topic}`, JSON.stringify(values))
    })
  }

  if (backup.notes && typeof backup.notes === 'object') {
    Object.entries(backup.notes as Record<string, unknown>).forEach(([topic, note]) => {
      if (typeof note === 'string') localStorage.setItem(`notes:${topic}`, note)
    })
  }

  if (studyDesk) localStorage.setItem(STUDY_DESK_STORAGE_KEY, studyDesk)
  window.dispatchEvent(new Event(PROGRESS_UPDATED_EVENT))
}
