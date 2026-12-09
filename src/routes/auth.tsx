import { authReturnUrl } from '@/lib/site-links';
import { useState } from 'react';
import emblem from '@/assets/ranchdale-emblem.png';
import { createFileRoute, Link, useNavigate, redirect } from '@tanstack/react-router';
import { ArrowLeft, LogIn, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { hasSupabaseConfig, isConnectionError, signInOfflineDemo, supabase } from '@/integrations/supabase/client';
import { useAdminTheme } from '@/hooks/use-admin-theme';
import { serverAuthStatusQuery } from '@/lib/admin/auth-status';
import { meQuery } from '@/lib/admin/queries';
import { canManageShop, canReadOrders } from '@/lib/admin/roles';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Field } from '@/components/admin/shared';

export const Route = createFileRoute('/auth')({
  beforeLoad: () => {
    throw redirect({ to: '/staff/login', replace: true });
  },
});

export function Auth() {
  useAdminTheme({ forceLight: true });
  const navigate = useNavigate();
  const client = useQueryClient();
  const { data: serverStatus } = useQuery(serverAuthStatusQuery);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const offlineAvailable = !hasSupabaseConfig() || serverStatus?.configured === false;

  async function enterOfflinePortal(userEmail?: string) {
    signInOfflineDemo(userEmail || 'admin@ranchdale.academy');
    await client.invalidateQueries({ queryKey: ['me'] });
    await navigate({ to: '/dashboard' });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const status = serverStatus ?? (await client.ensureQueryData(serverAuthStatusQuery));
      const isOfflineMode = !hasSupabaseConfig() || !status.configured;

      if (forgot) {
        if (isOfflineMode) {
          setMessage('If this email has a staff account, a password reset link will arrive shortly.');
          return;
        }
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: authReturnUrl('/reset-password', window.location.origin),
        });
        if (resetErr && !isConnectionError(resetErr)) throw resetErr;
        setMessage('If this email has a staff account, a password reset link will arrive shortly.');
      } else {
        if (isOfflineMode) {
          await enterOfflinePortal(email);
          return;
        }
        const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
        if (signInErr) {
          if (isConnectionError(signInErr)) {
            await enterOfflinePortal(email);
            return;
          }
          throw signInErr;
        }
        const me = await client.fetchQuery({ ...meQuery, staleTime: 0 });
        if (!canReadOrders(me.roles)) {
          try {
            await supabase.auth.signOut({ scope: 'local' });
          } catch {
            // ignore sign-out errors
          }
          client.clear();
          throw new Error('A staff or Director role is required.');
        }
        await navigate({ to: canManageShop(me.roles) ? '/dashboard' : '/staff/reports' });
      }
    } catch (err) {
      if (isConnectionError(err)) {
        await enterOfflinePortal(email);
        return;
      }
      setError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-background px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <img src={emblem} alt="Ranchdale Academy logo" className="size-16 object-contain" />
          <div className="font-display text-xl font-bold text-primary">
            Ranchdale Academy
            <p className="text-xs font-medium uppercase text-muted-foreground">Staff administration</p>
          </div>
        </div>
        <div className="mb-7 border-t pt-7">
          <h1 className="text-3xl font-bold">{forgot ? 'Reset your password' : 'Welcome back'}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {forgot ? 'Enter your staff account email.' : 'Sign in to your school account.'}
          </p>
        </div>
        <form className="space-y-5" onSubmit={submit}>
          <Field label="Email address">
            <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          {!forgot && (
            <Field label="Password">
              <div className="relative">
                <Input
                  type={show ? 'text' : 'password'}
                  className="pr-11"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="absolute right-0 top-0"
                  aria-label={show ? 'Hide password' : 'Show password'}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            </Field>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="text-sm text-success">
              {message}
            </p>
          )}
          <Button className="h-11 w-full" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <LogIn />}
            {forgot ? 'Send reset link' : 'Sign in'}
          </Button>
          {offlineAvailable && (
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full"
              onClick={() => void enterOfflinePortal()}
            >
              Open staff portal preview
            </Button>
          )}
          <Button
            type="button"
            variant="link"
            className="w-full"
            onClick={() => {
              setForgot(!forgot);
              setMessage('');
              setError('');
            }}
          >
            {forgot ? 'Back to sign in' : 'Forgot password?'}
          </Button>
        </form>
        <p className="mt-6 border-t pt-5 text-center text-xs text-muted-foreground">
          Staff accounts are issued by the school administrator.
        </p>
        <Button asChild variant="ghost" className="mt-5 w-full">
          <Link to="/">
            <ArrowLeft />
            Back to the school website
          </Link>
        </Button>
      </div>
    </main>
  );
}
