import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  CheckSquare,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  Network,
  Server,
  Settings,
  ShieldCheck,
  UploadCloud,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { PERMISSIONS } from '@/constants/permissions'

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  permissions?: string[]
  anyPermissions?: string[]
}

export const SIDEBAR_NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
    permissions: [PERMISSIONS.DASHBOARD_VIEW],
  },
  {
    label: 'Organizations',
    path: '/organizations',
    icon: Building2,
    permissions: [PERMISSIONS.ORGANIZATIONS_READ],
  },
  {
    label: 'Employees',
    path: '/employees',
    icon: Users,
    permissions: [PERMISSIONS.USERS_READ],
  },
  {
    label: 'Departments',
    path: '/departments',
    icon: Network,
    permissions: [PERMISSIONS.DEPARTMENTS_READ],
  },
  {
    label: 'Projects',
    path: '/projects',
    icon: FolderKanban,
    permissions: [PERMISSIONS.PROJECTS_READ],
  },
  {
    label: 'Tasks',
    path: '/tasks',
    icon: CheckSquare,
    permissions: [PERMISSIONS.TASKS_READ],
  },
  {
    label: 'Documents',
    path: '/documents',
    icon: FileText,
    permissions: [PERMISSIONS.DOCUMENTS_READ],
  },
  {
    label: 'Attendance',
    path: '/attendance',
    icon: CalendarClock,
    anyPermissions: [PERMISSIONS.ATTENDANCE_READ, PERMISSIONS.ATTENDANCE_READ_OWN],
  },
  {
    label: 'Notifications',
    path: '/notifications',
    icon: Bell,
  },
  {
    label: 'Workflows',
    path: '/workflows',
    icon: GitBranch,
    permissions: [PERMISSIONS.WORKFLOWS_READ],
  },
  {
    label: 'Analytics',
    path: '/analytics',
    icon: BarChart3,
    permissions: [PERMISSIONS.ANALYTICS_READ],
  },
  {
    label: 'Reports',
    path: '/reports',
    icon: FileSpreadsheet,
    permissions: [PERMISSIONS.REPORTS_READ],
  },
  {
    label: 'Import / Export',
    path: '/import-export',
    icon: UploadCloud,
    anyPermissions: [PERMISSIONS.IMPORT_EXECUTE, PERMISSIONS.EXPORT_EXECUTE],
  },
  {
    label: 'Audit Logs',
    path: '/audit-logs',
    icon: ShieldCheck,
    permissions: [PERMISSIONS.AUDIT_READ],
  },
  {
    label: 'Activity Logs',
    path: '/activity-logs',
    icon: Activity,
    permissions: [PERMISSIONS.ACTIVITY_READ],
  },
  {
    label: 'System Monitoring',
    path: '/system',
    icon: Server,
    permissions: [PERMISSIONS.SYSTEM_READ],
  },
  {
    label: 'Settings',
    path: '/settings',
    icon: Settings,
  },
]
