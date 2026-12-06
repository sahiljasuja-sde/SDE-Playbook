import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import type { User } from 'firebase/auth'
import { firebaseAuth, isFirebaseConfigured } from './firebase'
import { AuthContext } from './authContext'
import type { AuthContextValue } from './authContext'
import { initializeProgressStorage, setActiveProgressUser } from '../lib/progressStorage'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(!firebaseAuth)

  useEffect(() => {
    if (!firebaseAuth) {
      initializeProgressStorage()
      setActiveProgressUser(null)
      return
    }
    return onAuthStateChanged(firebaseAuth, (nextUser) => {
      initializeProgressStorage()
      setActiveProgressUser(nextUser?.uid ?? null)
      setUser(nextUser)
      setReady(true)
    })
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    configured: isFirebaseConfigured,
    ready,
    user,
    signUp: async (email, password) => {
      if (!firebaseAuth) throw new Error('Firebase is not configured for this deployment.')
      await createUserWithEmailAndPassword(firebaseAuth, email, password)
    },
    signIn: async (email, password) => {
      if (!firebaseAuth) throw new Error('Firebase is not configured for this deployment.')
      await signInWithEmailAndPassword(firebaseAuth, email, password)
    },
    resetPassword: async (email) => {
      if (!firebaseAuth) throw new Error('Firebase is not configured for this deployment.')
      await sendPasswordResetEmail(firebaseAuth, email)
    },
    signOut: async () => {
      if (!firebaseAuth) throw new Error('Firebase is not configured for this deployment.')
      await firebaseSignOut(firebaseAuth)
    },
  }), [ready, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
