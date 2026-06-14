import { UserRole } from '../lib/api';

export interface GuideStep {
  step: number;
  title: string;
  titleUr: string;
  detail: string;
  detailUr: string;
  menu?: string;
  button?: string;
}

export interface RoleGuide {
  role: UserRole;
  label: string;
  labelUr: string;
  email: string;
  password: string;
  color: string;
  sidebarItems: string[];
  dailyWork: string;
  dailyWorkUr: string;
  steps: GuideStep[];
  dosDonts: { do: string; dont: string }[];
}

export const LOGIN_INFO = {
  url: 'http://localhost:5173',
  password: 'password123',
};

export const HOW_TO_RUN = {
  firstTime: [
    { step: 1, title: 'Backend install karein', cmd: 'cd backend', cmd2: 'npm install', cmd3: 'npm run db:setup' },
    { step: 2, title: 'Frontend install karein', cmd: 'cd frontend', cmd2: 'npm install' },
  ],
  daily: [
    { step: 1, title: 'Pehla Terminal — Server chalayein', cmd: 'cd backend', cmd2: 'npm run dev', note: 'Jab tak "Smart Clinic API running" na dikhe, band mat karein' },
    { step: 2, title: 'Doosra Terminal — App chalayein', cmd: 'cd frontend', cmd2: 'npm run dev', note: 'Browser mein http://localhost:5173 khulega' },
    { step: 3, title: 'Browser kholen', cmd: 'http://localhost:5173', note: 'Apna email aur password se login karein' },
  ],
};

export const ALL_ROLE_GUIDES: RoleGuide[] = [
  {
    role: 'RECEPTIONIST',
    label: 'Receptionist / Front Desk Staff',
    labelUr: 'ریسپشنسٹ / فرنٹ ڈیسک',
    email: 'reception@healthfirst.com',
    password: 'password123',
    color: 'emerald',
    sidebarItems: ['Dashboard', 'Appointments', 'Book Appointment', 'Patients', 'User Guide', 'Smart Features'],
    dailyWork: 'Patients register karna, appointments book karna, check-in karna, billing',
    dailyWorkUr: 'مریض رجسٹر، اپائنٹمنٹ بک، چیک اِن، بلنگ',
    steps: [
      { step: 1, title: 'Login karein', titleUr: 'لاگ اِن', detail: 'Browser mein http://localhost:5173 kholen. Email: reception@healthfirst.com, Password: password123', detailUr: 'براؤزر کھولیں، اپنا email/password ڈالیں، Sign In دبائیں', menu: 'Login Page', button: 'Sign In' },
      { step: 2, title: 'Dashboard dekhein', titleUr: 'ڈیش بورڈ', detail: 'Login ke baad Dashboard khulega. Yahan aaj ke appointments, checked-in patients aur revenue dikhega.', detailUr: 'لاگ اِن کے بعد پہلا صفحہ — آج کے مریض اور اپائنٹمنٹ نظر آئیں گے', menu: 'Dashboard' },
      { step: 3, title: 'Naya patient register karein', titleUr: 'نیا مریض', detail: 'Sidebar → Patients → "Register Patient" button dabayein. Naam, phone, email, insurance bharein → Register.', detailUr: 'Patients پر جائیں، Register Patient دبائیں، فارم بھریں', menu: 'Patients', button: 'Register Patient' },
      { step: 4, title: 'Patient dhoondein', titleUr: 'مریض تلاش', detail: 'Patients page par search box mein naam, MRN ya phone likhein → Search dabayein.', detailUr: 'نام یا فون نمبر سے سرچ کریں', menu: 'Patients', button: 'Search' },
      { step: 5, title: 'Appointment book karein', titleUr: 'اپائنٹمنٹ بک', detail: 'Sidebar → Book Appointment. Patient select karein → type (Online/Walk-in/Tele) → doctor → date → AI slots → insurance check → Confirm.', detailUr: 'Book Appointment سے step by step بک کریں', menu: 'Book Appointment', button: 'Confirm Booking' },
      { step: 6, title: 'Walk-in patient', titleUr: 'واک اِن', detail: 'Book Appointment mein type "Walk-in" select karein. System auto queue number dega.', detailUr: 'واک اِن مریض کے لیے فوری نمبر ملے گا', menu: 'Book Appointment' },
      { step: 7, title: 'Patient Check-In karein', titleUr: 'چیک اِن', detail: 'Jab patient clinic aaye: Sidebar → Appointments → us patient ki row mein "Check In" button dabayein. Status "CHECKED_IN" ho jayega — nurse ko notify hoga.', detailUr: 'مریض آئے تو Appointments میں Check In دبائیں', menu: 'Appointments', button: 'Check In' },
      { step: 8, title: 'Appointments list dekhein', titleUr: 'اپائنٹمنٹ لسٹ', detail: 'Appointments page par date select karke aaj ki list dekhein. Status colors: CONFIRMED = aane wala, CHECKED_IN = andar hai, COMPLETED = ho gaya.', detailUr: 'تاریخ بدل کر کسی بھی دن کی لسٹ دیکھیں', menu: 'Appointments' },
      { step: 9, title: 'WhatsApp reminder bhejein', titleUr: 'یاد دہانی', detail: 'Sidebar → Smart Features → WhatsApp/SMS tab → appointment select karein → Send Reminder. (Appointment book par auto bhi jata hai)', detailUr: 'Smart Features سے reminder بھیجیں', menu: 'Smart Features', button: 'Send WhatsApp Reminder' },
      { step: 10, title: 'Logout karein', titleUr: 'لاگ آؤٹ', detail: 'Kaam khatam hone par sidebar ke neeche "Sign Out" dabayein.', detailUr: 'کام ختم ہو تو Sign Out کریں', button: 'Sign Out' },
    ],
    dosDonts: [
      { do: 'Har patient ka phone number zaroor likhein', dont: 'Bina check-in ke patient andar na bhejein' },
      { do: 'Walk-in ko turant queue number dein', dont: 'Galat patient ki appointment cancel na karein' },
    ],
  },
  {
    role: 'NURSE',
    label: 'Nurse / Paramedical Staff',
    labelUr: 'نرس / پیرامیڈیکل',
    email: 'nurse@healthfirst.com',
    password: 'password123',
    color: 'teal',
    sidebarItems: ['Dashboard', 'Appointments', 'Patients', 'Inventory', 'User Guide', 'Smart Features'],
    dailyWork: 'Triage, vitals record karna, patient doctor ke liye tayyar karna',
    dailyWorkUr: 'ٹرائیاژ، وائٹلز، مریض تیار کرنا',
    steps: [
      { step: 1, title: 'Login karein', titleUr: 'لاگ اِن', detail: 'Email: nurse@healthfirst.com, Password: password123', detailUr: 'نرس account سے لاگ اِن', menu: 'Login Page', button: 'Sign In' },
      { step: 2, title: 'Checked-in patients dekhein', titleUr: 'چیک اِن مریض', detail: 'Dashboard par "Checked In" count aur schedule dekhein. Jo patients CHECKED_IN hain unka ilaaj shuru karein.', detailUr: 'ڈیش بورڈ پر checked-in مریض دیکھیں', menu: 'Dashboard' },
      { step: 3, title: 'Consultation shuru karein', titleUr: 'کنسلٹیشن', detail: 'Dashboard ya Appointments se checked-in patient par "Start" ya "Consult" button dabayein.', detailUr: 'Start/Consult بٹن دبائیں', menu: 'Appointments', button: 'Consult' },
      { step: 4, title: 'Vitals record karein', titleUr: 'وائٹلز', detail: 'Step 1 — Vitals & Triage: Blood Pressure, Heart Rate, Temperature, SpO2, Weight bharein. Chief Complaint likhein (patient ki shikayat).', detailUr: 'BP، نبض، درجہ حرارت، SpO2، وزن بھریں', button: 'Save Vitals' },
      { step: 5, title: 'AI Triage auto chalega', titleUr: 'AI ٹرائیاژ', detail: 'Vitals save karte hi system AI Triage chalata hai — EMERGENCY / URGENT / ROUTINE batata hai. Message mein dikhega.', detailUr: 'وائٹلز save پر AI urgency بتائے گا' },
      { step: 6, title: 'Allergies confirm karein', titleUr: 'الرجی', detail: 'Patient ki allergies check karein (Patients page se profile dekhein). Penicillin allergy ho to doctor ko batayein.', detailUr: 'الرجی ضرور چیک کریں', menu: 'Patients' },
      { step: 7, title: 'Inventory se saman lein', titleUr: 'انوینٹری', detail: 'Agar gloves, syringe wagaira chahiye: Sidebar → Inventory. Low stock red/yellow mein dikhega.', detailUr: 'Inventory سے سامان دیکھیں', menu: 'Inventory' },
      { step: 8, title: 'Doctor ko handoff', titleUr: 'ڈاکٹر کو بھیجیں', detail: 'Vitals save hone ke baad doctor apne dashboard se patient dekh sakta hai. Aap Step 2 par nahi jaoge — ye doctor ka kaam hai.', detailUr: 'وائٹلز save کے بعد ڈاکٹر کو مریض مل جائے گا' },
      { step: 9, title: 'Smart Features — Triage', titleUr: 'سمارٹ فیچر', detail: 'Sidebar → Smart Features → AI Triage tab se manually bhi triage test kar sakte hain.', detailUr: 'Smart Features سے AI Triage', menu: 'Smart Features' },
      { step: 10, title: 'Logout', titleUr: 'لاگ آؤٹ', detail: 'Shift khatam → Sign Out', detailUr: 'Sign Out کریں', button: 'Sign Out' },
    ],
    dosDonts: [
      { do: 'Har patient ke vitals zaroor record karein', dont: 'Bina vitals ke doctor ke paas na bhejein' },
      { do: 'Emergency triage par foran doctor ko batayein', dont: 'Chief complaint khali na chhodein' },
    ],
  },
  {
    role: 'DOCTOR',
    label: 'Doctor / Clinician',
    labelUr: 'ڈاکٹر',
    email: 'doctor@healthfirst.com',
    password: 'password123',
    color: 'blue',
    sidebarItems: ['Dashboard', 'Appointments', 'Patients', 'Lab Queue', 'User Guide', 'Smart Features'],
    dailyWork: 'Consultation, notes, prescription, lab orders, sign encounter',
    dailyWorkUr: 'معائنہ، نوٹس، نسخہ، لیب آرڈر',
    steps: [
      { step: 1, title: 'Login karein', titleUr: 'لاگ اِن', detail: 'Email: doctor@healthfirst.com, Password: password123', detailUr: 'ڈاکٹر account', button: 'Sign In' },
      { step: 2, title: 'Aaj ki queue dekhein', titleUr: 'آج کی قطار', detail: 'Dashboard par apne patients dikhenge. No-show risk % bhi dikhta hai (AI). CHECKED_IN wale pehle dekhein.', detailUr: 'ڈیش بورڈ پر آج کے مریض', menu: 'Dashboard' },
      { step: 3, title: 'Consultation shuru', titleUr: 'کنسلٹ', detail: 'Checked-in patient par "Start" dabayein. Nurse ke diye vitals pehle se nazar aayenge.', detailUr: 'Consult/Start دبائیں', button: 'Start' },
      { step: 4, title: 'Clinical notes likhein', titleUr: 'کلینیکل نوٹ', detail: 'Step 2 — Notes: Type karein YA voice box mein likhein → "Convert to SOAP Note" dabayein. AI automatic SOAP format banata hai.', detailUr: 'نوٹ لکھیں یا voice سے SOAP بنائیں', button: 'Convert to SOAP Note' },
      { step: 5, title: 'AI Medical Coding', titleUr: 'میڈیکل کوڈ', detail: 'Step 3 — "Generate Code Suggestions" dabayein. ICD-11 aur CPT codes aayenge. Accept/edit karein.', detailUr: 'AI سے ICD/CPT codes', button: 'Generate Code Suggestions' },
      { step: 6, title: 'Lab test order', titleUr: 'لیب ٹیسٹ', detail: 'Step 4 — test name likhein (jaise "Complete Blood Count") → Order dabayein. Lab tech ko queue mein jayega.', detailUr: 'Lab order دیں', button: 'Order' },
      { step: 7, title: 'Prescription', titleUr: 'نسخہ', detail: 'Medication likhte waqt system auto Drug Interaction check karta hai. Warning aaye to medicine badlein.', detailUr: 'دوائی لکھیں — interaction auto check' },
      { step: 8, title: 'Sign & Complete', titleUr: 'سائن', detail: 'Step 5 — "Sign & Complete Consultation" dabayein. Record lock ho jayega, appointment COMPLETED.', detailUr: 'Sign کر کے مکمل کریں', button: 'Sign & Complete' },
      { step: 9, title: 'Lab results dekhein', titleUr: 'لیب رزلٹ', detail: 'Sidebar → Lab Queue se verified results dekh sakte hain.', detailUr: 'Lab Queue میں نتائج', menu: 'Lab Queue' },
      { step: 10, title: 'Teleconsultation', titleUr: 'ٹیلی کنسلٹ', detail: 'Tele appointment ke liye: Smart Features → Teleconsult → Start Session → End & Transcript.', detailUr: 'Smart Features سے video consult', menu: 'Smart Features' },
    ],
    dosDonts: [
      { do: 'Sign karne se pehle notes aur codes review karein', dont: 'Bina sign kiye agla patient na lein' },
      { do: 'Drug interaction warning seriously lein', dont: 'Allergic patient ko contraindicated drug na dein' },
    ],
  },
  {
    role: 'LAB_TECH',
    label: 'Lab Technician',
    labelUr: 'لیب ٹیکنیشن',
    email: 'lab@healthfirst.com',
    password: 'password123',
    color: 'purple',
    sidebarItems: ['Dashboard', 'Lab Queue', 'Inventory', 'User Guide', 'Smart Features'],
    dailyWork: 'Lab orders process karna, results enter karna, verify karna',
    dailyWorkUr: 'لیب آرڈر، نتائج، تصدیق',
    steps: [
      { step: 1, title: 'Login karein', titleUr: 'لاگ اِن', detail: 'Email: lab@healthfirst.com, Password: password123', detailUr: 'لیب account', button: 'Sign In' },
      { step: 2, title: 'Pending orders dekhein', titleUr: 'پینڈنگ آرڈر', detail: 'Sidebar → Lab Queue. Doctor ke bheje hue tests yahan aate hain. Status PENDING = abhi karna hai.', detailUr: 'Lab Queue کھولیں', menu: 'Lab Queue' },
      { step: 3, title: 'Sample collect karein', titleUr: 'نمونہ', detail: 'Patient se sample lein. System mein abhi sample ID optional hai — Enter Results mein daal sakte hain.', detailUr: 'نمونہ لیں' },
      { step: 4, title: 'Results enter karein', titleUr: 'نتائج', detail: 'Pending test par "Enter Results" → result JSON ya values bharein. Critical ho to checkbox lagayein → Submit.', detailUr: 'Enter Results → Submit', button: 'Submit Results' },
      { step: 5, title: 'Radiology AI use karein', titleUr: 'ریڈیولوجی AI', detail: 'X-Ray/MRI ke liye: Smart Features → Radiology AI → test select → Analyze. AI findings suggest karega.', detailUr: 'Smart Features → Radiology AI', menu: 'Smart Features' },
      { step: 6, title: 'Verify karein', titleUr: 'تصدیق', detail: 'Results submit ke baad "Verify" dabayein. Tab doctor aur patient record mein results jayenge.', detailUr: 'Verify دبائیں', button: 'Verify' },
      { step: 7, title: 'Inventory check', titleUr: 'انوینٹری', detail: 'Lab reagents (CBC kit wagaira) Inventory page par dekhein. Low stock par admin ko batayein.', detailUr: 'Inventory چیک کریں', menu: 'Inventory' },
      { step: 8, title: 'Logout', titleUr: 'لاگ آؤٹ', detail: 'Sign Out', detailUr: 'Sign Out', button: 'Sign Out' },
    ],
    dosDonts: [
      { do: 'Critical values par foran doctor ko phone karein', dont: 'Verify kiye bina results release na karein' },
      { do: 'Har test ka sample ID note karein', dont: 'Galat patient ka result enter na karein' },
    ],
  },
  {
    role: 'ADMIN',
    label: 'Clinic Admin / Owner',
    labelUr: 'ایڈمن / مالک',
    email: 'admin@healthfirst.com',
    password: 'password123',
    color: 'slate',
    sidebarItems: ['Dashboard', 'Appointments', 'Book Appointment', 'Patients', 'Lab Queue', 'Inventory', 'Smart Modules', 'User Guide', 'Smart Features'],
    dailyWork: 'Poori clinic monitor karna, reports, staff, modules, inventory',
    dailyWorkUr: 'پوری کلینک کی نگرانی',
    steps: [
      { step: 1, title: 'Login karein', titleUr: 'لاگ اِن', detail: 'Email: admin@healthfirst.com, Password: password123 — sab pages access hain.', detailUr: 'ایڈمن account — full access', button: 'Sign In' },
      { step: 2, title: 'Executive Dashboard', titleUr: 'ڈیش بورڈ', detail: 'Revenue, appointments, no-show rate, active modules, low stock — sab ek jagah.', detailUr: 'تمام KPIs ایک جگہ', menu: 'Dashboard' },
      { step: 3, title: 'Revenue forecast', titleUr: 'آمدنی', detail: 'Smart Features → Revenue AI → Generate Forecast. Mahine ki projected income dikhegi.', detailUr: 'Smart Features → Revenue', menu: 'Smart Features' },
      { step: 4, title: 'Smart alerts dekhein', titleUr: 'الرٹس', detail: 'Smart Features → Smart Alerts. Triage emergency, fraud, drug warnings yahan aate hain.', detailUr: 'Smart Alerts چیک کریں', menu: 'Smart Features' },
      { step: 5, title: 'Inventory manage', titleUr: 'انوینٹری', detail: 'Inventory page — low stock items red/amber mein. Reorder karein.', detailUr: 'Inventory manage', menu: 'Inventory' },
      { step: 6, title: 'Smart Modules', titleUr: 'ماڈیول', detail: 'Sidebar → Smart Modules. 16 AI features active hain. Naya module: Upload → Validate → Activate.', detailUr: 'Modules manage', menu: 'Smart Modules' },
      { step: 7, title: 'Staff accounts', titleUr: 'اسٹاف', detail: 'Har staff ko apna email/password dein (neeche table dekhein). Wo apni role ki guide follow karein.', detailUr: 'ہر staff کو الگ login' },
      { step: 8, title: 'Software band karna', titleUr: 'بند کرنا', detail: 'Dono terminals mein Ctrl+C dabayein (backend aur frontend). Agli subah phir npm run dev chalayein.', detailUr: 'Terminal میں Ctrl+C' },
      { step: 9, title: 'Chatbot test', titleUr: 'چیٹ بوٹ', detail: 'Smart Features → Chatbot — Urdu/English/Arabic mein test karein.', detailUr: 'Chatbot test', menu: 'Smart Features' },
      { step: 10, title: 'User Guide sab ko dein', titleUr: 'گائیڈ', detail: 'Staff ko batayein: Login ke baad sidebar → User Guide. Har role ki alag guide hai.', detailUr: 'User Guide staff کو دکھائیں', menu: 'User Guide' },
    ],
    dosDonts: [
      { do: 'Roz subah dono servers start karein', dont: 'Production mein password123 use na karein — badal dein' },
      { do: 'Smart alerts daily check karein', dont: 'Module bina validate kiye activate na karein' },
    ],
  },
];

export const DAILY_CLINIC_FLOW = [
  { time: 'Subah 9:00', role: 'Admin/Receptionist', action: 'Software start karein (backend + frontend), login karein' },
  { time: '9:00–10:00', role: 'Receptionist', action: 'Walk-in register, appointments check-in' },
  { time: '10:00–13:00', role: 'Nurse → Doctor', action: 'Vitals → Consultation → Prescription/Lab orders' },
  { time: '10:00–16:00', role: 'Lab Tech', action: 'Lab orders process, results verify' },
  { time: '13:00–17:00', role: 'Receptionist', action: 'Billing, reminders, naye appointments' },
  { time: 'Sham', role: 'Admin', action: 'Dashboard review, alerts check, Sign Out' },
];

export const COMMON_PROBLEMS = [
  { problem: 'Login nahi ho raha', solution: 'Backend chal raha hai? Terminal mein "npm run dev" backend folder mein. Password: password123' },
  { problem: 'Page blank / error', solution: 'Frontend bhi chalao: frontend folder mein "npm run dev". Browser refresh karein.' },
  { problem: 'Patient nahi mil raha', solution: 'Patients → Search mein naam ya phone try karein. Naya ho to Register Patient.' },
  { problem: 'Check In button nahi hai', solution: 'Sirf Receptionist/Admin ko dikhta hai. Status CONFIRMED hona chahiye.' },
  { problem: 'Consult button nahi hai', solution: 'Patient pehle Check-In hona chahiye. Nurse/Doctor ko dikhega.' },
];
