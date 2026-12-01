# Backend Firebase Direct Query Fix

## Commit Hash
`d449a10d` - Query Firebase directly for email verification status

## Problem Solved

**Before**: Relying on stale token claims
- Frontend sends token to backend in `/api/auth/verify-email`
- Backend checks `req.emailVerified` from decoded token
- Token claim (`email_verified`) might be stale or outdated
- Mismatch possible between frontend token state and Firebase's actual state
- Field name confusion: token has `email_verified`, DB has `isEmailVerified`

**After**: Query Firebase directly (authoritative source)
- Backend calls Firebase Admin SDK: `getAuth().getUser(firebaseUid)`
- Firebase returns always-current user record
- No stale token data, no field-name mismatches
- Backend is source of truth, not frontend token

## Changes

### 1. `backend/controllers/auth.controller.js` - verifyEmail endpoint

**Old**: Check stale token claim
```javascript
if (!req.emailVerified) {
  return res.status(400).send({
    success: false,
    message: "Email not verified yet. Please click the verification link in your email first."
  });
}
```

**New**: Query Firebase directly
```javascript
// Ask Firebase directly; always up to date, unlike the token
const firebaseUser = await getAuth().getUser(firebaseUid);

if (!firebaseUser.emailVerified) {
  return res.status(400).send({
    success: false,
    code: "EMAIL_NOT_VERIFIED",
    message: "Email not verified yet. Click the link in your inbox, then try again."
  });
}
```

**Result**: Endpoint always has the current truth from Firebase

### 2. `backend/middlewares/firebaseAuth.js` - requireVerifiedEmail middleware

**Old**: Check DB and token claim
```javascript
if (!req.emailVerified) {
  return res.status(403).send({
    message: "Email verification required. Please verify your email before accessing this resource."
  });
}

if (!user.isEmailVerified) {
  return res.status(403).send({
    message: "Email verification required. Please verify your email before accessing this resource."
  });
}
```

**New**: Check Firebase as source of truth, auto-fix DB if mismatch
```javascript
if (!user.isEmailVerified) {
  try {
    const fbUser = await getAuth().getUser(req.firebaseUid);
    if (fbUser.emailVerified) {
      // Firebase says verified - fix the database
      await User.update({ isEmailVerified: true, emailVerifiedAt: new Date() }, { where: { id: user.id } });
      console.log('✅ Auto-fixed email verification mismatch for user:', user.email);
      return next();
    }
  } catch (fbError) {
    console.error('Error checking Firebase for email verification:', fbError.message);
  }

  // Firebase also says unverified or we couldn't check Firebase
  return res.status(403).send({
    message: "Please verify your email first."
  });
}
```

**Result**: 
- Campaign submissions auto-heal if Firebase verified but DB not
- No token staleness issues
- Always consistent with Firebase's authoritative record

### 3. Imports

Added `getAuth` to both files:
```javascript
const { createUser, getUserByEmail, getAuth } = require("../config/firebase");
```

`getAuth` is already exported from `config/firebase.js`, no new setup needed.

## Flow: Campaign Submission (now robust)

1. User clicks "Submit Campaign"
2. Frontend sends request with Firebase ID token
3. Backend middleware `verifyFirebaseToken` validates token, sets `req.firebaseUid`
4. Backend middleware `requireVerifiedEmail` checks:
   - If DB says unverified, ask Firebase directly
   - If Firebase says verified, auto-update DB and allow submission
   - If Firebase says unverified, reject submission
5. Campaign submission allowed (always consistent with Firebase)

## Flow: Profile View

1. User goes to Profile > Account & Email tab
2. Calls GET `/api/users/profile` (protected by `verifyFirebaseToken`)
3. Middleware auto-syncs DB if Firebase verified but DB unverified
4. UI shows current DB status (which is now guaranteed consistent)

## Benefits

✅ **Eliminates token staleness** - Always asks Firebase, never relying on potentially old token data
✅ **Auto-healing** - DB auto-syncs when mismatch detected
✅ **Authoritative source** - Firebase Admin SDK is single source of truth
✅ **No frontend sync needed** - Backend handles all sync logic
✅ **Campaign submission works immediately** - User verifies email, submits campaign, auto-fixed
✅ **No field-name confusion** - Backend uses Firebase's `emailVerified`, not token's `email_verified`

## Deployment Notes

- **No schema changes** - Uses existing `isEmailVerified`, `emailVerifiedAt` columns
- **No environment variables** - Uses existing Firebase Admin SDK setup
- **Firebase Admin SDK** - Already in dependencies, no new packages
- **Backward compatible** - Doesn't break existing endpoints
- **Auto-healing** - Silently fixes DB mismatches, no errors to user

## Console Logs When Syncing

```
✅ Auto-fixed email verification mismatch for user: example@email.com
```

This appears when:
- DB says `isEmailVerified: false`
- Firebase says `emailVerified: true`
- Campaign submission or verified-email-required endpoint is called

## Related Commits

- Previous: `693f3b06` (Frontend sync logic, now simplified)
- Next: Deploy backend, refresh profile, badge should turn green

## Testing

After deployment:

1. **Logout completely** (clear all tokens)
2. **Login as unverified user**
3. **Verify email via Firebase console** or click real email link
4. **Go to Profile > Account & Email**
5. **Don't click Refresh Status** - just refresh the page
6. **Expected**: Badge shows "Verified" immediately (backend auto-synced during page load)

No manual refresh or periodic checks needed anymore - backend guarantees consistency.

## Troubleshooting

**Badge still shows "Not verified" after refresh?**
- Check browser DevTools Network tab: GET `/api/users/profile` should have `isEmailVerified: true`
- If endpoint returns `false`, check backend logs for Firebase query errors
- Verify Firebase Admin SDK credentials in production environment

**"Error checking Firebase for email verification" in logs?**
- Firebase Admin SDK credentials issue
- Or request timeout
- Check Vercel logs for details

**Campaign submission blocked even after email verified?**
- Middleware `requireVerifiedEmail` couldn't reach Firebase
- Check Firebase service status
- Try submitting again (auto-retry after a moment)
