import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export function RequireAdmin({ children }: { children: ReactNode }) {
	const { user, status } = useAuth()
	const location = useLocation()

	if (status === 'loading') {
		return <p role="status">Checking access…</p>
	}

	if (!user) {
		return (
			<Navigate
				to="/login"
				state={{ from: location.pathname }}
				replace
			/>
		)
	}

	if (user.role !== 'admin') {
		return <p role="alert">Administrator access is required to add books.</p>
	}

	return <>{children}</>
}
