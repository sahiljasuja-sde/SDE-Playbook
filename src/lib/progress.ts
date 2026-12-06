import { STUDY_DESK_STORAGE_KEY } from './studyDesk'
import { PROGRESS_UPDATED_EVENT } from './progressEvents'
import {
  getProgressEntries,
  getProgressValue,
  removeProgressValue,
  setProgressValue,
} from './progressStorage'

export type TopicStatus = 'unsolved' | 'revision' | 'mastered'

export const STATUS_KEY_PREFIX = 'status:'
export const IMPORTANT_KEY_PREFIX = 'important:'
export { PROGRESS_UPDATED_EVENT } from './progressEvents'

export function topicStatusKey(section: string, slug: string) {
  return `${STATUS_KEY_PREFIX}${section}/${slug}`
}

export function isTopicImportant(section: string, slug: string) {
  return getProgressValue(`${IMPORTANT_KEY_PREFIX}${section}/${slug}`) === 'true'
}

export function setTopicImportant(section: string, slug: string, important: boolean) {
  const key = `${IMPORTANT_KEY_PREFIX}${section}/${slug}`
  if (important) setProgressValue(key, 'true')
  else removeProgressValue(key)
  window.dispatchEvent(new Event(PROGRESS_UPDATED_EVENT))
}

export function getTopicStatus(section: string, slug: string): TopicStatus {
  const key = topicStatusKey(section, slug)
  const stored = getProgressValue(key)
  if (stored === 'revision' || stored === 'mastered' || stored === 'unsolved') return stored

  const legacySlug = slug.includes('/') ? slug.slice(slug.lastIndexOf('/') + 1) : ''
  const legacySlugs = legacySlug ? [legacySlug] : []
  if (slug.startsWith('10-roadmap-40-problems/')) {
    legacySlugs.push(`10-roadmap-40-problems/${legacySlug}`)
  }
  for (const candidate of legacySlugs) {
    const movedStatus = getProgressValue(topicStatusKey(section, candidate))
    if (movedStatus === 'revision' || movedStatus === 'mastered' || movedStatus === 'unsolved') {
      setTopicStatus(section, slug, movedStatus)
      return movedStatus
    }
  }

  const legacy = [
    `complete:${section}/${slug}`,
    ...legacySlugs.map((candidate) => `complete:${section}/${candidate}`),
  ].map((candidate) => getProgressValue(candidate)).find((value) => value !== null) ?? null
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
  setProgressValue(topicStatusKey(section, slug), status)
  setProgressValue(`complete:${section}/${slug}`, String(status === 'mastered'))
  window.dispatchEvent(new Event(PROGRESS_UPDATED_EVENT))
}

export function cycleTopicStatus(section: string, slug: string): TopicStatus {
  const current = getTopicStatus(section, slug)
  const next: TopicStatus = current === 'unsolved' ? 'revision' : current === 'revision' ? 'mastered' : 'unsolved'
  setTopicStatus(section, slug, next)
  return next
}

export function collectProgressBackup(uid?: string | null) {
  const statuses: Record<string, TopicStatus> = {}
  const important: Record<string, boolean> = {}
  const milestones: Record<string, boolean[]> = {}
  const notes: Record<string, string> = {}
  const studyDesk = getProgressValue(STUDY_DESK_STORAGE_KEY, uid)

  getProgressEntries(uid).forEach(([key, value]) => {
    if (key.startsWith(STATUS_KEY_PREFIX)) {
      if (value === 'unsolved' || value === 'revision' || value === 'mastered') {
        statuses[key.slice(STATUS_KEY_PREFIX.length)] = value
      }
    } else if (key.startsWith(IMPORTANT_KEY_PREFIX)) {
      if (value === 'true') important[key.slice(IMPORTANT_KEY_PREFIX.length)] = true
    } else if (key.startsWith('milestones:')) {
      try { milestones[key.slice('milestones:'.length)] = JSON.parse(value) } catch { /* ignore invalid milestone data */ }
    } else if (key.startsWith('notes:')) {
      notes[key.slice('notes:'.length)] = value
    }
  })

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

function validateProgressBackup(data: unknown) {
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

  return { backup, studyDesk }
}

function applyProgressBackup(backup: Record<string, unknown>, studyDesk?: string, uid?: string | null) {
  const statuses = backup.statuses as Record<string, unknown>
  Object.entries(statuses).forEach(([route, status]) => {
    if (status === 'unsolved' || status === 'revision' || status === 'mastered') {
      setProgressValue(`${STATUS_KEY_PREFIX}${route}`, status, uid)
      const slash = route.lastIndexOf('/')
      if (slash > -1) {
        const section = route.slice(0, slash)
        const slug = route.slice(slash + 1)
        setProgressValue(`complete:${section}/${slug}`, String(status === 'mastered'), uid)
      }
    }
  })

  if (backup.important && typeof backup.important === 'object') {
    Object.entries(backup.important as Record<string, unknown>).forEach(([route, important]) => {
      const key = `${IMPORTANT_KEY_PREFIX}${route}`
      if (important === true) setProgressValue(key, 'true', uid)
      else if (important === false) removeProgressValue(key, uid)
    })
  }

  if (backup.milestones && typeof backup.milestones === 'object') {
    Object.entries(backup.milestones as Record<string, unknown>).forEach(([topic, values]) => {
      if (Array.isArray(values)) setProgressValue(`milestones:${topic}`, JSON.stringify(values), uid)
    })
  }

  if (backup.notes && typeof backup.notes === 'object') {
    Object.entries(backup.notes as Record<string, unknown>).forEach(([topic, note]) => {
      if (typeof note === 'string') setProgressValue(`notes:${topic}`, note, uid)
    })
  }

  if (studyDesk) setProgressValue(STUDY_DESK_STORAGE_KEY, studyDesk, uid)
  window.dispatchEvent(new Event(PROGRESS_UPDATED_EVENT))
}

export function mergeProgressBackup(data: unknown, uid?: string | null) {
  const { backup, studyDesk } = validateProgressBackup(data)
  applyProgressBackup(backup, studyDesk, uid)
}

export function replaceProgressBackup(data: unknown, uid?: string | null) {
  const { backup, studyDesk } = validateProgressBackup(data)
  const keysToRemove = getProgressEntries(uid).map(([key]) => key).filter((key) =>
    key.startsWith(STATUS_KEY_PREFIX)
    || key.startsWith(IMPORTANT_KEY_PREFIX)
    || key.startsWith('complete:')
    || key.startsWith('milestones:')
    || key.startsWith('notes:')
    || key === STUDY_DESK_STORAGE_KEY,
  )
  keysToRemove.forEach((key) => removeProgressValue(key, uid))
  applyProgressBackup(backup, studyDesk, uid)
}
