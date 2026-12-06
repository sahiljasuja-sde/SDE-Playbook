import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Check, ChevronDown, Cloud, Download, FileUp, LoaderCircle, LogIn, LogOut, Upload, UserRound, X } from 'lucide-react'
import { useAuth } from '../firebase/useAuth'
import { readCloudProgress, writeCloudProgress } from '../firebase/progressCloud'
import {
  hasProgressContent,
  hydrateLocalProgressFromCloud,
  loadLocalProgressState,
  makeProgressBackup,
  mergeGuestProgressIntoAccount,
  markProgressSynced,
  restoreProgressBackup,
} from '../lib/progressSync'
import type { ProgressState } from '../lib/progressSync'
import { getGuestImportDecision, setGuestImportDecision } from '../lib/progressStorage'

interface ProgressSyncControlProps {
  progress: ProgressState
  setProgress: (progress: ProgressState) => void
  onSyncWarning: (message: string) => void
  dismissSyncWarning: () => void
  registerRetry: (retry: () => void) => void
  onImportComplete: () => void
}

type AuthMode = 'sign-in' | 'sign-up'

function firebaseErrorMessage(error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
    ? error.code
    : null
  const detail = error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
    ? error.message
    : error instanceof Error ? error.message : null

  if (code) {
    const messages: Record<string, string> = {
      'auth/email-already-in-use': 'An account already uses this email. Try signing in instead.',
      'auth/invalid-email': 'Enter a valid email address.',
      'auth/invalid-credential': 'That email and password combination was not recognized.',
      'auth/weak-password': 'Choose a stronger password with at least six characters.',
      'auth/too-many-requests': 'Too many attempts. Wait a little while and try again.',
      'auth/network-request-failed': 'Could not reach Firebase Authentication. Check your connection and try again.',
      'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'Firebase rejected the API key. Check its value and Identity Toolkit API restrictions.',
      'permission-denied': 'Firestore denied this request. Check that the signed-in user matches your security rules.',
      'unauthenticated': 'Your Firebase session expired. Sign in again before syncing.',
      'resource-exhausted': 'The Firebase quota or rate limit was reached.',
      'unavailable': 'Cloud sync is temporarily unavailable.',
      'deadline-exceeded': 'The cloud request timed out. Try again when your connection is stable.',
    }
    const summary = messages[code] || 'Firebase request failed.'
    return `${summary} (${code})${detail ? `: ${detail}` : ''}`
  }
  return detail || 'The Firebase request failed.'
}

function downloadBackup(progress: ProgressState) {
  const blob = new Blob([JSON.stringify(makeProgressBackup(progress), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `sde-playbook-progress-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ProgressSyncControl({
  progress,
  setProgress,
  onSyncWarning,
  dismissSyncWarning,
  registerRetry,
  onImportComplete,
}: ProgressSyncControlProps) {
  const { configured, ready, user, signUp, signIn, resetPassword, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState<ProgressState | null>(null)
  const [guestImport, setGuestImport] = useState<ProgressState | null>(null)
  const [checkingCloud, setCheckingCloud] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const loadedUid = useRef<string | null>(null)

  const upload = useCallback(async () => {
    if (!user || !configured) return
    const snapshot = progress
    setUploading(true)
    setError('')
    setMessage('')
    try {
      await writeCloudProgress(user.uid, snapshot)
      const synced = markProgressSynced(
        snapshot.metadata.lastLocalUpdatedAt,
        new Date().toISOString(),
        user.uid,
      )
      setProgress(synced)
      dismissSyncWarning()
      setMessage(synced.metadata.hasUnsyncedChanges
        ? 'An update was saved, but newer local changes still need uploading.'
        : 'Progress uploaded to your account.')
    } catch (reason) {
      const detail = firebaseErrorMessage(reason)
      setError(detail)
      onSyncWarning(detail)
    } finally {
      setUploading(false)
    }
  }, [configured, dismissSyncWarning, onSyncWarning, progress, setProgress, user])

  useEffect(() => {
    registerRetry(() => { void upload() })
  }, [registerRetry, upload])

  useEffect(() => {
    if (!ready) return
    if (!user) {
      loadedUid.current = null
      return
    }
    if (loadedUid.current === user.uid) return
    loadedUid.current = user.uid
    let cancelled = false
    setCheckingCloud(true)
    setError('')
    const localProgress = loadLocalProgressState(user.uid)
    const guestProgress = loadLocalProgressState(null)
    if (
      hasProgressContent(guestProgress)
      && getGuestImportDecision(user.uid) !== (guestProgress.metadata.lastLocalUpdatedAt || 'available')
    ) setGuestImport(guestProgress)

    void readCloudProgress(user.uid).then((cloudProgress) => {
      if (cancelled || !cloudProgress) return
      if (!hasProgressContent(localProgress)) {
        const hydrated = hydrateLocalProgressFromCloud(cloudProgress, new Date().toISOString(), user.uid)
        setProgress(hydrated)
      } else if (localProgress.metadata.lastLocalUpdatedAt !== cloudProgress.metadata.lastLocalUpdatedAt) {
        setConflict(cloudProgress)
      } else {
        setProgress(markProgressSynced(
          localProgress.metadata.lastLocalUpdatedAt,
          cloudProgress.metadata.lastCloudSyncedAt || new Date().toISOString(),
          user.uid,
        ))
      }
    }).catch((reason: unknown) => {
      if (cancelled) return
      const detail = firebaseErrorMessage(reason)
      setError(detail)
      onSyncWarning(detail)
    }).finally(() => {
      if (!cancelled) setCheckingCloud(false)
    })
    return () => { cancelled = true }
  }, [onSyncWarning, ready, setProgress, user])

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAuthBusy(true)
    setError('')
    setMessage('')
    try {
      if (authMode === 'sign-up') await signUp(email.trim(), password)
      else await signIn(email.trim(), password)
      setPassword('')
      setMessage(authMode === 'sign-up' ? 'Account created and signed in.' : 'Signed in successfully.')
      dismissSyncWarning()
    } catch (reason) {
      setError(firebaseErrorMessage(reason))
    } finally {
      setAuthBusy(false)
    }
  }

  const handleResetPassword = async () => {
    if (!email.trim()) {
      setError('Enter your email address first, then choose Forgot password.')
      return
    }
    setAuthBusy(true)
    setError('')
    setMessage('')
    try {
      await resetPassword(email.trim())
      setMessage('Password reset instructions were sent if an account exists for that email.')
    } catch (reason) {
      setError(firebaseErrorMessage(reason))
    } finally {
      setAuthBusy(false)
    }
  }

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setError('')
    setMessage('')
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (hasProgressContent(progress) && !window.confirm('Replace this device’s local study progress with the selected backup?')) return
      const restored = restoreProgressBackup(parsed, user?.uid ?? null)
      setProgress(restored)
      onImportComplete()
      setMessage('Progress restored locally. Upload it to sync this account.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not restore this backup.')
    } finally {
      event.target.value = ''
    }
  }

  const loadCloud = () => {
    if (!conflict) return
    const hydrated = hydrateLocalProgressFromCloud(conflict, new Date().toISOString(), user?.uid ?? null)
    setProgress(hydrated)
    setConflict(null)
    setError('')
    setMessage('Cloud progress loaded on this device.')
  }

  const keepLocalAndUpload = () => {
    setConflict(null)
    void upload()
  }

  const importGuestProgress = () => {
    if (!user || !guestImport) return
    const merged = mergeGuestProgressIntoAccount(progress, guestImport, user.uid)
    setProgress(merged)
    setGuestImportDecision(user.uid, guestImport.metadata.lastLocalUpdatedAt || 'available')
    setGuestImport(null)
    setMessage('Guest progress was merged locally. Upload to Cloud when you are ready.')
  }

  const keepAccountProgress = () => {
    if (!user || !guestImport) return
    setGuestImportDecision(user.uid, guestImport.metadata.lastLocalUpdatedAt || 'available')
    setGuestImport(null)
    setMessage('Account progress was kept. Guest progress remains stored separately.')
  }

  const statusLabel = uploading
    ? 'Uploading...'
    : progress.metadata.hasUnsyncedChanges
      ? 'Unsynced '
      : 'Synced'

  return <div className="account-sync-control">
    <button className={`account-sync-trigger ${progress.metadata.hasUnsyncedChanges ? 'unsynced' : ''}`} aria-label="Account and sync" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((value) => !value)}>
      <UserRound size={15}/>
      <span>Account &amp; Sync</span>
      <span className={`sync-trigger-status ${progress.metadata.hasUnsyncedChanges ? 'unsynced' : ''}`}>{user ? statusLabel : progress.metadata.hasUnsyncedChanges ? 'Unsynced' : 'Local'}</span>
      <ChevronDown size={13}/>
    </button>
    {open && <div className="account-sync-popover" role="dialog" aria-label="Account and progress sync">
      <div className="account-sync-heading">
        <span className="coming-soon-pill">Coming Soon :: Cloud storage</span>
        <div><strong>{user ? 'Your account' : 'Optional account'}</strong><p>{user?.email || 'Use an account to back up progress across devices.'}</p></div>
        <button className="account-sync-close" aria-label="Close account and sync" onClick={() => setOpen(false)}><X size={15}/></button>
      </div>

      {!configured && <div className="firebase-config-notice"><Cloud size={16}/><span>Cloud accounts are not configured in this build. Local progress and JSON backups are still available.</span></div>}

      {configured && !ready && <p className="account-sync-muted">Checking account session…</p>}
      {configured && ready && !user && <form className="account-auth-form" onSubmit={(event) => { void handleAuth(event) }}>
        <div className="account-auth-tabs">
          <button type="button" className={authMode === 'sign-in' ? 'active' : ''} onClick={() => { setAuthMode('sign-in'); setError(''); setMessage('') }}>Sign in</button>
          <button type="button" className={authMode === 'sign-up' ? 'active' : ''} onClick={() => { setAuthMode('sign-up'); setError(''); setMessage('') }}>Create account</button>
        </div>
        <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Password<input type="password" autoComplete={authMode === 'sign-up' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required /></label>
        <button className="account-sync-primary" type="submit" disabled={authBusy}>{authBusy ? <LoaderCircle size={15} className="spin"/> : <LogIn size={15}/>} {authMode === 'sign-up' ? 'Create account' : 'Sign in'}</button>
        {authMode === 'sign-in' && <button className="account-sync-text-button" type="button" onClick={() => { void handleResetPassword() }} disabled={authBusy}>Forgot password?</button>}
      </form>}

      {user && <>
        <div className="sync-status-card">
          <div className={`sync-status-icon ${progress.metadata.hasUnsyncedChanges ? 'unsynced' : 'synced'}`}>{uploading ? <LoaderCircle size={16} className="spin"/> : progress.metadata.hasUnsyncedChanges ? <AlertCircle size={16}/> : <Check size={16}/>}</div>
          <div><strong>{checkingCloud ? 'Checking cloud progress…' : statusLabel}</strong><small>{progress.metadata.lastLocalUpdatedAt ? `Local update ${new Date(progress.metadata.lastLocalUpdatedAt).toLocaleString()}` : 'No local changes yet'}</small></div>
        </div>
        <button className="account-sync-primary" onClick={() => { void upload() }} disabled={uploading || checkingCloud}>
          {uploading ? <LoaderCircle size={15} className="spin"/> : <Cloud size={15}/>}
          {uploading ? 'Uploading…' : 'Upload to Cloud'}
        </button>
        {progress.lastVisited !== '/' && <Link className="account-resume-link" to={progress.lastVisited} onClick={() => setOpen(false)}>Resume {progress.lastVisited.split('/').filter(Boolean).join(' / ')}</Link>}
        <button className="account-sync-signout" onClick={() => { void signOut().then(() => { setConflict(null); setMessage('Signed out. Progress remains saved on this device.') }).catch((reason: unknown) => setError(firebaseErrorMessage(reason))) }}><LogOut size={14}/>Sign out</button>
      </>}

      <div className="account-local-backup-actions">
        <button className="account-sync-secondary" onClick={() => downloadBackup(progress)}><Download size={15}/>Download JSON Backup</button>
        <button className="account-sync-secondary" onClick={() => fileInput.current?.click()}><FileUp size={15}/>Import JSON Backup</button>
      </div>
      <input ref={fileInput} className="account-sync-file-input" type="file" accept="application/json,.json" onChange={(event) => { void handleImport(event) }}/>

      {user && conflict && <div className="sync-conflict-card" role="alert">
        <strong>Progress differs between this device and the cloud.</strong>
        <p>Choose which copy to keep. Your local copy remains untouched until you decide.</p>
        <button className="account-sync-primary" onClick={loadCloud}><Cloud size={14}/>Load Cloud Progress</button>
        <button className="account-sync-secondary" onClick={keepLocalAndUpload}><Upload size={14}/>Keep Local &amp; Upload</button>
      </div>}

      {user && guestImport && !conflict && <div className="sync-conflict-card" role="alert">
        <strong>Guest progress is saved on this device.</strong>
        <p>Import it into this account? Existing account entries win when the same item differs. This stays local until you upload.</p>
        <button className="account-sync-primary" onClick={importGuestProgress}><Upload size={14}/>Import Guest Progress</button>
        <button className="account-sync-secondary" onClick={keepAccountProgress}>Keep Account Progress</button>
      </div>}

      {message && <p className="account-sync-message" role="status">{message}</p>}
      {error && <p className="account-sync-error" role="alert">{error}</p>}
      <div className="account-sync-footnote">Progress saves to this device instantly. Cloud sync only runs when you request it.</div>
    </div>}
  </div>
}
