# Admin Access Management

## Overview

Admin role is managed via Firebase custom claims combined with MySQL verification. This provides a secure two-factor role system where both Firebase and the database must agree.

## Flow for Creating an Admin

### 1. User Signs Up
User signs up normally as a founder or investor via the frontend or API:
```bash
# Frontend signup flow
- Visit https://darb-network.com/register
- Select "Founder" or "Investor" as user type
- Complete signup
- Verify email
```

### 2. Verify Email
User must verify their email through Firebase:
```bash
# Firebase sends verification email to user
- User clicks link in email
- Email status updates in Firebase
```

### 3. Create Admin
Once user has signed up and verified email, use the make-admin script:

```bash
# From backend directory
npm run make-admin admin@example.com
```

Output:
```
🔐 Admin Role Management Script
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Email: admin@example.com
Action: PROMOTE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📱 Looking up Firebase user...
✅ Firebase user found: abc123xyz789
✅ Email verified
💾 Looking up MySQL user...
✅ MySQL user found: ID 42, current type: founder

🔼 PROMOTING to admin role...

  → Adding admin custom claim to Firebase...
  → Setting userType to "admin" in MySQL...
  → Revoking refresh tokens to end active sessions...

✅ Admin role granted successfully
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Email:       admin@example.com
UID:         abc123xyz789
Previous:    founder
New:         admin
Sessions:    revoked (must log in again)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

ℹ️  User must log in again to get the new role.
```

### 4. User Logs In
User logs in to get the new admin role:
```bash
# User clicks "Log in" on frontend
- Enters email and password in Firebase
- Frontend gets new ID token with admin claim
- Backend reads admin claim and verifies userType
- User can now access /admin
```

## Script Usage

### Promote User to Admin
```bash
npm run make-admin user@example.com
```

Requirements:
- User must exist in Firebase
- User's email must be verified in Firebase
- User must have logged in at least once (MySQL profile exists)

### Revoke Admin Role
```bash
npm run make-admin user@example.com --revoke
```

Behavior:
- Removes `admin: true` from Firebase custom claims
- Sets `userType` back to `investor` in MySQL
- Revokes all refresh tokens (user must log in again)
- **Cannot revoke the last admin** unless `--force` flag is used

```bash
npm run make-admin user@example.com --revoke --force
```

Use `--force` to revoke the last remaining admin.

## Security Design

### Dual Verification
Admin access requires BOTH conditions to be true:

1. **Firebase Custom Claim**: `admin: true` in the ID token
2. **MySQL UserType**: `userType = 'admin'` in database

This prevents:
- **Database tampering alone**: Editing MySQL won't grant access; Firebase claim needed
- **Token tampering alone**: Forging a token won't work; MySQL check will fail
- **Privilege escalation**: Backend signup endpoint rejects `userType=admin`

### Verification Points

**On Every Request**:
1. `firebaseAuth.js` extracts token claims → `req.isAdminClaim = decodedToken.admin === true`
2. `firebaseAuth.js` reads MySQL user → `req.userType` from database
3. Backend routes use `verifyAdmin` middleware:
   ```javascript
   // Both must be true
   if (req.isAdminClaim === true && req.userType === 'admin') {
     // Grant access
   } else {
     return 403 "Admin access required"
   }
   ```

**On Frontend**:
1. After login, read ID token result: `auth.currentUser.getIdTokenResult()`
2. Extract claim: `idTokenResult.claims.admin === true`
3. Check both: `user.isAdmin && user.userType === 'admin'`

### Session Termination
When promoting or revoking, `revokeRefreshTokens(uid)` is called:
- All active sessions for that user end
- User must log in again with new role
- Prevents old tokens from lingering
- Firebase issues new token with updated claims

## Common Issues

### "Sign up on the site first"
- User doesn't exist in Firebase
- **Solution**: User must sign up via the frontend or create account via Firebase CLI

### "Verify the email first"
- User exists in Firebase but email not verified
- **Solution**: User must click verification link in email or verify via Firebase Console

### "Profile missing: log in on the site once"
- User exists in Firebase but hasn't created MySQL profile
- **Solution**: User must log in via frontend at least once to sync profile

### Admin can't access /admin after promotion
- User's sessions weren't revoked
- **Solution**: User must log out and log back in

### Can't revoke the last admin
- Script refuses to remove last admin without `--force`
- **Solution**: Use `--force` flag only if you have another way to manage the system

## Monitoring & Auditing

### Check Current Admin List
```bash
# In MySQL
SELECT id, email, fullName, userType FROM users WHERE userType = 'admin';
```

### Check Firebase Claims
```bash
# Using Firebase Admin SDK (can run in make-admin.js output)
const user = await admin.auth().getUser(uid);
console.log(user.customClaims); // { admin: true }
```

### View Admin Activity
Check server logs for `/admin/*` route access patterns:
```bash
grep "POST /api/admin" server.log
grep "verifyAdmin" server.log
```

## Troubleshooting

### Script Fails with "Config Error"
- Make sure `.env` is set up correctly
- Check `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- Check Firebase service account credentials are loaded

### "Firebase user found but query fails"
- MySQL connection issue
- Run test: `node -e "require('./models')"`
- Check TiDB Cloud status

### User still has admin after revoke
- User didn't log in again (old token still valid)
- Ask user to log out completely and log back in
- Or wait for token expiration (1 hour)

## Best Practices

1. **Minimal Admin Count**: Keep admin count low; only promote when necessary
2. **Regular Audits**: Monthly check of admin list
3. **Rotation**: Consider rotating admin duties among team members
4. **Logs**: Monitor who accessed /admin and when
5. **Backups**: Maintain a backup admin account in case of lockout
6. **Notifications**: Log each promotion/revocation for security audit trail

## Fallback: Firebase Console

If the script fails, you can manage claims via Firebase Console:

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select project
3. Go to Authentication → Users
4. Click user email
5. Under "Custom claims" JSON, add:
   ```json
   {
     "admin": true
   }
   ```
6. User must log in again for claims to take effect

Then manually update MySQL:
```sql
UPDATE users SET userType = 'admin' WHERE firebase_uid = 'USER_UID';
```

---

**Security is dual-layered**: Firebase custom claims + MySQL verification. Neither alone grants access.
