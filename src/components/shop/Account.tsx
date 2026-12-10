import { authReturnUrl } from '@/lib/site-links';
import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { LogOut, Plus, Pencil, Trash2, Save, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import {
  getOfflineDemoSession,
  hasSupabaseConfig,
  isConnectionError,
  signInOfflineDemo,
  signOutOfflineDemo,
  supabase,
} from '@/integrations/supabase/client';
import { serverAuthStatusQuery } from '@/lib/admin/auth-status';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, Select } from '@/components/admin/shared';
import { parentAccountQuery } from '@/lib/shop/order-queries';
import {
  authenticateOfflineParent,
  deleteStoredChild,
  findStoredParentAccount,
  registerOfflineParent,
  saveStoredChild,
  saveStoredParentProfile,
} from '@/lib/shop/offline-parent-store';
import { saveParentProfile, saveChild, deleteChild } from '@/lib/shop/orders.functions';
import { childSchema, parentProfileSchema } from '@/lib/shop/model';
import { useShop, ShopSkeleton } from './shared';
import type { z } from 'zod';

export function Account() {
  const { user, ready } = useShop();
  return !ready ? (
    <ShopSkeleton />
  ) : user ? (
    <Profile key={user.id} userId={user.id} userEmail={user.email ?? ''} />
  ) : (
    <ParentAuth />
  );
}

function ParentAuth() {
  const client = useQueryClient();
  const { data: serverStatus } = useQuery(serverAuthStatusQuery);
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const offlineAvailable = !hasSupabaseConfig() || serverStatus?.configured === false;

  async function completeOfflineSignIn(account: {
    userId: string;
    email: string;
    fullName: string;
  }) {
    signInOfflineDemo({
      email: account.email || email.trim(),
      userId: account.userId,
      fullName: account.fullName,
    });
    await client.invalidateQueries({ queryKey: ['parent-account', account.userId] });
    await client.invalidateQueries({ queryKey: ['parent-orders', account.userId] });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const status = serverStatus ?? (await client.ensureQueryData(serverAuthStatusQuery));
      const isOfflineMode = !hasSupabaseConfig() || !status.configured;

      if (mode === 'forgot') {
        if (isOfflineMode) {
          setMessage('If an account exists, a password reset link will arrive by email.');
          return;
        }
        const r = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: authReturnUrl('/reset-password', window.location.origin),
        });
        if (r.error && !isConnectionError(r.error)) throw r.error;
        setMessage('If an account exists, a password reset link will arrive by email.');
      } else if (mode === 'signup') {
        const cleanProfile = parentProfileSchema.parse({
          full_name: fullName,
          whatsapp: whatsapp.replace(/\s/g, ''),
        });
        if (isOfflineMode) {
          const account = registerOfflineParent({
            email,
            password,
            fullName: cleanProfile.full_name,
            whatsapp: cleanProfile.whatsapp,
          });
          await completeOfflineSignIn(account);
          return;
        }
        const r = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: authReturnUrl('/uniforms/account', window.location.origin),
            data: {
              full_name: cleanProfile.full_name,
              whatsapp: cleanProfile.whatsapp,
            },
          },
        });
        if (r.error) {
          if (isConnectionError(r.error)) {
            const account = registerOfflineParent({
              email,
              password,
              fullName: cleanProfile.full_name,
              whatsapp: cleanProfile.whatsapp,
            });
            await completeOfflineSignIn(account);
            return;
          }
          throw r.error;
        }
        if (r.data.user) {
          saveStoredParentProfile(
            r.data.user.id,
            { full_name: cleanProfile.full_name, whatsapp: cleanProfile.whatsapp },
            email,
          );
        }
        if (!r.data.session && hasSupabaseConfig()) {
          setMessage('Check your email and confirm your account before signing in.');
        }
      } else {
        if (isOfflineMode) {
          const account = authenticateOfflineParent({ identifier: email, password });
          await completeOfflineSignIn(account);
          return;
        }
        const storedMatch = !email.includes('@') ? findStoredParentAccount(email) : null;
        if (!email.includes('@') && storedMatch) {
          const account = authenticateOfflineParent({ identifier: email, password });
          await completeOfflineSignIn(account);
          return;
        }
        const loginEmail = storedMatch?.email || email;
        const r = await supabase.auth.signInWithPassword({ email: loginEmail, password });
        if (r.error) {
          if (isConnectionError(r.error)) {
            const account = authenticateOfflineParent({ identifier: email, password });
            await completeOfflineSignIn(account);
            return;
          }
          throw r.error;
        }
      }
    } catch (e) {
      if (isConnectionError(e)) {
        try {
          if (mode === 'signup') {
            const cleanProfile = parentProfileSchema.parse({
              full_name: fullName,
              whatsapp: whatsapp.replace(/\s/g, ''),
            });
            const account = registerOfflineParent({
              email,
              password,
              fullName: cleanProfile.full_name,
              whatsapp: cleanProfile.whatsapp,
            });
            await completeOfflineSignIn(account);
            return;
          }
          if (mode === 'login') {
            const account = authenticateOfflineParent({ identifier: email, password });
            await completeOfflineSignIn(account);
            return;
          }
        } catch (fallbackErr) {
          setError(fallbackErr instanceof Error ? fallbackErr.message : 'Please try again.');
          return;
        }
      }
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-5 py-14 sm:py-20">
      <p className="shop-label text-primary-deep">Your school collection</p>
      <h1 className="mt-3 text-3xl">
        {mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Welcome back'}
      </h1>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {mode === 'signup' && (
          <>
            <Field label="Parent name">
              <Input
                type="text"
                autoComplete="name"
                maxLength={120}
                placeholder="e.g. Chanda Phiri"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </Field>
            <Field label="WhatsApp number">
              <Input
                type="tel"
                autoComplete="tel"
                placeholder="0972 235 211"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value.replace(/\s/g, ''))}
                required
              />
            </Field>
          </>
        )}
        <Field label={mode === 'login' ? 'Email address or WhatsApp number' : 'Email address'}>
          <Input
            type={mode === 'login' ? 'text' : 'email'}
            autoComplete={mode === 'login' ? 'username' : 'email'}
            placeholder={mode === 'login' ? 'Email or WhatsApp number' : 'name@example.com'}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
        {mode !== 'forgot' && (
          <Field label="Password">
            <Input
              type="password"
              minLength={8}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Field>
        )}
        {mode === 'signup' && (
          <p className="text-xs text-muted-foreground">We use your details only to process your uniform orders.</p>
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
        <Button variant="cta" className="h-12 w-full" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}
          <ArrowRight />
        </Button>
        {offlineAvailable && (
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            disabled={busy}
            onClick={() => void signInOfflineDemo('parent@ranchdale.academy')}
          >
            Continue with sample parent account
          </Button>
        )}
      </form>
      <div className="mt-4 flex flex-wrap justify-between gap-2">
        <Button
          variant="link"
          onClick={() => {
            setMode(mode === 'signup' ? 'login' : 'signup');
            setError('');
            setMessage('');
          }}
        >
          {mode === 'signup' ? 'Already have an account? Sign in' : 'Create account'}
        </Button>
        <Button
          variant="link"
          onClick={() => {
            setMode(mode === 'forgot' ? 'login' : 'forgot');
            setError('');
            setMessage('');
          }}
        >
          {mode === 'forgot' ? 'Back to sign in' : 'Forgot password?'}
        </Button>
      </div>
    </div>
  );
}

function Profile({ userId, userEmail }: { userId: string; userEmail: string }) {
  const { data } = useSuspenseQuery(parentAccountQuery(userId));
  const client = useQueryClient();
  const save = useServerFn(saveParentProfile);
  const saveKid = useServerFn(saveChild);
  const remove = useServerFn(deleteChild);
  const [name, setName] = useState(data.profile?.full_name ?? '');
  const [phone, setPhone] = useState(data.profile?.whatsapp ?? '');
  const [child, setChild] = useState<z.infer<typeof childSchema> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setName(data.profile?.full_name ?? '');
    setPhone(data.profile?.whatsapp ?? '');
  }, [data.profile?.full_name, data.profile?.whatsapp]);

  async function perform(fn: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try {
      await fn();
      await client.invalidateQueries({ queryKey: ['parent-account', userId] });
      await client.invalidateQueries({ queryKey: ['staff-uniform-orders'] });
      toast.success('Details saved');
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save');
      return false;
    } finally {
      setBusy(false);
    }
  }

  const isOffline = () => !hasSupabaseConfig() || Boolean(getOfflineDemoSession());

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="shop-label text-primary-deep">Parent account</p>
          <h1 className="mt-2 text-3xl">My account</h1>
          {userEmail && <p className="mt-1 text-sm text-muted-foreground">{userEmail}</p>}
        </div>
        <Button
          variant="ghost"
          onClick={async () => {
            await client.cancelQueries();
            client.clear();
            signOutOfflineDemo();
            try {
              await supabase.auth.signOut({ scope: 'local' });
            } catch {
              /* ignore remote sign-out failure */
            }
          }}
        >
          <LogOut />
          Sign out
        </Button>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link to="/uniforms/orders">My orders</Link>
        </Button>
        <Button asChild variant="cta">
          <Link to="/uniforms/checkout">
            Continue to order
            <ArrowRight />
          </Link>
        </Button>
      </div>
      <form
        className="mt-10 grid gap-5 border-y py-8 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          await perform(async () => {
            const parsed = parentProfileSchema.parse({ full_name: name, whatsapp: phone });
            if (isOffline()) {
              return saveStoredParentProfile(userId, parsed, userEmail);
            }
            try {
              return await save({ data: parsed });
            } catch (err) {
              if (isConnectionError(err)) {
                return saveStoredParentProfile(userId, parsed, userEmail);
              }
              throw err;
            }
          });
        }}
      >
        <Field label="Parent name">
          <Input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="WhatsApp number">
          <Input
            type="tel"
            placeholder="0972 235 211"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\s/g, ''))}
          />
        </Field>
        <Button disabled={busy} className="sm:col-span-2 sm:justify-self-start">
          <Save />
          Save my details
        </Button>
      </form>
      <section className="mt-10">
        <div className="flex flex-wrap justify-between gap-3">
          <h2 className="text-2xl">My children</h2>
          <Button variant="outline" onClick={() => setChild({ name: '', level: '', gender: 'Boy' })}>
            <Plus />
            Add child
          </Button>
        </div>
        <div className="mt-5 divide-y">
          {data.children.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 py-5">
              <div>
                <p className="font-medium">{c.name}</p>
                <p className="text-sm text-muted-foreground">
                  {c.level} · {c.gender}
                </p>
              </div>
              <div className="flex">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Edit ${c.name}`}
                  onClick={() => setChild(childSchema.parse(c))}
                >
                  <Pencil />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${c.name}`}
                  disabled={busy}
                  onClick={async () => {
                    if (!window.confirm(`Remove ${c.name} from your saved children?`)) return;
                    await perform(async () => {
                      if (isOffline()) {
                        return deleteStoredChild(userId, c.id, userEmail);
                      }
                      try {
                        return await remove({ data: { id: c.id } });
                      } catch (err) {
                        if (isConnectionError(err)) {
                          return deleteStoredChild(userId, c.id, userEmail);
                        }
                        throw err;
                      }
                    });
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
        </div>
        {!data.children.length && <p className="py-6 text-sm text-muted-foreground">No saved children yet.</p>}
        {child && (
          <form
            className="mt-5 space-y-4 border-y py-6"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await perform(async () => {
                const parsed = childSchema.parse(child);
                if (isOffline()) {
                  return saveStoredChild(userId, parsed, userEmail);
                }
                try {
                  return await saveKid({ data: parsed });
                } catch (err) {
                  if (isConnectionError(err)) {
                    return saveStoredChild(userId, parsed, userEmail);
                  }
                  throw err;
                }
              });
              if (ok) setChild(null);
            }}
          >
            <Field label="Child's name">
              <Input required value={child.name} onChange={(e) => setChild({ ...child, name: e.target.value })} />
            </Field>
            <Field label="Level / class">
              <Input
                required
                placeholder="e.g. Lower Primary / Grade 2"
                value={child.level}
                onChange={(e) => setChild({ ...child, level: e.target.value })}
              />
            </Field>
            <Field label="Boy or girl">
              <Select
                label="Boy or girl"
                value={child.gender}
                onChange={(gender) => setChild({ ...child, gender: gender === 'Girl' ? 'Girl' : 'Boy' })}
              >
                <option>Boy</option>
                <option>Girl</option>
              </Select>
            </Field>
            <div className="flex gap-3">
              <Button disabled={busy}>
                <Save />
                Save child
              </Button>
              <Button variant="ghost" type="button" onClick={() => setChild(null)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </section>
      {error && (
        <p role="alert" className="mt-5 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
