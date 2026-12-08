> Snapshot from 2026-12-02, copied from `RECOVERY_NOTES.md` in the parent folder of `Ikey-Task-Recovered`. The original is the live version.

# Recovery Notes — Ikey-Task

Last updated: 2026-12-01. Paths are relative to `Ikey-Task-Recovered/`.
Rules and conventions are in `CLAUDE.md`.

## Backend status

All 14 Nest modules have been reconstructed. The count matches the 14 `*.module.js` files in
`Ikey-Task-Server/backend/dist/src`: 11 feature modules, plus `PrismaModule`, `SeedingModule` and `AppModule`.
The Old `roles` module is not in Server, so it was deleted.

What changed from Old, one line per module:

| Module | Change from Old |
|---|---|
| `AppModule` | `RolesModule` import removed. |
| `PrismaModule` | Unchanged. |
| `SeedingModule` | Global Owner/Admin role seeding removed (Role model gone). Now makes sure every active workspace has its project roles. |
| `auth` | Login accepts username or email. OTP is no longer echoed in responses. OTP verification returns a full login response. Firebase token exchange, complete-registration, forgot/verify/reset-password and GET profile reconstructed from Server's compiled logic (stubs replaced 2026-11-30). 7 Server behaviors preserved as **KNOWN GAP**. |
| `email` | Unchanged. |
| `projects` | Project-scoped roles: new `roles.*` and `members.*` permissions; members list, member role update, hard delete, permissions lookup and invite email suggestions added; legacy workspace roles migrated to project roles. |
| `reports` | `reports.view` permission enforced. Employee performance endpoint removed. workspaceId scoping dropped on project lookups (**KNOWN GAP**). |
| `roles` | Deleted (not in Server). |
| `shifts` | `PermissionsGuard` added (`time.view` / `time.manage`). workspaceId now required. Templates are scoped to the workspace and Active status only, so global templates are no longer created or returned. |
| `sprints` | Unchanged. |
| `tasks` | Status set reduced to Scheduled / In Progress / Done, enforced by `sanitizeStatus()`. Review gate changed from In Review to In Progress or Done. Status transitions fail open (**KNOWN GAP**). |
| `todos` | Every operation is now scoped by projectId and userId and checked against `todos.*` project permissions. |
| `types` | `PermissionsGuard` added (`settings.view` / `settings.edit`). Project batch endpoint removed. New projects get default task types from `TASK_TYPE_OPTIONS`. |
| `users` | Role/UserWorkspace models removed: roleId/role/isOwner are hardcoded, workspace membership methods are hard stubs, and roles come from project roles. `findOne()` is not scoped (**KNOWN GAP**). |
| `workspaces` | Workspace list built from owned workspaces plus active project memberships. Workspace invitations removed (every method throws "use project invitations"). Leaving a workspace deletes project memberships. Invitation routes use `users.create`. |

Shared code also changed: `prisma/schema.prisma`, `common/guards/permissions.guard.ts`,
`common/decorators/workspace-id.decorator.ts`, and 5 new migrations under `prisma/migrations/`.

## Frontend status

**Fixed:**

- Task status constants (`core/constants/task.constants.ts`) and the code that uses them (task list, task calendar, task detail panel, `task.service.ts`).
- Project role and member API contracts (`core/services/project.service.ts`).
- Roles screen deleted (`features/roles/`, `core/services/role.service.ts`, and its route and layout entries).
- Edit-types modal moved into Project Settings (`features/projects/project-detail/`).
- **Correction:** the task-review status gate was listed here as fixed, but it was not. Until 2026-11-30
  `task-review.component.ts` still required `status === 'In Review'`, a status that no longer exists, so the
  review UI could never be enabled. It is fixed now (see below).

**Fixed 2026-11-30:**

- Login payload (`core/services/auth.service.ts`): POST `auth/login` now sends `{tenantCode, usernameOrEmail (trimmed), password}`,
  matching Server's `LoginDto` and the production bundle. It previously sent `email`, so every login got a 400.
  The login form was updated on 2026-12-01 (see below).
- Project list (`core/services/project.service.ts`): `getAll()` accepts both a bare array and `{data: [...]}`.
  Server's GET `projects` returns a bare array, so the dashboard, project list, sprint list, task calendar and
  task list were always empty.
- Task-review gate (`features/tasks/task-review/task-review.component.ts`): requires `In Progress` or `Done`,
  matching Server's `createReview` rule. **Corrected 2026-12-01:** the banner wording chosen here was not production's.
  It now uses the bundle's text (`chunk-QWS5DOZE.js`): heading "Task is not ready for review"; text 'Change the task
  status to "In Progress" or "Done" in the Status Management tab to assign a reviewer and submit reviews.'
  (gap report C24).
- New-task default status (`features/projects/project-detail/project-detail.component.ts`, the `newTask` initialiser and reset):
  `'New Task'` → `'Scheduled'`. Server's `sanitizeStatus` turns any unknown status into `'Done'`, so tasks created
  from Project Detail were saved as Done. No other `'New Task'` status is sent from the frontend.
- Task status distribution (`core/services/reports.service.ts` interface, `project-detail.component.html`
  "Task Status Distribution"): now reads Server's keys `Scheduled`, `In Progress` and `Done`. It used to read
  `Backlog` and `In Review`, which Server never returns, so those two cells were always blank.

**Fixed 2026-12-01:**

- Login page (`features/auth/login/login.component.html`): label "Username or Email", plain text input with
  `autocomplete="username"`, placeholder "Enter your username or email" (verbatim from the bundle), remember-me text
  "Remember my username/email", icon `pi pi-user`, and a "Forgot password?" link to `/auth/forgot-password` next to
  the remember-me checkbox. The field's `id`/`name`/`ngModel` are still `email` (production uses `usernameOrEmail`),
  because `login.component.ts` reads `this.email`.
- **Password-reset pages: done.** Reconstructed from the production bundle (`chunk-X5SBBQBC.js`, `chunk-FR6ER3A7.js`):
  - `features/auth/forgot-password/` (route `auth/forgot-password`): two steps in one page (email, then code).
    On success the reset token is saved and the page goes to `/auth/reset-password`.
  - `features/auth/reset-password/` (route `auth/reset-password`): redirects to forgot-password when there is no token,
    and on a 401. Goes to `/auth/login` 2 seconds after success.
  - `core/services/auth.service.ts`: `forgotPassword`, `verifyResetOtp`, `resetPassword`, plus the reset-token helpers
    (sessionStorage key `password_reset_token`, removed by a 60-second timer; **KNOWN GAP**, see below).
  - Texts, fields, button labels, loading texts and messages match the bundle. Styles reuse `register.component.scss`,
    which has the same rules as the bundle's inline styles for these pages.
  - Not compiled yet.

**Fixed 2026-12-01 (from `FRONTEND_GAP_REPORT.md`, one line per group):**

- **G1 permission foundation and layout** (B1–B4, W1–W7, C1, plus the owner checks W52/W53): `/projects` has no guard; the sidebar shows Projects whenever a workspace is active, Shifts only for the owner, and no Members item; `WorkspaceStateService.activeWorkspaceIsOwner` is set from the workspace's `isOwner` by the layout, as in the bundle; New Project, Create Template and Assign Shift are owner-only; `PermissionService` has the bundle's wider members/projects fallback. One **KNOWN GAP** added (`layout.component.ts`: switching workspace on a projects page redirects to /dashboard).
- **G2 project-detail permissions** (B5, W10–W17, W19, W24, C3, and W33 from G9): new `ProjectService.getProjectPermissions` (GET `projects/:id/permissions?workspaceId` → `res.permissions`); `project-detail.component.ts` loads it into `projectPermissions` and the bundle's `can*` signals, plus `isProjectOwner()` (`project.createdBy === user.id`, new `Project.createdBy` field); the tools sidebar shows the 7 production tabs and greys out tabs without permission; todos, members, roles and settings actions use the project permissions; the Notes and Team tabs, their routes and the stale employees call (`ReportsService.getEmployeePerformance`) are removed. One **KNOWN GAP** added (`project-detail.component.ts`: a direct link to `/projects/:id/todos` always lands on Tasks).
- **G2 W18 role save/delete**: `saveRole` / `deleteProjectRole` return early without a project id, check the project's `roles.edit` / `roles.create` / `roles.delete` first ("You do not have permission to edit/create/delete roles"; delete checks before its confirm), and on a 403 show "No access: you do not have permission to <edit|create|delete> roles in this project."; other errors fall back through `err.error.message`, `err.error.error`, `err.message`.
- **G3 Edit types modal** (B6, W20–W23): `edit-types-modal.component` now saves each type on its own, as the bundle does: "Add task type" → POST `types/project/tasks`, "Edit task type" → PUT `types/project/tasks/:id`, "Remove from project" → DELETE `types/project/tasks/:id` (no confirm), each followed by a reload; loads only GET `types/project/:id/tasks` (enabled, sorted); closing always tells the parent to reload. The layout and texts follow the bundle, built with PrimeNG (`p-dialog`) because the modal already used it. `TypesService.batchUpdateProjectTypes` is removed. One **KNOWN GAP** added (the row color picker doesn't save). Still open in G3: W25–W28.
- **G3 remaining rows** (W25–W28): Settings chips list only the project's enabled custom types (no "(Default)"), with the bundle's empty text; the task modal's Type select is enabled and has an "Edit types" icon button next to its label; task types are reloaded on every create-modal open and on entering Settings, and a failed load clears `taskTypes`. Not confirmed at runtime: the Edit types `p-dialog` opened from inside the ng-zorro task modal is expected to stack above it (PrimeNG z-index ≥ 1100 vs the cdk overlay's 1000).
- **G4 members** (B7, W29–W31, C8; with G2 also C2): new `ProjectService.updateMemberRole` (PATCH `projects/:id/members/role {userId, projectRoleId}`), `getProjectMembers` (GET `projects/:id/members?workspaceId`) and `getInvitationEmailSuggestions`; the Members tab lists `projectMembers()` from that endpoint (spinner while loading, role tag only, `nzScroll x 900px`), each row has "Change role" (disabled without members.edit) opening the bundle's "Change member role" modal; the header has only "Invite via Email"; inviting is blocked without members.create and the email field gets the suggestions datalist. Not confirmed at runtime: a reload on the Members tab may show an empty list until permissions arrive (same in the bundle).
- **G5 permanent project delete** (W32): new `ProjectService.hardDelete` (DELETE `projects/:id/hard?workspaceId`); the danger zone's Delete calls `confirmDeleteProject()`, which checks project and workspace ids ("Project ID is missing" / "Workspace ID is missing"), opens the bundle's `NzModalService.confirm` ("Delete project?", Delete (danger) / Cancel) and on success shows "Project deleted" and goes to /projects; on failure `err.error.message` or "Failed to delete project". The soft-delete `ProjectService.delete` stays (no caller left).
- **G6 profile page** (B8, W8): new `features/profile/profile.component.{ts,html,scss}` reconstructed from the bundle (`chunk-WV4QVB3H.js`) with ng-zorro (already a dependency): card "Profile" / "Your account information", view rows, "Edit profile" form (first and last name required, optional username, Change photo through `resizeImageToDataUrl`, Remove photo), GET `auth/profile` and PUT `auth/profile` (the picture is sent only when changed). New route `profile` under the layout, new `AuthService.getProfile`, new `[Auth] Profile Updated` action with the bundle's reducer (merges only defined fields) and effect (merges into localStorage `user_data`). The profile dropdown now has "Profile" (→ /profile) instead of "Organization Settings" (→ /workspaces). Notes open item 6 is done. Still open in G6: W9 (avatars in the layout).
- **G6 W9 layout avatars**: `layout.component` has the bundle's `userAvatarSrc` getter (`currentUser()?.profilePicture`); when it is set, the sidebar header shows a small circular `nz-avatar` with the picture in place of the workspace initials (as the bundle does) and the footer shows a default-size `nz-avatar`; otherwise the initials stay.
- **G9 project-detail header** (W34, W35): "Add new" and the toolbar (Table/Kanban, timer, Search, bell, avatar, settings) appear only on the Tasks tab; the two filter buttons are gone; the hardcoded "00:16:52" is replaced by the bundle's 1-second poll of `TimerService` (`headerTimerRunning` / `headerTimerSeconds`, `formatTimerDisplay` hh:mm:ss), shown only while a timer runs and cleared in `ngOnDestroy`.
- **G10 todos** (W36–W38): the todo modal has only Title and Description; create sends `{projectId, title, description}` and update `{title, description}`; the convert modal's "Task Type" lists `combinedTaskTypes()` (color dot, "(Default)") and `openConvertModal` reloads the task types, which also default the convert type to Feature (or the first type) while that modal is open.
- **G11 roles and permission matrix** (W39–W41): the matrix shows the bundle's categories Members (members.view/create/edit/delete only), Tasks, Todos, Reports (reports.view only), Roles and Settings, drops the Manage/Assign/Review columns and orders Create, Edit, Delete, View, Export; `loadProjectRoles` (and `loadProjectRolePermissions`) run only with a project id, `ProjectService.getProjectRoles(projectId)` always sends it, and a `loadingProjectRoles` spinner replaces the Roles panel while loading.
- **G12 calendar** (W42): the waiting list in `task-calendar.component.ts` is `!dueDate || status === 'Scheduled'`, as in the bundle (Scheduled took Backlog's place).
- **G13 project list** (W43, W44): the table has the bundle's columns Project Name (40%, bold name with the description below), Status, Team (30%) and Actions (arrow button "Open project"); the folder icon, the hardcoded "Medium" Priority, Timeline and the do-nothing ellipsis (and its empty `toggleProjectMenu`) are gone; team avatars read `member.user && member.user.userName || ''`. Kept on PrimeNG (`p-table`, `p-tag`, `pTooltip`), which the page already used; page size and footer text (C19) are cosmetic and not changed.
- **G14 tasks area** (W45–W48): `TaskService.getStatusTransitions` offers all three statuses for an unknown or empty status; `TASK_TYPE_OPTIONS` has only Feature and Bug (task-list create modal, project-detail default types and the workstation-mode defaults of the Edit types modal follow); the task detail panel no longer closes on an overlay click (only the X), and its activity filter is "Comments", "History", "All" without counts, defaulting to Comments.
- **G15 shifts** (W49–W51, W54): shift templates: `resetForm` sets `selectedWorkspaceId` to the active workspace, so new templates are created there (not in the JWT's login workspace); the "Workspace Scope" dropdown and its Global/Workspace hints are gone; a load error clears the list and toasts `err.error?.message` (no page-level error message). User shifts: the page "Workspace" filter, the "Workspace *" modal field, `loadWorkspaces()`, `onWorkspaceChange()` and the `WorkspaceService` dependency are gone; the page always uses the active workspace and `ngOnInit` only loads users, as in the bundle.
- **G16 register** (W57–W59): whitespace-only first name, last name or email count as missing; verify-otp gets the trimmed, lower-cased email; `loading` is reset only in `complete`, as in the bundle. One **KNOWN GAP** added (`register.component.ts`: after a failed registration the button stays on "Creating account..."). The error text (C31, cosmetic) is unchanged.
- **G17 global and dashboard** (W60–W62): new `core/strategies/project-route-reuse.strategy.ts` (the bundle's `RouteReuseStrategy`: reuse while the nearest `id` param is unchanged, else compare `routeConfig`), provided in `app.config.ts`, so ProjectDetail is no longer re-created on every tab route; `authGuard` lets a user in only when localStorage has both `auth_token` and `user_data` (no store fallback); the dashboard uses `forkJoin` with a 15 s `timeout` and `catchError(() => of([]))` per source plus `Array.isArray` checks. Not changed (cosmetic or not in the report): `withPreloading(PreloadAllModules)` (C33), and the bundle's PrimeNG `ripple: !isDevMode()` where Recovered has `ripple: true`.
- **ng-zorro icons (checked 2026-12-01, no change needed):** the profile page uses `nz-icon` types `edit`, `close` and `upload`; the Edit types modal uses no ng-zorro icons (only PrimeNG `pi pi-plus` / `pi pi-ellipsis-h`). The app registers icons the same way the bundle does: 7 statically through `provideNzIcons` in `app.config.ts` (step-forward, setting, team, credit-card, database, plus-circle, down — resolved from `main-QQUCZV4L.js` / `chunk-MAFFQRPQ.js`, identical set), and every other icon is loaded at runtime from `/assets/` (angular.json copies `@ant-design/icons-angular/src/inline-svg/`; production ships `assets/outline/edit.svg`, `close.svg`, `upload.svg`). Nothing was missing, so nothing was registered.
- **Notes corrections** (C24 and open item 3): the task-review banner in `task-review.component.ts` now uses production's wording; open item 3 is corrected (production's `/workspaces` page doesn't need tenantId; B11 itself is left, as that page was deliberately kept as in Old).

**Untouched (same as Old):**

- Auth: everything except the login page and payload, the password-reset pages, verify-OTP and the register submit logic (G16)
- `/users`
- `/workspaces`

**Open items (frontend):**

1. ~~**Calls in the production bundle that Recovered doesn't make yet.**~~ **Done (2026-12-01).** The last one,
   DELETE `projects/:id/hard?workspaceId` (gap report W32), was added with G5. Added 2026-12-01: GET `auth/profile`, GET `projects/:id/members?workspaceId`,
   PATCH `projects/:id/members/role` `{userId, projectRoleId}`, GET `projects/:id/permissions?workspaceId`,
   GET `projects/:id/invitations/suggestions`.
2. ~~**Stale calls to remove.**~~ **Done (2026-12-01).** GET `reports/projects/:id/employees` was removed with the Team tab,
   and POST `types/project/:id/batch` with the Edit types modal rewrite (gap report W33, B6).
3. **`user.tenantId`:** the login response has no `tenantId`, so `workspace-list.component.ts` shows
   "User not authenticated" and returns early, and `user-shifts.component.ts` / `shift-templates.component.ts` skip loading
   workspaces. **Corrected 2026-12-01:** the production bundle reads `tenantId` the same way only on the shift pages.
   Its `/workspaces` page (`chunk-KI3EIZH4.js`) does **not** need a tenantId: it stops only when there is no user, then
   calls `getByTenant(user.tenantId ?? 0)`, and Server ignores that value and uses the JWT user, so production loads the
   list. Recovered's `/workspaces` page still stops on a missing tenantId (gap report B11); it was deliberately left as
   in Old and is not changed. The shift pages still need a decision, not a quiet fix. **Update 2026-12-01 (G15):**
   `user-shifts.component.ts` no longer loads workspaces at all (the bundle doesn't), so only
   `shift-templates.component.ts` still reads `tenantId` there; its workspace list is now unused by the form.
4. ~~**Verify-OTP goes to the wrong page.**~~ **Done (2026-12-01).** `verify-otp.component.ts` now matches the bundle
   (`chunk-DXX5SOOD.js`) on success: it stores `auth_token` and `user_data` in localStorage, dispatches the existing
   `loginSuccess` action, shows "Account created! Setting up your profile..." and navigates to `/auth/setup-profile`
   after 1 second (**KNOWN GAP**: `loginSuccess$` navigates to `/` first). Also done 2026-12-01: subtitle "4-digit",
   email lower-cased/trimmed and code trimmed before sending, error message `err.error?.message || err.message ||
   'Invalid verification code. Please try again.'` plus a `loginFailure` dispatch, and the "Back to registration"
   link to `/auth/register`. Still differs, left on purpose: the bundle keeps the pending registration in
   sessionStorage `pending_registration` (JSON, written by register); Recovered uses localStorage `pending_email`.
   Also still differs: the bundle resets `loading` only in `complete`, so after a wrong code its button stays on
   "Verifying..."; Recovered resets it in `error`.
5. ~~**Setup-profile image handling.**~~ **Done (2026-12-01).** New helper `core/utils/image-resize.ts`
   (`resizeImageToDataUrl`), reconstructed from the bundle's `chunk-SRLOGXBP.js`: fits the image within 400×400 px
   keeping the aspect ratio and returns a JPEG data URL at quality 0.78. `setup-profile.component.ts` ignores
   non-image files, clears the error on a new file, uses the helper, and shows "Failed to process image. Try a
   smaller photo." on failure.
6. ~~**Profile page is missing.**~~ **Done (2026-12-01)**, see gap report G6 above. Original note: the bundle has a `profile` route under the main layout (`ProfileComponent`,
   `chunk-WV4QVB3H.js`, built with ng-zorro, not PrimeNG). It shows the profile from GET `auth/profile`, edits first
   name, last name and username, and changes or removes the photo through the same image helper. Recovered has no
   profile page or route at all, so there is no second full-size upload to fix; the page itself needs to be
   reconstructed. Setup-profile is Recovered's only profile-picture upload.

## KNOWN GAP comments

Result of `grep -rn "KNOWN GAP"` across `Ikey-Task-Recovered/`. There are 27. Every one matches Server or the
production bundle on purpose.
The 9 in `auth.service.ts` cover 7 behaviors (email_verified and the missing transaction are each flagged in both Firebase flows).

| File:line | Gap |
|---|---|
| `backend-prisma/src/modules/reports/reports.service.ts:14` | `getProjectAnalysis`: project lookup is not scoped by workspaceId (security regression). |
| `backend-prisma/src/modules/reports/reports.service.ts:299` | Same regression in the date-range analysis lookup. |
| `backend-prisma/src/modules/reports/reports.service.ts:447` | `getTimeAnalysis`: same regression. |
| `backend-prisma/src/modules/tasks/tasks.service.ts:1501` | `getValidStatusTransitions`: an unknown status allows every transition (fails open; Old failed closed). |
| `backend-prisma/src/modules/todos/todos.service.ts:309` | `convertToTask` hardcodes status `'New Task'` and bypasses `sanitizeStatus()`. |
| `backend-prisma/src/modules/users/users.service.ts:147` | `findOne()` is not scoped by workspaceId, so users can be read across workspaces. |
| `backend-prisma/src/modules/workspaces/workspace.service.ts:217` | `dismissWorkspace` leaves ProjectMember rows dangling. |
| `backend-prisma/src/core/seeding/seeding.controller.ts:21` | POST `/api/seed/run` is public: anyone who can reach the API can run the seed without logging in. |
| `backend-prisma/prisma/seeds/project-roles.seed.ts:41` | Manager/Member roles created by the seed get no permissions, and the app does not add them later. |
| `backend-prisma/src/modules/auth/auth.service.ts:885` | Reset token is signed with `JWT_SECRET` and `JwtStrategy` never checks `purpose`, so it works as a Bearer login token for 15 minutes. |
| `backend-prisma/src/modules/auth/auth.service.ts:913` | Reset token is never marked used, so it can be reused until it expires. |
| `backend-prisma/src/modules/auth/auth.service.ts:813` | Password-reset OTP is stored in plain text next to its hash, and either is accepted. |
| `backend-prisma/src/modules/auth/auth.service.ts:802` | No rate limiting, `Math.random` OTPs, and the 3-attempt cap resets with every new request: unlimited guessing over time. |
| `backend-prisma/src/modules/auth/auth.service.ts:791` | Firebase-created users have `password: ""`, so forgot-password silently sends nothing and they can never reset a password. |
| `backend-prisma/src/modules/auth/auth.service.ts:604`, `:1172` | Firebase `email_verified` is never checked (complete-registration, firebase-token). |
| `backend-prisma/src/modules/auth/auth.service.ts:623`, `:1198` | No `$transaction` in the Firebase flows; a failed workspace create leaves a user with no workspace. |
| `frontend-angular/src/app/core/services/auth.service.ts:156` | The browser drops the password-reset token from sessionStorage after 60 seconds, although Server's token lasts 15 minutes. A user who takes longer than a minute on the reset page is sent back to forgot-password. (The timer is in memory, so a page reload cancels it.) |
| `frontend-angular/src/app/features/auth/forgot-password/forgot-password.component.ts:47`, `:72` | `loading` is reset only in `complete`, which RxJS doesn't call after `error`: after a failed send or a wrong code the button stays disabled ("Sending..." / "Verifying...") until reload. |
| `frontend-angular/src/app/features/auth/register/register.component.ts:59` | Same `loading` issue: after a failed registration the button stays disabled on "Creating account..." until reload (Old reset it in `error`). |
| `frontend-angular/src/app/features/auth/reset-password/reset-password.component.ts:61` | Same `loading` issue: after a non-401 failure the button stays disabled on "Saving..." until reload. |
| `frontend-angular/src/app/features/auth/verify-otp/verify-otp.component.ts:75` | After OTP verification, `loginSuccess$` navigates to `/` at once and the component then navigates to `/auth/setup-profile` 1 second later, so the user briefly lands on the app first. |
| `frontend-angular/src/app/features/layout/layout.component.ts:426` | Switching workspace while on a projects page always redirects to /dashboard: the route check wants `projects.view`, which is never in the store after the switch (permissions are `[]`). |
| `frontend-angular/src/app/features/projects/project-detail/project-detail.component.ts:489` | A direct link or reload of `/projects/:id/todos` always lands on the Tasks tab: the todos check runs before GET `projects/:id/permissions` has answered. |
| `frontend-angular/src/app/shared/components/edit-types-modal/edit-types-modal.component.html:43` | The color picker in each Edit types row changes the color on screen only; nothing is saved. Colors are saved only through "Edit task type". |

## Open items

1. ~~**Auth stubs.**~~ **Done (2026-11-30).** Firebase token exchange, complete registration, forgot password,
   verify reset OTP, reset password and GET profile are reconstructed from Server's compiled `auth.service.js` /
   `auth.controller.js`. The 5 DTOs' validators and `@ApiProperty` options were checked against the compiled DTOs
   and match. No `STUB` or `NotImplementedException` is left in `modules/auth`. Not compiled yet (see Next steps).
2. **Status transition fails open.** `tasks.service.ts:1501`. Decide whether to keep matching Server or fail closed like Old.
3. **`users.findOne()` is not scoped.** `users.service.ts:147`. Any user can be read by ID from any workspace.
4. **Reports are not scoped by workspaceId.** `reports.service.ts:14`, `:299`, `:447`. This is a security regression.
5. **`dismissWorkspace` leaves members dangling.** `workspace.service.ts:217`. ProjectMember rows are not cleaned up.
6. **`'New Task'` is hardcoded in todos `convertToTask`.** `todos.service.ts:309`. It is not a valid status in the 3-state model.
7. **Shift template scoping changed.** `shifts.service.ts:35`, `:57`. Global templates can't be created or listed any more, and only Active templates are returned. This narrows what Old returned. It is marked "Behavior change from Old", not `KNOWN GAP`. Confirm it against Server and the screenshots.

## Next steps

1. Run `npm install` in `backend-prisma/` and `frontend-angular/`. It has not been run yet.
2. Run the first build of the backend (`prisma generate` + Nest build) and the frontend (Angular build).
3. Fix the compile errors, one module at a time.
4. ~~Then reconstruct Auth: replace the stubs with logic from Server.~~ Done 2026-11-30.
5. **Frontend builds (2026-12-02):** `npm install` (1027 packages) and `npm run build` (production) in `frontend-angular/` succeed with 0 compile errors and no source changes; only warnings (Sass `@import` deprecation x7, `project-detail.component.scss` 63.33 kB over the 60 kB budget warning, `quill-delta` not ESM).
6. **Production environment file (2026-12-02):** `frontend-angular/angular.json` production configuration now has `fileReplacements` (`src/environments/environment.ts` -> `environment.prod.ts`). Production's own build shipped with the live URL `https://api.task.ikeypos.com/api` (Server `chunk-OKUFO7JR.js`), while Recovered's build had no replacement and shipped `http://localhost:3001/api`; this makes production builds use the live URL and keeps dev (`ng serve`, development configuration) on localhost. One difference stays: production's chunk has `production: false`, ours now has `true`; nothing in `src` reads `environment.production`, so this has no effect.
7. 2026-12-08: schema diff against production is empty (identical); recovery DB ikey_task_recovery created on the mtapp server.
8. 2026-12-08: `prisma/seeds/permissions.seed.ts` and `prisma/seeds/project-roles.seed.ts` were replaced with Server's versions (52 permissions; Manager/Member per project); the backend build passes and their compiled output is identical to Server's dist. No seed has been run.
9. 2026-12-08: dev-only script `backend-prisma/scripts/dev-create-user.ts` added (not part of the recovered app, excluded from the build): creates one verified user with a workspace, and runs only against the database `ikey_task_recovery`.

## Flutter evidence

`ikey-task-flutter/` (latest Flutter client, read-only) was compared against Server on 2026-11-30.

- **Route table:** Recovered matches Server exactly, 140 routes each (method + full `/api` path, compared mechanically).
- **9 Flutter calls are stale** (no route in Server or Recovered):
  - Workspace roles, 7 calls: `GET/POST /roles`, `PATCH/DELETE /roles/:id`, `GET /roles/permissions`, `GET/PUT /roles/:id/permissions`. Server has no roles controller; roles are project-scoped under `/projects/roles…`.
  - Workspace members: `GET /workspaces/:id/members` (Flutter falls back to it; `GET /users?workspaceId=` is the route that answers).
  - Employee report: `GET /reports/projects/:id/employees`.
- **Google callback:** Server redirects to `${FRONTEND_URL}/auth/google/callback?token=&user=` (errors to `/auth/login?error=`). Flutter needs `FRONTEND_URL` to be its `taskflow://` scheme, while the Angular web app needs an http(s) URL. A single `FRONTEND_URL` can't serve both web and mobile. This is a config conflict, not a code difference.
