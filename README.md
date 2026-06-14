# Smart Clinic Management System

Premium multi-branch clinic platform with AI modules, role-based dashboards, and full patient workflow — Nurse, Receptionist, Doctor, Lab Tech aur Admin ke liye alag dashboards.

---

## Live Links

| Resource | URL |
|----------|-----|
| **Live Website** | https://sufiyanmansoor.github.io/smart-clinic-management-system/ |
| **User Guide (public)** | https://sufiyanmansoor.github.io/smart-clinic-management-system/help |
| **GitHub Repository** | https://github.com/SufiyanMansoor/smart-clinic-management-system |
| **Backend API** | Render par deploy karein — neeche steps hain |

> **Note:** Live site par login tabhi kaam karega jab backend Render par deploy ho. Abhi frontend live hai; backend deploy ke baad full demo chalega.

---

## Demo Login

Password sab accounts ke liye: **`password123`**

| Role | Email | Dashboard |
|------|-------|-----------|
| Admin | admin@healthfirst.com | Administration — modules, settings |
| Doctor | doctor@healthfirst.com | Clinician Portal — consult, coding |
| Receptionist | reception@healthfirst.com | Front Desk — book, check-in |
| Nurse | nurse@healthfirst.com | Nursing Station — vitals, inventory |
| Lab Tech | lab@healthfirst.com | Lab & Imaging — orders, results |

Live site par **Quick Login** buttons se seedha apni role select kar sakte hain.

---

## Features

### Core Workflow
- Multi-clinic, multi-department support
- Full patient journey: **Book → Check-in → Vitals → Consult → Lab → Billing**
- Appointments, patients, encounters, lab queue, inventory, billing

### 5 Role Dashboards
Har role ka apna themed sidebar aur permissions:
- **Doctor** — consultation, notes, coding, lab orders
- **Nurse** — vitals, inventory, appointments
- **Receptionist** — booking, check-in, patients
- **Lab Tech** — lab orders, results, verification
- **Admin** — smart modules, org-wide control

### 16 AI Smart Modules
Smart Features Hub (`/smart`) se access:
- AI scheduling & slot suggestions
- Patient triage
- Drug interaction checker
- Teleconsult (start/end sessions)
- Chronic disease risk prediction
- Appointment reminders
- Radiology analysis
- Revenue forecast
- AI chatbot
- Vaccination schedule
- Fraud detection
- Smart alerts
- Medical coding suggestions
- Voice notes
- Sentiment analytics
- Eligibility check

### User Guide (Urdu + English)
- Public guide: `/help` — login ki zaroorat nahi
- Logged-in guide: `/guide` — sidebar se
- Har role ki step-by-step instructions
- Din bhar ka kaam aur masail hal sections

### Premium UX
- Toast notifications (success / error)
- Role-themed UI colors
- Offline server warning banner
- Loading screens aur responsive design

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, Tailwind CSS, React Router |
| Backend | Node.js, Express, TypeScript |
| Database | SQLite + Prisma ORM |
| Auth | JWT + 5-role RBAC |
| Security | Helmet, CORS, compression, rate limiting |
| Deploy | GitHub Pages (frontend) + Render (backend) |

---

## Quick Start (Local)

### Prerequisites
- Node.js 18+
- npm

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
npm run db:setup
npm run dev
```
API: http://localhost:3001  
Health check: http://localhost:3001/health

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
App: http://localhost:5173  
User Guide: http://localhost:5173/help

### 3. Login
Upar wale demo accounts use karein — password: `password123`

---

## Project Structure

```
smart-clinic-management-system/
├── backend/          # Express API, Prisma, smart modules
│   ├── src/routes/   # auth, patients, appointments, lab, billing, smart
│   ├── prisma/       # schema, seed data
│   └── render.yaml   # Render deploy config
├── frontend/         # React + Vite app
│   └── src/
│       ├── pages/    # Dashboard, Login, Smart Hub, Guide, etc.
│       ├── data/     # userGuide.ts (Urdu/English)
│       └── lib/      # api, auth, toast
├── scripts/
│   └── deploy-pages.ps1   # GitHub Pages deploy script
└── .github/workflows/     # CI + auto Pages deploy (optional)
```

---

## Deploy — Live Website + Backend

### Frontend (GitHub Pages) — Already Live

Live URL: **https://sufiyanmansoor.github.io/smart-clinic-management-system/**

Redeploy karne ke liye (Windows PowerShell):
```powershell
.\scripts\deploy-pages.ps1
```

Backend connect karne ke baad:
```powershell
.\scripts\deploy-pages.ps1 -ApiUrl "https://smart-clinic-api.onrender.com"
```

### Backend (Render — Free Tier)

1. [render.com](https://render.com) par GitHub se sign up karein
2. **New → Blueprint** → repo `smart-clinic-management-system` connect karein
3. `render.yaml` automatically use hoga
4. Environment variable set karein:
   ```
   CORS_ORIGINS=https://sufiyanmansoor.github.io,http://localhost:5173
   ```
5. Deploy complete hone ke baad API URL copy karein
6. Frontend dubara deploy karein:
   ```powershell
   .\scripts\deploy-pages.ps1 -ApiUrl "YOUR_RENDER_API_URL"
   ```

### Auto-Deploy via GitHub Actions (Optional)

Workflow files repo mein hain. Push ke liye ek baar ye chalayein:
```bash
gh auth refresh -h github.com -s workflow
git add .github/workflows/
git commit -m "Add CI and Pages workflows"
git push origin main
```

Phir: GitHub repo → **Settings → Pages → Source: GitHub Actions**

GitHub secret add karein: `VITE_API_URL` = apna Render API URL

---

## Production Security

- Demo passwords production mein **zaroor change** karein
- Render par `JWT_SECRET` auto-generate hota hai — manually mat likhein
- HTTPS only in production
- Rate limiting: 200 requests / 15 min per IP
- Login brute-force protection: 20 attempts / 15 min

---

## API Endpoints (Overview)

| Route | Description |
|-------|-------------|
| `GET /health` | Server + DB health check |
| `POST /v1/auth/login` | Staff login |
| `GET /v1/auth/me` | Current user |
| `/v1/patients` | Patient CRUD + search |
| `/v1/appointments` | Booking, check-in, slots |
| `/v1/encounters` | Consultation, vitals, notes |
| `/v1/lab` | Lab orders & results |
| `/v1/inventory` | Stock management |
| `/v1/billing` | Invoices, payments |
| `/v1/modules` | Smart module management |
| `/v1/smart` | All 16 AI features |

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Live site par login fail | Backend Render par deploy karein, phir `-ApiUrl` ke saath redeploy |
| "Backend server offline" banner | Render service start karein ya local backend `npm run dev` |
| CORS error | Render par `CORS_ORIGINS` mein GitHub Pages URL add karein |
| Local API connect nahi | Backend port 3001 check karein, frontend proxy auto configured hai |

---

## License

MIT

---

**Made by [SufiyanMansoor](https://github.com/SufiyanMansoor)**
