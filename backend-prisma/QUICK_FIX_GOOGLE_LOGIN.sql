-- EMERGENCY FIX: Google Login Permissions
-- Run this NOW to fix your current Google user

-- Step 1: Find your Google user
DO $$
DECLARE
    v_user_id INT;
    v_tenant_id INT;
    v_workspace_id INT;
    v_owner_role_id INT;
    v_all_perms_count INT;
    v_role_perms_count INT;
BEGIN
    -- Get Google user
    SELECT id, "tenantId", "workspaceId" 
    INTO v_user_id, v_tenant_id, v_workspace_id
    FROM users 
    WHERE "googleId" IS NOT NULL
    ORDER BY id DESC
    LIMIT 1;

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'No Google user found';
    END IF;

    RAISE NOTICE '✓ Found user ID: %, tenant: %, workspace: %', v_user_id, v_tenant_id, v_workspace_id;

    -- Find or create Owner role with ALL permissions
    SELECT id INTO v_owner_role_id
    FROM roles
    WHERE "tenantId" = v_tenant_id AND name = 'Owner'
    LIMIT 1;

    IF v_owner_role_id IS NULL THEN
        RAISE NOTICE '✗ No Owner role found, creating...';
        
        -- Create Owner role
        INSERT INTO roles ("tenantId", "workspaceId", name, description, status, "createdDate", "updatedDate")
        VALUES (v_tenant_id, NULL, 'Owner', 'Full access to all features', 'Active', NOW(), NOW())
        RETURNING id INTO v_owner_role_id;
        
        RAISE NOTICE '✓ Created Owner role ID: %', v_owner_role_id;
    END IF;

    -- Check if Owner role has ALL permissions
    SELECT COUNT(*) INTO v_all_perms_count FROM permissions;
    SELECT COUNT(*) INTO v_role_perms_count 
    FROM role_permissions 
    WHERE "roleId" = v_owner_role_id;

    RAISE NOTICE 'Owner role has % permissions out of % total', v_role_perms_count, v_all_perms_count;

    -- Add missing permissions
    IF v_role_perms_count < v_all_perms_count THEN
        INSERT INTO role_permissions ("roleId", "permissionId", "createdDate")
        SELECT v_owner_role_id, p.id, NOW()
        FROM permissions p
        WHERE NOT EXISTS (
            SELECT 1 FROM role_permissions rp 
            WHERE rp."roleId" = v_owner_role_id AND rp."permissionId" = p.id
        );
        
        RAISE NOTICE '✓ Added missing permissions to Owner role';
    END IF;

    -- Update user's roleId
    UPDATE users
    SET "roleId" = v_owner_role_id
    WHERE id = v_user_id;
    
    RAISE NOTICE '✓ Updated user roleId';

    -- Create or update UserWorkspace
    IF EXISTS (SELECT 1 FROM user_workspaces WHERE "userId" = v_user_id AND "workspaceId" = v_workspace_id) THEN
        UPDATE user_workspaces
        SET 
            "roleId" = v_owner_role_id,
            "defaultWorkspace" = true,
            status = 'Active'
        WHERE "userId" = v_user_id AND "workspaceId" = v_workspace_id;
        
        RAISE NOTICE '✓ Updated UserWorkspace entry';
    ELSE
        INSERT INTO user_workspaces ("tenantId", "userId", "workspaceId", "roleId", "defaultWorkspace", status, "createdDate")
        VALUES (v_tenant_id, v_user_id, v_workspace_id, v_owner_role_id, true, 'Active', NOW());
        
        RAISE NOTICE '✓ Created UserWorkspace entry';
    END IF;

    -- Set workspace ownerId
    UPDATE workspaces
    SET "ownerId" = v_user_id
    WHERE id = v_workspace_id;
    
    RAISE NOTICE '✓ Set workspace ownerId';

    RAISE NOTICE '════════════════════════════════════════';
    RAISE NOTICE '✅ FIXED! Logout and login again with Google';
    RAISE NOTICE '════════════════════════════════════════';
END $$;

-- Verify the fix
SELECT 
    u.id AS user_id,
    u.email,
    u."userName",
    u."roleId",
    r.name AS role_name,
    COUNT(DISTINCT rp."permissionId") AS permission_count,
    w."workspaceName",
    w."ownerId" = u.id AS is_owner,
    uw."defaultWorkspace",
    uw.status AS workspace_status
FROM users u
LEFT JOIN roles r ON u."roleId" = r.id
LEFT JOIN role_permissions rp ON r.id = rp."roleId"
LEFT JOIN workspaces w ON u."workspaceId" = w.id
LEFT JOIN user_workspaces uw ON u.id = uw."userId" AND u."workspaceId" = uw."workspaceId"
WHERE u."googleId" IS NOT NULL
GROUP BY u.id, u.email, u."userName", u."roleId", r.name, w."workspaceName", w."ownerId", uw."defaultWorkspace", uw.status
ORDER BY u.id DESC
LIMIT 1;


