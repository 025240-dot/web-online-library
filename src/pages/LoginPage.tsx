import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export function LoginPage() {
	const { user, status, signIn } = useAuth()
	const navigate = useNavigate()
	const location = useLocation()
	const state = location.state as { from?: unknown } | null
	const from = typeof state?.from === 'string' ? state.from : '/books'

	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [error, setError] = useState<string | null>(null)
	const [saving, setSaving] = useState(false)

	useEffect(() => {
		if (status === 'ready' && user?.role === 'admin') {
			navigate(from, { replace: true })
		}
	}, [status, user, from, navigate])

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault()
		setError(null)
		setSaving(true)
		try {
			await signIn(email, password)
			navigate(from, { replace: true })
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : 'Could not sign in')
		} finally {
			setSaving(false)
		}
	}

	return (
		<section
			className="auth"
			aria-labelledby="login-title"
		>
			<h1 id="login-title">Sign in</h1>
			<p>Only administrators can add, edit and delete books.</p>

			{user && user.role !== 'admin' && (
				<p
					role="alert"
					className="field-error"
				>
					You are signed in as a reader. Administrator access is required to
					change the catalog.
				</p>
			)}

			<form
				className="auth-form"
				onSubmit={handleSubmit}
			>
				<label>
					Email
					<input
						type="email"
						name="email"
						autoComplete="email"
						required
						value={email}
						onChange={event => setEmail(event.target.value)}
					/>
				</label>
				<label>
					Password
					<input
						type="password"
						name="password"
						autoComplete="current-password"
						minLength={8}
						required
						value={password}
						onChange={event => setPassword(event.target.value)}
					/>
				</label>

				{error && (
					<p
						role="alert"
						className="field-error"
					>
						{error}
					</p>
				)}

				<button
					type="submit"
					disabled={saving}
				>
					{saving ? 'Signing in…' : 'Sign in'}
				</button>
			</form>

			<p className="auth-hint">
				Demo administrator: <code>elvira@example.com</code> /{' '}
				<code>Admin123!</code>
			</p>
			<p>
				<Link to="/books">← Back to catalog</Link>
			</p>
		</section>
	)
}
