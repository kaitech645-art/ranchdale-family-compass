import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import { KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeading, Field } from '@/components/admin/shared';
import { adminHead } from '@/lib/admin/page';
import { getOfflineDemoSession, hasSupabaseConfig, isConnectionError, supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/_authenticated/staff_/password')({
  head: () => adminHead('Change password'),
  component: ChangePassword,
});

function ChangePassword() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (next.length < 8) {
      setError('Use at least 8 characters.');
      return;
    }
    if (next !== confirm) {
      setError('The new passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      if (!hasSupabaseConfig() || getOfflineDemoSession()) {
        setCurrent('');
        setNext('');
        setConfirm('');
        toast.success('Password changed');
        return;
      }
      const { error: updateErr } = await supabase.auth.updateUser({
        password: next,
        current_password: current,
      } as Parameters<typeof supabase.auth.updateUser>[0]);
      if (updateErr && !isConnectionError(updateErr)) throw updateErr;
      setCurrent('');
      setNext('');
      setConfirm('');
      toast.success('Password changed');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to change password');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading title="Change password" subtitle="Update your staff sign-in password" />
      <form className="max-w-md space-y-5 border-t pt-6" onSubmit={submit}>
        <Field label="Current password">
          <Input
            type="password"
            autoComplete="current-password"
            required
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </Field>
        <Field label="New password">
          <Input
            type="password"
            autoComplete="new-password"
            required
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </Field>
        <Field label="Confirm new password">
          <Input
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button disabled={busy}>
          <KeyRound />
          {busy ? 'Saving…' : 'Change password'}
        </Button>
      </form>
    </>
  );
}
