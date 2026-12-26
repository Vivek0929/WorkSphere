import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { Building2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { organizationService } from '@/services/organization.service'
import { PERMISSIONS } from '@/constants/permissions'
import { ROLES } from '@/constants/roles'
import { Card, CardContent } from '@/components/ui/Card'
import { Select } from '@/components/ui/Input'

export function OrganizationRequired({ children }: { children: React.ReactNode }) {
  const { user, activeOrganizationId, setOrganizationId, organizations, hasPermission } = useAuth()
  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN

  const { data: orgList, isLoading } = useQuery({
    queryKey: ['organizations', 'header-selector'],
    queryFn: () => organizationService.getOrganizations({ limit: 50 }),
    enabled: isSuperAdmin && organizations.length === 0,
    retry: false,
  })

  if (activeOrganizationId) {
    return <>{children}</>
  }

  const options =
    organizations.length > 0
      ? organizations.map((o) => ({ label: o.name, value: o.id }))
      : (orgList?.items ?? []).map((o) => ({ label: o.name, value: o.id }))

  return (
    <Card className="mx-auto max-w-lg">
      <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
          <Building2 className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Select an organization to view this page
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            This page shows data for one organization. Choose an organization to continue.
          </p>
        </div>
        <div className="w-full text-left">
          <Select
            label="Organization"
            placeholder={isLoading ? 'Loading organizations...' : 'Choose an organization'}
            value=""
            disabled={isLoading || options.length === 0 || !hasPermission(PERMISSIONS.ORGANIZATION_READ)}
            options={options}
            onChange={(e) => setOrganizationId(e.target.value || null)}
          />
        </div>
      </CardContent>
    </Card>
  )
}
