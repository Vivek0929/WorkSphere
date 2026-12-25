# WorkSphere Web — Backend Integration Contract

This frontend is fully aligned with **WorkSphere API** (`../WorkSphere_API`).

## 1. API Base Configuration

- **Development Base URL:** `http://localhost:3000/api/v1`
- **Frontend Environment (`WorkSphere/.env`):**
  - `VITE_API_BASE_URL=http://localhost:3000/api/v1`
  - `VITE_AUTH_MODE=auto` (`auto` | `cookie` | `bearer`)
  - `VITE_UPLOAD_FIELD_NAME=file`
- **Backend Environment (`WorkSphere_API/.env`):**
  - `PORT=3000`
  - `API_PREFIX=/api/v1`
  - `CLIENT_URL=http://localhost:5173`
  - `CORS_ORIGINS=*` (or `http://localhost:5173`)
  - `MONGODB_URI=mongodb://127.0.0.1:27017/worksphere`

---

## 2. Authentication & Response Conventions (Confirmed)

- **Auth Mechanism:** Dual support — `Authorization: Bearer <accessToken>` header and `httpOnly` cookies (`worksphere_access_token`, `worksphere_refresh_token`). Refresh tokens rotate on `POST /auth/refresh-token` (sent in body and/or cookie).
- **Session Initialization:** On load and post-login, the frontend calls `GET /auth/me` which returns `{ user, role, permissions }`.
- **Organization Context:**
  - Non-`super_admin` users are automatically scoped to their own organization.
  - `super_admin` users can switch between Global Scope (no header) and any organization via the `x-organization-id` header selector in the header bar or Organizations page.
- **Response Envelope:** `{ success, message, data, meta }` normalized by `src/utils/apiResponse.ts` (maps `_id` → `id`, `firstName` + `lastName` → `name`, `designation` → `jobTitle`, `avatarUrl` → `avatar`).
- **Error Format:** `{ success: false, message, errors: [{ field, message, location }] }` normalized by `src/utils/apiError.ts`.

---

## 3. Roles & Permissions (Confirmed)

All 7 backend role keys and 55 permission keys are synchronized in `src/constants/roles.ts` and `src/constants/permissions.ts`:

- Roles: `super_admin`, `org_admin`, `hr_manager`, `project_manager`, `department_manager`, `team_leader`, `employee`
- Permission format: `<module>:<action>` (e.g., `organization:read`, `user:assign_role`, `department:assign_manager`, `project:manage_members`, `task:comment`, `attendance:checkin`, `attendance:report`, `import:data`, `export:data`, `audit:read`, `system:read`).
- `super_admin` holds `*`.

---

## 4. Module Alignment Status

| Module | Base Endpoint | Status |
| --- | --- | --- |
| **Auth** | `/auth/*` (register, login, logout, refresh-token, forgot/reset/change-password, verify-email, resend-verification, me) | Integrated |
| **Organizations** | `/organizations/*` (CRUD, stats, nested `settings`) | Integrated |
| **Users / Employees** | `/users/*` (CRUD, role, status, department, projects, tasks, activity) | Integrated |
| **Departments** | `/departments/*` (CRUD, manager, employees, projects, statistics) | Integrated |
| **Projects** | `/projects/*` (CRUD, status, members, tasks, activity) | Integrated |
| **Tasks** | `/tasks/*` (CRUD, status, assign, priority, comments, activity) | Integrated |
| **Documents** | `/documents/*`, `/projects/:id/documents` (upload with `category`/`visibility`/`project`, metadata, streamed download & preview) | Integrated |
| **Attendance** | `/attendance/*` (check-in/out, me, all, employee, update/regularize, daily & monthly reports) | Integrated |
| **Notifications** | `/notifications/*` (create with `recipient`/`type`/`priority`, list, unread with `unreadCount`, mark read, read-all, delete) | Integrated |
| **Workflows** | `/workflows/*` (CRUD with backend trigger/condition/action enums, activate/deactivate, manual execute, execution steps) | Integrated |
| **Analytics** | `/analytics/*` (dashboard, employees, departments, projects, tasks, attendance, workflows) | Integrated |
| **Reports** | `/reports/*` (JSON summary/records + `?format=csv` streaming download) | Integrated |
| **Import / Export** | `/import/*`, `/export/*` (CSV multipart upload with row errors & streaming CSV export) | Integrated |
| **Audit & Activity Logs** | `/audit-logs`, `/audit-logs/:id`, `/activity-logs`, `/users/:id/audit-logs` | Integrated |
| **System Monitoring** | `/system/health`, `/system/status`, `/system/database-status`, `/system/logs` (`level=app\|error\|emails`) | Integrated |

---

## 5. Local Startup Guide

```bash
# Terminal 1 — Backend
cd WorkSphere_API
npm install
node scripts/setup-env.js
npm run mongo:start
npm run seed
npm run dev

# Terminal 2 — Frontend
cd WorkSphere
npm install
npm run dev
```

- Backend API: `http://localhost:3000/api/v1` (Health: `http://localhost:3000/api/v1/system/health`)
- Frontend App: `http://localhost:5173`
- Super admin credentials are generated in `WorkSphere_API/.env` (`SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD`).
