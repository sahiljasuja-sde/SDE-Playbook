import {
  collectProgressBackup,
  replaceProgressBackup,
  type TopicStatus,
} from './progress'
import { PROGRESS_SYNC_STATE_EVENT } from './progressEvents'
import { getProgressStorageKey, initializeProgressStorage } from './progressStorage'

export const PROGRESS_SYNC_BACKUP_SCHEMA = 'sde-playbook-progress-sync'

export interface ProgressMetadata {
  lastLocalUpdatedAt: string | null
  lastCloudSyncedAt: string | null
  hasUnsyncedChanges: boolean
}

export interface ProgressState {
  version: 1
  completedItems: Record<string, string>
  revisionItems: Record<string, string>
  topicStatuses: Record<string, TopicStatus>
  importantItems: Record<string, true>
  topicNotes: Record<string, string>
  checklistItems: Record<string, boolean[]>
  studyDesk: unknown | null
  lastVisited: string
  metadata: ProgressMetadata
}

export interface ProgressBackup {
  schema: typeof PROGRESS_SYNC_BACKUP_SCHEMA
  version: 1
  exportedAt: string
  progress: ProgressState
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isStringRecord = (value: unknown): value is Record<string, string> =>
  isRecord(value) && Object.values(value).every((item) => typeof item === 'string')

function isBoolArrayRecord(value: unknown): value is Record<string, boolean[]> {
  return isRecord(value) && Object.values(value).every((item) =>
    Array.isArray(item) && item.every((entry) => typeof entry === 'boolean'))
}

function isStatusRecord(value: unknown): value is Record<string, TopicStatus> {
  return isRecord(value) && Object.values(value).every((item) =>
    item === 'unsolved' || item === 'revision' || item === 'mastered')
}

function isTrueRecord(value: unknown): value is Record<string, true> {
  return isRecord(value) && Object.values(value).every((item) => item === true)
}

export function isProgressState(value: unknown): value is ProgressState {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.metadata)) return false
  const metadata = value.metadata
  const timestampOrNull = (item: unknown) => item === null || typeof item === 'string'
  return isStringRecord(value.completedItems)
    && isStringRecord(value.revisionItems)
    && isStatusRecord(value.topicStatuses)
    && isTrueRecord(value.importantItems)
    && isStringRecord(value.topicNotes)
    && isBoolArrayRecord(value.checklistItems)
    && (value.studyDesk === null || isRecord(value.studyDesk))
    && typeof value.lastVisited === 'string'
    && value.lastVisited.startsWith('/')
    && !value.lastVisited.startsWith('//')
    && timestampOrNull(metadata.lastLocalUpdatedAt)
    && timestampOrNull(metadata.lastCloudSyncedAt)
    && typeof metadata.hasUnsyncedChanges === 'boolean'
}

export function createEmptyProgressState(): ProgressState {
  return {
    version: 1,
    completedItems: {},
    revisionItems: {},
    topicStatuses: {},
    importantItems: {},
    topicNotes: {},
    checklistItems: {},
    studyDesk: null,
    lastVisited: '/',
    metadata: {
      lastLocalUpdatedAt: null,
      lastCloudSyncedAt: null,
      hasUnsyncedChanges: false,
    },
  }
}

function backupHasProgress(backup: ReturnType<typeof collectProgressBackup>) {
  return Object.keys(backup.statuses).length > 0
    || Object.keys(backup.important).length > 0
    || Object.keys(backup.notes).length > 0
    || Object.keys(backup.milestones).length > 0
    || Boolean(backup.studyDesk)
}

function stateFromLegacyBackup(
  backup: ReturnType<typeof collectProgressBackup>,
  previous: ProgressState | null,
  lastVisited: string,
  markUnsynced: boolean,
): ProgressState {
  const now = new Date().toISOString()
  const topicStatuses = backup.statuses
  const completedItems: Record<string, string> = {}
  const revisionItems: Record<string, string> = {}

  Object.entries(topicStatuses).forEach(([key, status]) => {
    if (status === 'mastered') completedItems[key] = previous?.completedItems[key] || now
    if (status === 'revision') revisionItems[key] = previous?.revisionItems[key] || now
  })

  let studyDesk: unknown = null
  if (backup.studyDesk) {
    try {
      studyDesk = JSON.parse(backup.studyDesk)
    } catch {
      studyDesk = null
    }
  }

  return {
    version: 1,
    completedItems,
    revisionItems,
    topicStatuses,
    importantItems: Object.fromEntries(Object.entries(backup.important).filter(([, value]) => value)) as Record<string, true>,
    topicNotes: backup.notes,
    checklistItems: backup.milestones,
    studyDesk,
    lastVisited,
    metadata: {
      lastLocalUpdatedAt: markUnsynced ? now : previous?.metadata.lastLocalUpdatedAt ?? (backupHasProgress(backup) ? now : null),
      lastCloudSyncedAt: previous?.metadata.lastCloudSyncedAt ?? null,
      hasUnsyncedChanges: markUnsynced
        ? true
        : previous?.metadata.hasUnsyncedChanges ?? backupHasProgress(backup),
    },
  }
}

function persistState(state: ProgressState, uid?: string | null) {
  initializeProgressStorage()
  localStorage.setItem(getProgressStorageKey(uid), JSON.stringify(state))
  window.dispatchEvent(new Event(PROGRESS_SYNC_STATE_EVENT))
}

export function saveLocalProgressState(state: ProgressState, uid?: string | null) {
  persistState(state, uid)
  return state
}

export function loadLocalProgressState(uid?: string | null): ProgressState {
  initializeProgressStorage()
  const serialized = localStorage.getItem(getProgressStorageKey(uid))
  if (serialized) {
    try {
      const parsed: unknown = JSON.parse(serialized)
      if (isProgressState(parsed)) return parsed
    } catch {
      // Rebuild the unified snapshot from the legacy keys without deleting any local progress.
    }
  }

  const backup = collectProgressBackup(uid)
  const state = stateFromLegacyBackup(backup, null, '/', false)
  persistState(state, uid)
  return state
}

export function captureLocalProgressChange(lastVisited?: string, uid?: string | null): ProgressState {
  let previous: ProgressState | null = null
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(getProgressStorageKey(uid)) || 'null')
    if (isProgressState(parsed)) previous = parsed
  } catch {
    previous = null
  }
  const state = stateFromLegacyBackup(
    collectProgressBackup(uid),
    previous,
    lastVisited ?? previous?.lastVisited ?? '/',
    true,
  )
  persistState(state, uid)
  return state
}

export function updateLastVisited(route: string, uid?: string | null): ProgressState {
  const current = loadLocalProgressState(uid)
  if (current.lastVisited === route) return current
  const state: ProgressState = {
    ...current,
    lastVisited: route,
    metadata: {
      ...current.metadata,
      lastLocalUpdatedAt: new Date().toISOString(),
      hasUnsyncedChanges: true,
    },
  }
  persistState(state, uid)
  return state
}

export function markProgressSynced(lastLocalUpdatedAt: string | null, cloudSyncedAt: string, uid?: string | null): ProgressState {
  const current = loadLocalProgressState(uid)
  const unchangedSinceUpload = current.metadata.lastLocalUpdatedAt === lastLocalUpdatedAt
  const state: ProgressState = {
    ...current,
    metadata: {
      lastLocalUpdatedAt: current.metadata.lastLocalUpdatedAt,
      lastCloudSyncedAt: cloudSyncedAt,
      hasUnsyncedChanges: unchangedSinceUpload ? false : true,
    },
  }
  persistState(state, uid)
  return state
}

function legacyBackupFromState(state: ProgressState) {
  return {
    schema: 'sde-playbook-progress',
    version: 1,
    exportedAt: new Date().toISOString(),
    statuses: state.topicStatuses,
    important: state.importantItems,
    milestones: state.checklistItems,
    notes: state.topicNotes,
    studyDesk: state.studyDesk === null ? null : JSON.stringify(state.studyDesk),
  }
}

export function hydrateLocalProgressFromCloud(cloudState: ProgressState, cloudSyncedAt: string, uid?: string | null): ProgressState {
  replaceProgressBackup(legacyBackupFromState(cloudState), uid)
  const hydrated: ProgressState = {
    ...cloudState,
    metadata: {
      ...cloudState.metadata,
      lastCloudSyncedAt: cloudSyncedAt,
      hasUnsyncedChanges: false,
    },
  }
  persistState(hydrated, uid)
  return hydrated
}

function mergeStudyDesk(account: unknown, guest: unknown) {
  if (!isRecord(account)) return guest
  if (!isRecord(guest)) return account
  const merged: Record<string, unknown> = { ...guest, ...account }

  Object.entries(guest).forEach(([key, guestValue]) => {
    const accountValue = account[key]
    if (!Array.isArray(guestValue) || !Array.isArray(accountValue)) return
    const accountIds = new Set(accountValue.flatMap((item) =>
      isRecord(item) && typeof item.id === 'string' ? [item.id] : []))
    merged[key] = [
      ...accountValue,
      ...guestValue.filter((item) =>
        isRecord(item) && typeof item.id === 'string' && !accountIds.has(item.id)),
    ]
  })

  return merged
}

export function mergeGuestProgressIntoAccount(account: ProgressState, guest: ProgressState, uid: string): ProgressState {
  const topicStatuses = { ...guest.topicStatuses, ...account.topicStatuses }
  const completedItems = { ...guest.completedItems, ...account.completedItems }
  const revisionItems = { ...guest.revisionItems, ...account.revisionItems }
  const now = new Date().toISOString()

  Object.entries(topicStatuses).forEach(([key, status]) => {
    if (status === 'mastered') completedItems[key] ||= now
    else delete completedItems[key]
    if (status === 'revision') revisionItems[key] ||= now
    else delete revisionItems[key]
  })

  const merged: ProgressState = {
    version: 1,
    completedItems,
    revisionItems,
    topicStatuses,
    importantItems: { ...guest.importantItems, ...account.importantItems },
    topicNotes: { ...guest.topicNotes, ...account.topicNotes },
    checklistItems: { ...guest.checklistItems, ...account.checklistItems },
    studyDesk: mergeStudyDesk(account.studyDesk, guest.studyDesk),
    lastVisited: account.lastVisited !== '/' ? account.lastVisited : guest.lastVisited,
    metadata: {
      ...account.metadata,
      lastLocalUpdatedAt: now,
      hasUnsyncedChanges: true,
    },
  }

  replaceProgressBackup(legacyBackupFromState(merged), uid)
  persistState(merged, uid)
  return merged
}

export function makeProgressBackup(state: ProgressState): ProgressBackup {
  return {
    schema: PROGRESS_SYNC_BACKUP_SCHEMA,
    version: 1,
    exportedAt: new Date().toISOString(),
    progress: state,
  }
}

export function restoreProgressBackup(value: unknown, uid?: string | null): ProgressState {
  if (isRecord(value) && value.schema === PROGRESS_SYNC_BACKUP_SCHEMA && value.version === 1 && isProgressState(value.progress)) {
    const restored: ProgressState = {
      ...value.progress,
      metadata: {
        ...value.progress.metadata,
        lastLocalUpdatedAt: new Date().toISOString(),
        hasUnsyncedChanges: true,
      },
    }
    replaceProgressBackup(legacyBackupFromState(restored), uid)
    persistState(restored, uid)
    return restored
  }

  if (!isRecord(value) || value.schema !== 'sde-playbook-progress') {
    throw new Error('This does not appear to be a valid SDE Playbook progress backup.')
  }
  replaceProgressBackup(value, uid)
  const backup = collectProgressBackup(uid)
  const restored = stateFromLegacyBackup(backup, null, '/', true)
  persistState(restored, uid)
  return restored
}

export function hasProgressContent(state: ProgressState) {
  return Object.keys(state.topicStatuses).length > 0
    || Object.keys(state.importantItems).length > 0
    || Object.keys(state.topicNotes).length > 0
    || Object.keys(state.checklistItems).length > 0
    || (isRecord(state.studyDesk) && Object.values(state.studyDesk).some((value) => Array.isArray(value) && value.length > 0))
}

export function normalizeCloudProgress(value: unknown): ProgressState | null {
  if (isProgressState(value)) return value
  if (isRecord(value) && isProgressState(value.progress)) return value.progress
  return null
}

