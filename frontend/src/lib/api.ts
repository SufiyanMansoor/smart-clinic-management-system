const API_ROOT = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';
const API_BASE = `${API_ROOT}/v1`;

export type UserRole = 'DOCTOR' | 'RECEPTIONIST' | 'NURSE' | 'LAB_TECH' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  clinicId: string;
  clinicName?: string;
  departmentId?: string;
  departmentName?: string;
  organizationId: string;
  organizationName?: string;
}

class ApiClient {
  private token: string | null = localStorage.getItem('scms_token');

  setToken(token: string | null) {
    this.token = token;
    if (token) localStorage.setItem('scms_token', token);
    else localStorage.removeItem('scms_token');
  }

  getToken() {
    return this.token;
  }

  async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const json = await res.json();
    if (!res.ok) throw new Error(json.errors?.[0]?.message || 'Request failed');
    return json.data ?? json;
  }

  login(email: string, password: string) {
    return this.request<{ token: string; user: User; clinics: unknown[] }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  getMe() {
    return this.request<User>('/auth/me');
  }

  getDashboardStats() {
    return this.request<Record<string, number>>('/dashboard-stats') as Promise<{
      todayAppointments: number;
      checkedIn: number;
      completed: number;
      pendingLabs: number;
      lowStockItems: number;
      activeModules: number;
      todayRevenue: number;
    }>;
  }

  getClinics() {
    return this.request<unknown[]>('/clinics');
  }

  getDepartments(clinicId?: string) {
    return this.request<Record<string, unknown>[]>(`/departments${clinicId ? `?clinicId=${clinicId}` : ''}`);
  }

  getStaff(clinicId?: string) {
    return this.request<Record<string, unknown>[]>(`/staff${clinicId ? `?clinicId=${clinicId}` : ''}`);
  }

  searchPatients(q: string) {
    return this.request<Record<string, unknown>[]>(`/patients/search?q=${encodeURIComponent(q)}`);
  }

  getPatient(id: string) {
    return this.request<unknown>(`/patients/${id}`);
  }

  createPatient(data: Record<string, unknown>) {
    return this.request<unknown>('/patients', { method: 'POST', body: JSON.stringify(data) });
  }

  getAppointments(params?: { date?: string; status?: string }) {
    const qs = new URLSearchParams(params as Record<string, string>).toString();
    return this.request<Record<string, unknown>[]>(`/appointments${qs ? `?${qs}` : ''}`);
  }

  createAppointment(data: Record<string, unknown>) {
    return this.request<unknown>('/appointments', { method: 'POST', body: JSON.stringify(data) });
  }

  checkInAppointment(id: string) {
    return this.request<unknown>(`/appointments/${id}/check-in`, { method: 'POST' });
  }

  suggestSlots(data: { patientId: string; doctorId: string; date: string }) {
    return this.request<Record<string, unknown>[]>('/appointments/suggest-slots', { method: 'POST', body: JSON.stringify(data) });
  }

  startEncounter(appointmentId: string) {
    return this.request<Record<string, unknown>>('/encounters', { method: 'POST', body: JSON.stringify({ appointmentId }) });
  }

  getEncounter(id: string) {
    return this.request<unknown>(`/encounters/${id}`);
  }

  recordVitals(encounterId: string, data: Record<string, unknown>) {
    return this.request<unknown>(`/encounters/${encounterId}/vitals`, { method: 'POST', body: JSON.stringify(data) });
  }

  saveNote(encounterId: string, content: string, source = 'manual') {
    return this.request<unknown>(`/encounters/${encounterId}/notes`, {
      method: 'POST',
      body: JSON.stringify({ content, source }),
    });
  }

  voiceNote(encounterId: string, transcript: string) {
    return this.request<unknown>(`/encounters/${encounterId}/notes/voice`, {
      method: 'POST',
      body: JSON.stringify({ transcript }),
    });
  }

  suggestCoding(encounterId: string) {
    return this.request<Record<string, unknown>[]>(`/encounters/${encounterId}/coding/suggest`, { method: 'POST' });
  }

  signEncounter(encounterId: string) {
    return this.request<unknown>(`/encounters/${encounterId}/sign`, { method: 'POST' });
  }

  createLabOrder(encounterId: string, data: Record<string, unknown>) {
    return this.request<unknown>(`/encounters/${encounterId}/lab-orders`, { method: 'POST', body: JSON.stringify(data) });
  }

  createInvoice(encounterId: string, data: Record<string, unknown>) {
    return this.request<unknown>(`/encounters/${encounterId}/invoice`, { method: 'POST', body: JSON.stringify(data) });
  }

  getLabOrders(status?: string) {
    return this.request<Record<string, unknown>[]>(`/lab/orders${status ? `?status=${status}` : ''}`);
  }

  submitLabResults(id: string, data: Record<string, unknown>) {
    return this.request<unknown>(`/lab/orders/${id}/results`, { method: 'POST', body: JSON.stringify(data) });
  }

  verifyLabOrder(id: string) {
    return this.request<unknown>(`/lab/orders/${id}/verify`, { method: 'POST' });
  }

  getInventory() {
    return this.request<Record<string, unknown>[]>('/inventory/items');
  }

  getModules() {
    return this.request<Record<string, unknown>[]>('/modules');
  }

  uploadModule(manifest: Record<string, unknown>) {
    return this.request<unknown>('/modules/upload', {
      method: 'POST',
      body: JSON.stringify({ manifest }),
    });
  }

  validateModule(id: string) {
    return this.request<unknown>(`/modules/${id}/validate`, { method: 'POST' });
  }

  activateModule(id: string, scope?: Record<string, unknown>) {
    return this.request<unknown>(`/modules/${id}/activate`, {
      method: 'POST',
      body: JSON.stringify({ scope: scope || { organization: true } }),
    });
  }

  deactivateModule(id: string) {
    return this.request<unknown>(`/modules/${id}/deactivate`, { method: 'POST' });
  }

  checkEligibility(insuranceId: string) {
    return this.request<unknown>('/billing/eligibility/check', {
      method: 'POST',
      body: JSON.stringify({ insuranceId }),
    });
  }

  submitFeedback(data: Record<string, unknown>) {
    return this.request<unknown>('/billing/feedback', { method: 'POST', body: JSON.stringify(data) });
  }

  getSentimentAnalytics(clinicId?: string) {
    return this.request<unknown>(`/billing/analytics/sentiment${clinicId ? `?clinicId=${clinicId}` : ''}`);
  }

  recordPayment(data: Record<string, unknown>) {
    return this.request<unknown>('/billing/payments', { method: 'POST', body: JSON.stringify(data) });
  }

  // Smart Features Hub
  getSmartFeatures() {
    return this.request<Record<string, unknown>[]>('/smart/features');
  }

  runTriage(data: Record<string, unknown>) {
    return this.request<Record<string, unknown>>('/smart/triage', { method: 'POST', body: JSON.stringify(data) });
  }

  checkDrugInteraction(data: Record<string, unknown>) {
    return this.request<Record<string, unknown>>('/smart/drug-interaction', { method: 'POST', body: JSON.stringify(data) });
  }

  startTeleconsult(data: Record<string, unknown>) {
    return this.request<Record<string, unknown>>('/smart/teleconsult/start', { method: 'POST', body: JSON.stringify(data) });
  }

  endTeleconsult(data: Record<string, unknown>) {
    return this.request<Record<string, unknown>>('/smart/teleconsult/end', { method: 'POST', body: JSON.stringify(data) });
  }

  predictChronicRisk(data: Record<string, unknown>) {
    return this.request<Record<string, unknown>>('/smart/chronic-risk', { method: 'POST', body: JSON.stringify(data) });
  }

  sendReminder(data: Record<string, unknown>) {
    return this.request<Record<string, unknown>>('/smart/reminders', { method: 'POST', body: JSON.stringify(data) });
  }

  getReminders() {
    return this.request<Record<string, unknown>[]>('/smart/reminders');
  }

  analyzeRadiology(data: Record<string, unknown>) {
    return this.request<Record<string, unknown>>('/smart/radiology/analyze', { method: 'POST', body: JSON.stringify(data) });
  }

  getRevenueForecast() {
    return this.request<Record<string, unknown>>('/smart/revenue-forecast');
  }

  chatbotMessage(data: Record<string, unknown>) {
    return this.request<Record<string, unknown>>('/smart/chatbot', { method: 'POST', body: JSON.stringify(data) });
  }

  getChatHistory() {
    return this.request<Record<string, unknown>[]>('/smart/chatbot/history');
  }

  generateVaccinationSchedule(patientId: string) {
    return this.request<Record<string, unknown>[]>('/smart/vaccinations/schedule', { method: 'POST', body: JSON.stringify({ patientId }) });
  }

  getVaccinations(patientId?: string) {
    return this.request<Record<string, unknown>[]>(`/smart/vaccinations${patientId ? `?patientId=${patientId}` : ''}`);
  }

  markVaccineGiven(id: string) {
    return this.request<Record<string, unknown>>(`/smart/vaccinations/${id}/given`, { method: 'PATCH' });
  }

  checkFraud(data: Record<string, unknown>) {
    return this.request<Record<string, unknown>>('/smart/fraud-check', { method: 'POST', body: JSON.stringify(data) });
  }

  getSmartAlerts() {
    return this.request<Record<string, unknown>[]>('/smart/alerts');
  }

  acknowledgeAlert(id: string) {
    return this.request<Record<string, unknown>>(`/smart/alerts/${id}/acknowledge`, { method: 'PATCH' });
  }
}

export const api = new ApiClient();
