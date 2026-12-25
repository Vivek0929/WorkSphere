import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, CheckCircle2, KeyRound, MailCheck } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { authService } from '@/services/auth.service'
import { PERMISSIONS } from '@/constants/permissions'
import { getRoleLabel } from '@/constants/roles'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { UserAvatar } from '@/components/common/UserAvatar'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { normalizeApiError } from '@/utils/apiError'

export function SettingsPage() {
  const { user, activeOrganizationId, hasPermission } = useAuth()
  const toast = useToast()
  const [sendingVerify, setSendingVerify] = useState(false)

  const handleResendVerification = async () => {
    setSendingVerify(true)
    try {
      const res = await authService.resendVerification()
      toast.success('Verification sent', res.message || 'Check your email for the verification link.')
    } catch (err) {
      toast.error('Failed to send verification', normalizeApiError(err).message)
    } finally {
      setSendingVerify(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your personal profile, security credentials, and workspace preferences."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Settings' }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>My Profile</CardTitle>
            <CardDescription>Authenticated identity from WorkSphere API</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <UserAvatar name={user?.name} src={user?.avatar} size="lg" />
              <div>
                <p className="text-base font-semibold text-slate-900">{user?.name}</p>
                <p className="text-sm text-slate-500">{user?.email}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <Badge variant="primary">{getRoleLabel(user?.role)}</Badge>
                  {user?.isEmailVerified ? (
                    <Badge variant="success">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Email Verified
                    </Badge>
                  ) : (
                    <Badge variant="warning">Email Unverified</Badge>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link to="/change-password">
                <Button variant="outline">
                  <KeyRound className="h-4 w-4" />
                  Change Password
                </Button>
              </Link>
              {!user?.isEmailVerified && (
                <Button
                  variant="outline"
                  isLoading={sendingVerify}
                  onClick={handleResendVerification}
                >
                  <MailCheck className="h-4 w-4" />
                  Resend Verification Email
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {activeOrganizationId &&
          hasPermission(PERMISSIONS.ORGANIZATION_SETTINGS) && (
            <PermissionGuard permission={PERMISSIONS.ORGANIZATION_SETTINGS}>
              <Card>
                <CardHeader>
                  <CardTitle>Organization Settings</CardTitle>
                  <CardDescription>
                    Configure working hours, attendance rules, and registration policies.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link to={`/organizations/${activeOrganizationId}/settings`}>
                    <Button>
                      <Building2 className="h-4 w-4" />
                      Open Organization Settings
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </PermissionGuard>
          )}
      </div>
    </div>
  )
}
