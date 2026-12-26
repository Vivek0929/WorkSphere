import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  Building2,
  ChevronDown,
  KeyRound,
  LogOut,
  Menu,
  Search,
  Settings,
  User as UserIcon,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { notificationService } from '@/services/notification.service'
import { organizationService } from '@/services/organization.service'
import { PERMISSIONS } from '@/constants/permissions'
import { ROLES, getRoleLabel } from '@/constants/roles'
import { UserAvatar } from '@/components/common/UserAvatar'
import { Badge } from '@/components/ui/Badge'
import { formatRelativeTime } from '@/utils/format'

export function AppHeader({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const {
    user,
    organizations,
    activeOrganizationId,
    setOrganizationId,
    hasPermission,
    logout,
  } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [globalSearch, setGlobalSearch] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const notifRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN

  const { data: orgList } = useQuery({
    queryKey: ['organizations', 'header-selector'],
    queryFn: () => organizationService.getOrganizations({ limit: 50 }),
    enabled:
      hasPermission(PERMISSIONS.ORGANIZATION_READ) &&
      (isSuperAdmin || organizations.length === 0),
    retry: false,
  })

  const availableOrgs =
    isSuperAdmin && orgList?.items?.length
      ? orgList.items.map((o) => ({ id: o.id, name: o.name }))
      : organizations.length > 0
        ? organizations
        : (orgList?.items ?? []).map((o) => ({ id: o.id, name: o.name }))

  const { data: unreadData } = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: () => notificationService.getUnreadNotifications({ limit: 6 }),
    refetchInterval: 30000,
    retry: false,
    enabled: hasPermission(PERMISSIONS.NOTIFICATION_READ) && Boolean(activeOrganizationId),
  })

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const unreadItems = unreadData?.items ?? []
  const unreadCount =
    unreadData?.pagination?.unreadCount ??
    unreadData?.pagination?.total ??
    unreadItems.length

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = globalSearch.trim()
    if (!q) return
    if (hasPermission(PERMISSIONS.TASK_READ)) {
      navigate(`/tasks?search=${encodeURIComponent(q)}`)
    } else if (hasPermission(PERMISSIONS.PROJECT_READ)) {
      navigate(`/projects?search=${encodeURIComponent(q)}`)
    } else if (hasPermission(PERMISSIONS.USER_READ)) {
      navigate(`/employees?search=${encodeURIComponent(q)}`)
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 no-print">
      <div className="flex flex-1 items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        {(availableOrgs.length > 0 || isSuperAdmin) && (
          <div className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 sm:flex">
            <Building2 className="h-4 w-4 text-slate-500 shrink-0" />
            <select
              aria-label="Select active organization"
              value={activeOrganizationId || ''}
              disabled={!isSuperAdmin && availableOrgs.length <= 1}
              onChange={(e) => setOrganizationId(e.target.value || null)}
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none max-w-[180px]"
            >
              {isSuperAdmin && <option value="">All Organizations (Global)</option>}
              {availableOrgs.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <form onSubmit={handleGlobalSearch} className="relative hidden max-w-sm flex-1 md:block">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search tasks, projects, employees..."
            aria-label="Global search"
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </form>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev)
              setProfileOpen(false)
            }}
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <span className="text-sm font-semibold text-slate-900">Notifications</span>
                <Link
                  to="/notifications"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View all
                </Link>
              </div>
              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                {unreadItems.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-500">
                    You have no unread notifications.
                  </p>
                ) : (
                  unreadItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        markReadMutation.mutate(item.id)
                        setNotifOpen(false)
                        navigate(`/notifications/${item.id}`)
                      }}
                      className="flex w-full flex-col gap-0.5 px-4 py-3 text-left hover:bg-slate-50"
                    >
                      <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                      <span className="line-clamp-2 text-xs text-slate-600">{item.message}</span>
                      <span className="text-[11px] text-slate-400">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev)
              setNotifOpen(false)
            }}
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50"
          >
            <UserAvatar name={user?.name} src={user?.avatar} size="sm" />
            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold text-slate-900 leading-tight max-w-[130px] truncate">
                {user?.name || 'User'}
              </p>
              <p className="text-[11px] text-slate-500 leading-tight">
                {getRoleLabel(user?.role)}
              </p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
              <div className="border-b border-slate-100 px-3 py-2.5">
                <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
                <p className="truncate text-xs text-slate-500">{user?.email}</p>
                <Badge variant="primary" className="mt-1.5">
                  {getRoleLabel(user?.role)}
                </Badge>
              </div>
              <div className="py-1">
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                >
                  <UserIcon className="h-4 w-4 text-slate-400" />
                  My Profile
                </Link>
                <Link
                  to="/change-password"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                >
                  <KeyRound className="h-4 w-4 text-slate-400" />
                  Change Password
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                >
                  <Settings className="h-4 w-4 text-slate-400" />
                  Preferences
                </Link>
              </div>
              <div className="border-t border-slate-100 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    setProfileOpen(false)
                    await logout()
                    navigate('/login', { replace: true })
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
