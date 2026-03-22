'use client'

import { Suspense } from 'react'
import { signIn, useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

function LoginForm() {
  const { status } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [loading, setLoading] = useState(false)
  const error = searchParams.get('error')

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/calendar')
    }
  }, [status, router])

  const handleGoogleSignIn = async () => {
    setLoading(true)
    await signIn('google', { callbackUrl: '/calendar' })
  }

  return (
    <div className="w-full max-w-sm space-y-8">
      {/* Logo */}
      <div className="text-center space-y-3">
        <div className="text-6xl">🏠</div>
        <h1 className="text-3xl font-bold text-text-primary">Jains</h1>
        <p className="text-text-secondary text-base">Family Meal Planner</p>
        <p className="text-text-secondary text-sm">Plan meals together, eat together 🍱</p>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 text-center">
          {error === 'AccessDenied' ? (
            <p className="text-red-700 text-sm font-medium">
              Access denied — contact Anuj to be invited 🙏
            </p>
          ) : (
            <p className="text-red-700 text-sm">Something went wrong. Please try again.</p>
          )}
        </div>
      )}

      {/* Sign in button */}
      <button
        onClick={handleGoogleSignIn}
        disabled={loading}
        className="w-full flex items-center justify-center gap-3 bg-card border border-gray-200 rounded-2xl py-4 px-6 shadow-sm hover:shadow-md transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {loading ? (
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        ) : (
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
        )}
        <span className="font-semibold text-text-primary">
          {loading ? 'Signing in…' : 'Continue with Google'}
        </span>
      </button>

      <p className="text-center text-text-secondary text-xs">
        Family members only · Sign in with your invited email
      </p>
    </div>
  )
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-surface to-secondary/10 flex flex-col items-center justify-center p-6">
      <Suspense fallback={<div className="text-text-secondary">Loading…</div>}>
        <LoginForm />
      </Suspense>
    </div>
  )
}
