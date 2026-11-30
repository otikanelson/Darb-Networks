# STEP 8: Secrets Removal & Git History Purging

## ⚠️ CRITICAL SECURITY ISSUE

The following types of secrets are currently exposed in git history:

### Exposed Secret Categories
1. **Database Credentials**
   - Database host, port, username
   - **Database password (EXPOSED)**

2. **Firebase Private Key** 
   - Full RSA private key in FIREBASE_PRIVATE_KEY env var **(EXPOSED)**
   - Project ID and service account email

3. **SMTP/Email Credentials**
   - Email account credentials if ever filled in

4. **API Keys & Secrets**
   - Cloudinary API secrets
   - Any third-party service credentials

## Commits with Exposed Secrets

Based on git history search, the following commits contain .env files:
- `2e75e393217c` - Remove env files from git tracking (but files existed in prior commits)
- `3526d654b6b5` - Earlier commit with .env
- `596374fa774b` - Earlier commit with .env
- `9f8bd157` - Initial commit with .env

## Remediation Steps

### IMMEDIATE ACTION REQUIRED (Do before production deployment)

1. **Rotate all exposed credentials:**
   - Create new Firebase service account with new private key
   - Change TiDB Cloud database password
   - Create new SMTP credentials
   - Regenerate Cloudinary API keys

2. **Purge from git history:**
   ```bash
   # Install git-filter-repo if not installed
   pip install git-filter-repo
   
   # Remove .env files from all commits
   git filter-repo --path backend/.env --invert-paths
   git filter-repo --path backend/.env.production --invert-paths
   git filter-repo --path backend/.env.development --invert-paths
   git filter-repo --path frontend/.env --invert-paths
   git filter-repo --path frontend/.env.production --invert-paths
   git filter-repo --path frontend/.env.development --invert-paths
   
   # Force push (after verifying no important history is lost)
   git push origin main --force
   ```

3. **After purging:**
   - Add .gitignore entries (already done):
     ```
     .env
     .env.local
     .env.production
     .env.development
     backend/.env*
     frontend/.env*
     *firebase-adminsdk*.json
     ```
   - Run `git log --all --full-history -- "**/.env" ` to verify files removed
   - Should return no results

### Setup for Developers

1. **Firebase Setup:**
   - Create new service account in Firebase Console
   - Download JSON credentials
   - Convert to environment variables or save as `backend/firebase-adminsdk.json`
   - Update `.env` with new credentials

2. **Database Setup:**
   - Create new database credentials in TiDB Cloud
   - Update DB_PASSWORD in .env with new credentials

3. **Email Setup:**
   - Set up SMTP credentials (Gmail, SendGrid, etc.)
   - Update SMTP_* variables in .env

4. **Cloudinary Setup:**
   - Create Cloudinary account
   - Get API credentials
   - Update CLOUDINARY_* variables in .env

### Local .env Example

Create `backend/.env` with structure (do NOT commit):
```
# Database Credentials (replace with your actual new credentials)
DB_HOST=<your-new-db-host>
DB_PORT=4000
DB_USER=<your-new-db-user>
DB_PASSWORD=<your-new-secure-password>
DB_NAME=darb_network
DB_SSL=true
DB_POOL=1

# Firebase Credentials (replace with your new service account)
FIREBASE_PROJECT_ID=<your-new-project-id>
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-*@<project>.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n<your-new-private-key>\n-----END PRIVATE KEY-----\n"

PORT=5000
NODE_ENV=development

ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

# Email Credentials
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=<your-new-email>
SMTP_PASSWORD=<your-new-app-password>

# Cloudinary Credentials
CLOUDINARY_NAME=<your-new-name>
CLOUDINARY_API_KEY=<your-new-api-key>
CLOUDINARY_API_SECRET=<your-new-secret>
```

## Prevention

1. **Pre-commit Hook** (Added at `.git/hooks/pre-commit`)
   - Scans for common secret patterns before commit
   - Rejects commits containing potential secrets
   - Can be bypassed with `--no-verify` if necessary

2. **Environment Variable Only**
   - Never commit any .env files
   - Use base64-encoded credentials for Vercel/production deployment

3. **Secret Scanning Tools**
   - Install `git-secrets` or `detect-secrets` for additional scanning
   - Use GitHub/GitLab secret scanning features
   - Enable code scanning in repository settings

4. **Code Review**
   - Team review to catch accidental commits
   - Policy: .env files are NEVER committed
   - Review commits before pushing

## Verification

After running git-filter-repo:

```bash
# Verify .env files are removed from history
git log --all --full-history -- "**/.env"
# Should return no results

# Check for any remaining hardcoded credentials in code
git log --all -p | grep -i "password\|api_key\|secret" | wc -l
# Should be minimal false positives only in documentation

# Verify .gitignore is working
git status | grep ".env"
# Should show nothing
```

## Documentation

- Added to `.gitignore`: All .env files, Firebase JSON, secrets
- Added this guide: `STEP8_SECRETS_REMOVAL.md`
- Added pre-commit hook: `.git/hooks/pre-commit`
- Added summary: `SECURITY_HARDENING_COMPLETE.md`

## Security Checklist

- [ ] All exposed credentials rotated (new FB key, new DB password, etc.)
- [ ] Git history purged with `git-filter-repo`
- [ ] Force push completed
- [ ] Developers updated with new credential setup process
- [ ] `.gitignore` verified to prevent future commits
- [ ] Pre-commit hooks tested and working
- [ ] GitHub/GitLab secret scanning enabled
- [ ] Team notified of rotation and policy changes
- [ ] Old credentials archived in secure location
- [ ] New rotation procedure documented

