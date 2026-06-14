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

### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: Smart Clinic Management System"
gh repo create smart-clinic-management-system --public --source=. --push
```

### Step 2: Enable GitHub Pages
1. GitHub repo → **Settings** → **Pages**
2. Source: **GitHub Actions**
3. Push to `main` branch — workflow auto-deploys frontend

Live URL: `https://YOUR_USERNAME.github.io/smart-clinic-management-system/`

### Step 3: Deploy Backend on Render (Free)
1. Go to [render.com](https://render.com) → New → **Blueprint**
2. Connect your GitHub repo — uses `render.yaml` automatically
3. After deploy, copy API URL (e.g. `https://smart-clinic-api.onrender.com`)

### Step 4: Connect Frontend to Backend
1. GitHub repo → **Settings** → **Secrets and variables** → **Actions**
2. Add secret: `VITE_API_URL` = `https://smart-clinic-api.onrender.com`
3. Re-run deploy workflow (Actions → Deploy Frontend → Run workflow)

### Step 5: CORS on Render
In Render dashboard → Environment → set:
```
CORS_ORIGINS=https://YOUR_USERNAME.github.io,http://localhost:5173
```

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
