# Testing File Upload Feature

## Issue Encountered
```
POST http://localhost:3000/api/tasks/8/attachments 404 (Not Found)
```

## Root Cause
The new attachment endpoints were added to the codebase, but the backend server needs to be **restarted** to register the new routes.

## Solution

### 1. Restart the Backend Server

```bash
cd backend-prisma

# Stop the current server (Ctrl+C if running)

# Start the server
npm run start:dev
```

### 2. Verify the Server is Running
Check the console output for:
```
Application is running on: http://localhost:3000/api
```

### 3. Test the Endpoints

#### A. Check if the endpoint exists
Open your browser or Postman and try to access:
```
GET http://localhost:3000/api/tasks/1/attachments
```

You should get either:
- Empty array `[]` if no attachments
- Array of attachments if they exist
- 401 Unauthorized (which means the endpoint exists, just needs auth)

#### B. Upload a test file
1. Log in to the frontend (http://localhost:4200)
2. Navigate to a project
3. Click "Create task" or "Add new"
4. Fill in the required fields:
   - Task name
   - Assignee
5. Click "Attach file" button
6. Select one or more files
7. Verify files appear in the "Attached Files" section
8. Click "Create task"
9. Check for success message

#### C. View attachments in task detail
1. Click on the newly created task
2. The task detail panel should open
3. Scroll down to see the "Attachments" section
4. Verify your files are listed with:
   - File icon
   - File name
   - File size
   - Uploader name
   - Upload date
5. Click on the file name to download
6. Click the delete button (trash icon) to remove

### 4. Check Backend Logs
Watch the backend console for:
```
POST /api/tasks/8/attachments 201
GET /api/tasks/8/attachments 200
GET /api/tasks/attachments/1/download 200
DELETE /api/tasks/attachments/1 200
```

### 5. Verify File Storage
Check that files are being saved:
```bash
cd backend-prisma
ls -la uploads/task-attachments/
```

You should see files with names like:
```
file-1698765432000-123456789.pdf
file-1698765433000-987654321.jpg
```

## Common Issues & Solutions

### Issue 1: 404 Not Found
**Cause**: Backend server wasn't restarted after adding new endpoints
**Solution**: Restart the backend server

### Issue 2: 401 Unauthorized
**Cause**: No valid JWT token in request
**Solution**: 
- Log in through the frontend first
- Token is automatically added by Angular HTTP interceptor

### Issue 3: 413 Payload Too Large
**Cause**: File exceeds 10MB limit
**Solution**: 
- Use smaller files
- Or increase limit in `tasks.controller.ts`:
  ```typescript
  limits: {
    fileSize: 50 * 1024 * 1024, // Increase to 50MB
  }
  ```

### Issue 4: Uploads folder doesn't exist
**Cause**: Folder not created automatically
**Solution**: 
- The code creates it automatically, but if issues persist:
  ```bash
  cd backend-prisma
  mkdir -p uploads/task-attachments
  ```

### Issue 5: Download fails
**Cause**: File path incorrect or file deleted
**Solution**: Check backend logs for errors

## Testing Checklist

- [ ] Backend server is running on port 3000
- [ ] Frontend is running on port 4200
- [ ] Can log in successfully
- [ ] Can create a task with attachments
- [ ] Files appear in the "Attached Files" section during creation
- [ ] Task creation shows success message
- [ ] Task detail panel shows attachments
- [ ] Can download attachments by clicking file name
- [ ] Can delete attachments
- [ ] Attachments section updates after delete
- [ ] Can add more attachments to existing task
- [ ] Files are stored in `backend-prisma/uploads/task-attachments/`

## API Endpoint Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/tasks/:id/attachments` | Upload file to task |
| GET | `/api/tasks/:id/attachments` | Get all attachments for task |
| GET | `/api/tasks/attachments/:id/download` | Download specific attachment |
| DELETE | `/api/tasks/attachments/:id` | Delete attachment |

## Expected Behavior

### Create Task with Attachments
1. User clicks "Attach file" → File dialog opens
2. User selects files → Files appear in list
3. User clicks "Create task" → Task is created
4. Attachments are uploaded automatically → Progress shown
5. Success message: "Task created with attachments!"

### Add Attachment to Existing Task
1. User opens task detail panel
2. User clicks "Attach file" → File dialog opens
3. User selects file → Upload starts
4. Button shows "Uploading..."
5. File appears in attachments list
6. Button returns to "Attach file"

### Download Attachment
1. User clicks on file name or download button
2. Browser downloads file with original name
3. File opens or saves based on browser settings

### Delete Attachment
1. User clicks delete button (trash icon)
2. Confirmation dialog appears: "Are you sure you want to delete this attachment?"
3. User confirms → Attachment is deleted
4. Attachment disappears from list
5. Count badge updates

## If Still Not Working

1. **Clear browser cache**:
   - Press Ctrl+Shift+Delete
   - Clear cached images and files
   - Reload page

2. **Check browser console**:
   - Press F12
   - Look for errors in Console tab
   - Check Network tab for failed requests

3. **Verify database migration**:
   ```bash
   cd backend-prisma
   npx prisma studio
   ```
   - Check if `task_attachments` table exists

4. **Check TypeScript compilation**:
   ```bash
   cd frontend-angular
   ng serve
   ```
   - Look for compilation errors

5. **Verify Prisma client is updated**:
   ```bash
   cd backend-prisma
   npx prisma generate
   ```

## Success Indicators

✅ Backend console shows: `POST /api/tasks/8/attachments 201`
✅ Files visible in `backend-prisma/uploads/task-attachments/`
✅ Frontend shows success toast
✅ Attachments appear in task detail panel
✅ Downloads work
✅ Deletes work

## Need Help?

If the issue persists after restarting the backend:
1. Share the backend console output
2. Share any error messages from the browser console
3. Verify the backend version matches the schema changes
4. Check if the migration ran successfully
