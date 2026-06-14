# Smart Clinic Management System

Premium multi-branch clinic platform with AI modules, role-based dashboards, and full patient workflow.

**Live Demo:** [GitHub Pages Frontend](https://sufiyanmansoor.github.io/smart-clinic-management-system/)  
**API:** Deploy backend on [Render](https://render.com) (free tier)

---

## Features

- 5 role dashboards: Doctor, Nurse, Receptionist, Lab Tech, Admin
- 16 AI smart modules (scheduling, triage, coding, billing, chatbot, etc.)
- Multi-clinic, multi-department support
- Complete workflow: Book → Check-in → Vitals → Consult → Lab → Billing
- User Guide in Urdu/English for all staff

---

## Quick Start (Local)

### Backend
```bash
cd backend
npm install
cp .env.example .env
npm run db:setup
npm run dev
```
API: http://localhost:3001

### Frontend
```bash
cd frontend
npm install
npm run dev
```
App: http://localhost:5173

### Demo Login (password: `password123`)
| Role | Email |
|------|-------|
| Admin | admin@healthfirst.com |
| Doctor | doctor@healthfirst.com |
| Receptionist | reception@healthfirst.com |
| Nurse | nurse@healthfirst.com |
| Lab Tech | lab@healthfirst.com |

**User Guide:** http://localhost:5173/help

---

## Deploy to GitHub + Live Website

**Live site:** https://sufiyanmansoor.github.io/smart-clinic-management-system/

### Step 1: Push to GitHub
Already deployed at: https://github.com/SufiyanMansoor/smart-clinic-management-system

### Step 2: Redeploy Frontend (manual)
```powershell
.\scripts\deploy-pages.ps1
# With backend URL after Render deploy:
.\scripts\deploy-pages.ps1 -ApiUrl "https://smart-clinic-api.onrender.com"
```

### Step 2b: Auto-deploy via GitHub Actions (optional)
Run once in terminal (workflow scope chahiye):
```bash
gh auth refresh -h github.com -s workflow
git add .github/workflows/
git commit -m "Add CI and Pages workflows"
git push origin main
```
Then: GitHub repo → **Settings** → **Pages** → Source: **GitHub Actions**

### Step 3: Deploy Backend on Render (Free)
1. Go to [render.com](https://render.com) → Sign up with GitHub
2. **New** → **Blueprint** → Connect repo `smart-clinic-management-system`
3. Set environment variable `CORS_ORIGINS`:
   ```
   https://sufiyanmansoor.github.io,http://localhost:5173
   ```
4. Deploy — copy API URL (e.g. `https://smart-clinic-api.onrender.com`)

### Step 4: Connect Frontend to Backend
Redeploy frontend with API URL:
```powershell
.\scripts\deploy-pages.ps1 -ApiUrl "https://smart-clinic-api.onrender.com"
```
Or add GitHub secret `VITE_API_URL` and use Actions workflow.

### Step 5: CORS on Render
Already set in Step 3. Verify in Render dashboard → Environment.

---

## Production Security

- Change all demo passwords before real use
- Set strong `JWT_SECRET` on Render (auto-generated)
- Use HTTPS only in production
- Rate limiting enabled (200 req/15min per IP)

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | SQLite (Prisma ORM) |
| Auth | JWT + RBAC |
| Deploy | GitHub Pages + Render |

---

## License

MIT
