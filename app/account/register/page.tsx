import AccountShell from '@/components/AccountShell';
import { RegisterForm } from '@/components/auth/AccountForms';
import { getMarket } from '@/lib/content';

export default async function Register({ searchParams }: { searchParams: Promise<{ school?: string }> }) {
  const country = await getMarket();
  const { school } = await searchParams;
  return (
    <AccountShell signedIn={false}>
      <p className="eyebrow">BEGIN YOUR JOURNEY</p>
      <h1 className="serif acc-title">Create your account.</h1>
      <p className="acc-lead">Parents book and manage each child’s trip. Students see their itinerary. Schools reserve places and follow their cohort.</p>
      {school && <p className="note" style={{ marginBottom: 30, maxWidth: 680 }}>Your school invited you. Its code <b>{school.toUpperCase()}</b> will be added when you add your child.</p>}
      <RegisterForm country={country} schoolCode={school} />
    </AccountShell>
  );
}
