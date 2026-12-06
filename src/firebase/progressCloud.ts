import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { firestore } from './firebase'
import { normalizeCloudProgress } from '../lib/progressSync'
import type { ProgressState } from '../lib/progressSync'

function getProgressDocument(uid: string) {
  if (!firestore) throw new Error('Firebase is not configured for this deployment.')
  return doc(firestore, 'users', uid, 'playbook', 'progress')
}

export async function readCloudProgress(uid: string): Promise<ProgressState | null> {
  const snapshot = await getDoc(getProgressDocument(uid))
  if (!snapshot.exists()) return null
  const documentData = snapshot.data()
  let cloudValue: unknown = documentData
  if (typeof documentData.progressJson === 'string') {
    try {
      cloudValue = JSON.parse(documentData.progressJson) as unknown
    } catch {
      throw new Error('The saved cloud progress is not valid JSON. Your local progress was not changed.')
    }
  }
  const progress = normalizeCloudProgress(cloudValue)
  if (!progress) throw new Error('The saved cloud progress format is invalid. Your local progress was not changed.')
  return progress
}

export async function writeCloudProgress(uid: string, progress: ProgressState) {
  await setDoc(getProgressDocument(uid), {
    progressJson: JSON.stringify(progress),
    uploadedAt: serverTimestamp(),
  }, { merge: true })
}
