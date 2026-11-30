# Build and Deploy Instructions

## Current Status

✅ **Code Fixes Applied:**
- Fixed: Removed `setupInterceptors(auth)` call from AuthContext.jsx
- Fixed: Removed unused ApiService import from AuthContext.jsx
- Fixed: Added `browser-image-compression` to package.json dependencies
- Fixed: Profile.jsx uses ApiService for all calls
- Fixed: apiService.js is Firebase-only (no localStorage)

✅ **Commits:**
- 57d12212 - Fix: Remove setupInterceptors call from AuthContext
- 4a06be23 - Add browser-image-compression dependency to package.json

## Local Build Steps (Required Before Push)

### Step 1: Clean Install Dependencies
```bash
cd frontend
rm -r node_modules package-lock.json  # Clean slate
npm install                             # Fresh install with all deps
```

**Expected Output:**
```
up to date, audited X packages
29 vulnerabilities (X moderate, X high)
```
(The vulnerabilities warning is expected; they won't block the build)

### Step 2: Build the Frontend
```bash
npm run build
```

**Expected Output:**
```
> darb-network@1.0.0 build
> vite build

✓ 1234 modules transformed.
dist/index-XXXXX.js         X.XXX kb │ gzip: X.XX kb
dist/index-XXXXX.css        X.XXX kb │ gzip: X.XX kb
✓ built in X.XXs
```

**If Error Occurs:**
- Check console output for specific error
- Common issues:
  - `Module not found: browser-image-compression` → npm install failed
  - `Syntax error in ProfilePage.jsx` → Check file for typos
  - `Cannot find module 'firebase'` → Dependencies incomplete

### Step 3: Test Production Build Locally
```bash
npm run preview
```

**Expected Output:**
```
> darb-network@1.0.0 preview
> vite preview

  ➜  Local:   http://localhost:4173/
```

**What To Check:**
1. Open http://localhost:4173 in browser
2. Open DevTools Console (F12 → Console tab)
3. Look for RED errors (should be none)
4. Navigate to Profile page
5. Check Network tab → Any API request
6. Verify Authorization header: `Bearer eyJhbGc...` (NOT `Bearer null`)

**Expected Console (Clean):**
```
Firebase initialized successfully
Initializing application services...
Application services initialized
✅ All good
```

**Red Errors Mean:**
- Build will fail on Vercel too
- Fix the error and rebuild locally
- Do NOT push if there are red console errors

### Step 4: Push to GitHub
```bash
git add package.json package-lock.json frontend/src/context/AuthContext.jsx
git commit -m "Build verified: Dependencies installed, production build tested locally"
git push origin main
```

## Vercel Auto-Deploy (After Push)

Vercel will automatically:
1. ✅ Detect push to main branch
2. ✅ Install dependencies: `npm install`
3. ✅ Build: `npm run build`
4. ✅ Deploy new version

**Check Deployment Status:**
1. Go to https://vercel.com/dashboa rd
2. Find project: `darb-networks`
3. Find deployment for your push
4. Status should be **Ready** (green) ✅ NOT "Error" (red)

**If Deployment Shows Error:**
- Click deployment to view build logs
- Find the error message
- Likely causes:
  - Missing dependency in package.json
  - Syntax error in code
  - Import path incorrect

**Solution:**
- Fix the issue locally
- Run `npm run build` and `npm run preview` to test
- Fix all red console errors
- Commit and push again

## Post-Deploy Verification (After Vercel Ready)

### 1. Clear Browser Cache
```
Ctrl + Shift + Delete  (Windows/Linux)
Cmd + Shift + Delete   (Mac)
```
- Select "All time"
- Check: Cookies, Cache, Cached images
- Click Clear

### 2. Close All Browser Windows
- Fully close browser
- Reopen fresh

### 3. Hard Refresh and Test
```
Ctrl + Shift + R  (Windows/Linux hard refresh)
Cmd + Shift + R   (Mac hard refresh)
```

### 4. Check Network Tab
1. Open DevTools (F12)
2. Go to Network tab
3. Find "profile" request or any API request
4. Click it
5. Go to "Headers" tab
6. Find "Authorization" header
7. Should show: `Authorization: Bearer eyJhbGciOiJSUzI1Ni...`
8. Should NOT show: `Authorization: Bearer null`

### 5. Check Console
1. Open DevTools (F12)
2. Go to Console tab
3. Should see NO red errors
4. Should see NO "IMAGE DEBUG" logs
5. Should see NO "Decoding Firebase ID token failed"

### 6. Test Profile Page
1. Go to /profile
2. Verify user data loads
3. Verify name shows correctly (e.g., "SOMTO NELSON OTIKA")
4. Verify role badge shows (e.g., "Founder")
5. Verify avatar shows initials (e.g., "SO")
6. Verify email verification badge shows

### 7. Test Image Upload
1. Click camera icon on profile image
2. Select a JPG/PNG file
3. Click upload
4. Verify image uploads (no errors)
5. Verify image displays

### 8. Test Password Reset
1. Go to Security tab
2. Enter current password
3. Click "Send Password Reset Email"
4. Verify no errors
5. Check inbox for reset email

## Troubleshooting

### If Build Fails Locally

**Error: Cannot find package 'browser-image-compression'**
```bash
cd frontend
npm install browser-image-compression --save
npm install  # Reinstall all deps
npm run build
```

**Error: Syntax error in file.jsx**
- Open the file
- Check for typos, missing commas, unmatched brackets
- Fix and save
- Run `npm run build` again

**Error: Module not found**
- Check import path is correct
- Check file exists in that path
- Try: `npm install` again

### If Build Succeeds but Vercel Deployment Fails

- Build error on Vercel usually means missing dependency
- Check `package.json` has all imports listed
- Run `npm install` locally to test
- Check console output for which package is missing
- Add missing package: `npm install <package> --save`
- Commit and push again

### If Vercel Shows "Ready" but Profile Page Still Broken

**Check 1: Browser Cache**
- Clear cache completely (Ctrl+Shift+Delete)
- Close all browser windows
- Reopen and hard refresh

**Check 2: Bundle Changed**
- Open Network tab
- Reload page
- Find first JS request (usually index-XXXXX.js)
- File name hash (XXXXX part) should be different from before
- If same hash, your new code didn't deploy

**Check 3: Console Errors**
- Open DevTools Console
- Look for red errors
- If red errors: code has runtime issue
- Check Network Authorization header
- Should be `Bearer <token>`, not `Bearer null`

**Check 4: Clear Service Worker**
- Go to DevTools → Application → Service Workers
- Click "Unregister"
- Hard refresh page

## Critical Checklist Before Push

- [ ] `npm run build` finishes without errors (no red text)
- [ ] `npm run preview` runs successfully
- [ ] Browser opens to http://localhost:4173 without crashing
- [ ] DevTools Console has ZERO red errors
- [ ] Profile page loads and shows correct user data
- [ ] Network tab shows Authorization: Bearer <token> (not null)
- [ ] Image upload works without errors
- [ ] No "IMAGE DEBUG" logs in console
- [ ] No "Decoding Firebase ID token failed" errors

## Important Notes

1. **Never push if `npm run preview` shows red console errors**
2. **Always run `npm run build` and `npm run preview` before pushing**
3. **Clear browser cache after Vercel deploys**
4. **Check Vercel dashboard shows "Ready" (green), not "Error" (red)**
5. **Hard refresh page after deployment**

## Commands Summary

```bash
# Local development
cd frontend
npm install                  # Install dependencies
npm run build               # Build for production
npm run preview             # Test production build locally

# Deploy
git add .
git commit -m "..."
git push origin main

# After Vercel deploys
# Clear cache: Ctrl+Shift+Delete
# Hard refresh: Ctrl+Shift+R
# Check DevTools for errors
```

## Expected Final Result

✅ Build succeeds locally without errors
✅ Vercel deployment shows "Ready" (green)
✅ Profile page loads with correct user data
✅ Authorization header: `Bearer <valid-token>`
✅ No auth errors in console
✅ Image upload works
✅ All features functional

**Status: Ready for deployment**
