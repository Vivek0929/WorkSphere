import { Navigate, Route, Routes } from 'react-router-dom'
import { PERMISSIONS } from '@/constants/permissions'
import { AppLayout } from '@/components/layout/AppLayout'
import { ProtectedRoute } from '@/components/guards/ProtectedRoute'
import { PermissionGuard } from '@/components/guards/PermissionGuard'

import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { ChangePasswordPage } from '@/pages/auth/ChangePasswordPage'
import { VerifyEmailPage } from '@/pages/auth/VerifyEmailPage'
import { ResendVerificationPage } from '@/pages/auth/ResendVerificationPage'
import { UnauthorizedPage } from '@/pages/auth/UnauthorizedPage'
import { NotFoundPage } from '@/pages/auth/NotFoundPage'

import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { OrganizationsListPage } from '@/pages/organizations/OrganizationsListPage'
import { OrganizationDetailsPage } from '@/pages/organizations/OrganizationDetailsPage'
import { OrganizationSettingsPage } from '@/pages/organizations/OrganizationSettingsPage'
import { EmployeesListPage } from '@/pages/employees/EmployeesListPage'
import { EmployeeDetailsPage } from '@/pages/employees/EmployeeDetailsPage'
import { DepartmentsListPage } from '@/pages/departments/DepartmentsListPage'
import { DepartmentDetailsPage } from '@/pages/departments/DepartmentDetailsPage'
import { ProjectsListPage } from '@/pages/projects/ProjectsListPage'
import { ProjectDetailsPage } from '@/pages/projects/ProjectDetailsPage'
import { TasksListPage } from '@/pages/tasks/TasksListPage'
import { TaskDetailsPage } from '@/pages/tasks/TaskDetailsPage'
import { DocumentsListPage } from '@/pages/documents/DocumentsListPage'
import { DocumentDetailsPage } from '@/pages/documents/DocumentDetailsPage'
import { AttendancePage } from '@/pages/attendance/AttendancePage'
import { NotificationsPage } from '@/pages/notifications/NotificationsPage'
import { NotificationDetailsPage } from '@/pages/notifications/NotificationDetailsPage'
import { WorkflowsListPage } from '@/pages/workflows/WorkflowsListPage'
import { WorkflowEditorPage } from '@/pages/workflows/WorkflowEditorPage'
import { WorkflowDetailsPage } from '@/pages/workflows/WorkflowDetailsPage'
import { ExecutionDetailsPage } from '@/pages/workflows/ExecutionDetailsPage'
import { AnalyticsPage } from '@/pages/analytics/AnalyticsPage'
import { ReportsPage } from '@/pages/reports/ReportsPage'
import { ImportExportPage } from '@/pages/import-export/ImportExportPage'
import { AuditLogsPage } from '@/pages/audit/AuditLogsPage'
import { AuditLogDetailsPage } from '@/pages/audit/AuditLogDetailsPage'
import { ActivityLogsPage } from '@/pages/audit/ActivityLogsPage'
import { SystemMonitoringPage } from '@/pages/system/SystemMonitoringPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'

export function AppRoutes() {
  return (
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
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Organizations */}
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
                <EmployeesListPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/employees/:id"
            element={
              <PermissionGuard permission={PERMISSIONS.USER_READ} redirectToUnauthorized>
                <EmployeeDetailsPage />
              </PermissionGuard>
            }
          />

          {/* Departments */}
          <Route
            path="/departments"
            element={
              <PermissionGuard permission={PERMISSIONS.DEPARTMENT_READ} redirectToUnauthorized>
                <DepartmentsListPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/departments/:id"
            element={
              <PermissionGuard permission={PERMISSIONS.DEPARTMENT_READ} redirectToUnauthorized>
                <DepartmentDetailsPage />
              </PermissionGuard>
            }
          />

          {/* Projects */}
          <Route
            path="/projects"
            element={
              <PermissionGuard permission={PERMISSIONS.PROJECT_READ} redirectToUnauthorized>
                <ProjectsListPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/projects/:id"
            element={
              <PermissionGuard permission={PERMISSIONS.PROJECT_READ} redirectToUnauthorized>
                <ProjectDetailsPage />
              </PermissionGuard>
            }
          />

          {/* Tasks */}
          <Route
            path="/tasks"
            element={
              <PermissionGuard permission={PERMISSIONS.TASK_READ} redirectToUnauthorized>
                <TasksListPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/tasks/:id"
            element={
              <PermissionGuard permission={PERMISSIONS.TASK_READ} redirectToUnauthorized>
                <TaskDetailsPage />
              </PermissionGuard>
            }
          />

          {/* Documents */}
          <Route
            path="/documents"
            element={
              <PermissionGuard permission={PERMISSIONS.DOCUMENT_READ} redirectToUnauthorized>
                <DocumentsListPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/documents/:id"
            element={
              <PermissionGuard permission={PERMISSIONS.DOCUMENT_READ} redirectToUnauthorized>
                <DocumentDetailsPage />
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
                <AttendancePage />
              </PermissionGuard>
            }
          />

          {/* Notifications */}
          <Route
            path="/notifications"
            element={
              <PermissionGuard permission={PERMISSIONS.NOTIFICATION_READ} redirectToUnauthorized>
                <NotificationsPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/notifications/:id"
            element={
              <PermissionGuard permission={PERMISSIONS.NOTIFICATION_READ} redirectToUnauthorized>
                <NotificationDetailsPage />
              </PermissionGuard>
            }
          />

          {/* Workflows */}
          <Route
            path="/workflows"
            element={
              <PermissionGuard permission={PERMISSIONS.WORKFLOW_READ} redirectToUnauthorized>
                <WorkflowsListPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/workflows/new"
            element={
              <PermissionGuard permission={PERMISSIONS.WORKFLOW_CREATE} redirectToUnauthorized>
                <WorkflowEditorPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/workflows/:id"
            element={
              <PermissionGuard permission={PERMISSIONS.WORKFLOW_READ} redirectToUnauthorized>
                <WorkflowDetailsPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/workflows/:id/edit"
            element={
              <PermissionGuard permission={PERMISSIONS.WORKFLOW_UPDATE} redirectToUnauthorized>
                <WorkflowEditorPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/workflows/:id/executions/:executionId"
            element={
              <PermissionGuard permission={PERMISSIONS.WORKFLOW_READ} redirectToUnauthorized>
                <ExecutionDetailsPage />
              </PermissionGuard>
            }
          />

          {/* Analytics & Reports */}
          <Route
            path="/analytics"
            element={
              <PermissionGuard permission={PERMISSIONS.ANALYTICS_READ} redirectToUnauthorized>
                <AnalyticsPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/reports"
            element={
              <PermissionGuard permission={PERMISSIONS.REPORT_READ} redirectToUnauthorized>
                <ReportsPage />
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
                <ImportExportPage />
              </PermissionGuard>
            }
          />

          {/* Audit & Activity Logs */}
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

          {/* System Monitoring */}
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
  )
}
