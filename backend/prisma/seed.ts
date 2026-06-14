import { PrismaClient, UserRole, ModuleStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { BUILTIN_MODULES } from '../src/services/smartModules.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Smart Clinic Management System...');

  await prisma.auditLog.deleteMany();
  await prisma.smartAlert.deleteMany();
  await prisma.chatMessage.deleteMany();
  await prisma.smartNotification.deleteMany();
  await prisma.vaccinationRecord.deleteMany();
  await prisma.teleconsultSession.deleteMany();
  await prisma.moduleAuditLog.deleteMany();
  await prisma.smartModule.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.inventoryTransaction.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.labOrder.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.codingSuggestion.deleteMany();
  await prisma.clinicalNote.deleteMany();
  await prisma.vitalSign.deleteMany();
  await prisma.encounter.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.patientClinicLink.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.staffAssignment.deleteMany();
  await prisma.user.deleteMany();
  await prisma.department.deleteMany();
  await prisma.clinic.deleteMany();
  await prisma.organization.deleteMany();

  const org = await prisma.organization.create({
    data: {
      name: 'HealthFirst Medical Group',
      defaultLocale: 'en',
      defaultCurrency: 'USD',
      dataRegion: 'us-east',
    },
  });

  const clinicMain = await prisma.clinic.create({
    data: {
      organizationId: org.id,
      name: 'HealthFirst Main Clinic',
      address: '123 Medical Center Dr, New York, NY 10001',
      timezone: 'America/New_York',
      locale: 'en',
      currencyCode: 'USD',
    },
  });

  const clinicBranch = await prisma.clinic.create({
    data: {
      organizationId: org.id,
      name: 'HealthFirst Brooklyn Branch',
      address: '456 Atlantic Ave, Brooklyn, NY 11201',
      timezone: 'America/New_York',
      locale: 'en',
      currencyCode: 'USD',
    },
  });

  const deptCardio = await prisma.department.create({
    data: { clinicId: clinicMain.id, name: 'Cardiology', code: 'CARD' },
  });
  const deptPedia = await prisma.department.create({
    data: { clinicId: clinicMain.id, name: 'Pediatrics', code: 'PED' },
  });
  const deptLab = await prisma.department.create({
    data: { clinicId: clinicMain.id, name: 'Laboratory', code: 'LAB' },
  });
  const deptPharmacy = await prisma.department.create({
    data: { clinicId: clinicMain.id, name: 'Pharmacy', code: 'PHARM' },
  });
  const deptGeneral = await prisma.department.create({
    data: { clinicId: clinicBranch.id, name: 'General Medicine', code: 'GEN' },
  });

  const passwordHash = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.create({
    data: {
      organizationId: org.id,
      email: 'admin@healthfirst.com',
      passwordHash,
      firstName: 'Sarah',
      lastName: 'Administrator',
      phone: '+1-555-0100',
    },
  });

  const doctor = await prisma.user.create({
    data: {
      organizationId: org.id,
      email: 'doctor@healthfirst.com',
      passwordHash,
      firstName: 'James',
      lastName: 'Wilson',
      phone: '+1-555-0101',
    },
  });

  const receptionist = await prisma.user.create({
    data: {
      organizationId: org.id,
      email: 'reception@healthfirst.com',
      passwordHash,
      firstName: 'Emily',
      lastName: 'Chen',
      phone: '+1-555-0102',
    },
  });

  const nurse = await prisma.user.create({
    data: {
      organizationId: org.id,
      email: 'nurse@healthfirst.com',
      passwordHash,
      firstName: 'Maria',
      lastName: 'Rodriguez',
      phone: '+1-555-0103',
    },
  });

  const labTech = await prisma.user.create({
    data: {
      organizationId: org.id,
      email: 'lab@healthfirst.com',
      passwordHash,
      firstName: 'David',
      lastName: 'Kim',
      phone: '+1-555-0104',
    },
  });

  await prisma.staffAssignment.createMany({
    data: [
      { userId: admin.id, clinicId: clinicMain.id, role: UserRole.ADMIN },
      { userId: doctor.id, clinicId: clinicMain.id, departmentId: deptCardio.id, role: UserRole.DOCTOR },
      { userId: receptionist.id, clinicId: clinicMain.id, role: UserRole.RECEPTIONIST },
      { userId: nurse.id, clinicId: clinicMain.id, departmentId: deptCardio.id, role: UserRole.NURSE },
      { userId: labTech.id, clinicId: clinicMain.id, departmentId: deptLab.id, role: UserRole.LAB_TECH },
    ],
  });

  const patients = await Promise.all([
    prisma.patient.create({
      data: {
        organizationId: org.id,
        mrn: 'MRN-000001',
        firstName: 'John',
        lastName: 'Smith',
        email: 'john.smith@email.com',
        phone: '+1-555-1001',
        dateOfBirth: new Date('1985-03-15'),
        gender: 'Male',
        insuranceInfo: 'INS-12345-Premium',
        allergies: 'Penicillin',
      },
    }),
    prisma.patient.create({
      data: {
        organizationId: org.id,
        mrn: 'MRN-000002',
        firstName: 'Lisa',
        lastName: 'Johnson',
        email: 'lisa.j@email.com',
        phone: '+1-555-1002',
        dateOfBirth: new Date('1992-07-22'),
        gender: 'Female',
        insuranceInfo: 'INS-67890-Standard',
      },
    }),
    prisma.patient.create({
      data: {
        organizationId: org.id,
        mrn: 'MRN-000003',
        firstName: 'Robert',
        lastName: 'Williams',
        phone: '+1-555-1003',
        dateOfBirth: new Date('1978-11-08'),
        gender: 'Male',
      },
    }),
  ]);

  for (const p of patients) {
    await prisma.patientClinicLink.create({
      data: { patientId: p.id, clinicId: clinicMain.id, localMrn: p.mrn },
    });
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  const today = new Date();
  today.setHours(14, 30, 0, 0);

  await prisma.appointment.create({
    data: {
      organizationId: org.id,
      clinicId: clinicMain.id,
      departmentId: deptCardio.id,
      patientId: patients[0].id,
      doctorId: doctor.id,
      type: 'ONLINE',
      status: 'CONFIRMED',
      scheduledAt: tomorrow,
      reason: 'Follow-up for hypertension management',
      noShowRiskScore: 0.12,
    },
  });

  await prisma.appointment.create({
    data: {
      organizationId: org.id,
      clinicId: clinicMain.id,
      departmentId: deptCardio.id,
      patientId: patients[1].id,
      doctorId: doctor.id,
      type: 'TELECONSULTATION',
      status: 'CHECKED_IN',
      scheduledAt: today,
      reason: 'Chest pain evaluation',
      noShowRiskScore: 0.08,
    },
  });

  await prisma.appointment.create({
    data: {
      organizationId: org.id,
      clinicId: clinicMain.id,
      departmentId: deptPedia.id,
      patientId: patients[2].id,
      type: 'WALK_IN',
      status: 'CONFIRMED',
      scheduledAt: new Date(),
      reason: 'General checkup',
      queueNumber: 1,
    },
  });

  await prisma.inventoryItem.createMany({
    data: [
      { clinicId: clinicMain.id, sku: 'MED-001', name: 'Amoxicillin 500mg', category: 'medicine', quantity: 150, reorderLevel: 50, unit: 'tablets', expiryDate: new Date('2027-06-01') },
      { clinicId: clinicMain.id, sku: 'MED-002', name: 'Ibuprofen 400mg', category: 'medicine', quantity: 8, reorderLevel: 30, unit: 'tablets', expiryDate: new Date('2026-12-01') },
      { clinicId: clinicMain.id, sku: 'CON-001', name: 'Surgical Gloves (M)', category: 'consumable', quantity: 500, reorderLevel: 100, unit: 'pairs' },
      { clinicId: clinicMain.id, sku: 'LAB-001', name: 'CBC Reagent Kit', category: 'lab', quantity: 25, reorderLevel: 10, unit: 'kits', expiryDate: new Date('2026-09-15') },
    ],
  });

  for (const manifest of BUILTIN_MODULES) {
    const mod = await prisma.smartModule.create({
      data: {
        organizationId: org.id,
        moduleId: manifest.module_id,
        name: manifest.name,
        version: manifest.version,
        status: ModuleStatus.ACTIVE,
        manifestJson: JSON.stringify(manifest),
        scopeJson: JSON.stringify({ organization: true }),
        configJson: JSON.stringify({}),
      },
    });
    await prisma.moduleAuditLog.create({
      data: { moduleId: mod.id, action: 'ACTIVATED', actorId: admin.id, details: 'Pre-installed builtin module' },
    });
  }

  await prisma.feedback.createMany({
    data: [
      { patientId: patients[0].id, clinicId: clinicMain.id, rating: 5, comment: 'Excellent service, very professional staff!', sentiment: 'positive', themes: '["staff_behavior"]' },
      { patientId: patients[1].id, clinicId: clinicMain.id, rating: 3, comment: 'Long wait time but doctor was good', sentiment: 'neutral', themes: '["wait_time","staff_behavior"]' },
    ],
  });

  console.log('\n✅ Seed completed!\n');
  console.log('Demo accounts (password: password123):');
  console.log('  Admin:        admin@healthfirst.com');
  console.log('  Doctor:       doctor@healthfirst.com');
  console.log('  Receptionist: reception@healthfirst.com');
  console.log('  Nurse:        nurse@healthfirst.com');
  console.log('  Lab Tech:     lab@healthfirst.com');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
