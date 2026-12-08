> Snapshot from 2026-12-02, copied from `FRONTEND_GAP_REPORT.md` in the parent folder of `Ikey-Task-Recovered`. The original is the live version.

# Frontend Gap Report — production bundle vs Recovered

Date: 2026-12-01. Read-only comparison of `Ikey-Task-Server/frontend/*.js` (minified production bundle) with
`Ikey-Task-Recovered/frontend-angular/src/app`. Only differences are listed. Paths in "Recovered" columns are relative
to `Ikey-Task-Recovered/frontend-angular/src/app/`. Items already recorded in `RECOVERY_NOTES.md` are referenced, not repeated.

**Priority:** **breaks** = feature unusable, error, or users locked out · **wrong** = works but behaves differently from
production · **cosmetic** = text, layout or styling only. **Effort:** S < half a day, M ≈ 1–2 days, L > 2 days.
"(dl)" = in `/users` or `/workspaces`, which were deliberately left as in Old.

**Status 2026-12-01:** 41 rows are implemented and marked "**done 2026-12-01**" in their Priority cell: all 8
"breaks" outside `/users` and `/workspaces` (B1–B8), plus the rows of G1, G2, G3, G4 and G6 that belong to the same
mechanism, and C24. B9, B10 and B11 (deliberately-left pages) are still open. One line per group is in
`RECOVERY_NOTES.md`. Nothing has been compiled yet.

**Status update 2026-12-01 (second pass):** every remaining "wrong" row outside `/users` and `/workspaces` is now
done: W9, W18, W25–W28, W32, W34–W62 except W55/W56 (dl). Open: B9–B11 and W55/W56 (deliberately-left pages) and all
"cosmetic" rows except C1, C2, C3, C8 and C24. Still not compiled.

## Summary

| Priority | Count | Of which in deliberately-left pages |
|---|---|---|
| breaks | 11 | 3 |
| wrong | 62 | 2 |
| cosmetic | 36 | 2 |
| **total** | **109** | 7 |

The single most important finding: **after the layout loads, the global permission list is `[]` for every user, in
production and in Recovered alike** (section 3). Production copes with this; Recovered does not, so in Recovered the
Projects menu, the `/projects` route, the "New Project" button and most project-detail actions are unreachable for
everyone, owners included. Group G1 + G2 fix this and should be done first.

**Cross-cutting decision needed (not counted as a gap):** production builds several screens with **ng-zorro**
(`nz-table`, `nz-modal`, `nz-menu`, `nz-avatar`, `nz-empty`, `nz-spin`…), where Recovered uses PrimeNG: project list
(`chunk-Z2PXNUHM`), both shift pages (`chunk-AMF3UAN3`, `chunk-3O3ECTR5`), user list (`chunk-IGWTTOYG`), profile
(`chunk-WV4QVB3H`), the layout menus (`chunk-HCILUE5N`), and parts of project-detail (roles table, members table,
modals, edit-types modal in `chunk-K7MWICAL`). `ng-zorro-antd` is already in Recovered's `package.json`. Whether to
switch these screens to ng-zorro should be settled against the screenshots in `Ikey-Task-Recovered/reference-images/`
before the cosmetic items below are worked on.

---

## 1. Routes

Bundle route configs: `main-QQUCZV4L` (root), `chunk-VTAWAMDL` (auth), `chunk-HCILUE5N` (layout), `chunk-MQITG62S`
(projects), `chunk-AXF3D32G` (tasks), `chunk-4AB75VSL` (shifts), `chunk-RUWA4ILG` (sprints), `chunk-RRLAIUHX`
(users), `chunk-JPW7MS54` (workspaces). Auth, tasks, shifts, sprints, users and workspaces route tables match.

**Only in the bundle**

| Route | Bundle evidence | Notes |
|---|---|---|
| `/profile` → `ProfileComponent` | `chunk-HCILUE5N` `{path:"profile",loadComponent:()=>import("./chunk-WV4QVB3H.js")…}` | Page and route missing in Recovered (B8, group G6). Linked from the bundle's profile dropdown. |

**Only in Recovered**

| Route | Linked from | Notes |
|---|---|---|
| `/projects/:id/notes` | `project-tools-sidebar.component.html:44` ("Notes" link), content `project-detail.component.html:345` (placeholder) | No notes tab anywhere in the bundle (W33). |
| `/projects/:id/team` | `project-tools-sidebar.component.html:79` ("Team" link), content `project-detail.component.html:934` | Calls the stale `reports/projects/:id/employees` (notes open item 2) (W33). |

**Same path, different guard**

| Route | Bundle | Recovered |
|---|---|---|
| `/projects` | no guard (`chunk-HCILUE5N` `{path:"projects",loadChildren:…}`) | `PermissionGuard` + `data.permission 'projects.view'` (`features/layout/layout.routes.ts:18-20`) → B1 |
| `/users`, `/sprints`, `/workspaces` | `canActivate:[L]` with `users.view` / `sprints.view` / `workspaces.view` | same — match (but see section 3: with `[]` permissions these redirect to `/dashboard` in production too, except right after a fresh login) |

`/users` and `/workspaces` (deliberately left) are linked from Recovered's sidebar "Members" item (W3) and the profile
dropdown "Organization Settings" (W8). The bundle links neither from the menu.

---

## 2 & 4. Gaps by implementation group

Groups are ordered by their highest priority; rows inside a group are sorted breaks → wrong → cosmetic.
Each group touches one area and can be done in one pass. PD = `features/projects/project-detail/project-detail.component`.

### G1 — Permission foundation & layout (do first)

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| B1 | Routes | `/projects` guarded by `projects.view`, which is never in the store after layout init, so `/projects` redirects to `/dashboard` for everyone. Bundle has no guard. | `chunk-HCILUE5N` `{path:"projects",loadChildren:()=>import("./chunk-MQITG62S.js")…}` | `features/layout/layout.routes.ts:18-20` | S | breaks · **done 2026-12-01** |
| B2 | Sidebar | "Projects" item only if `permissions.includes('projects.view')` → hidden for everyone. Bundle shows it whenever a workspace is active. | `chunk-HCILUE5N` `n&&(i.push({label:"Projects",…visible:!0})` | `features/layout/layout.component.ts:101-109` | S | breaks · **done 2026-12-01** |
| B3 | Workspace state | `WorkspaceStateService` has no `activeWorkspaceIsOwner` signal and `setActiveWorkspace(id, isOwner=true)` has no 2nd parameter. Production uses it for the Shifts menu, the create-project button and the shift action buttons (B4, W2, W52, W53). | `chunk-A2PEQTN4` `activeWorkspaceIsOwner=a(!0)…setActiveWorkspace(e,t=!0)` | `core/services/workspace-state.service.ts:8,22` | S | breaks · **done 2026-12-01** |
| B4 | Project list | "New Project"/"Create Project" gated by `*hasPermission 'projects.create'` (never true) → owners can't create projects. Bundle: `ngIf activeWorkspaceIsOwner()`. | `chunk-Z2PXNUHM` `b("ngIf",t.workspaceStateService.activeWorkspaceIsOwner())` | `features/projects/project-list/project-list.component.html:5,48,53,56` | S | breaks · **done 2026-12-01** |
| W1 | PermissionService | Bundle fallback is wider: `s = projects.manage ‖ user.isOwner ‖ role==='Owner'`; `members.view⇐projects.view‖s`, `members.create/edit/delete⇐projects.addMembers‖s`, `projects.view⇐members.view‖s`, `projects.addMembers⇐members.*‖s`. Recovered only has `projects.addMembers⇐projects.manage‖owner`. | `chunk-YJJC63OR` `r==="members.view"&&(e.includes("projects.view")||s)||…` | `core/services/permission.service.ts:25-52,84-106` | S | wrong · **done 2026-12-01** |
| W2 | Sidebar | "Shifts" is `visible: activeWorkspaceIsOwner()` in the bundle; always visible in Recovered. | `chunk-HCILUE5N` `label:"Shifts",…visible:this.workspaceStateService.activeWorkspaceIsOwner()` | `layout.component.ts:124-130` | S | wrong · **done 2026-12-01** |
| W3 | Sidebar | Recovered has a "Members" (`/users`, `users.view`) item; the bundle menu is Dashboard, My Work, and (with a workspace) Projects, Shifts. | `chunk-HCILUE5N` `initializeMenuItems(){…` (no Members push) | `layout.component.ts:111-120` | S | wrong · **done 2026-12-01** |
| W4 | Workspace switcher | Bundle builds workspaces from the login user with `isOwner: ws.isOwner ?? ws.ownerId===user.id` (only when the list is empty), activates `workspaces[0]` if none is active and syncs isOwner. Recovered uses `user.userWorkspaces` (Server always sends `[]`, so the path is dead), sets no isOwner, re-maps every call. | `chunk-HCILUE5N` `else if(i.length>0){let r=i[0];this.workspaceStateService.setActiveWorkspace(r.id,r.isOwner??!0)…` | `layout.component.ts:219-257` | M | wrong · **done 2026-12-01** |
| W5 | Workspace switcher | `loadWorkspacesFromAPI`: bundle maps `isOwner: f.isOwner ?? false`, activates the first workspace when none is active, syncs isOwner. Recovered does none of these. | `chunk-HCILUE5N` `if(!w&&r.length>0){let f=r[0];this.workspaceStateService.setActiveWorkspace(f.id,f.isOwner??!1)` | `layout.component.ts:282-306` | S | wrong · **done 2026-12-01** |
| W6 | Workspace switcher | Clicking the already-active workspace only closes the dropdown in the bundle; switching passes the target's isOwner. Recovered always re-dispatches, no isOwner. | `chunk-HCILUE5N` `if(this.workspaceStateService.activeWorkspaceId()===e){…return}…setActiveWorkspace(e,p?.isOwner??!1)` | `layout.component.ts:401-412` | S | wrong · **done 2026-12-01** |
| W7 | Workspace switcher | Owner filter: bundle `Number(ownerId)===Number(userId)`; Recovered strict `===` (fails if one side is a string). | `chunk-HCILUE5N` `e.filter(f=>Number(f.ownerId)===p)` | `layout.component.ts:145-146` | S | wrong · **done 2026-12-01** |
| C1 | Layout | `getRequiredPermissionForRoute` still maps `/roles`→`roles.view`; no such line in the bundle. | `chunk-HCILUE5N` `e.startsWith("/users")?"users.view":e.startsWith("/workspaces")…` | `layout.component.ts:449` | S | cosmetic · **done 2026-12-01** |
### G2 — Project-detail permission model (`GET projects/:id/permissions`)

Prerequisite: the missing service call from notes open item 1. Bundle: `loadProjectPermissions(id)` →
`getProjectPermissions(id, workspaceId)` → `res.permissions[]` into a component signal `projectPermissions`; all checks
below read from it. Recovered uses the global `*hasPermission` directive with keys that are never in the store.

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| B5 | Project detail | All tab and action gating uses global keys (`projects.addMembers`, `projects.edit`, `projects.delete`, `todos.*`, `reports.view`) that are always false → member, todo, role, settings and analysis actions hidden for everyone. Bundle derives `canMembersCreate/Edit/Delete`, `canCreate/Edit/DeleteTodo`, `canConvertTodosToTask` (tasks.create), `canViewTasks/Todos/Members/Roles/Analysis/Settings`, `canCreate/Edit/DeleteRoles`, `settings.edit`, and `isProjectOwner()` (`createdBy===user.id`) from the project permission list. | `chunk-K7MWICAL` `loadProjectPermissions(e){…this.canMembersCreate.set(p.has("members.create"))…}`, `canViewRoles(){return this.hasProjectPermission("roles.view")}` | PD.ts:121-260; PD.html:12,16,504-669,1068,1096; `project-tools-sidebar.component.html:21,66,78,90`; `core/services/project.service.ts` (no `getProjectPermissions`) | L | breaks · **done 2026-12-01** |
| W10 | Tools sidebar | Bundle shows all 7 tabs and greys them out (class `disabled`, click ignored) via inputs `canViewTasks/Todos/Members/Roles/Analysis/Settings`; Recovered hides some tabs and doesn't gate the rest. | `chunk-K7MWICAL` `n.canViewRoles()&&n.onTabClick("roles")`, `P("disabled",!n.canViewRoles())` | `project-tools-sidebar.component.ts:14-19`; `.html:21,66,78,90` | S | wrong · **done 2026-12-01** |
| W11 | Tools sidebar | Calendar gated by `canViewTasks` (tasks.view) in the bundle; not gated in Recovered. | `chunk-K7MWICAL` `n.canViewTasks()&&n.onTabClick("calendar")` | `project-tools-sidebar.component.html:32` | S | wrong · **done 2026-12-01** |
| W12 | Analysis tab | Gated by `canViewAnalysis()` = project `reports.view` (link disabled, click blocked); Recovered: no check. | `chunk-K7MWICAL` `canViewAnalysis(){return this.hasProjectPermission("reports.view")}` | `project-tools-sidebar.component.html:91` | S | wrong · **done 2026-12-01** |
| W13 | Todos tab | Bundle: tab disabled without `todos.view`; `loadTodos` returns early and redirects to `/projects/:id`; after permissions load it redirects if the user has none of todos.view/create/edit/delete. Recovered: no check. | `chunk-K7MWICAL` `loadTodos(e){if(!this.canViewTodos()){…router.navigate(["/projects",t],{replaceUrl:!0})` | PD.ts:2178; sidebar html:22 | M | wrong · **done 2026-12-01** |
| W14 | Todos tab | On 403 the bundle redirects to `/projects/:id`, sets tab to tasks, then toasts; Recovered only toasts. | `chunk-K7MWICAL` `t?.status===403){…this.activeToolTab.set("tasks")}` | PD.ts:2191-2195 | S | wrong · **done 2026-12-01** |
| W15 | Todos tab | "Create Todo" requires `canCreateTodo()` (project `todos.create`); Recovered uses global `tasks.create`. | `chunk-K7MWICAL` `x(e.canCreateTodo()?0:-1)` | PD.html:22 | S | wrong · **done 2026-12-01** |
| W16 | Todos tab | Edit/Delete always rendered, disabled without permission, tooltips "No permission to edit" / "No permission to delete" / "Cannot delete converted todo". Recovered hides them; tooltips only "Edit todo"/"Delete todo". | `chunk-K7MWICAL` `g("disabled",!e.canEditTodo())("nzTooltipTitle",e.canEditTodo()?"Edit todo":"No permission to edit")` | PD.html:423-434 | S | wrong · **done 2026-12-01** |
| W17 | Todos tab | Checkbox column and "Convert to Task (n)" gated by `canConvertTodosToTask()` (project `tasks.create`); Recovered uses global `tasks.create`. | `chunk-K7MWICAL` `selectedTodoIds().length>0&&e.canConvertTodosToTask()` | PD.html:371,387,441-443 | S | wrong · **done 2026-12-01** |
| W18 | Roles tab | `saveRole`/`deleteProjectRole` check `canEditRoles/canCreateRoles/canDeleteRoles` first ("You do not have permission to edit/create/delete roles"); on 403: "No access: you do not have permission to <edit\|create\|delete> roles in this project."; fallback chain includes `err.message`. | `chunk-K7MWICAL` `saveRole(){…if(!this.canEditRoles())` | PD.ts:899-963 | S | wrong · **done 2026-12-01** |
| W19 | Settings tab | Danger zone shown only when `isProjectOwner()` (project.createdBy === current user); Recovered uses a permission check. | `chunk-K7MWICAL` `x(e.isProjectOwner()?19:-1)` | PD.html:1086-1099 | S | wrong · **done 2026-12-01** |
| C2 | Members/Roles | Bundle disables buttons with tooltips ("No permission to change roles", "No permission to create role"…) where Recovered hides them. | `chunk-K7MWICAL` `nzTooltipTitle` ternaries | PD.html members/roles sections | M | cosmetic · **done 2026-12-01** |
| C3 | Members | Show/Hide Invitations toggle and invitation Cancel disabled by `!canMembersCreate`; Recovered hides them via `projects.addMembers`. | `chunk-K7MWICAL` `g("disabled",!e.canMembersCreate())` | PD.html:504,540 | S | cosmetic · **done 2026-12-01** |
### G3 — Task types: Edit types modal, Settings chips, task modal

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| B6 | Edit types modal | Saving goes through `POST types/project/:id/batch`, which has no Server route (notes open item 2) → every save fails. Bundle saves per type: create `POST types/project/tasks` `{projectId,name,colorCode,icon:"",isEnabled:true,inheritedFromWorkstation:false,displayOrder:types.length}`; edit `PUT types/project/tasks/:id` `{name,colorCode,icon,isEnabled,inheritedFromWorkstation??false,displayOrder}`; remove `DELETE types/project/tasks/:id` (no confirm); each reloads. Errors "Failed to create/update/remove task type. Please try again." | `chunk-K7MWICAL` `createType(){…createProjectTaskType({projectId:…` | `shared/components/edit-types-modal/edit-types-modal.component.ts:323-405,447` | M | breaks · **done 2026-12-01** |
| W20 | Edit types modal | Different UI. Bundle: one nz-modal "Edit types" (width 600, no footer, mask not closable): heading "Project task types", "Add task type" button, hint "Configure the task types available for this project. Existing tasks keep their current types.", rows = 24px color picker + read-only name + "more" menu (Edit task type / Remove from project); sub-modal "Create task type"/"Edit task type" (width 420) with Cancel / "Create task type"\|"Save changes" (disabled on blank name). Recovered: p-dialog with tabs "Entire workspace"/"This project", Tasks/Events/Inherit checkboxes, Save/Cancel. | `chunk-K7MWICAL` templates `Aa`/`Fa`/`Na` | `edit-types-modal.component.html:1-211` | L | wrong · **done 2026-12-01** |
| W21 | Edit types modal | Bundle loads only `GET types/project/:id/tasks`, keeps `isEnabled`, sorts by `displayOrder`; no event types, no default merge. Recovered loads tasks + events and merges defaults. | `chunk-K7MWICAL` `loadTypes(){…this.projectId?this.typesService.getProjectTaskTypes(…)` | `edit-types-modal.component.ts:88-118` | M | wrong · **done 2026-12-01** |
| W22 | Edit types modal | `onClose` emits `saved` whenever projectId is set (parent reloads types); Recovered emits only after a successful batch. | `chunk-K7MWICAL` `onClose(){this.projectId&&this.saved.emit(),this.close.emit()}` | `edit-types-modal.component.ts:319` | S | wrong · **done 2026-12-01** |
| W23 | TypesService | Bundle has no `batchUpdateProjectTypes` (workstation batch kept). | `chunk-WN4PKLBZ` TypesService method list | `core/services/types.service.ts:188-196` | S | wrong · **done 2026-12-01** |
| W24 | Settings tab | "Edit types" is a small primary nz-button with edit icon and the text "Edit types", disabled unless project `settings.edit`; Recovered: icon-only text button gated by `projects.edit`. | `chunk-K7MWICAL` `hasProjectPermission("settings.edit")` | PD.html:1068-1070 | S | wrong · **done 2026-12-01** |
| W25 | Settings tab | Chips show `taskTypes()` (enabled custom types only, no "(Default)") with empty text "No task types defined yet. Click Edit types to add types for this project."; Recovered shows `combinedTaskTypes` with "(Default)", no empty text. | `chunk-K7MWICAL` `O(e.taskTypes())` | PD.html:1073-1084 | S | wrong · **done 2026-12-01** |
| W26 | Task modal | Type select enabled in the bundle; Recovered `[nzDisabled]="true"`, so the type can't be changed. | `chunk-K7MWICAL` const `["nzPlaceHolder","Select type",…]` (no disabled) | PD.html:1289-1294 | S | wrong · **done 2026-12-01** |
| W27 | Task modal | Bundle has an "Edit types" icon button next to the Type label (`openEditTypesModal`); Recovered has none. | `chunk-K7MWICAL` `nzTooltipTitle","Edit types"` | PD.html:1287-1288 | S | wrong · **done 2026-12-01** |
| W28 | Task modal | Bundle reloads task types on every `openCreateModal` and on entering Settings; error path `taskTypes.set([])`. Recovered loads only on init/project change. | `chunk-K7MWICAL` `openCreateModal(){…this.projectId()&&this.loadTaskTypes(…)` | PD.ts:721-750,1822-1864 | S | wrong · **done 2026-12-01** |

### G4 — Members & invitations

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| B7 | Members | Change-role flow missing: per-row "Change role" (disabled `!canMembersEdit`), modal "Change member role" (width 520, "Member: <name>", "Role *" select, Cancel/"Update") → `PATCH projects/:id/members/role {userId,projectRoleId}`; toasts "Member role updated successfully!", "Invalid role selected", "Failed to update member role. Please try again." | `chunk-K7MWICAL` `changeMemberRole(e,t)`; `chunk-WT6LSO2F` `updateMemberRole` | PD.ts / `project.service.ts` (absent) | M | breaks · **done 2026-12-01** |
| W29 | Members | List comes from `GET projects/:id/members?workspaceId` (loaded on tab entry if members.view, `loadingMembers` spinner); Recovered reads `project().members` and reloads the whole project. | `chunk-K7MWICAL` `loadProjectMembers(e){if(!this.canViewMembers())…getProjectMembers(e,t)` | PD.html:568-617; PD.ts:1139-1146,1162-1167 | M | wrong · **done 2026-12-01** |
| W30 | Invite | `openInvitationModal`/`sendInvitation` block first with "No access: you do not have permission to invite members to this project."; suggestions from `GET projects/:id/invitations/suggestions` feed `<datalist id="invite-email-suggestions">` on the email input. Recovered: no guard, datalist or service method. | `chunk-K7MWICAL` `getInvitationEmailSuggestions(e)` | PD.ts:770-790; PD.html:1578-1586; `project.service.ts` | S | wrong · **done 2026-12-01** |
| W31 | Members header | Only "Invite via Email" (disabled `!canMembersCreate`); no "Add member" button. Recovered adds "Add member". | `chunk-K7MWICAL` header: single button `g("disabled",!e.canMembersCreate())` | PD.html:11-20 | S | wrong · **done 2026-12-01** |
| C8 | Members table | Remove button gated by `members.delete`; role cell shows only the tag (Recovered adds the role description); table `nzScroll {x:'900px'}`. | `chunk-K7MWICAL` `ns=()=>({x:"900px"})` | PD.html:586-608 | S | cosmetic · **done 2026-12-01** |
### G6 — Profile page

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| B8 | Profile | Page, route `profile` and the `[Auth] Profile Updated` action/reducer/effect are missing. Bundle page (ng-zorro): card "Profile", subtitle "Your account information", "Edit profile" button; view rows Name / Username / Email / Email verified (Yes/No tag) / Status / Member since; edit form First name* / Last name* / Username ("Optional; first + last used if empty"), "Change photo" (uses the image helper) / "Remove photo", Cancel/Save. `GET auth/profile` → `res.user`; save `PUT auth/profile {firstName,lastName,userName||undefined[,profilePicture]}` → dispatch `profileUpdated({user})`; errors "Failed to load profile", "Failed to update profile.", "First name and last name are required." Reducer merges only defined fields; effect merges into localStorage `user_data`. Already notes open item 6. | `chunk-WV4QVB3H`; `chunk-IORF2EEY` `Ed=H("[Auth] Profile Updated",le())`; `chunk-IJMM5L7U` `profileUpdated$` | absent; `core/state/auth/auth.actions.ts`, `auth.reducer.ts`, `auth.effects.ts` | M | breaks · **done 2026-12-01** |
| W8 | Profile menu | Dropdown item is "Profile" (`routerLink="/profile"`, icon user) in the bundle; Recovered has "Organization Settings" (`/workspaces`). | `chunk-HCILUE5N` `["nz-menu-item","","routerLink","/profile",…]…d(16,"Profile")` | `features/layout/layout.component.html:169-173` | S | wrong · **done 2026-12-01** |
| W9 | Layout avatars | Bundle shows `nz-avatar [nzSrc]=user.profilePicture` in the sidebar header and footer (initials fallback, `get userAvatarSrc()`); Recovered shows initials only. | `chunk-HCILUE5N` `get userAvatarSrc(){return this.currentUser()?.profilePicture??void 0}` | `layout.component.html:7-9,115`; `layout.component.ts:27-38` | S | wrong · **done 2026-12-01** |

### G7 — Users page (dl)

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| B9 | Users (dl) | "Invite to Workspace" button/modal and "Pending Workspace Invitations" (30 s polling) call `workspaces/:id/invitations`, which Server rejects ("use project invitations"). Bundle has none and shows "Add members by inviting them to projects. Go to a project → Members → Invite." | `chunk-IGWTTOYG` `s(14,"Add members by inviting them to projects...")` | `features/users/user-list/user-list.component.html:12,28-60,198-222`; `.ts:98-113,340-420` | M | breaks |
| B10 | Users (dl) | "Edit Role" → "Change Workspace Role" modal → `PATCH users/:id/workspaces/:wid` (hard stub on Server). Bundle actions column is empty. | `chunk-IGWTTOYG` `p(18,"td",47)` (empty td) | `user-list.component.html:103-109,224-266`; `core/services/user.service.ts:72` | S | breaks |
| W55 | Users (dl) | `getAllUsers` sends `?workspaceId=activeWorkspaceId` and reloads via an effect on workspace change; Recovered sends no param, no effect. | `chunk-K7BEN6CO` `r=r.set("workspaceId",t.toString())` | `user.service.ts:48`; `user-list.component.ts:143` | S | wrong |
| W56 | Users (dl) | Bundle create form has no Role field: `{userName,email,password}`. Recovered requires a Role (GET `users/roles/available`, "Please select a role", "No roles available. Please create roles first.") and sends `roleId`. | `chunk-IGWTTOYG` `let e={userName:this.userName,email:this.email,password:this.password}` | `user-list.component.html:146-157`; `.ts:100,201,227-237,263` | S | wrong |
| C29 | Users (dl) | Column header "Role" (Recovered "Role in workspace"); role fallback "Project member" (Recovered "Member"). | `chunk-IGWTTOYG` `s(10,"Role")`, `:"Project member"` | `user-list.component.html:74`; `.ts:448` | S | cosmetic |
| C30 | Users (dl) | ng-zorro table with pagination "Showing N entries", nz-spin, nz-empty "No members found", crown icon; Recovered plain table, no pagination. | `chunk-IGWTTOYG` `nzNotFoundContent","No members found"` | `user-list.component.html:62-121` | M | cosmetic |

### G8 — Workspaces page (dl)

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| B11 | Workspaces (dl) | Recovered stops when `user.tenantId` is missing → "User not authenticated". Bundle stops only when there is no user, then calls `getByTenant(tenantId ?? 0)`; Server ignores that value and uses the JWT user, so production loads the list. **This corrects notes open item 3**, which says the bundle reads tenantId the same way (true for shift-templates, not for `/workspaces`). | `chunk-KI3EIZH4` `if(!e){…}let s=e.tenantId??0;this.workspaceService.getByTenant(s)` | `features/workspaces/workspace-list/workspace-list.component.ts:86-95` | S | breaks |

### G5 — Settings tab: delete project

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| W32 | Settings tab | Bundle: `nzModal.confirm` "Delete project?", content `This will permanently delete "<name>" and all related data. This action cannot be undone.`, Delete (danger)/Cancel → `DELETE projects/:id/hard?workspaceId`; toasts "Project deleted", "Failed to delete project", "Project ID is missing", "Workspace ID is missing". Recovered: `window.confirm` → soft `DELETE projects/:id` (exists on Server, needs `projects.delete`). | `chunk-K7MWICAL` `confirmDeleteProject(){…this.projectService.hardDelete(e,t)` | PD.ts:1881-1901 | S | wrong · **done 2026-12-01** |
| C12 | Settings tab | Description text "...please be certain" has no final period in the bundle. | `chunk-K7MWICAL` | PD.html:1093 | S | cosmetic |

### G9 — Project-detail shell (tabs, header, tasks tab, task modal layout)

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| W33 | Tabs/routes | Bundle has exactly 7 tabs (Tasks, Todos, Calendar, Members, Roles, Analysis, Settings). Recovered adds "Notes" (placeholder) and "Team" (stale employees call), with routes `:id/notes`, `:id/team`. | `chunk-K7MWICAL` `["tasks","todos","calendar","members","roles","settings","analysis"].includes(o)`; `chunk-MQITG62S` | `project-tools-sidebar.component.html:43-52,77-87`; `projects/projects.routes.ts:18,42`; PD.html:345,934 | S | wrong · **done 2026-12-01** |
| W34 | Header | Toolbar (Table/Kanban, timer, Search, notifications, avatar, settings) only on the Tasks tab; timer shown only while `timerService` has a running timer, filled by `formatTimerDisplay(headerTimerSeconds)` every 1 s. Recovered shows it on every tab with hardcoded "00:16:52" and 2 extra filter buttons. | `chunk-K7MWICAL` `x(n.activeToolTab()==="tasks"?6:-1)`; `formatTimerDisplay(e.headerTimerSeconds())` | PD.html:36-104 | S | wrong · **done 2026-12-01** |
| W35 | Header | "Add new" only on the Tasks tab; Recovered also on calendar/roles/settings/analysis. | `chunk-K7MWICAL` `activeToolTab()==="members"?3:"todos"?4:"tasks"?5:-1` | PD.html:28-35 | S | wrong · **done 2026-12-01** |
| C4 | Loading | No "Loading project..." branch: `project() ? content : "Project not found"`. Recovered adds a spinner. | `chunk-K7MWICAL` `x(n.project()?7:8)` | PD.html:106-113 | S | cosmetic |
| C5 | Tasks tab | Columns: Task Name, Status, Due date, Priority, Assignee, Est. Time + action column. Recovered adds ID, Type, Spent, an "Active tasks" header with count and a "Create task" row. | `chunk-K7MWICAL` 6 headers + 50px th | PD.html:122-127,133-145,210-214 | S | cosmetic |
| C6 | Task modal | Labels "Task name *", "Task description", right-panel labels with red `*`; description `nzAutosize {minRows:2,maxRows:6}`. Recovered: no labels/asterisks, rows=6. | `chunk-K7MWICAL` `s(13,"Task name "),…s(15,"*")`; `rs=()=>({minRows:2,maxRows:6})` | PD.html:1159-1175,1288-1393 | S | cosmetic |
| C7 | Task modal | `nzCentered`, class `create-task-modal`, body `calc(88vh - 110px)`; Recovered top 20px, 90vh. | `chunk-K7MWICAL` const 14 | PD.html:1119-1126 | S | cosmetic |

### G10 — Todos tab content

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| W36 | Todo modal | Only Title ("Todo title") and Description; Recovered adds Priority and "Assign To". | `chunk-K7MWICAL` `Rd` (Title + Description only) | PD.html:1758-1790 | S | wrong · **done 2026-12-01** |
| W37 | Todo save | Create `{projectId,title,description}`, update `{title,description}`; Recovered sends the whole `newTodo` incl. priority/assignedTo (Server accepts and saves them). | `chunk-K7MWICAL` `let t={title:this.newTodo.title,description:this.newTodo.description}` | PD.ts:2349-2420 | S | wrong · **done 2026-12-01** |
| W38 | Convert modal | "Task Type" lists `combinedTaskTypes()` (color dot, "(Default)") and `openConvertModal` calls `loadTaskTypes`; Recovered hardcodes Feature/Bug/Improvement/Refactor. | `chunk-K7MWICAL` `O(e.combinedTaskTypes())`, `t&&this.loadTaskTypes(t)` | PD.html:1866-1869; PD.ts:2515 | S | wrong · **done 2026-12-01** |
| C16 | Todos | Loading = `p-progressSpinner` with no text; Recovered "Loading todos...". | `chunk-K7MWICAL` `Vs` | PD.html:358-361 | S | cosmetic |

### G11 — Roles tab & permission matrix

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| W39 | Permission matrix | Category filter: bundle [Members (members.view/create/edit/delete only), Tasks, Todos, Reports (reports.view only), Roles, Settings]; Recovered [Projects, Tasks, Todos, Sprints, Time Tracking, Reports]. | `chunk-K7MWICAL` `t=["Members","Tasks","Todos","Reports","Roles","Settings"]` | PD.ts:978-996 | S | wrong · **done 2026-12-01** |
| W40 | Permission matrix | Bundle drops action columns Manage/Assign/Review and orders Create, Edit, Delete, View, Export; Recovered keeps all, 8-item order. | `chunk-K7MWICAL` `o=new Set(["Manage","Assign","Review"])`, `p=["Create","Edit","Delete","View","Export"]` | PD.ts:1012-1043 | S | wrong · **done 2026-12-01** |
| W41 | Roles | `loadProjectRoles` requires a projectId, sets `loadingProjectRoles` + spinner; `getProjectRoles(projectId)` always sends it. Recovered allows undefined. | `chunk-K7MWICAL` `loadProjectRoles(){let e=this.projectId();e&&(…)`; `chunk-WT6LSO2F` `let r={projectId:t.toString()}` | PD.ts:858-870; `project.service.ts:121-124` | S | wrong · **done 2026-12-01** |
| C9 | Roles | nz-table, page size 10, options [10,25,50], "Showing N entries", widths 22/40/12/18%; empty "No project roles created yet. Create project roles to assign to team members."; icon "safety". Recovered div table + svg empty state. | `chunk-K7MWICAL` consts 166-177 | PD.html:622-688 | M | cosmetic |
| C10 | Role modal | Inputs and Save disabled by permission; Save tooltip "Update role"/"Create role"/"No permission to ..."; order input placeholder "Order in dropdown (optional)". | `chunk-K7MWICAL` `Sd`/`qd` | PD.html:1620-1669 | S | cosmetic |
| C11 | Permission matrix | Modal width 900, mask not closable; Recovered 1200. | `chunk-K7MWICAL` `("nzWidth",900)("nzMaskClosable",!1)` | PD.html:1672-1676 | S | cosmetic |

### G12 — Analysis tab & calendar

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| W42 | Calendar | Waiting list: `!t.dueDate \|\| t.status==="Scheduled"`; Recovered `!task.dueDate` only. | `chunk-K7MWICAL` `getUnscheduledTasks(){return this.tasks().filter(t=>!t.dueDate||t.status==="Scheduled")}` | `features/tasks/task-calendar/task-calendar.component.ts:186-192` | S | wrong · **done 2026-12-01** |
| C13 | Analysis | One `p-progressSpinner` for the whole panel while `loadingAnalysis()\|\|loadingTaskAnalysis()` (filter hidden); Recovered two loaders with texts. | `chunk-K7MWICAL` `x(e.loadingAnalysis()||e.loadingTaskAnalysis()?1:2)` | PD.html:696-700,854-857 | S | cosmetic |
| C14 | Calendar | Wrapped in a section with h3 "Calendar"; Recovered no wrapper. | `chunk-K7MWICAL` `s(4,"Calendar")` | PD.html:340-344 | S | cosmetic |
| C15 | Calendar | Recovered has a loading overlay; the bundle renders none. | `chunk-K7MWICAL` (no `loading()` in template) | `task-calendar.component.html` | S | cosmetic |

The Analysis tab's API calls, the reports service and the todo service match the bundle (apart from the stale
`/employees` call in notes open item 2).

### G13 — Project list page

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| W43 | Table | Columns: Project Name (40%, description in `<small>`), Status (nz-tag green/blue/default/orange), Team (30%), Actions (arrow "Open project" → navigates). Recovered: folder icon + name, p-tag status, hardcoded "Medium" Priority, Timeline, Team, an ellipsis button that does nothing. | `chunk-Z2PXNUHM` `c(6,"Project Name")…c(10,"Team")…c(12,"Actions")`, `"Open project"` | `project-list.component.html:63-136` | M | wrong · **done 2026-12-01** |
| W44 | Table | Team avatar: bundle `e.user&&e.user.userName\|\|""`; Recovered `member.user.userName` → template error if `user` missing. | `chunk-Z2PXNUHM` | `project-list.component.html:111-115` | S | wrong · **done 2026-12-01** |
| C17 | Header | h1 "Projects" + button only; Recovered no title, adds filter, "Search projects...", bell, avatar. | `chunk-Z2PXNUHM` `c(4,"Projects")` | `project-list.component.html:2-28` | S | cosmetic |
| C18 | States | `nz-spin` only while loading with 0 projects, else table `nzLoading`; empty `nz-empty` "No projects found. Create your first project or select another workspace." Recovered "Loading projects..." and a custom card. | `chunk-Z2PXNUHM` `u(t.loading()&&t.projects().length===0?7:8)` | `project-list.component.html:32-58` | S | cosmetic |
| C19 | Pagination | Page size 10, options [10,25,50], " Showing N entries "; Recovered 15 rows, "{first}-{last} of {totalRecords}". | `chunk-Z2PXNUHM` `("nzPageSize",10)` | `project-list.component.html:63-65` | S | cosmetic |
| C20 | Header | "Active Projects" heading with count exists only in Recovered. | `chunk-Z2PXNUHM` (absent) | `project-list.component.html:57-62` | S | cosmetic |
| C21 | Create modal | Custom backdrop/dialog with native date inputs and `select`; Recovered p-dialog/p-calendar/p-dropdown. Texts and payload match. | `chunk-Z2PXNUHM` `["id","startDate","type","date",…]` | `project-list.component.html:142-190` | S | cosmetic |

### G14 — Tasks area

Task list / My Work, task detail page, status, time history, review logic, the attachment/timer/task services and the
task routes match the bundle. Differences:

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| W45 | TaskService | `getStatusTransitions()` for an unknown/empty status falls back to all 3 statuses; Recovered returns `[]` (empty Change Status list). | `chunk-5Y5HSTI7` `i=[s.SCHEDULED,s.IN_PROGRESS,s.DONE];return e[t]??i` | `core/services/task.service.ts:250` | S | wrong · **done 2026-12-01** |
| W46 | Constants | `TASK_TYPE_OPTIONS` has only Feature and Bug (Server's default project types are also only these two); Recovered has 11. Shows 11 options in the task-list create modal. Also used by PD.ts:1824,1948 and `edit-types-modal.component.ts:129` — change together with G3. | `chunk-WN4PKLBZ` `_h=[{value:"Feature",…},{value:"Bug",…}]` | `core/constants/task.constants.ts:66-81` | S | wrong · **done 2026-12-01** |
| W47 | Detail panel | Clicking the overlay closes the panel in Recovered; in the bundle only the X closes it. | `chunk-WN4PKLBZ` overlay `div` const 2 with no listener | `features/tasks/task-detail-panel/task-detail-panel.component.html:2` | S | wrong · **done 2026-12-01** |
| W48 | Detail panel | Activity filter: bundle "Comments", "History", "All", no counts, default `'comments'`; Recovered "All", "Comments (n)", "History (n)", default `'all'`. | `chunk-WN4PKLBZ` `this.activityView=q("comments")` | `task-detail-panel.component.html:481-498`; `.ts:108` | S | wrong · **done 2026-12-01** |
| C22 | Detail panel | Recovered shows the task code above the title; bundle only `h1.task-title`. | `chunk-WN4PKLBZ` `d(23,"div",27)(24,"div",28)(25,"h1",29)` | `task-detail-panel.component.html:46-48` | S | cosmetic |
| C23 | Detail panel | Action bar: Attach file, Start timer / running timer, Log time only; Recovered adds "Add tag" and "?". | `chunk-WN4PKLBZ` elements 116–122 | `task-detail-panel.component.html:328-331` | S | cosmetic |
| C24 | Task review | Banner: bundle strong "Task is not ready for review", text 'Change the task status to "In Progress" or "Done" in the Status Management tab to assign a reviewer and submit reviews.' Recovered has the wording chosen in the 2026-11-30 fix ("Reviewer assignment isn't available yet" / "Move this task to In Progress or Done to assign a reviewer."). The condition matches. | `chunk-QWS5DOZE` `s(7,"Task is not ready for review")` | `features/tasks/task-review/task-review.component.ts:23-24` | S | cosmetic · **done 2026-12-01** |
### G15 — Shifts

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| W49 | Shift templates | `resetForm` sets `selectedWorkspaceId = activeWorkspaceId`; Recovered sets `null` ("Global"), so create sends no workspaceId. Server's `@WorkspaceId()` then falls back to the JWT workspace, so the template is saved to the **login** workspace, not the active one (no 400). | `chunk-AMF3UAN3` `let e=this.workspaceStateService.activeWorkspaceId();this.selectedWorkspaceId=e||null` | `features/shifts/shift-templates/shift-templates.component.ts:225` | S | wrong · **done 2026-12-01** |
| W50 | Shift templates | "Workspace Scope" dropdown and Global/Workspace hints exist only in Recovered. | `chunk-AMF3UAN3` (absent) | `shift-templates.component.html:183-203` | S | wrong · **done 2026-12-01** |
| W51 | Shift templates | Load error: bundle clears templates and toasts `err.error?.message`, no page error; Recovered sets a page error and toasts fixed text. | `chunk-AMF3UAN3` `error:n=>{this.templates.set([])…detail:t}` | `shift-templates.component.ts:170-178`; `.html:27` | S | wrong · **done 2026-12-01** |
| W52 | Shift templates | "Create Template" only when `activeWorkspaceIsOwner()` (needs B3); Recovered always. | `chunk-AMF3UAN3` `S(t.workspaceStateService.activeWorkspaceIsOwner()?11:-1)` | `shift-templates.component.html:18` | S | wrong · **done 2026-12-01** |
| W53 | User shifts | "Assign Shift" only for the workspace owner (needs B3); Recovered always. | `chunk-3O3ECTR5` `_(t.workspaceStateService.activeWorkspaceIsOwner()?11:-1)` | `features/shifts/user-shifts/user-shifts.component.html:18` | S | wrong · **done 2026-12-01** |
| W54 | User shifts | Recovered adds a page "Workspace" filter, a "Workspace *" modal field and `loadWorkspaces()`; bundle always uses the active workspace. | `chunk-3O3ECTR5` (absent) | `user-shifts.component.html:31-43,157-171`; `.ts:96,102-154` | S | wrong · **done 2026-12-01** |
| C25 | Shift templates | Form: Code + Name side by side, one-line Description, Working Days multi-select ("Select working days", max 4 tags, "Select at least one day"), placeholders "Select timezone"/"Select status"; Recovered toggle day buttons, textarea, different hints. | `chunk-AMF3UAN3` `nzPlaceHolder","Select working days","nzMode","multiple"` | `shift-templates.component.html:141-305` | M | cosmetic |
| C26 | Both shift pages | ng-zorro tables/modals/tags, icon-only buttons with tooltips Edit/Delete/Remove, footer "Showing N entries"; Recovered PrimeNG, labelled buttons, "Showing {first} to {last} of {totalRecords} entries". | `chunk-AMF3UAN3`/`chunk-3O3ECTR5` `k(" Showing ",e," entries ")` | both `.html` files | L | cosmetic |
| C27 | User shifts | Empty "No shift assignments found. Assign a shift to get started!" (Recovered split + "Please select a workspace first."); labels "Start Time"/"End Time" (Recovered "Override Start/End Time" + hint). | `chunk-3O3ECTR5` `nzNotFoundContent","No shift assignments found...` | `user-shifts.component.html:131-135,235-255` | S | cosmetic |
| C28 | Shift templates | Recovered loads templates twice (ngOnInit + effect); bundle ngOnInit only `loadWorkspaces()`. | `chunk-AMF3UAN3` `ngOnInit(){this.loadWorkspaces()}` | `shift-templates.component.ts:123` | S | cosmetic |

### G16 — Auth pages (remaining)

Accept-invitation, Google select-workspace, Google callback, setup-preferences and sprints match the bundle.

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| W57 | Register | Navigates to verify-otp with the trimmed, lower-cased email; Recovered raw `this.email`. | `chunk-WNY5HJRB` `queryParams:{email:this.email.trim().toLowerCase()}` | `features/auth/register/register.component.ts:62-65` | S | wrong · **done 2026-12-01** |
| W58 | Register | Validation rejects whitespace-only names/email (`?.trim()`); Recovered doesn't. | `chunk-WNY5HJRB` `!this.firstName?.trim()||…` | `register.component.ts:42` | S | wrong · **done 2026-12-01** |
| W59 | Register | `loading` reset only in `complete` (button stuck on "Creating account..." after an error — a KNOWN GAP candidate, same pattern as forgot/reset password); Recovered resets in error. | `chunk-WNY5HJRB` `complete:()=>this.loading.set(!1)` | `register.component.ts:70` | S | wrong · **done 2026-12-01** |
| C31 | Register | Error text `err.error?.message \|\| err.message \|\| "Failed to send verification code. Please try again."`; Recovered "Registration failed. Please try again." | `chunk-WNY5HJRB` | `register.component.ts:69` | S | cosmetic |
| C32 | Accept project invitation | Success button "Open taskey app"; Recovered "Open Bordio app". | `chunk-JOZQDLPK` `["label","Open taskey app"` | `accept-project-invitation.component.html:30` | S | cosmetic |

The `pending_registration` (sessionStorage) vs `pending_email` (localStorage) difference is already in the notes (item 4) and left on purpose.

### G17 — Global, dashboard, layout styling

| ID | Area | What differs | Bundle evidence | Recovered | Effort | Priority |
|---|---|---|---|---|---|---|
| W60 | Router | Bundle provides a custom `RouteReuseStrategy` that reuses the route while the `:id` param is unchanged; Recovered re-creates ProjectDetail on every tab route. | `main-QQUCZV4L` `shouldReuseRoute(e,o){let a=this.getProjectId(e)…}`, `{provide:Zo,useClass:H}` | `app.config.ts:163-166` | S | wrong · **done 2026-12-01** |
| W61 | Auth guard | Bundle allows entry only with both localStorage `auth_token` and `user_data`; Recovered also when the store says authenticated. | `main-QQUCZV4L` `return o&&a?(r.dispatch(ur()),!0):e.createUrlTree(["/auth/login"])` | `core/guards/auth.guard.ts:24-35` | S | wrong · **done 2026-12-01** |
| W62 | Dashboard | `forkJoin` with `timeout(15000)` + `catchError(()=>of([]))` + `Array.isArray` per source; Recovered `Promise.all(toPromise())`, so one failure leaves all stats at 0. | `chunk-6ZDBRQMF` `P([this.projectService.getAll().pipe(_(i),k(()=>C([]))),…` | `features/layout/dashboard/dashboard.component.ts:45-66` | S | wrong · **done 2026-12-01** |
| C33 | Router | `withPreloading(PreloadAllModules)`; Recovered plain `provideRouter`. | `main-QQUCZV4L` `qo(Fa,or(Qo))` | `app.config.ts:165` | S | cosmetic |
| C34 | Interceptor | Bundle interceptor converts `typeId` / `products[].typeId` to numbers on `/clients` requests; no `/clients` backend exists (dead code). | `main-QQUCZV4L` `var Na=(r,e)=>{…r.url.includes("/clients")` | `app.config.ts:166` | S | cosmetic |
| C35 | Dashboard | Status badge key `Scheduled` (Recovered `Backlog`); renders the same via fallback. | `chunk-6ZDBRQMF` `{Scheduled:"badge-secondary",…}` | `dashboard.component.ts:71` | S | cosmetic |
| C36 | Sidebar | Nav icons always `nzTheme="outline"`; Recovered `'fill'` except `schedule`. | `chunk-HCILUE5N` `["nz-icon","","nzTheme","outline",3,"nzType"]` | `layout.component.html:78,90,97` | S | cosmetic |

---

## 3. Permission mechanism

**Shared design (bundle and Recovered are the same here).** NgRx auth state holds `permissions`. On login and on
load-from-storage the reducer takes `user.workspaces[active].role.permissions`, falling back to
`user.roleDetails.permissions` (`chunk-IJMM5L7U` `ut()`, `e?.roleDetails?.permissions`; Recovered
`core/state/auth/auth.reducer.ts:11-54`). Server's login response (`backend/dist/src/modules/auth/auth.service.js`
`generateLoginResponse`) sends one workspace **without a `role`**, `roleDetails = {name:'Owner', permissions: all}`
for the owner and `null` for everyone else. Then the layout dispatches `[Auth] Update Active Workspace Permissions`,
which sets `permissions = workspace.role?.permissions || []` (Recovered `auth.reducer.ts:113-126`, dispatched from
`layout.component.ts:250,253,297,409`). **Result: `[]` for every user once the layout has run.** This follows from
the code; it was not observed at runtime.

**How production copes (three mechanisms):**
1. **A wider `PermissionService` fallback** (`chunk-YJJC63OR`): `projects.manage` / `user.isOwner` / `role==='Owner'`
   pass the members/projects keys, with members.* ↔ projects.* equivalences (W1).
2. **Owner-only UI from `WorkspaceStateService.activeWorkspaceIsOwner`** (`chunk-A2PEQTN4`), set by the layout from
   `ws.isOwner ?? ws.ownerId===user.id`: Shifts menu, create-project button, shift action buttons (B3, B4, W2, W52, W53).
3. **Per-project permissions** from `GET projects/:id/permissions?workspaceId` → `res.permissions`, held in
   ProjectDetail signals (`chunk-K7MWICAL`), plus `isProjectOwner()` for the danger zone (B5, G2).

Global `*hasPermission` (directive `chunk-SRKYUOK3`, identical to Recovered's) is used in the bundle only for
`tasks.create` (task list, project kanban), `users.create` (user list) and `tasks.edit` (task detail panel). Route
guards exist only for users.view, sprints.view and workspaces.view — so in production those three pages also redirect
to `/dashboard` except right after a fresh login, before the layout dispatch.

**Recovered** has none of the three mechanisms, and adds global checks that can never pass (`projects.view` guard and
menu item, `projects.create`, `projects.edit/delete/addMembers`, `todos.*`, `reports.view`). That is what locks users
out of Projects (B1, B2, B4, B5).

**Recovered code that relies on the removed workspace role system:**

| Recovered | Same in bundle? | Verdict |
|---|---|---|
| `core/state/auth/auth.reducer.ts:11-54,113-126` (`workspace.role.permissions`, `roleDetails`), `auth.state.ts:21` | yes (`chunk-IJMM5L7U`) | production behavior — keep |
| `core/services/permission.service.ts:44,100` (`user.isOwner`, `role==='Owner'`) | yes, but wider (`chunk-YJJC63OR`) | keep, widen (W1) |
| `features/layout/layout.component.html:119` (`roleDetails.name \|\| role \|\| 'No Role'`) | yes | production behavior |
| `features/layout/layout.component.ts:222-248` (`userWorkspaces`) | **no** | replace with the bundle's isOwner/first-workspace logic (W4) |
| `core/services/auth.service.ts:30-62` (User type `roleId`, `isOwner`, `roleDetails`, `userWorkspaces`) | type only | Server still sends these with fixed values |
| `features/users/user-list/user-list.component.ts:117` `getAvailableRoles()` | method exists in bundle service, never called by bundle user-list | (dl) W56 |
| `user-list.component.ts:485` `updateUserWorkspaceRole`, `user.service.ts:72`, role dropdown `user-list.html:147`, `roleId` `:71-264`, "Invite to Workspace" `:12` | **no** | (dl) B9, B10, W56 |
| `user-list.component.html:88,104`, `.ts:442,454` (`user.isOwner` badge, "Workspace owner"/"Project member") | yes | production behavior |
| `features/tasks/task-review/task-review.component.ts:74,793-797` (`u.role?.name`, 'Admin'/Team Lead/Manager/Developer) | yes (`chunk-QWS5DOZE`) | production behavior |
| `features/workspaces/workspace-list/workspace-list.component.html:231-485` (`userWorkspaces`, `member.role?.name`, `invitation.role`) | yes (`chunk-KI3EIZH4`) | production behavior (dl) |
| `core/services/workspace.service.ts:86-89` (`createInvitation` with `roleId`) | yes (`chunk-QCQXISMU`) | production behavior (dl) |

No RoleService and no call to a bare `/roles` endpoint remain in Recovered; all `projects/roles…` calls match the bundle.

---

## 5. What can't be determined from the minified bundle

- **Runtime confirmation of the `[]` permission state** in production. It follows from the code of both bundle and
  Server; nobody ran it, and no screenshot was checked for it.
- **Styles:** SCSS was not diffed rule by rule against the bundle's inline style arrays (layout, project-detail
  sections, chips, type menu, shift and user pages). Class names were compared only where they carry behavior.
- **Screenshots:** the cosmetic rows and the ng-zorro-vs-PrimeNG question were judged from the bundle only; the
  reference images were not checked.
- **Add Member modal:** the bundle still contains it, but no reachable trigger was found on the Members tab.
- **Task-type option rendering** (color swatch, "(Default)" markup) in the task modal was only partly inspected.
- **Recovered edit-types modal tab at runtime:** `activeTabIndex` stays 0 while `activeTab` is 'project'; the
  visible tab depends on PrimeNG behavior.
- ~~**Response shape of `GET projects/:id/permissions`**~~ Checked 2026-12-01: Server's controller returns
  `{ permissions }` (request's effective permissions, else `user.roleDetails.permissions`, else `[]`), matching the bundle.
- **What `GET users/roles/available` returns** on Server, so whether Recovered's required Role field blocks user
  creation (W56) is unknown.
- ~~**ng-zorro icon registrations** in `main` (minified identifiers not resolved).~~ Resolved 2026-12-01: `main`
  calls `provideNzIcons` with step-forward, setting, team, credit-card, database, plus-circle and down (all outline),
  the same 7 as Recovered's `app.config.ts`; other icons load from `assets/` in both.
- **Attachment meta separator** in the task detail panel: printed as `?` in both bundle and Recovered; whether it is a
  literal `?` or a non-ASCII bullet was not confirmed byte by byte.
- **Whether production data contains tasks with unknown statuses** (where W45 shows up).
- **Minified names:** method and variable names in the bundle are recovered from usage; where a name is quoted above
  (e.g. `loadProjectPermissions`, `activeWorkspaceIsOwner`) it is the real property name, which minification keeps.

## Corrections to RECOVERY_NOTES.md found during this review (all three applied 2026-12-01)

1. **Open item 3 (`user.tenantId`)**: the bundle's `/workspaces` page does **not** stop on a missing tenantId
   (B11). The statement holds for shift-templates only.
2. **Task-review banner text**: the notes describe the Recovered wording as the fix; production's text is different (C24).
3. **Open item 2 (stale calls)** now also covers W33 (the Team tab is the only caller of the employees endpoint).
