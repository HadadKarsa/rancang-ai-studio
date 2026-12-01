import type { Metadata } from 'next';
import { PrivacyView } from '@/components/legal/PrivacyView';

export const metadata: Metadata = {
  title: 'Kebijakan Privasi | Rencang-Rancang',
  description: 'Kebijakan Privasi Rencang-Rancang mengenai data akun, login Google OAuth, proyek spesifikasi, dan keamanan kunci API.',
};

export default function PrivacyPage() {
  return <PrivacyView />;
}
