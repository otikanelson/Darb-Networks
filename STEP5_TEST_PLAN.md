# STEP 5: Full Test Plan - Email Verification Sync Fix

## Pre-Test Setup
- [ ] Close all browser tabs for the app (clear session)
- [ ] Open Developer Tools (F12) → Network + Console tabs
- [ ] Have a verified email account ready (or create one for testing)

## Test 1: One Sync Per Session
**Goal:** Verify POST /api/auth/verify-email runs at most once per session

**Steps:**
1. Log in with a verified email account
2. Open Network tab → filter by `verify-email`
3. Wait 10 seconds
4. Check Network tab: should show **exactly 1** POST to `/api/auth/verify-email`
5. **Expected:** One request during login, none after
6. Refresh page (F5)
7. Log in again
8. Check Network tab: should show **another 1** POST `/api/auth/verify-email`
9. **Expected:** New session = new sync

**Pass Criteria:**
- [ ] One POST during first login
- [ ] No repeated requests in the same session
- [ ] New session triggers a new POST
- [ ] Console shows no "🔄 Syncing…" or "✅ Email verification synced" logs

---

## Test 2: No Logout After 5 Minutes
**Goal:** Verify user stays logged in after leaving the page open for 5+ minutes

**Steps:**
1. Log in
2. Leave the tab open (don't interact)
3. Wait 5 minutes
4. Check if still logged in (page should still show user menu, campaigns, etc.)
5. Try to perform an action (e.g., click "Create Campaign" button)
6. **Expected:** Works normally, user is still signed in

**Pass Criteria:**
- [ ] After 5 min inactivity, user still logged in
- [ ] Can perform actions after wait
- [ ] No unexpected logout toast or redirect to login

---

## Test 3: Rate Limit 429 Keeps User Logged In
**Goal:** Verify 429 error doesn't trigger logout

**Steps:**
1. Log in normally
2. Open Network tab → filter by all requests
3. In Console, manually trigger rapid requests:
   ```javascript
   // Paste this in console to simulate burst requests
   for(let i = 0; i < 50; i++) {
     fetch('/api/campaigns', {
       headers: { 'Authorization': `Bearer ${localStorage.getItem('firebaseToken')}` }
     }).catch(e => null);
   }
   ```
4. Watch Network tab for 429 responses
5. **Expected:** See one or more 429 (Too Many Requests) responses
6. **Critical:** User should **NOT be logged out** after 429
7. Refresh page (F5)
8. **Expected:** Still logged in

**Pass Criteria:**
- [ ] 429 errors appear in Network tab
- [ ] After 429, user remains logged in (not redirected to login)
- [ ] Can refresh and still be authenticated
- [ ] No logout toast or error

---

## Test 4: Check Backend Limits Updated
**Goal:** Verify new rate limit settings are in effect

**Steps:**
1. In Network tab, look at any 429 response header or body
2. Should show message like "Too many requests, please try again later"
3. Verify general limit is higher than before (now 300/15min instead of 100)
4. Auth endpoints (/api/auth/login, /api/auth/register) should remain strict at 10/15min

**Pass Criteria:**
- [ ] 429 response has correct message
- [ ] General API limit increased to 300/15min
- [ ] Auth endpoints remain at 10/15min

---

## Test 5: Console Logs Cleaned Up
**Goal:** Verify no debug logs flood the console

**Steps:**
1. Log in with verified email
2. Open Console tab
3. Leave open for 30 seconds
4. **Expected:** No "🔄 Syncing…", "✅ Email verification synced", or "Backend response" logs
5. Only errors (console.error) should appear if something fails

**Pass Criteria:**
- [ ] Console is clean (no spam logs)
- [ ] Only errors logged if applicable
- [ ] No debug emoji logs (🔄, ✅, 📡, etc.)

---

## Summary
- [ ] Test 1: One sync per session ✓
- [ ] Test 2: No logout after 5 min ✓
- [ ] Test 3: 429 keeps user logged in ✓
- [ ] Test 4: Backend limits updated ✓
- [ ] Test 5: Console logs cleaned ✓

**Result:** All tests passed → Infinite sync loop FIXED ✓
