# WorkSphere Web — Backend Integration Contract

## 1. API Base Configuration

- **Development Base URL:** `http://localhost:3000/api/v1`
- **Environment Variable:** `VITE_API_BASE_URL=http://localhost:3000/api/v1`
- **Auth Mode Config:** `VITE_AUTH_MODE=auto` (`auto` | `cookie` | `bearer`)
- **Upload Field Config:** `VITE_UPLOAD_FIELD_NAME=file` (configurable without UI changes once confirmed)

---

## 2. Authentication & Response Conventions

### Authentication Mechanism — **Pending Backend Confirmation**
- Implemented adaptable support in `src/services/api.ts` (`withCredentials: true` for HTTP-only cookies AND automatic `Authorization: Bearer <token>` header attachment if `login`/`refresh-token` returns tokens in JSON).
- On app initialization and post-login, the frontend calls `GET /auth/me` to retrieve the authenticated user, role, permissions, and organization context.

### Response Envelope Normalization — **Pending Backend Confirmation**
- `src/utils/apiResponse.ts` unwraps both `{ success, data, meta/pagination }` and direct resource/array responses so UI components remain decoupled from envelope variations.

### Error Format — **Pending Backend Confirmation**
- `src/utils/apiError.ts` handles `400`, `401`, `403`, `404`, `409`, `422`, `429`, and `500` responses, normalizing `{ message, errors/details }` into structured user-safe `ApiError` messages without exposing raw stack traces.

---

## 3. Complete Route Mapping & Integration Status

| Module | Method | Endpoint | Auth | Permission Scope | Status |
|---|---|---|---|---|---|
| **Auth** | POST | `/auth/register` | Public | — | Pending Backend Verification |
| **Auth** | POST | `/auth/login` | Public | — | Pending Backend Verification |
| **Auth** | POST | `/auth/logout` | Required | Authenticated | Pending Backend Verification |
| **Auth** | POST | `/auth/refresh-token` | Cookie / Refresh Token | — | Pending Backend Verification |
| **Auth** | POST | `/auth/forgot-password` | Public | — | Pending Backend Verification |
| **Auth** | POST | `/auth/reset-password` | Public (Token) | — | Pending Backend Verification |
| **Auth** | POST | `/auth/change-password` | Required | Authenticated | Pending Backend Verification |
| **Auth** | POST | `/auth/verify-email` | Public (Token) | — | Pending Backend Verification |
| **Auth** | POST | `/auth/resend-verification` | Public | — | Pending Backend Verification |
| **Auth** | GET | `/auth/me` | Required | Authenticated | Pending Backend Verification |
| **Organizations** | POST | `/organizations` | Required | `organizations:create` | Pending Backend Verification |
| **Organizations** | GET | `/organizations` | Required | `organizations:read` | Pending Backend Verification |
| **Organizations** | GET | `/organizations/:id` | Required | `organizations:read` | Pending Backend Verification |
| **Organizations** | PATCH | `/organizations/:id` | Required | `organizations:update` | Pending Backend Verification |
| **Organizations** | DELETE | `/organizations/:id` | Required | `organizations:delete` | Pending Backend Verification |
| **Organizations** | GET | `/organizations/:id/settings` | Required | `organizations:settings:read` | Pending Backend Verification |
| **Organizations** | PATCH | `/organizations/:id/settings` | Required | `organizations:settings:update` | Pending Backend Verification |
| **Users** | POST | `/users` | Required | `users:create` | Pending Backend Verification |
| **Users** | GET | `/users` | Required | `users:read` | Pending Backend Verification |
| **Users** | GET | `/users/:id` | Required | `users:read` | Pending Backend Verification |
| **Users** | PATCH | `/users/:id` | Required | `users:update` | Pending Backend Verification |
| **Users** | DELETE | `/users/:id` | Required | `users:delete` | Pending Backend Verification |
| **Users** | PATCH | `/users/:id/role` | Required | `users:role:update` | Pending Backend Verification |
| **Users** | PATCH | `/users/:id/status` | Required | `users:status:update` | Pending Backend Verification |
| **Users** | PATCH | `/users/:id/department` | Required | `users:department:update` | Pending Backend Verification |
| **Users** | GET | `/users/:id/projects` | Required | `users:read` | Pending Backend Verification |
| **Users** | GET | `/users/:id/tasks` | Required | `users:read` | Pending Backend Verification |
| **Users** | GET | `/users/:id/activity` | Required | `users:read` | Pending Backend Verification |
| **Departments** | POST | `/departments` | Required | `departments:create` | Pending Backend Verification |
| **Departments** | GET | `/departments` | Required | `departments:read` | Pending Backend Verification |
| **Departments** | GET | `/departments/:id` | Required | `departments:read` | Pending Backend Verification |
| **Departments** | PATCH | `/departments/:id` | Required | `departments:update` | Pending Backend Verification |
| **Departments** | DELETE | `/departments/:id` | Required | `departments:delete` | Pending Backend Verification |
| **Departments** | PATCH | `/departments/:id/manager` | Required | `departments:update` | Pending Backend Verification |
| **Departments** | GET | `/departments/:id/employees` | Required | `departments:read` | Pending Backend Verification |
| **Departments** | GET | `/departments/:id/projects` | Required | `departments:read` | Pending Backend Verification |
| **Departments** | GET | `/departments/:id/statistics` | Required | `departments:read` | Pending Backend Verification |
| **Projects** | POST | `/projects` | Required | `projects:create` | Pending Backend Verification |
| **Projects** | GET | `/projects` | Required | `projects:read` | Pending Backend Verification |
| **Projects** | GET | `/projects/:id` | Required | `projects:read` | Pending Backend Verification |
| **Projects** | PATCH | `/projects/:id` | Required | `projects:update` | Pending Backend Verification |
| **Projects** | DELETE | `/projects/:id` | Required | `projects:delete` | Pending Backend Verification |
| **Projects** | PATCH | `/projects/:id/status` | Required | `projects:update` | Pending Backend Verification |
| **Projects** | POST | `/projects/:id/members` | Required | `projects:members:manage` | Pending Backend Verification |
| **Projects** | DELETE | `/projects/:id/members/:userId` | Required | `projects:members:manage` | Pending Backend Verification |
| **Projects** | GET | `/projects/:id/members` | Required | `projects:read` | Pending Backend Verification |
| **Projects** | GET | `/projects/:id/tasks` | Required | `projects:read` | Pending Backend Verification |
| **Projects** | GET | `/projects/:id/activity` | Required | `projects:read` | Pending Backend Verification |
| **Tasks** | POST | `/tasks` | Required | `tasks:create` | Pending Backend Verification |
| **Tasks** | GET | `/tasks` | Required | `tasks:read` | Pending Backend Verification |
| **Tasks** | GET | `/tasks/:id` | Required | `tasks:read` | Pending Backend Verification |
| **Tasks** | PATCH | `/tasks/:id` | Required | `tasks:update` | Pending Backend Verification |
| **Tasks** | DELETE | `/tasks/:id` | Required | `tasks:delete` | Pending Backend Verification |
| **Tasks** | PATCH | `/tasks/:id/status` | Required | `tasks:update` | Pending Backend Verification |
| **Tasks** | PATCH | `/tasks/:id/assign` | Required | `tasks:assign` | Pending Backend Verification |
| **Tasks** | PATCH | `/tasks/:id/priority` | Required | `tasks:update` | Pending Backend Verification |
| **Tasks** | POST | `/tasks/:id/comments` | Required | `tasks:comment` | Pending Backend Verification |
| **Tasks** | GET | `/tasks/:id/comments` | Required | `tasks:read` | Pending Backend Verification |
| **Tasks** | PATCH | `/tasks/:id/comments/:commentId` | Required | `tasks:comment` | Pending Backend Verification |
| **Tasks** | DELETE | `/tasks/:id/comments/:commentId` | Required | `tasks:comment` | Pending Backend Verification |
| **Tasks** | GET | `/tasks/:id/activity` | Required | `tasks:read` | Pending Backend Verification |
| **Documents** | POST | `/documents/upload` | Required | `documents:upload` | Pending Backend Verification |
| **Documents** | GET | `/documents` | Required | `documents:read` | Pending Backend Verification |
| **Documents** | GET | `/documents/:id` | Required | `documents:read` | Pending Backend Verification |
| **Documents** | GET | `/documents/:id/download` | Required | `documents:download` | Pending Backend Verification |
| **Documents** | PATCH | `/documents/:id` | Required | `documents:update` | Pending Backend Verification |
| **Documents** | DELETE | `/documents/:id` | Required | `documents:delete` | Pending Backend Verification |
| **Documents** | GET | `/projects/:id/documents` | Required | `documents:read` | Pending Backend Verification |
| **Attendance** | POST | `/attendance/check-in` | Required | `attendance:checkin` | Pending Backend Verification |
| **Attendance** | POST | `/attendance/check-out` | Required | `attendance:checkout` | Pending Backend Verification |
| **Attendance** | GET | `/attendance` | Required | `attendance:read` | Pending Backend Verification |
| **Attendance** | GET | `/attendance/me` | Required | `attendance:read:own` | Pending Backend Verification |
| **Attendance** | GET | `/attendance/:id` | Required | `attendance:read` | Pending Backend Verification |
| **Attendance** | PATCH | `/attendance/:id` | Required | `attendance:update` | Pending Backend Verification |
| **Attendance** | GET | `/attendance/reports/daily` | Required | `attendance:reports` | Pending Backend Verification |
| **Attendance** | GET | `/attendance/reports/monthly` | Required | `attendance:reports` | Pending Backend Verification |
| **Attendance** | GET | `/attendance/employee/:userId` | Required | `attendance:read` | Pending Backend Verification |
| **Notifications** | POST | `/notifications` | Required | `notifications:create` | Pending Backend Verification |
| **Notifications** | GET | `/notifications` | Required | Authenticated | Pending Backend Verification |
| **Notifications** | GET | `/notifications/unread` | Required | Authenticated | Pending Backend Verification |
| **Notifications** | GET | `/notifications/:id` | Required | Authenticated | Pending Backend Verification |
| **Notifications** | PATCH | `/notifications/:id/read` | Required | Authenticated | Pending Backend Verification |
| **Notifications** | PATCH | `/notifications/read-all` | Required | Authenticated | Pending Backend Verification |
| **Notifications** | DELETE | `/notifications/:id` | Required | Authenticated | Pending Backend Verification |
| **Workflows** | POST | `/workflows` | Required | `workflows:create` | Pending Backend Verification |
| **Workflows** | GET | `/workflows` | Required | `workflows:read` | Pending Backend Verification |
| **Workflows** | GET | `/workflows/:id` | Required | `workflows:read` | Pending Backend Verification |
| **Workflows** | PATCH | `/workflows/:id` | Required | `workflows:update` | Pending Backend Verification |
| **Workflows** | DELETE | `/workflows/:id` | Required | `workflows:delete` | Pending Backend Verification |
| **Workflows** | POST | `/workflows/:id/activate` | Required | `workflows:manage` | Pending Backend Verification |
| **Workflows** | POST | `/workflows/:id/deactivate` | Required | `workflows:manage` | Pending Backend Verification |
| **Workflows** | POST | `/workflows/:id/execute` | Required | `workflows:execute` | Pending Backend Verification |
| **Workflows** | GET | `/workflows/:id/executions` | Required | `workflows:read` | Pending Backend Verification |
| **Workflows** | GET | `/workflows/:id/executions/:executionId` | Required | `workflows:read` | Pending Backend Verification |
| **Analytics** | GET | `/analytics/dashboard` | Required | `analytics:read` | Pending Backend Verification |
| **Analytics** | GET | `/analytics/employees` | Required | `analytics:read` | Pending Backend Verification |
| **Analytics** | GET | `/analytics/departments` | Required | `analytics:read` | Pending Backend Verification |
| **Analytics** | GET | `/analytics/projects` | Required | `analytics:read` | Pending Backend Verification |
| **Analytics** | GET | `/analytics/tasks` | Required | `analytics:read` | Pending Backend Verification |
| **Analytics** | GET | `/analytics/attendance` | Required | `analytics:read` | Pending Backend Verification |
| **Analytics** | GET | `/analytics/workflows` | Required | `analytics:read` | Pending Backend Verification |
| **Reports** | GET | `/reports/employees` | Required | `reports:read` | Pending Backend Verification |
| **Reports** | GET | `/reports/departments` | Required | `reports:read` | Pending Backend Verification |
| **Reports** | GET | `/reports/projects` | Required | `reports:read` | Pending Backend Verification |
| **Reports** | GET | `/reports/tasks` | Required | `reports:read` | Pending Backend Verification |
| **Reports** | GET | `/reports/attendance` | Required | `reports:read` | Pending Backend Verification |
| **Reports** | GET | `/reports/workflows` | Required | `reports:read` | Pending Backend Verification |
| **Import** | POST | `/import/employees` | Required | `import:execute` | Pending Backend Verification |
| **Import** | POST | `/import/departments` | Required | `import:execute` | Pending Backend Verification |
| **Import** | POST | `/import/projects` | Required | `import:execute` | Pending Backend Verification |
| **Import** | POST | `/import/tasks` | Required | `import:execute` | Pending Backend Verification |
| **Export** | GET | `/export/employees` | Required | `export:execute` | Pending Backend Verification |
| **Export** | GET | `/export/departments` | Required | `export:execute` | Pending Backend Verification |
| **Export** | GET | `/export/projects` | Required | `export:execute` | Pending Backend Verification |
| **Export** | GET | `/export/tasks` | Required | `export:execute` | Pending Backend Verification |
| **Export** | GET | `/export/attendance` | Required | `export:execute` | Pending Backend Verification |
| **Audit & Activity** | GET | `/audit-logs` | Required | `audit:read` | Pending Backend Verification |
| **Audit & Activity** | GET | `/audit-logs/:id` | Required | `audit:read` | Pending Backend Verification |
| **Audit & Activity** | GET | `/activity-logs` | Required | `activity:read` | Pending Backend Verification |
| **Audit & Activity** | GET | `/users/:id/audit-logs` | Required | `audit:read` | Pending Backend Verification |
| **System** | GET | `/system/health` | Required | `system:read` | Pending Backend Verification |
| **System** | GET | `/system/status` | Required | `system:read` | Pending Backend Verification |
| **System** | GET | `/system/database-status` | Required | `system:read` | Pending Backend Verification |
| **System** | GET | `/system/logs` | Required | `system:logs:read` | Pending Backend Verification |

---

## 4. Pending Backend Confirmations

1. **Exact Auth Mode**: Cookie-based (`HttpOnly`) vs Bearer token payload keys (`accessToken`/`token`, `refreshToken`).
2. **Exact Permission Strings in `GET /auth/me`**: Frontend checks normalized permission strings + falls back to backend-provided permission list without hardcoding security assumptions; exact permission keys should be aligned once `WorkSphere_API` is available.
3. **Multipart Upload Field Name**: Currently configurable via `VITE_UPLOAD_FIELD_NAME` (default `file`) for `POST /documents/upload` and `POST /import/*`.
4. **Workflow Model Schema**: Exact enum values for `trigger.type`, `conditions[].operator`, and `actions[].type`. Frontend currently uses structured schema-driven editors and displays any backend-returned metadata dynamically.
5. **Query Parameters**: Standard `page`, `limit`, `search`, `sortBy`, `sortOrder`, `startDate`, `endDate`, `status`, `priority`, `departmentId`, `projectId`, `organizationId` are passed via Axios `params` and omit empty values.
