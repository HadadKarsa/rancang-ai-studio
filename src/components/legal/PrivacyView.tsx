'use client';

import Link from 'next/link';
import { useLocale } from '@/lib/i18n/LocaleProvider';
import { PublicDocsShell } from '@/components/docs/PublicDocsShell';

export function PrivacyView() {
  const { locale, t } = useLocale();
  const isEn = locale === 'en';

  return (
    <PublicDocsShell sectionLabel="privacy">
      <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="space-y-3 border-b border-line pb-8">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent-ink">
            {t('Kebijakan Privasi', 'Privacy Policy')}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {t('Kebijakan Privasi Rencang-Rancang', 'Rencang-Rancang Privacy Policy')}
          </h1>
          <p className="text-sm text-ink-3 font-mono">
            {t('Berlaku efektif: November 2026', 'Effective date: November 2026')}
          </p>
          <p className="text-sm leading-relaxed text-ink-2">
            {isEn
              ? 'Rencang-Rancang is a product specification studio that turns software ideas into structured technical documents. This Privacy Policy explains what information we collect, how we use it, and how you stay in control of your data.'
              : 'Rencang-Rancang adalah studio penyusunan spesifikasi produk yang mengubah ide aplikasi menjadi dokumen teknis terstruktur. Kebijakan Privasi ini menjelaskan data apa yang kami kumpulkan, bagaimana kami menggunakannya, dan bagaimana Anda mengontrol data tersebut.'}
          </p>
        </div>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-ink-2">
          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-ink">
              {t('1. Informasi yang Kami Kumpulkan', '1. Information We Collect')}
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="text-ink">
                  {t('Data Akun & Login Google (OAuth 2.0):', 'Account & Google Sign-In Data (OAuth 2.0):')}
                </strong>{' '}
                {isEn
                  ? 'When you register with email or sign in with Google (using openid, email, and profile scopes), we collect your email address, display name, and optional profile avatar URL strictly to identify your account and manage your session.'
                  : 'Saat Anda mendaftar dengan email atau masuk menggunakan Google (dengan scope openid, email, dan profile), kami hanya menyimpan alamat email, nama tampilan, dan URL foto profil Anda untuk mengidentifikasi akun serta mengelola sesi login.'}
              </li>
              <li>
                <strong className="text-ink">
                  {t('Data Proyek & Spesifikasi:', 'Project & Specification Data:')}
                </strong>{' '}
                {isEn
                  ? 'Project titles, descriptions, interview transcripts, generated specification documents (PRD, Architecture, Database, API, Tasks, Memory), version history, wireframes, and items you save to your Library.'
                  : 'Judul proyek, deskripsi, transkrip wawancara, dokumen spesifikasi yang dihasilkan (PRD, Arsitektur, Database, API, Tugas, Memori), riwayat versi, wireframe, serta item yang Anda simpan di Library.'}
              </li>
              <li>
                <strong className="text-ink">
                  {t('Kunci API Model AI (BYOK):', 'AI Provider API Keys (BYOK):')}
                </strong>{' '}
                {isEn
                  ? 'If you configure your own LLM provider key, it is either kept strictly in browser session memory or encrypted at rest with AES-256-GCM when you explicitly save it in server settings.'
                  : 'Jika Anda menambahkan kunci API penyedia LLM sendiri, kunci tersebut hanya disimpan di memori sesi browser atau dienkripsi dengan AES-256-GCM bila Anda secara sadar menyimpannya di pengaturan server.'}
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-ink">
              {t('2. Bagaimana Kami Menggunakan Data', '2. How We Use Your Data')}
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                {isEn
                  ? 'Authenticate your session and keep your projects private to your account unless you explicitly create a public share link.'
                  : 'Mengautentikasi sesi Anda dan menjaga agar proyek tetap privat di akun Anda, kecuali Anda secara sadar membuat tautan berbagi publik.'}
              </li>
              <li>
                {isEn
                  ? 'Send your project brief and interview context to the AI model provider you selected when you trigger an interview turn or document generation.'
                  : 'Mengirimkan ringkasan proyek dan konteks wawancara ke penyedia model AI yang Anda pilih saat Anda menjalankan sesi wawancara atau pembuatan dokumen.'}
              </li>
              <li>
                {isEn
                  ? 'We do not sell, rent, or trade your personal information or Google user data to third parties, and we do not use Google account data for advertising.'
                  : 'Kami tidak menjual, menyewakan, atau memperdagangkan data pribadi maupun data akun Google Anda kepada pihak ketiga, dan kami tidak menggunakan data akun Google untuk keperluan iklan.'}
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-ink">
              {t('3. Cookie & Penyimpanan Lokal', '3. Cookies & Local Storage')}
            </h2>
            <p>
              {isEn
                ? 'We use strictly necessary HttpOnly session cookies for authentication and temporary CSRF/PKCE cookies during Google Sign-In. Browser storage is only used for interface preferences (language and light/dark theme) and optional session-only API keys.'
                : 'Kami menggunakan cookie sesi HttpOnly yang esensial untuk autentikasi serta cookie sementara untuk proteksi CSRF/PKCE saat masuk dengan Google. Penyimpanan browser hanya dipakai untuk preferensi tampilan (bahasa dan tema terang/gelap) serta kunci API sementara jika Anda mengaktifkannya.'}
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-ink">
              {t('4. Penyimpanan, Penghapusan & Kontrol Anda', '4. Data Retention, Deletion & Your Control')}
            </h2>
            <p>
              {isEn
                ? 'Your projects, documents, library entries, and saved credentials remain stored while your account is active. You can delete individual projects, library items, share links, or API keys directly inside the app at any time. To request complete deletion of your account and associated records, contact the service administrator via the support email listed on the Google consent screen.'
                : 'Proyek, dokumen, item Library, dan kredensial yang Anda simpan tetap tersimpan selama akun Anda aktif. Anda dapat menghapus proyek, item Library, tautan berbagi, atau kunci API langsung dari aplikasi kapan saja. Untuk meminta penghapusan penuh akun beserta seluruh data terkait, silakan hubungi administrator layanan melalui email dukungan yang tercantum pada layar persetujuan Google.'}
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-ink">
              {t('5. Perubahan Kebijakan', '5. Policy Updates')}
            </h2>
            <p>
              {isEn
                ? 'We may update this Privacy Policy as features evolve. Material changes will be reflected on this page with an updated effective date.'
                : 'Kami dapat memperbarui Kebijakan Privasi ini seiring perkembangan fitur. Setiap perubahan penting akan diperbarui di halaman ini beserta tanggal berlakunya.'}
            </p>
          </section>
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-line pt-6 text-xs text-ink-3">
          <Link href="/" className="font-medium text-ink hover:text-accent-ink transition-colors">
            {t('Kembali ke Beranda', 'Back to Home')}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/terms" className="font-medium text-ink hover:text-accent-ink transition-colors">
            {t('Ketentuan Layanan', 'Terms of Service')}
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
