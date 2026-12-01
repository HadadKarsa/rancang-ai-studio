import type { Metadata } from 'next';
import { TermsView } from '@/components/legal/TermsView';

export const metadata: Metadata = {
  title: 'Ketentuan Layanan | Rencang-Rancang',
  description: 'Ketentuan Layanan Rencang-Rancang mengenai kepemilikan spesifikasi, penggunaan wajar, dan penggunaan model AI.',
};

export default function TermsPage() {
  return <TermsView />;
}
