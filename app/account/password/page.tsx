import AccountShell from '@/components/AccountShell';
import { PasswordForm } from '@/components/auth/AccountForms';

export default function AccountPassword() {
  return (
    <AccountShell>
      <p className="eyebrow">YOUR ACCOUNT</p>
      <h1 className="serif acc-title">Choose a password.</h1>
      <p className="acc-lead">At least 8 characters. You will use it with your email to sign in.</p>
      <PasswordForm />
    </AccountShell>
  );
}
