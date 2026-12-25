import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthShell } from './AuthShell'
import { useAuth } from '@/context/AuthContext'
import { authService } from '@/services/auth.service'
import { Button } from '@/components/ui/Button'
import { normalizeApiError } from '@/utils/apiError'

export function ResendVerificationPage() {
  const { isAuthenticated, user } = useAuth()
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleResend = async () => {
    setServerError(null)
    setStatusMessage(null)
    setIsSubmitting(true)
    try {
      const res = await authService.resendVerification()
      setStatusMessage(res.message || 'Verification email sent. Please check your inbox.')
    } catch (err) {
      setServerError(normalizeApiError(err).message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Resend verification email"
      subtitle="Request a fresh verification token for your signed-in account"
    >
      <div className="space-y-4">
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {serverError}
          </div>
        )}
        {statusMessage && (
          <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
            {statusMessage}
          </div>
        )}

        {isAuthenticated ? (
          <>
            <p className="text-sm text-slate-600">
              Send a new verification link to <strong className="text-slate-900">{user?.email}</strong>.
            </p>
            <Button type="button" className="w-full" isLoading={isSubmitting} onClick={handleResend}>
              Send Verification Email
            </Button>
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              Please sign in first to request a fresh email verification link for your account.
            </p>
            <Link to="/login" className="block">
              <Button type="button" className="w-full">
                Sign in to Continue
              </Button>
            </Link>
          </div>
        )}

        <p className="text-center text-xs text-slate-500">
          <Link to="/verify-email" className="font-medium text-indigo-600 hover:text-indigo-700">
            Have a verification token?
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}
