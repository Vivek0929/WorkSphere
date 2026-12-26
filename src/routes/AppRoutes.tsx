import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { PERMISSIONS } from '@/constants/permissions'
import { AppLayout } from '@/components/layout/AppLayout'
import { ProtectedRoute } from '@/components/guards/ProtectedRoute'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { OrganizationRequired } from '@/components/guards/OrganizationRequired'
import { LoadingSpinner } from '@/components/common/StateFeedback'

const LoginPage = lazy(() => import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })))
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })))
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })))
const ChangePasswordPage = lazy(() => import('@/pages/auth/ChangePasswordPage').then((m) => ({ default: m.ChangePasswordPage })))
const VerifyEmailPage = lazy(() => import('@/pages/auth/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })))
const ResendVerificationPage = lazy(() => import('@/pages/auth/ResendVerificationPage').then((m) => ({ default: m.ResendVerificationPage })))
const UnauthorizedPage = lazy(() => import('@/pages/auth/UnauthorizedPage').then((m) => ({ default: m.UnauthorizedPage })))
const NotFoundPage = lazy(() => import('@/pages/auth/NotFoundPage').then((m) => ({ default: m.NotFoundPage })))

const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const OrganizationsListPage = lazy(() => import('@/pages/organizations/OrganizationsListPage').then((m) => ({ default: m.OrganizationsListPage })))
const OrganizationDetailsPage = lazy(() => import('@/pages/organizations/OrganizationDetailsPage').then((m) => ({ default: m.OrganizationDetailsPage })))
const OrganizationSettingsPage = lazy(() => import('@/pages/organizations/OrganizationSettingsPage').then((m) => ({ default: m.OrganizationSettingsPage })))
const EmployeesListPage = lazy(() => import('@/pages/employees/EmployeesListPage').then((m) => ({ default: m.EmployeesListPage })))
const EmployeeDetailsPage = lazy(() => import('@/pages/employees/EmployeeDetailsPage').then((m) => ({ default: m.EmployeeDetailsPage })))
const DepartmentsListPage = lazy(() => import('@/pages/departments/DepartmentsListPage').then((m) => ({ default: m.DepartmentsListPage })))
const DepartmentDetailsPage = lazy(() => import('@/pages/departments/DepartmentDetailsPage').then((m) => ({ default: m.DepartmentDetailsPage })))
const ProjectsListPage = lazy(() => import('@/pages/projects/ProjectsListPage').then((m) => ({ default: m.ProjectsListPage })))
const ProjectDetailsPage = lazy(() => import('@/pages/projects/ProjectDetailsPage').then((m) => ({ default: m.ProjectDetailsPage })))
const TasksListPage = lazy(() => import('@/pages/tasks/TasksListPage').then((m) => ({ default: m.TasksListPage })))
const TaskDetailsPage = lazy(() => import('@/pages/tasks/TaskDetailsPage').then((m) => ({ default: m.TaskDetailsPage })))
const DocumentsListPage = lazy(() => import('@/pages/documents/DocumentsListPage').then((m) => ({ default: m.DocumentsListPage })))
const DocumentDetailsPage = lazy(() => import('@/pages/documents/DocumentDetailsPage').then((m) => ({ default: m.DocumentDetailsPage })))
const AttendancePage = lazy(() => import('@/pages/attendance/AttendancePage').then((m) => ({ default: m.AttendancePage })))
const NotificationsPage = lazy(() => import('@/pages/notifications/NotificationsPage').then((m) => ({ default: m.NotificationsPage })))
const NotificationDetailsPage = lazy(() => import('@/pages/notifications/NotificationDetailsPage').then((m) => ({ default: m.NotificationDetailsPage })))
const WorkflowsListPage = lazy(() => import('@/pages/workflows/WorkflowsListPage').then((m) => ({ default: m.WorkflowsListPage })))
const WorkflowEditorPage = lazy(() => import('@/pages/workflows/WorkflowEditorPage').then((m) => ({ default: m.WorkflowEditorPage })))
const WorkflowDetailsPage = lazy(() => import('@/pages/workflows/WorkflowDetailsPage').then((m) => ({ default: m.WorkflowDetailsPage })))
const ExecutionDetailsPage = lazy(() => import('@/pages/workflows/ExecutionDetailsPage').then((m) => ({ default: m.ExecutionDetailsPage })))
const AnalyticsPage = lazy(() => import('@/pages/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })))
const ReportsPage = lazy(() => import('@/pages/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })))
const ImportExportPage = lazy(() => import('@/pages/import-export/ImportExportPage').then((m) => ({ default: m.ImportExportPage })))
const AuditLogsPage = lazy(() => import('@/pages/audit/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })))
const AuditLogDetailsPage = lazy(() => import('@/pages/audit/AuditLogDetailsPage').then((m) => ({ default: m.AuditLogDetailsPage })))
const ActivityLogsPage = lazy(() => import('@/pages/audit/ActivityLogsPage').then((m) => ({ default: m.ActivityLogsPage })))
const SystemMonitoringPage = lazy(() => import('@/pages/system/SystemMonitoringPage').then((m) => ({ default: m.SystemMonitoringPage })))
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })))

function page(element: ReactNode) {
  return <OrganizationRequired>{element}</OrganizationRequired>
}

export function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-slate-50">
          <LoadingSpinner label="Loading page..." />
        </div>
      }
    >
      <Routes>
        {/* Public Authentication Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/resend-verification" element={<ResendVerificationPage />} />

        {/* Authenticated Enterprise Application */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={page(<DashboardPage />)} />

            {/* Organizations (global) */}
            <Route
              path="/organizations"
              element={
                <PermissionGuard permission={PERMISSIONS.ORGANIZATION_READ} redirectToUnauthorized>
                  <OrganizationsListPage />
                </PermissionGuard>
              }
            />
            <Route
              path="/organizations/:id"
              element={
                <PermissionGuard permission={PERMISSIONS.ORGANIZATION_READ} redirectToUnauthorized>
                  <OrganizationDetailsPage />
                </PermissionGuard>
              }
            />
            <Route
              path="/organizations/:id/settings"
              element={
                <PermissionGuard
                  permission={PERMISSIONS.ORGANIZATION_SETTINGS}
                  redirectToUnauthorized
                >
                  <OrganizationSettingsPage />
                </PermissionGuard>
              }
            />

            {/* Employees */}
            <Route
              path="/employees"
              element={
                <PermissionGuard permission={PERMISSIONS.USER_READ} redirectToUnauthorized>
                  {page(<EmployeesListPage />)}
                </PermissionGuard>
              }
            />
            <Route
              path="/employees/:id"
              element={
                <PermissionGuard permission={PERMISSIONS.USER_READ} redirectToUnauthorized>
                  {page(<EmployeeDetailsPage />)}
                </PermissionGuard>
              }
            />

            {/* Departments */}
            <Route
              path="/departments"
              element={
                <PermissionGuard permission={PERMISSIONS.DEPARTMENT_READ} redirectToUnauthorized>
                  {page(<DepartmentsListPage />)}
                </PermissionGuard>
              }
            />
            <Route
              path="/departments/:id"
              element={
                <PermissionGuard permission={PERMISSIONS.DEPARTMENT_READ} redirectToUnauthorized>
                  {page(<DepartmentDetailsPage />)}
                </PermissionGuard>
              }
            />

            {/* Projects */}
            <Route
              path="/projects"
              element={
                <PermissionGuard permission={PERMISSIONS.PROJECT_READ} redirectToUnauthorized>
                  {page(<ProjectsListPage />)}
                </PermissionGuard>
              }
            />
            <Route
              path="/projects/:id"
              element={
                <PermissionGuard permission={PERMISSIONS.PROJECT_READ} redirectToUnauthorized>
                  {page(<ProjectDetailsPage />)}
                </PermissionGuard>
              }
            />

            {/* Tasks */}
            <Route
              path="/tasks"
              element={
                <PermissionGuard permission={PERMISSIONS.TASK_READ} redirectToUnauthorized>
                  {page(<TasksListPage />)}
                </PermissionGuard>
              }
            />
            <Route
              path="/tasks/:id"
              element={
                <PermissionGuard permission={PERMISSIONS.TASK_READ} redirectToUnauthorized>
                  {page(<TaskDetailsPage />)}
                </PermissionGuard>
              }
            />

            {/* Documents */}
            <Route
              path="/documents"
              element={
                <PermissionGuard permission={PERMISSIONS.DOCUMENT_READ} redirectToUnauthorized>
                  {page(<DocumentsListPage />)}
                </PermissionGuard>
              }
            />
            <Route
              path="/documents/:id"
              element={
                <PermissionGuard permission={PERMISSIONS.DOCUMENT_READ} redirectToUnauthorized>
                  {page(<DocumentDetailsPage />)}
                </PermissionGuard>
              }
            />

            {/* Attendance */}
            <Route
              path="/attendance"
              element={
                <PermissionGuard
                  anyOf={[PERMISSIONS.ATTENDANCE_READ, PERMISSIONS.ATTENDANCE_CHECKIN]}
                  redirectToUnauthorized
                >
                  {page(<AttendancePage />)}
                </PermissionGuard>
              }
            />

            {/* Notifications */}
            <Route
              path="/notifications"
              element={
                <PermissionGuard permission={PERMISSIONS.NOTIFICATION_READ} redirectToUnauthorized>
                  {page(<NotificationsPage />)}
                </PermissionGuard>
              }
            />
            <Route
              path="/notifications/:id"
              element={
                <PermissionGuard permission={PERMISSIONS.NOTIFICATION_READ} redirectToUnauthorized>
                  {page(<NotificationDetailsPage />)}
                </PermissionGuard>
              }
            />

            {/* Workflows */}
            <Route
              path="/workflows"
              element={
                <PermissionGuard permission={PERMISSIONS.WORKFLOW_READ} redirectToUnauthorized>
                  {page(<WorkflowsListPage />)}
                </PermissionGuard>
              }
            />
            <Route
              path="/workflows/new"
              element={
                <PermissionGuard permission={PERMISSIONS.WORKFLOW_CREATE} redirectToUnauthorized>
                  {page(<WorkflowEditorPage />)}
                </PermissionGuard>
              }
            />
            <Route
              path="/workflows/:id"
              element={
                <PermissionGuard permission={PERMISSIONS.WORKFLOW_READ} redirectToUnauthorized>
                  {page(<WorkflowDetailsPage />)}
                </PermissionGuard>
              }
            />
            <Route
              path="/workflows/:id/edit"
              element={
                <PermissionGuard permission={PERMISSIONS.WORKFLOW_UPDATE} redirectToUnauthorized>
                  {page(<WorkflowEditorPage />)}
                </PermissionGuard>
              }
            />
            <Route
              path="/workflows/:id/executions/:executionId"
              element={
                <PermissionGuard permission={PERMISSIONS.WORKFLOW_READ} redirectToUnauthorized>
                  {page(<ExecutionDetailsPage />)}
                </PermissionGuard>
              }
            />

            {/* Analytics & Reports */}
            <Route
              path="/analytics"
              element={
                <PermissionGuard permission={PERMISSIONS.ANALYTICS_READ} redirectToUnauthorized>
                  {page(<AnalyticsPage />)}
                </PermissionGuard>
              }
            />
            <Route
              path="/reports"
              element={
                <PermissionGuard permission={PERMISSIONS.REPORT_READ} redirectToUnauthorized>
                  {page(<ReportsPage />)}
                </PermissionGuard>
              }
            />

            {/* Import / Export */}
            <Route
              path="/import-export"
              element={
                <PermissionGuard
                  anyOf={[PERMISSIONS.IMPORT_DATA, PERMISSIONS.EXPORT_DATA]}
                  redirectToUnauthorized
                >
                  {page(<ImportExportPage />)}
                </PermissionGuard>
              }
            />

            {/* Audit & Activity Logs (global) */}
            <Route
              path="/audit-logs"
              element={
                <PermissionGuard permission={PERMISSIONS.AUDIT_READ} redirectToUnauthorized>
                  <AuditLogsPage />
                </PermissionGuard>
              }
            />
            <Route
              path="/audit-logs/:id"
              element={
                <PermissionGuard permission={PERMISSIONS.AUDIT_READ} redirectToUnauthorized>
                  <AuditLogDetailsPage />
                </PermissionGuard>
              }
            />
            <Route
              path="/activity-logs"
              element={
                <PermissionGuard permission={PERMISSIONS.AUDIT_READ} redirectToUnauthorized>
                  <ActivityLogsPage />
                </PermissionGuard>
              }
            />

            {/* System Monitoring (global) */}
            <Route
              path="/system"
              element={
                <PermissionGuard permission={PERMISSIONS.SYSTEM_READ} redirectToUnauthorized>
                  <SystemMonitoringPage />
                </PermissionGuard>
              }
            />

            {/* Settings & Security */}
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/change-password" element={<ChangePasswordPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
