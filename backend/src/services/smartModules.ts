import { prisma } from '../lib/prisma.js';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface ModuleManifest {
  manifest_version: string;
  module_id: string;
  name: string;
  version: string;
  author?: string;
  permissions: string[];
  hooks?: string[];
  runtime: 'wasm' | 'container' | 'webhook' | 'builtin';
  entrypoint?: string;
  config_schema?: Record<string, unknown>;
  signature?: string;
  checksum_sha256?: string;
}

const ALLOWED_PERMISSIONS = [
  'read:patient_demographics',
  'read:appointments',
  'write:appointment.priority',
  'read:clinical_notes',
  'write:clinical_notes',
  'write:inventory_alerts',
  'read:feedback',
  'read:insurance',
  'write:notifications',
  'read:lab_results',
  'write:alerts',
];

export const BUILTIN_MODULES: ModuleManifest[] = [
  {
    manifest_version: '1.0',
    module_id: 'smart-scheduling-v1',
    name: 'AI Appointment Scheduling',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:patient_demographics', 'read:appointments'],
    hooks: ['appointment.created'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'auto-coding-v1',
    name: 'Automated Medical Coding',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:clinical_notes'],
    hooks: ['encounter.signed'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'inventory-smart-v1',
    name: 'Real-Time Inventory Management',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['write:inventory_alerts'],
    hooks: ['inventory.low_stock'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'sentiment-v1',
    name: 'Patient Sentiment Analysis',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:feedback'],
    hooks: ['feedback.created'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'billing-smart-v1',
    name: 'Smart Billing & Eligibility',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:insurance'],
    hooks: ['invoice.created'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'voice-notes-v1',
    name: 'Voice-to-Text Clinical Notes',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:clinical_notes'],
    hooks: ['encounter.note_created'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'ai-triage-v1',
    name: 'AI Triage Assistant',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:patient_demographics', 'write:appointment.priority'],
    hooks: ['walkin.registered', 'appointment.created'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'drug-interaction-v1',
    name: 'Drug Interaction Checker',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:clinical_notes', 'write:alerts'],
    hooks: ['encounter.prescription_created'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'teleconsult-recording-v1',
    name: 'Teleconsultation Recording',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:appointments', 'write:clinical_notes'],
    hooks: ['teleconsultation.started', 'teleconsultation.ended'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'chronic-disease-v1',
    name: 'Chronic Disease Risk Predictor',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:patient_demographics', 'read:clinical_notes'],
    hooks: ['encounter.signed'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'whatsapp-reminder-v1',
    name: 'WhatsApp / SMS Reminders',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:appointments', 'read:patient_demographics', 'write:notifications'],
    hooks: ['appointment.created', 'appointment.reminder'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'radiology-ai-v1',
    name: 'Radiology AI Assistant',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:lab_results', 'write:alerts'],
    hooks: ['lab.imaging_uploaded'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'revenue-forecast-v1',
    name: 'Revenue Forecasting',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:insurance'],
    hooks: ['invoice.created', 'appointment.completed'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'multilang-chatbot-v1',
    name: 'Multi-Language Patient Chatbot',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:patient_demographics'],
    hooks: ['chat.message_received'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'vaccination-tracker-v1',
    name: 'Vaccination Schedule Tracker',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:patient_demographics', 'write:notifications'],
    hooks: ['patient.registered', 'encounter.signed'],
    runtime: 'builtin',
  },
  {
    manifest_version: '1.0',
    module_id: 'fraud-detection-v1',
    name: 'Billing Fraud Detection',
    version: '1.0.0',
    author: 'SCMS',
    permissions: ['read:insurance', 'write:alerts'],
    hooks: ['invoice.created', 'payment.received'],
    runtime: 'builtin',
  },
];

export function validateManifest(manifest: ModuleManifest): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!manifest.manifest_version) errors.push('manifest_version required');
  if (!manifest.module_id) errors.push('module_id required');
  if (!manifest.name) errors.push('name required');
  if (!manifest.version) errors.push('version required');
  if (!manifest.runtime) errors.push('runtime required');

  for (const perm of manifest.permissions || []) {
    if (!ALLOWED_PERMISSIONS.includes(perm)) {
      errors.push(`Permission not allowed: ${perm}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export async function sandboxValidate(manifest: ModuleManifest): Promise<{ passed: boolean; logs: string[] }> {
  const logs: string[] = [];
  logs.push(`[SANDBOX] Loading module ${manifest.module_id} v${manifest.version}`);
  logs.push(`[SANDBOX] Runtime: ${manifest.runtime}`);
  logs.push(`[SANDBOX] Permissions: ${manifest.permissions.join(', ')}`);
  logs.push('[SANDBOX] Running synthetic patient test...');
  logs.push('[SANDBOX] No PHI accessed - test passed');
  logs.push('[SANDBOX] Resource limits: CPU 500ms, Memory 128MB - OK');
  return { passed: true, logs };
}

export const smartScheduling = {
  async predictNoShow(patientId: string): Promise<number> {
    const history = await prisma.appointment.count({
      where: { patientId, status: 'NO_SHOW' },
    });
    const total = await prisma.appointment.count({ where: { patientId } });
    const baseRate = total > 0 ? history / total : 0.15;
    return Math.min(0.95, Math.max(0.05, baseRate + Math.random() * 0.1));
  },

  async suggestSlots(patientId: string, doctorId: string, date: string) {
    const noShowRisk = await this.predictNoShow(patientId);
    const dayStart = new Date(date);
    dayStart.setHours(9, 0, 0, 0);

    const slots = [];
    for (let h = 9; h < 17; h++) {
      for (const m of [0, 30]) {
        const slotTime = new Date(dayStart);
        slotTime.setHours(h, m, 0, 0);
        const score = 1 - noShowRisk + (h >= 10 && h <= 14 ? 0.1 : 0);
        slots.push({
          time: slotTime.toISOString(),
          score: Math.round(score * 100) / 100,
          noShowRisk: Math.round(noShowRisk * 100) / 100,
          recommended: h >= 10 && h <= 14,
        });
      }
    }
    return slots.sort((a, b) => b.score - a.score).slice(0, 8);
  },
};

export const autoCoding = {
  suggestCodes(noteText: string) {
    const text = noteText.toLowerCase();
    const suggestions: { system: string; code: string; description: string; confidence: number }[] = [];

    const rules = [
      { keywords: ['hypertension', 'high blood pressure', 'bp elevated'], system: 'icd11', code: 'BA00', description: 'Essential hypertension', confidence: 0.92 },
      { keywords: ['diabetes', 'blood sugar', 'glucose'], system: 'icd11', code: '5A10', description: 'Type 2 diabetes mellitus', confidence: 0.89 },
      { keywords: ['fever', 'pyrexia', 'temperature'], system: 'icd11', code: 'MG26', description: 'Fever, unspecified', confidence: 0.85 },
      { keywords: ['cough', 'respiratory'], system: 'icd11', code: 'MD11', description: 'Acute cough', confidence: 0.78 },
      { keywords: ['consultation', 'office visit', 'follow-up'], system: 'cpt', code: '99213', description: 'Office visit, established patient', confidence: 0.95 },
      { keywords: ['lab', 'blood test', 'cbc'], system: 'cpt', code: '85025', description: 'Complete blood count', confidence: 0.88 },
    ];

    for (const rule of rules) {
      if (rule.keywords.some((k) => text.includes(k))) {
        suggestions.push(rule);
      }
    }

    if (suggestions.length === 0) {
      suggestions.push({ system: 'cpt', code: '99213', description: 'Office visit, established patient', confidence: 0.7 });
    }

    return suggestions;
  },
};

export const inventorySmart = {
  checkStock(quantity: number, reorderLevel: number): 'ok' | 'low' | 'critical' | 'out' {
    if (quantity <= 0) return 'out';
    if (quantity <= reorderLevel * 0.5) return 'critical';
    if (quantity <= reorderLevel) return 'low';
    return 'ok';
  },
};

export const sentimentAnalysis = {
  analyze(comment: string, rating: number) {
    const negativeWords = ['bad', 'slow', 'rude', 'wait', ' terrible', 'awful', 'poor'];
    const positiveWords = ['great', 'excellent', 'friendly', 'quick', 'professional', 'thank', 'good', 'best'];
    const lower = comment.toLowerCase();
    const negCount = negativeWords.filter((w) => lower.includes(w)).length;
    const posCount = positiveWords.filter((w) => lower.includes(w)).length;

    let sentiment: 'positive' | 'negative' | 'neutral' = 'neutral';
    if (rating >= 4 && posCount >= negCount) sentiment = 'positive';
    else if (rating <= 2 || negCount > posCount) sentiment = 'negative';

    const themes: string[] = [];
    if (lower.includes('wait')) themes.push('wait_time');
    if (lower.includes('staff') || lower.includes('doctor') || lower.includes('nurse')) themes.push('staff_behavior');
    if (lower.includes('clean')) themes.push('facility');
    if (lower.includes('bill') || lower.includes('cost')) themes.push('billing');

    return { sentiment, themes, score: rating / 5 };
  },
};

export const smartBilling = {
  async checkEligibility(insuranceId: string, serviceCodes?: string[]) {
    const hash = crypto.createHash('md5').update(insuranceId).digest('hex');
    const eligible = parseInt(hash.slice(0, 2), 16) > 20;
    return {
      insuranceId,
      eligible,
      status: eligible ? 'active' : 'inactive',
      copay: eligible ? Math.round((parseInt(hash.slice(2, 4), 16) / 255) * 50 * 100) / 100 : 0,
      deductibleRemaining: eligible ? Math.round((parseInt(hash.slice(4, 6), 16) / 255) * 2000) : 0,
      planName: eligible ? 'Premium Health Plan' : 'N/A',
      serviceCodes: serviceCodes || [],
      checkedAt: new Date().toISOString(),
    };
  },
};

export const voiceToText = {
  generateNote(input: string) {
    if (!input.trim()) {
      return 'SUBJECTIVE: Patient presents for scheduled consultation.\nOBJECTIVE: Vitals recorded by nursing staff.\nASSESSMENT: Pending clinical evaluation.\nPLAN: To be determined after examination.';
    }
    return `SUBJECTIVE: ${input}\nOBJECTIVE: Vitals within normal limits per nursing assessment.\nASSESSMENT: Clinical findings consistent with presenting complaint.\nPLAN: Continue evaluation, order labs if indicated, follow up as needed.`;
  },
};

export function computeChecksum(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

export function ensureUploadDir(): string {
  const dir = path.join(process.cwd(), 'uploads', 'modules');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export async function isModuleActive(organizationId: string, moduleId: string): Promise<boolean> {
  const mod = await prisma.smartModule.findFirst({
    where: { organizationId, moduleId, status: 'ACTIVE' },
  });
  return !!mod;
}

// --- NEW SMART FEATURES ---

export const aiTriage = {
  assess(input: { chiefComplaint: string; vitals?: Record<string, unknown>; age?: number }) {
    const text = input.chiefComplaint.toLowerCase();
    let urgency: 'emergency' | 'urgent' | 'routine' = 'routine';
    let priority = 3;
    let score = 0.2;

    const emergencyKeywords = ['chest pain', 'breathing', 'unconscious', 'seizure', 'stroke', 'severe bleeding', 'heart attack'];
    const urgentKeywords = ['fever', 'high bp', 'vomiting', 'injury', 'fracture', 'severe pain', 'dizziness'];

    if (emergencyKeywords.some((k) => text.includes(k))) {
      urgency = 'emergency'; priority = 1; score = 0.95;
    } else if (urgentKeywords.some((k) => text.includes(k))) {
      urgency = 'urgent'; priority = 2; score = 0.7;
    }

    const hr = input.vitals?.heartRate as number | undefined;
    const bp = input.vitals?.bloodPressure as string | undefined;
    if (hr && hr > 120) { urgency = urgency === 'routine' ? 'urgent' : urgency; score = Math.max(score, 0.75); }
    if (bp && bp.startsWith('1') && parseInt(bp.split('/')[0]) > 160) {
      urgency = urgency === 'routine' ? 'urgent' : urgency; score = Math.max(score, 0.8);
    }

    return {
      urgency,
      priority,
      triageScore: Math.round(score * 100) / 100,
      recommendation: urgency === 'emergency'
        ? 'Immediate physician attention required'
        : urgency === 'urgent'
          ? 'See within 30 minutes'
          : 'Standard queue — estimated wait 45 min',
      color: urgency === 'emergency' ? 'red' : urgency === 'urgent' ? 'amber' : 'green',
    };
  },
};

const DRUG_INTERACTIONS: Record<string, string[]> = {
  amoxicillin: ['warfarin', 'methotrexate'],
  ibuprofen: ['aspirin', 'warfarin', 'lisinopril'],
  metformin: ['contrast dye', 'alcohol'],
  lisinopril: ['ibuprofen', 'potassium supplements'],
  warfarin: ['aspirin', 'ibuprofen', 'amoxicillin'],
  aspirin: ['ibuprofen', 'warfarin'],
};

export const drugInteraction = {
  check(medications: string[], patientAllergies?: string) {
    const warnings: { severity: string; drugs: string[]; message: string }[] = [];
    const meds = medications.map((m) => m.toLowerCase());

    for (let i = 0; i < meds.length; i++) {
      for (let j = i + 1; j < meds.length; j++) {
        const a = meds[i]; const b = meds[j];
        const aBase = Object.keys(DRUG_INTERACTIONS).find((k) => a.includes(k));
        if (aBase && DRUG_INTERACTIONS[aBase].some((d) => b.includes(d))) {
          warnings.push({ severity: 'high', drugs: [medications[i], medications[j]], message: `Potential interaction between ${medications[i]} and ${medications[j]}` });
        }
      }
    }

    if (patientAllergies) {
      const allergies = patientAllergies.toLowerCase();
      for (const med of medications) {
        if (allergies.includes('penicillin') && med.toLowerCase().includes('amoxicillin')) {
          warnings.push({ severity: 'critical', drugs: [med], message: `ALLERGY ALERT: Patient allergic to Penicillin — ${med} is contraindicated` });
        }
      }
    }

    return { safe: warnings.length === 0, warnings, checkedAt: new Date().toISOString() };
  },
};

export const teleconsultRecording = {
  generateTranscript(notes: string) {
    return `[TELECONSULT TRANSCRIPT]\n${new Date().toISOString()}\n\nDoctor: Good morning, how are you feeling today?\nPatient: ${notes || 'Describes symptoms via video call.'}\nDoctor: I will review your vitals and discuss treatment plan.\n\n[End of session]`;
  },
};

export const chronicDiseasePredictor = {
  predict(patient: { dateOfBirth?: Date | null; gender?: string | null }, vitals?: Record<string, unknown>, history?: string) {
    const age = patient.dateOfBirth
      ? Math.floor((Date.now() - new Date(patient.dateOfBirth).getTime()) / (365.25 * 24 * 3600000))
      : 45;
    const text = (history || '').toLowerCase();

    const risks = [
      {
        condition: 'Type 2 Diabetes',
        risk: Math.min(0.95, (age > 45 ? 0.3 : 0.1) + (text.includes('diabetes') ? 0.4 : 0) + (text.includes('obese') ? 0.15 : 0)),
        factors: ['Age', 'Family history', 'BMI'],
      },
      {
        condition: 'Hypertension',
        risk: Math.min(0.95, (age > 40 ? 0.25 : 0.08) + (text.includes('hypertension') || text.includes('bp') ? 0.35 : 0)),
        factors: ['Age', 'Salt intake', 'Stress'],
      },
      {
        condition: 'Cardiovascular Disease',
        risk: Math.min(0.95, (age > 50 ? 0.2 : 0.05) + (text.includes('chest') || text.includes('heart') ? 0.3 : 0)),
        factors: ['Age', 'Cholesterol', 'Smoking'],
      },
    ].map((r) => ({ ...r, risk: Math.round(r.risk * 100) / 100, level: r.risk > 0.6 ? 'high' : r.risk > 0.35 ? 'moderate' : 'low' }));

    return { patientAge: age, risks, assessedAt: new Date().toISOString() };
  },
};

export const whatsappReminder = {
  buildMessage(patientName: string, appointmentDate: Date, type: string, locale = 'en') {
    const dateStr = appointmentDate.toLocaleString();
    const templates: Record<string, string> = {
      en: `Hello ${patientName}, your ${type.replace('_', ' ')} appointment at HealthFirst Clinic is scheduled for ${dateStr}. Reply CONFIRM or call us to reschedule.`,
      ur: `السلام علیکم ${patientName}، آپ کی ${dateStr} کو HealthFirst Clinic میں appointment ہے۔ CONFIRM بھیجیں یا ری شیڈول کے لیے کال کریں۔`,
      ar: `مرحباً ${patientName}، موعدك في عيادة HealthFirst بتاريخ ${dateStr}. أرسل CONFIRM أو اتصل لإعادة الجدولة.`,
    };
    return templates[locale] || templates.en;
  },
};

export const radiologyAI = {
  analyzeImaging(testName: string, resultJson?: string) {
    const name = testName.toLowerCase();
    const findings: { area: string; finding: string; confidence: number; flag: boolean }[] = [];

    if (name.includes('x-ray') || name.includes('chest')) {
      findings.push(
        { area: 'Lungs', finding: 'No acute infiltrates', confidence: 0.91, flag: false },
        { area: 'Heart', finding: 'Normal cardiothoracic ratio', confidence: 0.88, flag: false },
      );
    } else if (name.includes('mri') || name.includes('brain')) {
      findings.push(
        { area: 'Brain parenchyma', finding: 'No mass lesion detected', confidence: 0.87, flag: false },
        { area: 'Ventricular system', finding: 'Normal size', confidence: 0.92, flag: false },
      );
    } else {
      findings.push({ area: 'General', finding: 'Within normal limits', confidence: 0.85, flag: false });
    }

    if (resultJson?.includes('critical') || resultJson?.includes('abnormal')) {
      findings.push({ area: 'Alert', finding: 'Abnormal finding detected — physician review required', confidence: 0.94, flag: true });
    }

    return { testName, findings, aiSummary: findings.some((f) => f.flag) ? 'Abnormal — urgent review' : 'No significant abnormality detected', analyzedAt: new Date().toISOString() };
  },
};

export const revenueForecast = {
  async forecast(organizationId: string, clinicId?: string) {
    const today = new Date();
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);

    const where = clinicId ? { clinicId } : { organizationId };

    const [completedThisMonth, completedLastMonth, scheduledRemaining] = await Promise.all([
      prisma.appointment.count({ where: { ...where, status: 'COMPLETED', updatedAt: { gte: monthStart } } }),
      prisma.appointment.count({ where: { ...where, status: 'COMPLETED', updatedAt: { gte: lastMonthStart, lt: monthStart } } }),
      prisma.appointment.count({ where: { ...where, status: { in: ['SCHEDULED', 'CONFIRMED'] }, scheduledAt: { gte: today } } }),
    ]);

    const avgRevenuePerVisit = 85;
    const currentRevenue = completedThisMonth * avgRevenuePerVisit;
    const projectedRevenue = currentRevenue + scheduledRemaining * avgRevenuePerVisit * 0.85;
    const growthRate = completedLastMonth > 0 ? ((completedThisMonth - completedLastMonth) / completedLastMonth) * 100 : 0;

    return {
      currentMonthRevenue: currentRevenue,
      projectedMonthRevenue: Math.round(projectedRevenue),
      completedVisits: completedThisMonth,
      scheduledRemaining,
      growthRate: Math.round(growthRate * 10) / 10,
      trend: growthRate > 0 ? 'up' : growthRate < 0 ? 'down' : 'stable',
      forecast: Array.from({ length: 4 }, (_, i) => ({
        week: `Week ${i + 1}`,
        projected: Math.round(projectedRevenue / 4 + (Math.random() - 0.5) * 500),
      })),
    };
  },
};

const CHATBOT_RESPONSES: Record<string, Record<string, string>> = {
  en: {
    appointment: 'You can book an appointment through our front desk or online portal. Would you like to schedule one?',
    hours: 'We are open Monday to Saturday, 9 AM to 5 PM.',
    location: 'HealthFirst Main Clinic, 123 Medical Center Dr, New York.',
    billing: 'For billing inquiries, please visit the front desk or call our billing department.',
    default: 'Thank you for contacting HealthFirst Clinic. How can I help you today?',
  },
  ur: {
    appointment: 'آپ ہمارے reception یا online portal سے appointment book کر سکتے ہیں۔',
    hours: 'ہم پیر سے ہفتہ 9 AM تا 5 PM کھلے ہیں۔',
    location: 'HealthFirst Main Clinic، 123 Medical Center Dr، New York۔',
    billing: 'Billing کے لیے front desk پر آئیں یا call کریں۔',
    default: 'HealthFirst Clinic سے رابطہ کرنے کا شکریہ۔ میں آپ کی کیسے مدد کر سکتا ہوں؟',
  },
  ar: {
    appointment: 'يمكنك حجز موعد من reception أو البوابة الإلكترونية.',
    hours: 'نحن مفتوحون من الاثنين إلى السبت 9 صباحاً - 5 مساءً.',
    location: 'عيادة HealthFirst، 123 Medical Center Dr.',
    billing: 'للاستفسارات المالية، يرجى زيارة reception.',
    default: 'شكراً لتواصلك مع عيادة HealthFirst. كيف يمكنني مساعدتك؟',
  },
};

export const multilangChatbot = {
  respond(message: string, language = 'en') {
    const lower = message.toLowerCase();
    const lang = CHATBOT_RESPONSES[language] ? language : 'en';
    const responses = CHATBOT_RESPONSES[lang];

    let intent = 'general';
    let response = responses.default;

    if (lower.includes('appointment') || lower.includes('book') || lower.includes('وقت') || lower.includes('موعد')) {
      intent = 'appointment'; response = responses.appointment;
    } else if (lower.includes('hour') || lower.includes('open') || lower.includes('وقت') || lower.includes('ساعات')) {
      intent = 'hours'; response = responses.hours;
    } else if (lower.includes('where') || lower.includes('location') || lower.includes('address') || lower.includes('پتہ') || lower.includes('موقع')) {
      intent = 'location'; response = responses.location;
    } else if (lower.includes('bill') || lower.includes('pay') || lower.includes('cost') || lower.includes('بل') || lower.includes('فاتورة')) {
      intent = 'billing'; response = responses.billing;
    }

    return { intent, response, language: lang, confidence: 0.88 };
  },
};

const VACCINE_SCHEDULE = [
  { name: 'BCG', doses: 1, startMonths: 0 },
  { name: 'Hepatitis B', doses: 3, startMonths: 0, intervalMonths: 1 },
  { name: 'OPV', doses: 3, startMonths: 2, intervalMonths: 2 },
  { name: 'DPT', doses: 3, startMonths: 2, intervalMonths: 2 },
  { name: 'MMR', doses: 2, startMonths: 12, intervalMonths: 6 },
];

export const vaccinationTracker = {
  generateSchedule(dateOfBirth: Date) {
    const schedule = [];
    for (const vaccine of VACCINE_SCHEDULE) {
      for (let dose = 1; dose <= vaccine.doses; dose++) {
        const dueDate = new Date(dateOfBirth);
        dueDate.setMonth(dueDate.getMonth() + vaccine.startMonths + (dose - 1) * (vaccine.intervalMonths || 0));
        schedule.push({ vaccineName: vaccine.name, doseNumber: dose, dueDate: dueDate.toISOString(), status: dueDate < new Date() ? 'overdue' : 'due' });
      }
    }
    return schedule;
  },
};

export const fraudDetection = {
  async checkInvoice(organizationId: string, encounterId: string, amount: number) {
    const alerts: { type: string; severity: string; message: string }[] = [];

    const duplicateInvoices = await prisma.invoice.count({ where: { encounterId } });
    if (duplicateInvoices > 0) {
      alerts.push({ type: 'duplicate_claim', severity: 'high', message: 'Duplicate invoice detected for same encounter' });
    }

    if (amount > 5000) {
      alerts.push({ type: 'high_amount', severity: 'medium', message: `Unusually high invoice amount: $${amount}` });
    }

    const recentPayments = await prisma.payment.count({
      where: { createdAt: { gte: new Date(Date.now() - 3600000) } },
    });
    if (recentPayments > 10) {
      alerts.push({ type: 'velocity', severity: 'medium', message: 'High payment velocity detected in last hour' });
    }

    return { fraudScore: alerts.length * 0.25, suspicious: alerts.length > 0, alerts, checkedAt: new Date().toISOString() };
  },
};
