import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
	type ReactNode
} from 'react'
import { fetchMe, loginRequest, logoutRequest } from '../api/auth'
import type { User } from '../types/user'

type AuthStatus = 'loading' | 'ready'

interface AuthContextValue {
	user: User | null
	status: AuthStatus
	signIn: (email: string, password: string) => Promise<void>
	signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>(null)
	const [status, setStatus] = useState<AuthStatus>('loading')

	useEffect(() => {
		let active = true

		fetchMe()
			.then(current => {
				if (active) {
					setUser(current)
					setStatus('ready')
				}
			})
			.catch(() => {
				if (active) {
					setUser(null)
					setStatus('ready')
				}
			})

		return () => {
			active = false
		}
	}, [])

	const signIn = useCallback(async (email: string, password: string) => {
		const current = await loginRequest(email, password)
		setUser(current)
		setStatus('ready')
	}, [])

	const signOut = useCallback(async () => {
		try {
			await logoutRequest()
		} finally {
			setUser(null)
		}
	}, [])

	const value = useMemo(
		() => ({ user, status, signIn, signOut }),
		[user, status, signIn, signOut]
	)

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
	const context = useContext(AuthContext)
	if (!context) {
		throw new Error('useAuth must be used inside AuthProvider')
	}
	return context
}
