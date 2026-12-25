import { Link } from 'react-router-dom'
import { KeyRound, Building2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { PERMISSIONS } from '@/constants/permissions'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { UserAvatar } from '@/components/common/UserAvatar'
import { PermissionGuard } from '@/components/guards/PermissionGuard'

export function SettingsPage() {
  const { user, activeOrganizationId, hasPermission } = useAuth()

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
                <Badge variant="primary" className="mt-1.5">
                  {user?.role}
                </Badge>
              </div>
            </div>
            <div className="pt-2">
              <Link to="/change-password">
                <Button variant="outline">
                  <KeyRound className="h-4 w-4" />
                  Change Password
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {activeOrganizationId &&
          hasPermission(PERMISSIONS.ORGANIZATIONS_SETTINGS_READ) && (
            <PermissionGuard permission={PERMISSIONS.ORGANIZATIONS_SETTINGS_READ}>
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
