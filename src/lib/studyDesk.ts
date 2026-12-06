import { PROGRESS_UPDATED_EVENT } from './progressEvents'
import { getProgressValue, setProgressValue } from './progressStorage'

export const STUDY_DESK_STORAGE_KEY = 'study-desk:v1'

export interface WeeklyStudyBlock {
  id: string
  day: string
  time: string
  focus: string
}

export interface DatedStudyTask {
  id: string
  date: string
  focus: string
  completed: boolean
}

export interface NotebookNote {
  id: string
  title: string
  content: string
  updatedAt: string
}

export interface StudyHighlight {
  id: string
  text: string
  note: string
  createdAt: string
  source?: {
    section: string
    slug: string
    title: string
  }
}

export interface StudyDeskData {
  weeklySchedule: WeeklyStudyBlock[]
  datedTasks: DatedStudyTask[]
  notes: NotebookNote[]
  highlights: StudyHighlight[]
}

const EMPTY_STUDY_DESK: StudyDeskData = {
  weeklySchedule: [],
  datedTasks: [],
  notes: [],
  highlights: [],
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isWeeklyStudyBlock(value: unknown): value is WeeklyStudyBlock {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.day === 'string'
    && typeof value.time === 'string'
    && typeof value.focus === 'string'
}

function isDatedStudyTask(value: unknown): value is DatedStudyTask {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.date === 'string'
    && typeof value.focus === 'string'
    && typeof value.completed === 'boolean'
}

function isNotebookNote(value: unknown): value is NotebookNote {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.title === 'string'
    && typeof value.content === 'string'
    && typeof value.updatedAt === 'string'
}

function isStudyHighlight(value: unknown): value is StudyHighlight {
  if (!isRecord(value)
    || typeof value.id !== 'string'
    || typeof value.text !== 'string'
    || typeof value.note !== 'string'
    || typeof value.createdAt !== 'string') return false

  return value.source === undefined
    || (isRecord(value.source)
      && typeof value.source.section === 'string'
      && typeof value.source.slug === 'string'
      && typeof value.source.title === 'string')
}

export function loadStudyDesk(uid?: string | null): { data: StudyDeskData; error: string | null } {
  try {
    const stored = getProgressValue(STUDY_DESK_STORAGE_KEY, uid)
    if (stored === null) return { data: EMPTY_STUDY_DESK, error: null }

    const parsed: unknown = JSON.parse(stored)
    if (!isRecord(parsed)) throw new Error('Saved study desk data is not an object.')

    const weeklySchedule = Array.isArray(parsed.weeklySchedule) ? parsed.weeklySchedule.filter(isWeeklyStudyBlock) : []
    const datedTasks = Array.isArray(parsed.datedTasks) ? parsed.datedTasks.filter(isDatedStudyTask) : []
    const notes = Array.isArray(parsed.notes) ? parsed.notes.filter(isNotebookNote) : []
    const highlights = Array.isArray(parsed.highlights) ? parsed.highlights.filter(isStudyHighlight) : []
    const invalidItems = (Array.isArray(parsed.weeklySchedule) ? parsed.weeklySchedule.length - weeklySchedule.length : 0)
      + (Array.isArray(parsed.datedTasks) ? parsed.datedTasks.length - datedTasks.length : 0)
      + (Array.isArray(parsed.notes) ? parsed.notes.length - notes.length : 0)
      + (Array.isArray(parsed.highlights) ? parsed.highlights.length - highlights.length : 0)

    return {
      data: { weeklySchedule, datedTasks, notes, highlights },
      error: invalidItems ? `${invalidItems} invalid saved item(s) were skipped.` : null,
    }
  } catch (error) {
    return {
      data: EMPTY_STUDY_DESK,
      error: error instanceof Error ? `Could not load saved study desk data: ${error.message}` : 'Could not load saved study desk data.',
    }
  }
}

export function saveStudyDesk(data: StudyDeskData, uid?: string | null) {
  setProgressValue(STUDY_DESK_STORAGE_KEY, JSON.stringify(data), uid)
  window.dispatchEvent(new Event(PROGRESS_UPDATED_EVENT))
}

export function createStudyDeskId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}
