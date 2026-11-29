# Vercel Node.js Version Update - Required Manual Step

## Problem
Firebase-admin v14 uses an ES-module dependency (jose) that requires Node.js 22+ to load through require().

Vercel was running an older Node version, causing all Firebase routes to fail with module loading errors.

## Solution

### Update Vercel Node.js Version to 22.x

1. Go to Vercel: https://vercel.com/dashboard

2. Select your backend project (darb-backend)

3. Click **Settings** in the top menu

4. Go to **General** in the left sidebar

5. Find **Node.js Version** section

6. Change the version from current to **22.x**

7. Click **Save**

8. Vercel will automatically redeploy the backend

### What This Fixes
- ✅ Firebase-admin module will load correctly
- ✅ All auth routes will initialize without errors
- ✅ Token verification will work
- ✅ Signup/login will function properly

### Expected Result
After redeploy, check the logs and you should see:
```
✅ auth routes loaded
✅ user routes loaded
✅ campaign routes loaded
✅ investment routes loaded
✅ Firebase Admin SDK initialized successfully
```

### Verification
Once deployed:
1. Try signup at https://darb-network-frontend.vercel.app/register
2. Backend logs should show successful token verification
3. No more "Cannot find module" or "require() of ES modules" errors

## Deadline
This change has been committed (backend/package.json updated to engines: "node": "22.x").
Vercel requires manual configuration in Settings to actually use it.
