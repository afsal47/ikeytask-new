# NgRx Auth Implementation Summary

## Overview
This project now uses **NgRx for auth state management only**, while the rest of the application continues to use Signals + Services. This is a hybrid approach that provides centralized auth state management.

## What Was Implemented

### 1. **NgRx Packages Installed**
- `@ngrx/store@^17.0.0`
- `@ngrx/effects@^17.0.0`
- `@ngrx/store-devtools@^17.0.0`

### 2. **Auth State Structure Created**

```
src/app/core/state/
├── auth/
│   ├── auth.state.ts          # State interface and initial state
│   ├── auth.actions.ts         # Actions (login, logout, etc.)
│   ├── auth.reducer.ts         # Reducer (state updates)
│   ├── auth.effects.ts         # Side effects (API calls, navigation)
│   ├── auth.selectors.ts       # Selectors (state queries)
│   └── index.ts                # Barrel export
└── index.ts                    # Root state and reducers
```

### 3. **Files Updated**

#### `app.config.ts`
- Added `provideStore(reducers)`
- Added `provideEffects([AuthEffects])`
- Added `provideStoreDevtools()` for debugging

#### `auth.service.ts`
- Removed signal-based state (`currentUser` signal)
- Now dispatches actions instead of managing state directly
- Provides selectors for components: `getCurrentUser$()`, `getIsAuthenticated$()`
- Still has synchronous getters for guards/interceptors: `getCurrentUser()`, `isAuthenticated()`

#### `auth.guard.ts`
- Now uses store selector: `selectIsAuthenticated`
- Returns Observable instead of boolean

#### `auth.interceptor.ts`
- Dispatches `logout` action on 401 errors instead of calling service method

#### `login.component.ts`
- Subscribes to store selectors for loading/error states
- Dispatches login action instead of subscribing to service method
- Navigation handled by effect

#### `layout.component.ts`
- Uses `toSignal()` to convert store Observable to signal
- `currentUser = toSignal(this.store.select(selectCurrentUser))`
- Template remains unchanged (still uses `currentUser()`)

## How It Works

### Flow Diagram

```
Component
  ↓ dispatch action
Action (login)
  ↓
Effect (auth.effects.ts)
  ↓ API call
AuthService.loginWithObservable()
  ↓ success/failure
Action (loginSuccess/loginFailure)
  ↓
Reducer (auth.reducer.ts)
  ↓ update state
Store
  ↓
Selector
  ↓
Component (via toSignal or Observable)
```

### Example Usage

#### In Components (Using Signal)
```typescript
import { toSignal } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { selectCurrentUser } from '@core/state/auth';

export class MyComponent {
  private store = inject(Store<AppState>);
  currentUser = toSignal(this.store.select(selectCurrentUser));
  
  // In template: {{ currentUser()?.userName }}
}
```

#### In Components (Using Observable)
```typescript
import { Store } from '@ngrx/store';
import { selectCurrentUser } from '@core/state/auth';

export class MyComponent {
  currentUser$ = this.store.select(selectCurrentUser);
  
  // In template: {{ (currentUser$ | async)?.userName }}
}
```

#### Dispatching Actions
```typescript
// Login
this.authService.login(tenantCode, email, password);

// Logout
this.authService.logout();
```

#### Using Selectors
```typescript
// Get current user Observable
this.authService.getCurrentUser$().subscribe(user => {
  console.log(user);
});

// Get is authenticated Observable
this.authService.getIsAuthenticated$().subscribe(isAuth => {
  console.log(isAuth);
});
```

## State Structure

```typescript
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}
```

## Available Actions

- `login({ tenantCode, email, password })` - Initiate login
- `loginSuccess({ user, token })` - Login succeeded (dispatched by effect)
- `loginFailure({ error })` - Login failed (dispatched by effect)
- `logout()` - Logout user
- `loadUserFromStorage()` - Load user from localStorage on app init
- `clearAuthError()` - Clear error message

## Available Selectors

- `selectCurrentUser` - Get current user
- `selectAuthToken` - Get auth token
- `selectIsAuthenticated` - Check if authenticated
- `selectAuthLoading` - Check if loading
- `selectAuthError` - Get error message

## Redux DevTools

The app now includes Redux DevTools support. To use:

1. Install [Redux DevTools Extension](https://chrome.google.com/webstore/detail/redux-devtools/lmhkpmbekcpmknklioeibfkpmmfibljd) in Chrome
2. Open DevTools → Redux tab
3. See all actions, state changes, and time-travel debugging

## Benefits

✅ **Centralized Auth State** - Single source of truth for auth  
✅ **Consistent State** - All components see the same auth state  
✅ **Better Debugging** - Redux DevTools for time-travel debugging  
✅ **Predictable Updates** - All state changes go through reducers  
✅ **Minimal Changes** - Only auth uses NgRx, rest stays the same  
✅ **Type Safe** - Full TypeScript support

## Migration Notes

### Components Still Using Old Pattern

Some components still use `authService.currentUser()` directly:
- `user-list.component.ts`
- `task-list.component.ts`
- `task-detail.component.ts`
- `project-list.component.ts`
- `project-detail.component.ts`
- `dashboard.component.ts`
- `timer.service.ts`

These will continue to work because `AuthService` still provides synchronous getters, but you can migrate them to use selectors for better reactivity.

### To Migrate a Component

**Before:**
```typescript
currentUser = this.authService.currentUser;
```

**After:**
```typescript
import { toSignal } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { selectCurrentUser } from '@core/state/auth';

currentUser = toSignal(this.store.select(selectCurrentUser));
```

## Testing

To test the implementation:

1. **Login Flow:**
   - Go to `/auth/login`
   - Enter credentials
   - Should navigate to dashboard on success
   - Check Redux DevTools for actions

2. **Auth Guard:**
   - Try accessing protected routes without login
   - Should redirect to login

3. **Logout:**
   - Click logout
   - Should clear state and redirect to login

4. **Persistence:**
   - Login, refresh page
   - User should be loaded from localStorage automatically

## Next Steps (Optional)

1. Migrate remaining components to use store selectors
2. Add more auth actions (refresh token, update user, etc.)
3. Add auth state to other features if needed
4. Add unit tests for reducer and effects
