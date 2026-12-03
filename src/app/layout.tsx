import type { Metadata, Viewport } from 'next';
import { Newsreader } from 'next/font/google';
import { Providers } from '@/components/Providers';
import './fresh.css';

const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-editorial',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F7FA' },
    { media: '(prefers-color-scheme: dark)', color: '#0D1117' },
  ],
};

export const metadata: Metadata = {
  title: 'Rencang-Rancang: Studio Spesifikasi Teknis dari Satu Ide',
  description:
    'Ubah satu ide aplikasi menjadi enam dokumen spesifikasi teknis yang saling terhubung untuk tim maupun agen AI.',
  openGraph: {
    title: 'Rencang-Rancang: Studio Spesifikasi Teknis dari Satu Ide',
    description:
      'Ubah satu ide aplikasi menjadi enam dokumen spesifikasi teknis yang saling terhubung untuk tim maupun agen AI.',
    type: 'website',
    siteName: 'Rencang-Rancang',
    locale: 'id_ID',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rencang-Rancang: Studio Spesifikasi Teknis dari Satu Ide',
    description:
      'Ubah satu ide aplikasi menjadi enam dokumen spesifikasi teknis yang saling terhubung untuk tim maupun agen AI.',
  },
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('rancang.theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      data-type="software"
      className={newsreader.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-canvas text-ink antialiased">
        <a href="#main-content" className="skip-link">
          Lompat ke konten utama
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
