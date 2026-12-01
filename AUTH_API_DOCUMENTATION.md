# Authentication API Documentation

## Base URL
All authentication endpoints are prefixed with `/api/auth`

---

## 1. User Login

**Endpoint:** `POST /api/auth/login`

**Authentication:** Not required (Public endpoint)

**Description:** Authenticates a user with email and password credentials.

### Request Body

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| `email` | string | Yes | Must be a valid email format | User's email address |
| `password` | string | Yes | Must not be empty | User's password |
| `tenantCode` | string | No | Must be a string if provided | Tenant code (optional, for backward compatibility) |

### Request Body Example
```json
{
  "email": "user@example.com",
  "password": "password123",
  "tenantCode": "tenant1"
}
```

### Validations
- `email`: Must be a valid email address format (e.g., user@example.com)
- `password`: Must be a non-empty string
- `tenantCode`: Optional string field

### Response Codes

**200 OK** - Login successful
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

**401 Unauthorized** - Invalid credentials
```json
{
  "statusCode": 401,
  "message": "Invalid credentials"
}
```

**400 Bad Request** - Validation error
```json
{
  "statusCode": 400,
  "message": ["email must be an email", "password should not be empty"]
}
```

---

## 2. User Registration

**Endpoint:** `POST /api/auth/register`

**Authentication:** Not required (Public endpoint)

**Description:** Registers a new user account. After registration, an OTP code is sent to the user's email for verification.

### Request Body

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| `email` | string | Yes | Must be a valid email format | User's email address |
| `firstName` | string | Yes | Must not be empty | User's first name |
| `lastName` | string | Yes | Must not be empty | User's last name |
| `password` | string | Yes | Minimum 6 characters | User's password |

### Request Body Example
```json
{
  "email": "user@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "password": "password123"
}
```

### Validations
- `email`: Must be a valid email address format
- `firstName`: Must be a non-empty string
- `lastName`: Must be a non-empty string
- `password`: Must be at least 6 characters long

### Response Codes

**201 Created** - User registered successfully
```json
{
  "message": "User registered successfully. Please check your email for OTP verification.",
  "email": "user@example.com"
}
```

**400 Bad Request** - Invalid input or user already exists
```json
{
  "statusCode": 400,
  "message": "User with this email already exists"
}
```

**400 Bad Request** - Validation error
```json
{
  "statusCode": 400,
  "message": [
    "email must be an email",
    "firstName should not be empty",
    "password must be longer than or equal to 6 characters"
  ]
}
```

---

## 3. Verify OTP

**Endpoint:** `POST /api/auth/verify-otp`

**Authentication:** Not required (Public endpoint)

**Description:** Verifies the OTP code sent to the user's email during registration. This completes the user registration process.

### Request Body

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| `email` | string | Yes | Must be a valid email format | User's email address |
| `otpCode` | string | Yes | Must not be empty | OTP verification code received via email |

### Request Body Example
```json
{
  "email": "user@example.com",
  "otpCode": "123456"
}
```

### Validations
- `email`: Must be a valid email address format
- `otpCode`: Must be a non-empty string

### Response Codes

**200 OK** - OTP verified successfully
```json
{
  "message": "OTP verified successfully",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "isVerified": true
  }
}
```

**400 Bad Request** - Invalid or expired OTP
```json
{
  "statusCode": 400,
  "message": "Invalid or expired OTP code"
}
```

**400 Bad Request** - Validation error
```json
{
  "statusCode": 400,
  "message": ["email must be an email", "otpCode should not be empty"]
}
```

---

## 4. Resend OTP

**Endpoint:** `POST /api/auth/resend-otp`

**Authentication:** Not required (Public endpoint)

**Description:** Resends a new OTP code to the user's email address.

### Request Body

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| `email` | string | Yes | Must be a valid email format | User's email address |

### Request Body Example
```json
{
  "email": "user@example.com"
}
```

### Validations
- `email`: Must be a valid email address format

### Response Codes

**200 OK** - OTP resent successfully
```json
{
  "message": "OTP code has been resent to your email",
  "email": "user@example.com"
}
```

**400 Bad Request** - Validation error
```json
{
  "statusCode": 400,
  "message": ["email must be an email"]
}
```

---

## 5. Google OAuth Authentication (Initiate)

**Endpoint:** `GET /api/auth/google`

**Authentication:** Not required (Public endpoint)

**Description:** Initiates Google OAuth authentication flow. This endpoint redirects the user to Google's OAuth consent page.

### Request Parameters
None required. The request is automatically intercepted by Passport.js and redirects to Google OAuth.

### Response
**302 Redirect** - Redirects to Google OAuth consent page

**Note:** This endpoint does not return JSON. It performs a server-side redirect to Google's authentication page.

---

## 6. Google OAuth Callback

**Endpoint:** `GET /api/auth/google/callback`

**Authentication:** Not required (Public endpoint, handled by Google OAuth)

**Description:** Callback endpoint that Google redirects to after authentication. This endpoint processes the OAuth response and either logs in the user or creates a new account.

### Request Parameters
Handled automatically by Google OAuth flow (query parameters from Google).

### Response
**302 Redirect** - Redirects to frontend with authentication result

**Success Redirect:**
```
{FRONTEND_URL}/auth/google/callback?token={JWT_TOKEN}&user={ENCODED_USER_DATA}
```

**Error Redirect:**
```
{FRONTEND_URL}/auth/login?error={ERROR_MESSAGE}
```

**Note:** 
- `FRONTEND_URL` is configured via environment variable (default: `http://localhost:4200`)
- `token` contains the JWT access token
- `user` contains URL-encoded JSON string of user data
- On error, the error message is URL-encoded in the `error` query parameter

---

## 7. Update User Profile

**Endpoint:** `PUT /api/auth/profile`

**Authentication:** Required (JWT Bearer Token)

**Description:** Updates the authenticated user's profile information.

### Headers
```
Authorization: Bearer {JWT_TOKEN}
```

### Request Body

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| `firstName` | string | Yes | Must not be empty | User's first name |
| `lastName` | string | Yes | Must not be empty | User's last name |
| `userName` | string | No | Must be a string if provided | User's username |
| `profilePicture` | string | No | Must be a string if provided | URL or path to user's profile picture |

### Request Body Example
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "userName": "johndoe",
  "profilePicture": "https://example.com/profile.jpg"
}
```

### Validations
- `firstName`: Must be a non-empty string
- `lastName`: Must be a non-empty string
- `userName`: Optional string
- `profilePicture`: Optional string (typically a URL)

### Response Codes

**200 OK** - Profile updated successfully
```json
{
  "id": 1,
  "email": "user@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "userName": "johndoe",
  "profilePicture": "https://example.com/profile.jpg"
}
```

**401 Unauthorized** - User not authenticated
```json
{
  "statusCode": 401,
  "message": "User not authenticated"
}
```

**400 Bad Request** - Validation error
```json
{
  "statusCode": 400,
  "message": ["firstName should not be empty", "lastName should not be empty"]
}
```

---

## 8. Update User Preferences

**Endpoint:** `PUT /api/auth/preferences`

**Authentication:** Required (JWT Bearer Token)

**Description:** Updates the authenticated user's preferences (timezone, time format, date format, language, theme).

### Headers
```
Authorization: Bearer {JWT_TOKEN}
```

### Request Body

| Field | Type | Required | Validation | Description | Example Values |
|-------|------|----------|------------|-------------|----------------|
| `timezone` | string | No | Must be a string if provided | User's timezone | "America/New_York", "Asia/Kolkata" |
| `timeFormat` | string | No | Must be a string if provided | Time display format | "12h", "24h" |
| `dateFormat` | string | No | Must be a string if provided | Date display format | "YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY" |
| `language` | string | No | Must be a string if provided | User's preferred language | "en", "es", "fr" |
| `theme` | string | No | Must be a string if provided | UI theme preference | "light", "dark", "auto" |

### Request Body Example
```json
{
  "timezone": "America/New_York",
  "timeFormat": "12h",
  "dateFormat": "MM/DD/YYYY",
  "language": "en",
  "theme": "dark"
}
```

### Validations
- All fields are optional
- If provided, all fields must be strings
- No specific format validation (accepts any string value)

### Response Codes

**200 OK** - Preferences updated successfully
```json
{
  "id": 1,
  "userId": 1,
  "timezone": "America/New_York",
  "timeFormat": "12h",
  "dateFormat": "MM/DD/YYYY",
  "language": "en",
  "theme": "dark"
}
```

**401 Unauthorized** - User not authenticated
```json
{
  "statusCode": 401,
  "message": "User not authenticated"
}
```

---

## 9. Get User Preferences

**Endpoint:** `GET /api/auth/preferences`

**Authentication:** Required (JWT Bearer Token)

**Description:** Retrieves the authenticated user's current preferences.

### Headers
```
Authorization: Bearer {JWT_TOKEN}
```

### Request Parameters
None required. User is identified from the JWT token.

### Response Codes

**200 OK** - Preferences retrieved successfully
```json
{
  "id": 1,
  "userId": 1,
  "timezone": "America/New_York",
  "timeFormat": "12h",
  "dateFormat": "MM/DD/YYYY",
  "language": "en",
  "theme": "dark"
}
```

**401 Unauthorized** - User not authenticated
```json
{
  "statusCode": 401,
  "message": "User not authenticated"
}
```

**404 Not Found** - Preferences not found (if user has no preferences set)
```json
{
  "statusCode": 404,
  "message": "Preferences not found"
}
```

---

## Authentication Flow Summary

### Standard Registration Flow:
1. **POST /api/auth/register** - Register new user
2. **POST /api/auth/verify-otp** - Verify email with OTP code
3. **POST /api/auth/login** - Login with credentials

### Google OAuth Flow:
1. **GET /api/auth/google** - Redirect to Google OAuth
2. **GET /api/auth/google/callback** - Google redirects back (automatic)
3. Frontend receives token and user data via redirect URL

### Profile Management:
1. **PUT /api/auth/profile** - Update profile (requires authentication)
2. **PUT /api/auth/preferences** - Update preferences (requires authentication)
3. **GET /api/auth/preferences** - Get preferences (requires authentication)

---

## Error Response Format

All error responses follow this format:

```json
{
  "statusCode": 400,
  "message": "Error message or array of validation errors",
  "error": "Bad Request"
}
```

## Common HTTP Status Codes

- **200 OK** - Request successful
- **201 Created** - Resource created successfully
- **400 Bad Request** - Invalid input or validation error
- **401 Unauthorized** - Authentication required or invalid token
- **404 Not Found** - Resource not found
- **500 Internal Server Error** - Server error

---

## Notes

1. **JWT Token Format:** For authenticated endpoints, include the JWT token in the Authorization header as: `Bearer {token}`

2. **OTP Expiration:** OTP codes typically expire after a certain time period (check backend configuration). Users can request a new OTP using the resend endpoint.

3. **Google OAuth:** The Google OAuth flow requires proper configuration of Google OAuth credentials in the backend environment variables.

4. **Workspace Context:** After login, users may need to select or be assigned to a workspace. The JWT token contains workspace information.

5. **Password Requirements:** Passwords must be at least 6 characters long. Consider implementing additional password strength requirements on the frontend.

6. **Email Validation:** All email fields are validated using standard email format validation.

7. **Public Endpoints:** Endpoints marked as `@Public()` do not require authentication. All other endpoints require a valid JWT token.





