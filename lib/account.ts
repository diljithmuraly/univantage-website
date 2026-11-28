import { redirect } from 'next/navigation';
import { serverClient } from './supabase';

export type Profile = { id: string; role: 'parent' | 'student' | 'school'; full_name: string; phone: string | null; country: string };

/** The signed-in family/school member, or a redirect to sign in. */
export async function requireAccount() {
  const db = await serverClient();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect('/account/login');
  const { data: profile } = await db.from('profiles').select('*').eq('id', data.user.id).maybeSingle();
  return { db, user: data.user, profile: (profile as Profile | null) || { id: data.user.id, role: 'parent', full_name: '', phone: null, country: 'INTL' } };
}

export function money(amount: number | string, currency: string) {
  const n = Number(amount) || 0;
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-GB', { style: 'currency', currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString()}`;
  }
}

export const dateText = (d?: string | null) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

export const DOC_KINDS = {
  passport: { label: 'Passport bio page', help: 'Valid at least six months after return. A clear photo or scan.' },
  photo: { label: 'Passport photograph', help: 'Recent, white background.' },
  local: { label: 'Country document', help: '' }
} as const;

export const FORM_KINDS = ['consent', 'allergy', 'medical'] as const;
export type FormKind = (typeof FORM_KINDS)[number];

export type Question = { k: string; label: string; type: 'text' | 'textarea' | 'select' | 'yesno'; options?: string[]; required?: boolean };

export const FORMS: Record<FormKind, { title: string; questions: Question[] }> = {
  consent: {
    title: 'Parent consent letter',
    questions: [
      { k: 'relationship', label: 'Relationship to student', type: 'select', options: ['Father', 'Mother', 'Legal guardian'], required: true },
      { k: 'emergency_phone', label: 'Mobile in an emergency', type: 'text', required: true },
      { k: 'second_contact', label: 'Second emergency contact (name and phone)', type: 'text' }
    ]
  },
  allergy: {
    title: 'Allergy declaration',
    questions: [
      { k: 'has_allergies', label: 'Does your child have any food or medicine allergies?', type: 'yesno', required: true },
      { k: 'allergies', label: 'If yes, what are they and how severe?', type: 'textarea' },
      { k: 'epipen', label: 'Do they carry an adrenaline auto-injector (EpiPen)?', type: 'yesno' },
      { k: 'diet', label: 'Dietary preference', type: 'select', options: ['No preference', 'Vegetarian', 'Vegan', 'Jain', 'Halal', 'Other'], required: true }
    ]
  },
  medical: {
    title: 'Medical conditions form',
    questions: [
      { k: 'conditions', label: 'Medical conditions we should know about (write “None” if none)', type: 'textarea', required: true },
      { k: 'medicines', label: 'Medicines your child will bring, with doses', type: 'textarea' },
      { k: 'doctor', label: 'Family doctor (name and phone)', type: 'text' },
      { k: 'insurance_notes', label: 'Anything else the travel manager should know?', type: 'textarea' }
    ]
  }
};

export function fillConsent(template: string, v: { student: string; destination: string; cohort: string }) {
  return template.replace(/\{student\}/g, v.student).replace(/\{destination\}/g, v.destination).replace(/\{cohort\}/g, v.cohort);
}
