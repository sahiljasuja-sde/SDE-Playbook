import { createContext } from 'react'
import type { User } from 'firebase/auth'

export interface AuthContextValue {
  configured: boolean
  ready: boolean
  user: User | null
  signUp: (email: string, password: string) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
