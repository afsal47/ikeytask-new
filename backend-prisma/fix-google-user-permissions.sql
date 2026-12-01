-- Fix Google user workspace and permissions
-- Run this to give your Google-authenticated user proper workspace access

-- Step 1: Find the Google user
SELECT id, email, "userName", "tenantId", "workspaceId", "roleId"
FROM users 
WHERE "googleId" IS NOT NULL
ORDER BY id DESC
LIMIT 1;

-- Step 2: Get or create "Owner" role in their tenant (replace tenant_id_here with actual tenantId)
-- Get the tenant ID first
DO $$
DECLARE
    v_user_id INT;
    v_tenant_id INT;
    v_workspace_id INT;
    v_owner_role_id INT;
    v_user_workspace_exists BOOLEAN;
BEGIN
    -- Get the latest Google user
    SELECT id, "tenantId", "workspaceId" 
    INTO v_user_id, v_tenant_id, v_workspace_id
    FROM users 
    WHERE "googleId" IS NOT NULL
    ORDER BY id DESC
    LIMIT 1;

    RAISE NOTICE 'Found user_id: %, tenant_id: %, workspace_id: %', v_user_id, v_tenant_id, v_workspace_id;

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'No Google user found';
    END IF;

    IF v_tenant_id IS NULL THEN
        RAISE EXCEPTION 'User has no tenant assigned';
    END IF;

    IF v_workspace_id IS NULL THEN
        RAISE EXCEPTION 'User has no workspace assigned';
    END IF;

    -- Find or create Owner role in this tenant
    SELECT id INTO v_owner_role_id
    FROM roles
    WHERE "tenantId" = v_tenant_id 
    AND name = 'Owner'
    LIMIT 1;

    IF v_owner_role_id IS NULL THEN
        RAISE EXCEPTION 'No Owner role found for tenant %', v_tenant_id;
    END IF;

    RAISE NOTICE 'Found owner_role_id: %', v_owner_role_id;

    -- Update user's roleId
    UPDATE users
    SET "roleId" = v_owner_role_id
    WHERE id = v_user_id;

    RAISE NOTICE 'Updated user roleId';

    -- Check if user_workspace entry exists
    SELECT EXISTS(
        SELECT 1 FROM user_workspaces 
        WHERE "userId" = v_user_id AND "workspaceId" = v_workspace_id
    ) INTO v_user_workspace_exists;

    IF NOT v_user_workspace_exists THEN
        -- Create user_workspace entry
        INSERT INTO user_workspaces (
            "userId",
            "workspaceId",
            "roleId",
            "defaultWorkspace",
            status,
            "createdDate",
            "updatedDate"
        ) VALUES (
            v_user_id,
            v_workspace_id,
            v_owner_role_id,
            true,
            'Active',
            NOW(),
            NOW()
        );
        RAISE NOTICE 'Created user_workspace entry';
    ELSE
        -- Update existing user_workspace entry
        UPDATE user_workspaces
        SET 
            "roleId" = v_owner_role_id,
            "defaultWorkspace" = true,
            status = 'Active'
        WHERE "userId" = v_user_id AND "workspaceId" = v_workspace_id;
        RAISE NOTICE 'Updated existing user_workspace entry';
    END IF;

    -- Update workspace ownerId
    UPDATE workspaces
    SET "ownerId" = v_user_id
    WHERE id = v_workspace_id;

    RAISE NOTICE 'Updated workspace ownerId';

    RAISE NOTICE 'Fix completed successfully!';
END $$;

-- Step 3: Verify the fix
SELECT 
    u.id AS user_id,
    u.email,
    u."userName",
    u."roleId",
    r.name AS role_name,
    w.id AS workspace_id,
    w."workspaceName",
    w."ownerId",
    uw."defaultWorkspace",
    uw.status AS user_workspace_status,
    uw_r.name AS user_workspace_role
FROM users u
LEFT JOIN roles r ON u."roleId" = r.id
LEFT JOIN workspaces w ON u."workspaceId" = w.id
LEFT JOIN user_workspaces uw ON u.id = uw."userId" AND u."workspaceId" = uw."workspaceId"
LEFT JOIN roles uw_r ON uw."roleId" = uw_r.id
WHERE u."googleId" IS NOT NULL
ORDER BY u.id DESC
LIMIT 1;


