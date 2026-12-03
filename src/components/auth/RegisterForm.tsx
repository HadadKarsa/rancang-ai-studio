'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { api, ApiError } from '@/lib/client/api';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { Button } from '@/components/ui';
import { AuthShowcaseShell } from './AuthShowcaseShell';
import { GoogleOAuthButton } from './GoogleOAuthButton';

function passwordStrengthLevel(value: string): 0 | 1 | 2 | 3 {
  if (value.length === 0) return 0;
  if (value.length < 8) return 1;
  if (value.length < 12) return 2;
  return 3;
}

export function RegisterForm({
  googleEnabled,
  nextPath = '/studio',
}: {
  googleEnabled: boolean;
  nextPath?: string;
}) {
  const { t } = useLocale();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const strength = passwordStrengthLevel(password);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (name.trim().length === 0) next.name = t('Nama wajib diisi.', 'Full name is required.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      next.email = t('Masukkan email yang valid.', 'Enter a valid email address.');
    }
    if (password.length < 8) {
      next.password = t('Kata sandi minimal 8 karakter.', 'Password must be at least 8 characters.');
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    try {
      await api.post('/auth/register', { name: name.trim(), email: email.trim(), password });
      window.location.assign(nextPath || '/studio');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMAIL_TAKEN') {
        setErrors({
          email: t('Email ini sudah terdaftar. Silakan masuk.', 'This email is already registered. Please sign in.'),
        });
      } else {
        setErrors({
          form: err instanceof ApiError ? err.message : t('Gagal membuat akun. Coba lagi.', 'Failed to create account. Try again.'),
        });
      }
      setBusy(false);
    }
  }

  return (
    <AuthShowcaseShell
      mode="register"
      eyebrow={t('Akun Baru', 'New Account')}
      title={t('Mulai ruang kerjamu', 'Create your workspace')}
      subtitle={t(
        'Buat akun untuk menyimpan proyek spesifikasi dan memilih model bawaan atau BYOK sesi.',
        'Create an account to save specification projects and use managed or session BYOK models.',
      )}
    >
      {errors.form && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-danger/35 bg-danger-soft px-3.5 py-2.5 text-sm text-danger-ink"
        >
          {errors.form}
        </div>
      )}

      {googleEnabled && (
        <div className="mb-5">
          <GoogleOAuthButton
            nextPath={nextPath}
            label={t('Daftar dengan Google', 'Sign up with Google')}
          />
        </div>
      )}

      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="name" className="block text-xs font-medium text-ink-2">
            {t('Nama lengkap', 'Full name')}
          </label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('Nama lengkapmu', 'Your full name')}
            aria-invalid={Boolean(errors.name)}
            className="min-h-11 w-full rounded-xl border border-line bg-canvas/55 px-4 py-2 text-sm text-ink placeholder:text-ink-3 transition-colors focus:border-accent focus:bg-surface focus:outline-none"
          />
          {errors.name && <p className="text-xs text-danger-ink">{errors.name}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-xs font-medium text-ink-2">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('nama@perusahaan.com', 'name@company.com')}
            aria-invalid={Boolean(errors.email)}
            className="min-h-11 w-full rounded-xl border border-line bg-canvas/55 px-4 py-2 text-sm text-ink placeholder:text-ink-3 transition-colors focus:border-accent focus:bg-surface focus:outline-none"
          />
          {errors.email && <p className="text-xs text-danger-ink">{errors.email}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-xs font-medium text-ink-2">
            {t('Kata sandi', 'Password')}
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('Minimal 8 karakter', 'At least 8 characters')}
              aria-invalid={Boolean(errors.password)}
              className="min-h-11 w-full rounded-xl border border-line bg-canvas/55 py-2 pl-4 pr-11 text-sm text-ink placeholder:text-ink-3 transition-colors focus:border-accent focus:bg-surface focus:outline-none"
            />
            <button
              type="button"
              aria-label={
                showPassword
                  ? t('Sembunyikan kata sandi', 'Hide password')
                  : t('Tampilkan kata sandi', 'Show password')
              }
              aria-pressed={showPassword}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-subtle hover:text-ink"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-0.5" aria-hidden="true">
            <span
              className={
                strength >= 1
                  ? strength === 1
                    ? 'h-1 rounded-full bg-danger'
                    : 'h-1 rounded-full bg-ready'
                  : 'h-1 rounded-full bg-subtle'
              }
            />
            <span
              className={
                strength >= 2 ? 'h-1 rounded-full bg-ready' : 'h-1 rounded-full bg-subtle'
              }
            />
            <span
              className={
                strength >= 3 ? 'h-1 rounded-full bg-ready' : 'h-1 rounded-full bg-subtle'
              }
            />
          </div>

          {errors.password ? (
            <p className="text-xs text-danger-ink">{errors.password}</p>
          ) : (
            <p className="text-xs text-ink-3">
              {t(
                'Minimal 8 karakter. Akun langsung aktif setelah mendaftar.',
                'At least 8 characters. Your account activates immediately.',
              )}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="rr-cta-primary mt-2 w-full rounded-full"
          disabled={busy}
        >
          {busy ? t('Membuat akun...', 'Creating account...') : t('Buat akun', 'Create account')}
        </Button>
      </form>

      <p className="mt-6 text-sm text-ink-2">
        {t('Sudah punya akun?', 'Already have an account?')}{' '}
        <Link href="/login" className="font-medium text-accent-ink underline underline-offset-4">
          {t('Masuk di sini', 'Sign in here')}
        </Link>
      </p>
    </AuthShowcaseShell>
  );
}
