export type StaffRole = 'owner' | 'editor' | 'enquiries' | 'operations';
export type Area = 'content' | 'enquiries' | 'operations' | 'staff';

export const ROLE_LABELS: Record<StaffRole, string> = {
  owner: 'Owner — everything, including staff',
  editor: 'Editor — website pages, programs, media',
  enquiries: 'Enquiries — leads only',
  operations: 'Operations — bookings, schools, payments, leads'
};

const ACCESS: Record<Area, StaffRole[]> = {
  content: ['owner', 'editor'],
  enquiries: ['owner', 'enquiries', 'operations'],
  operations: ['owner', 'operations'],
  staff: ['owner']
};

export const canUse = (role: StaffRole | null, area: Area) => !!role && ACCESS[area].includes(role);
