# Google Login Integration Documentation for Flutter

## Overview
This documentation provides instructions for implementing Google login in your Flutter application to work with the backend API.

## Backend API Endpoints

### Current Backend Setup
Your backend currently uses a **redirect-based OAuth flow** with the following endpoints:

1. **Initiate Google Login**
   - **Endpoint**: `GET /api/auth/google`
   - **Description**: Redirects user to Google OAuth consent screen
   - **Response**: Redirects to Google OAuth page

2. **Google OAuth Callback**
   - **Endpoint**: `GET /api/auth/google/callback`
   - **Description**: Handles Google OAuth callback and processes authentication
   - **Response**: Redirects to frontend with authentication data
   - **Success Redirect**: `${FRONTEND_URL}/auth/google/callback?token={JWT_TOKEN}&user={USER_DATA_JSON}`
   - **Error Redirect**: `${FRONTEND_URL}/auth/login?error={ERROR_MESSAGE}`

## Implementation Options for Flutter

### Option 1: Web View Approach (Recommended for Current Backend)
Since your backend uses redirect-based OAuth, you'll need to use a WebView in Flutter to handle the OAuth flow.

#### Required Flutter Packages
```yaml
dependencies:
  webview_flutter: ^4.4.2  # For handling OAuth redirects
  url_launcher: ^6.2.2     # Alternative approach
```

#### Implementation Flow

1. **Open WebView with Google Auth URL**
   - Navigate to: `{YOUR_BACKEND_URL}/api/auth/google`
   - Example: `https://api.yourapp.com/api/auth/google`

2. **Handle Redirects in WebView**
   - Monitor URL changes in the WebView
   - When URL matches pattern: `{FRONTEND_URL}/auth/google/callback?token=...`
   - Extract the `token` and `user` query parameters

3. **Process Authentication Response**
   - Parse the `token` parameter (JWT access token)
   - Parse the `user` parameter (URL-encoded JSON string)
   - Decode the user data: `Uri.decodeComponent(user)` then `jsonDecode()`
   - Store the token securely (use `flutter_secure_storage` or `shared_preferences`)

#### Expected Response Parameters

**Success Response (from callback URL):**
```
token: string (JWT access token)
user: string (URL-encoded JSON string containing user data)
```

**User Data Structure (after decoding):**
```json
{
  "id": "user-id",
  "email": "user@example.com",
  "userName": "John Doe",
  "googleId": "google-user-id",
  "profilePicture": "https://...",
  "role": { ... },
  "userWorkspaces": [ ... ]
}
```

**Error Response:**
```
error: string (URL-encoded error message)
```

### Option 2: Token-Based Approach (Requires Backend Modification)
If you prefer a native mobile experience without WebView, you would need a new backend endpoint that accepts Google ID tokens directly.

#### Required Flutter Packages
```yaml
dependencies:
  google_sign_in: ^6.1.6
  http: ^1.1.0
```

#### Implementation Flow (If Backend Supports Token-Based Auth)

1. **Get Google ID Token from Flutter**
   - Use `google_sign_in` package to authenticate
   - Retrieve the `idToken` from Google Sign-In response

2. **Send Token to Backend**
   - **Endpoint**: `POST /api/auth/google/mobile` (would need to be created)
   - **Headers**: 
     ```
     Content-Type: application/json
     ```
   - **Request Body**:
     ```json
     {
       "idToken": "google-id-token-string"
     }
     ```

3. **Handle Backend Response**
   - **Success Response (200)**:
     ```json
     {
       "access_token": "jwt-token-string",
       "user": {
         "id": "user-id",
         "email": "user@example.com",
         "userName": "John Doe",
         "googleId": "google-user-id",
         "profilePicture": "https://...",
         "role": { ... },
         "userWorkspaces": [ ... ]
       }
     }
     ```
   - **Error Response (400/401)**:
     ```json
     {
       "statusCode": 400,
       "message": "Error message",
       "error": "Bad Request"
     }
     ```

## Flutter Implementation Details

### WebView Approach - Code Structure

```dart
// Pseudo-code structure (not actual implementation)
class GoogleAuthService {
  final String backendUrl = 'https://api.yourapp.com';
  final String frontendCallbackUrl = 'https://yourapp.com/auth/google/callback';
  
  Future<AuthResult> signInWithGoogle() async {
    // 1. Open WebView with backend Google auth URL
    // 2. Monitor URL changes
    // 3. When URL contains callback with token, extract it
    // 4. Return AuthResult with token and user data
  }
  
  void _handleCallback(String callbackUrl) {
    // Parse URL parameters
    // Extract token and user
    // Decode user JSON
    // Store authentication data
  }
}
```

### Required Configuration

1. **Google OAuth Credentials**
   - Ensure your backend has `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` configured
   - For mobile apps, you may need separate OAuth client IDs (Android/iOS)
   - Add authorized redirect URIs in Google Cloud Console

2. **Backend Environment Variables**
   - `GOOGLE_CLIENT_ID`: Your Google OAuth Client ID
   - `GOOGLE_CLIENT_SECRET`: Your Google OAuth Client Secret
   - `GOOGLE_CALLBACK_URL`: `/api/auth/google/callback`
   - `FRONTEND_URL`: Your Flutter app's deep link URL scheme

3. **Flutter App Configuration**
   - Configure deep linking for callback handling
   - Set up URL scheme (e.g., `yourapp://auth/google/callback`)
   - Update backend `FRONTEND_URL` to match your app's deep link

## API Request/Response Specifications

### Current Backend Endpoints

#### GET /api/auth/google
- **Method**: GET
- **Authentication**: Not required (Public endpoint)
- **Query Parameters**: None
- **Response**: HTTP 302 Redirect to Google OAuth consent screen
- **Headers**: None required

#### GET /api/auth/google/callback
- **Method**: GET
- **Authentication**: Handled by Passport Google Strategy
- **Query Parameters**: 
  - `code`: OAuth authorization code (added by Google)
  - `state`: OAuth state parameter (added by Google)
- **Response**: HTTP 302 Redirect to frontend with auth data
- **Success Redirect Format**: 
  ```
  {FRONTEND_URL}/auth/google/callback?token={JWT_TOKEN}&user={ENCODED_USER_JSON}
  ```
- **Error Redirect Format**:
  ```
  {FRONTEND_URL}/auth/login?error={ENCODED_ERROR_MESSAGE}
  ```

## Error Handling

### Common Error Scenarios

1. **Authentication Failed**
   - Error parameter in callback URL
   - Handle by showing error message to user
   - Redirect to login screen

2. **Network Errors**
   - Handle WebView navigation failures
   - Implement retry mechanism
   - Show appropriate error messages

3. **Invalid Token**
   - Token may be expired or malformed
   - Re-authenticate user
   - Clear stored credentials

## Security Considerations

1. **Token Storage**
   - Store JWT tokens securely using `flutter_secure_storage`
   - Never log tokens in console
   - Implement token refresh mechanism if available

2. **Deep Link Security**
   - Validate callback URLs
   - Verify token signature if possible
   - Implement proper error handling

3. **HTTPS**
   - Always use HTTPS for API calls
   - Ensure backend uses valid SSL certificates

## Testing

### Test Scenarios

1. **Successful Login**
   - User completes Google OAuth flow
   - Receives token and user data
   - App stores credentials and navigates to home

2. **User Cancels OAuth**
   - Handle cancellation gracefully
   - Return to login screen

3. **Network Failure**
   - Handle offline scenarios
   - Show appropriate error messages

4. **Invalid Credentials**
   - Handle backend authentication errors
   - Clear any partial data

## Additional Notes

- The backend expects Google OAuth scopes: `['email', 'profile']`
- User data includes workspace information in `userWorkspaces` array
- The JWT token should be included in subsequent API requests as: `Authorization: Bearer {token}`
- If user has no workspace, backend automatically creates one

## Recommended Next Steps

1. **For Immediate Implementation**: Use WebView approach with current backend
2. **For Better UX**: Consider adding token-based endpoint to backend for native mobile experience
3. **Deep Linking**: Set up proper deep linking configuration for callback handling
4. **Error Handling**: Implement comprehensive error handling and user feedback





