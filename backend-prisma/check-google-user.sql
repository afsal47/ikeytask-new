-- Check Google user's workspace and permissions
SELECT 
    u.id AS user_id,
    u.email,
    u."userName",
    u."tenantId",
    u."workspaceId",
    u."roleId",
    r.name AS role_name,
    t."tenantName",
    w."workspaceName",
    w."ownerId"
FROM users u
LEFT JOIN roles r ON u."roleId" = r.id
LEFT JOIN tenants t ON u."tenantId" = t.id
LEFT JOIN workspaces w ON u."workspaceId" = w.id
WHERE u."googleId" IS NOT NULL
ORDER BY u.id DESC
LIMIT 5;

-- Check user workspaces
SELECT 
    uw.id,
    uw."userId",
    uw."workspaceId",
    uw."roleId",
    uw."defaultWorkspace",
    uw.status,
    w."workspaceName",
    w."ownerId",
    r.name AS workspace_role_name
FROM user_workspaces uw
JOIN workspaces w ON uw."workspaceId" = w.id
LEFT JOIN roles r ON uw."roleId" = r.id
WHERE uw."userId" IN (
    SELECT id FROM users WHERE "googleId" IS NOT NULL
)
ORDER BY uw."userId" DESC, uw."defaultWorkspace" DESC
LIMIT 10;

-- Check role permissions for Google users
SELECT 
    u.id AS user_id,
    u.email,
    r.id AS role_id,
    r.name AS role_name,
    p.code AS permission_code,
    p.name AS permission_name
FROM users u
LEFT JOIN roles r ON u."roleId" = r.id
LEFT JOIN role_permissions rp ON r.id = rp."roleId"
LEFT JOIN permissions p ON rp."permissionId" = p.id
WHERE u."googleId" IS NOT NULL
ORDER BY u.id DESC, p.code
LIMIT 50;


