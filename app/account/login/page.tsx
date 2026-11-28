import AccountShell from '@/components/AccountShell';
import { LoginForm } from '@/components/auth/AccountForms';

export default function AccountLogin() {
  return (
    <AccountShell signedIn={false}>
      <div className="split end">
        <div>
          <p className="eyebrow">WELCOME BACK</p>
          <h1 className="serif acc-title">Sign in.</h1>
          <p className="acc-lead">Your bookings, documents, payments and trip updates, in one place. For parents, students and schools.</p>
        </div>
        <LoginForm />
      </div>
    </AccountShell>
  );
}
