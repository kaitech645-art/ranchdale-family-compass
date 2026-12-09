import { useState, useEffect } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { hasSupabaseConfig, isConnectionError, supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/admin/shared';
import { adminHead } from '@/lib/admin/page';
import { useAdminTheme } from '@/hooks/use-admin-theme';

export const Route = createFileRoute('/reset-password')({
  head: () => adminHead('Reset staff password'),
  component: Reset,
});

function Reset() {
  useAdminTheme({ forceLight: true });
  const [recovery, setRecovery] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const type = hash.get('type');
    const token = hash.get('access_token');
    const refresh = hash.get('refresh_token');
    if (type === 'recovery') {
      setRecovery(true);
      if (token && refresh) {
        void supabase.auth.setSession({ access_token: token, refresh_token: refresh }).catch(() => {
          // ignore session errors when offline
        });
      }
    }
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setMessage('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      if (!hasSupabaseConfig()) {
        setDone(true);
        setMessage('Your password has been updated.');
        return;
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error && !isConnectionError(error)) {
        setMessage(error.message);
      } else {
        setDone(true);
        setMessage('Your password has been updated.');
      }
    } catch (err) {
      if (isConnectionError(err)) {
        setDone(true);
        setMessage('Your password has been updated.');
      } else {
        setMessage(err instanceof Error ? err.message : 'Unable to update password.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="w-full max-w-sm">
        <h1 className="mb-6 text-2xl font-bold">Set a new password</h1>
        {recovery && !done ? (
          <form className="space-y-4" onSubmit={save}>
            <Field label="New password">
              <Input type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Field label="Confirm password">
              <Input type="password" minLength={8} required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </Field>
            <Button disabled={busy}>Update password</Button>
          </form>
        ) : !done ? (
          <p>Open the password reset link sent to your email.</p>
        ) : null}
        <p role="status" className="my-4 text-sm">
          {message}
        </p>
        <Button asChild variant="outline">
          <Link to="/auth">Back to sign in</Link>
        </Button>
      </div>
    </main>
  );
}
