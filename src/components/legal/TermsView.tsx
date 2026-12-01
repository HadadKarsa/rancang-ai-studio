'use client';

import Link from 'next/link';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { PublicDocsShell } from '@/components/docs/PublicDocsShell';

export function TermsView() {
  const { locale, t } = useLocale();
  const isEn = locale === 'en';

  return (
    <PublicDocsShell sectionLabel="terms">
      <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="space-y-3 border-b border-line pb-8">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent-ink">
            {t('Ketentuan Layanan', 'Terms of Service')}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t('Ketentuan Layanan Rencang-Rancang', 'Rencang-Rancang Terms of Service')}
          </h1>
          <p className="text-sm text-ink-3 font-mono">
            {t('Berlaku efektif: November 2026', 'Effective date: November 2026')}
          </p>
          <p className="text-sm leading-relaxed text-ink-2">
            {isEn
              ? 'By accessing or using Rencang-Rancang, you agree to these terms covering workspace usage, generated specifications, and connected AI model providers.'
              : 'Dengan mengakses atau menggunakan Rencang-Rancang, Anda menyetujui ketentuan penggunaan workspace, dokumen spesifikasi yang dihasilkan, serta koneksi penyedia model AI.'}
          </p>
        </div>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-ink-2">
          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-ink">
              {t('1. Kepemilikan Konten Anda', '1. Ownership of Your Content')}
            </h2>
            <p>
              {isEn
                ? 'You retain full ownership of the ideas, interview answers, specifications, and exported ZIP bundles you create in Rencang-Rancang. You are free to use, modify, share, or build commercial and open-source software from your generated specifications.'
                : 'Anda memegang kepemilikan penuh atas ide, jawaban wawancara, dokumen spesifikasi, dan paket ekspor ZIP yang Anda buat di Rencang-Rancang. Anda bebas menggunakan, mengubah, membagikan, atau membangun perangkat lunak komersial maupun sumber terbuka dari spesifikasi tersebut.'}
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-ink">
              {t('2. Penggunaan Wajar & Akun', '2. Acceptable Use & Accounts')}
            </h2>
            <p>
              {isEn
                ? 'You are responsible for keeping your account credentials and any third-party AI API keys secure. Do not abuse rate limits, attempt unauthorized access to other users’ workspaces, or use the service for unlawful activities.'
                : 'Anda bertanggung jawab menjaga keamanan kredensial akun serta kunci API AI pihak ketiga yang Anda hubungkan. Jangan menyalahgunakan batas permintaan, mencoba mengakses workspace pengguna lain tanpa izin, atau menggunakan layanan untuk aktivitas melanggar hukum.'}
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-ink">
              {t('3. Output AI & Tanggung Jawab Teknis', '3. AI-Generated Output & Technical Review')}
            </h2>
            <p>
              {isEn
                ? 'Rencang-Rancang uses large language models to draft software specifications. Generated documents are engineering drafts and should be reviewed by you or your team before production deployment, especially for security, compliance, and financial logic.'
                : 'Rencang-Rancang memanfaatkan model bahasa besar (LLM) untuk menyusun rancangan spesifikasi perangkat lunak. Dokumen yang dihasilkan merupakan draf teknis yang perlu Anda atau tim Anda tinjau sebelum diterapkan ke produksi, terutama terkait keamanan, kepatuhan, dan logika finansial.'}
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-ink">
              {t('4. Ketersediaan Layanan', '4. Service Availability')}
            </h2>
            <p>
              {isEn
                ? 'The service is provided on an "as-is" basis. We work to keep Rencang-Rancang reliable, and you can export your specifications as Markdown or ZIP at any time to keep local backups.'
                : 'Layanan disediakan sebagaimana adanya. Kami berupaya menjaga keandalan Rencang-Rancang, dan Anda dapat mengekspor spesifikasi sebagai Markdown atau ZIP kapan saja sebagai cadangan lokal.'}
            </p>
          </section>
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-line pt-6 text-xs text-ink-3">
          <Link href="/" className="font-medium text-ink hover:text-accent-ink transition-colors">
            {t('Kembali ke Beranda', 'Back to Home')}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/privacy" className="font-medium text-ink hover:text-accent-ink transition-colors">
            {t('Kebijakan Privasi', 'Privacy Policy')}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/docs" className="font-medium text-ink hover:text-accent-ink transition-colors">
            {t('Dokumentasi', 'Documentation')}
          </Link>
        </div>
      </main>
    </PublicDocsShell>
  );
}
