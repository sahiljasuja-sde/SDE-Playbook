const PROGRESS_STORAGE_PREFIX = 'sde_playbook_progress_'
const PROGRESS_DATA_SEPARATOR = ':'
const LEGACY_PROGRESS_STATE_KEY = 'sde-playbook:progress-sync:v1'
const MIGRATION_MARKER = 'sde-playbook:progress-namespace:v1'
const GUEST_DECISION_PREFIX = 'sde_playbook_guest_import_decision_'
const LEGACY_PROGRESS_KEY_PREFIXES = [
  'status:',
  'important:',
  'complete:',
  'milestones:',
  'notes:',
]
const LEGACY_STUDY_DESK_KEY = 'study-desk:v1'

let activeProgressUid: string | null = null
let initialized = false

export function getProgressStorageKey(uid: string | null = activeProgressUid) {
  return `${PROGRESS_STORAGE_PREFIX}${uid || 'guest'}`
}

export function getProgressDataKey(key: string, uid?: string | null) {
  return `${getProgressStorageKey(uid)}${PROGRESS_DATA_SEPARATOR}${key}`
}

export function setActiveProgressUser(uid: string | null) {
  activeProgressUid = uid
}

export function getActiveProgressUser() {
  return activeProgressUid
}

export function initializeProgressStorage() {
  if (initialized) return

  if (localStorage.getItem(MIGRATION_MARKER) === '1') {
    initialized = true
    return
  }

  const guestStateKey = getProgressStorageKey(null)
  const legacyState = localStorage.getItem(LEGACY_PROGRESS_STATE_KEY)
  if (legacyState !== null && localStorage.getItem(guestStateKey) === null) {
    localStorage.setItem(guestStateKey, legacyState)
  }

  const legacyKeys: string[] = []
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index)
    if (key && (
      key === LEGACY_STUDY_DESK_KEY
      || LEGACY_PROGRESS_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))
    )) legacyKeys.push(key)
  }

  legacyKeys.forEach((key) => {
    const value = localStorage.getItem(key)
    if (value === null) return
    const guestKey = getProgressDataKey(key, null)
    if (localStorage.getItem(guestKey) === null) localStorage.setItem(guestKey, value)
    localStorage.removeItem(key)
  })

  localStorage.removeItem(LEGACY_PROGRESS_STATE_KEY)
  localStorage.setItem(MIGRATION_MARKER, '1')
  initialized = true
}

export function getProgressValue(key: string, uid?: string | null) {
  initializeProgressStorage()
  return localStorage.getItem(getProgressDataKey(key, uid))
}

export function setProgressValue(key: string, value: string, uid?: string | null) {
  initializeProgressStorage()
  localStorage.setItem(getProgressDataKey(key, uid), value)
}

export function removeProgressValue(key: string, uid?: string | null) {
  initializeProgressStorage()
  localStorage.removeItem(getProgressDataKey(key, uid))
}

export function getProgressEntries(uid?: string | null) {
  initializeProgressStorage()
  const keyPrefix = `${getProgressStorageKey(uid)}${PROGRESS_DATA_SEPARATOR}`
  const entries: [string, string][] = []

  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index)
    if (!key?.startsWith(keyPrefix)) continue
    const value = localStorage.getItem(key)
    if (value !== null) entries.push([key.slice(keyPrefix.length), value])
  }

  return entries
}

export function isProgressStorageKey(key: string | null, uid?: string | null) {
  if (!key) return false
  const rootKey = getProgressStorageKey(uid)
  return key === rootKey || key.startsWith(`${rootKey}${PROGRESS_DATA_SEPARATOR}`)
}

export function getGuestImportDecision(uid: string) {
  initializeProgressStorage()
  return localStorage.getItem(`${GUEST_DECISION_PREFIX}${uid}`)
}

export function setGuestImportDecision(uid: string, guestUpdatedAt: string) {
  initializeProgressStorage()
  localStorage.setItem(`${GUEST_DECISION_PREFIX}${uid}`, guestUpdatedAt)
}
