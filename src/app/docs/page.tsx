import { getSession } from '@/lib/auth/session';
import { AppShell } from '@/components/AppShell';
import { DocsView } from '@/components/docs/DocsView';
import { PublicDocsShell } from '@/components/docs/PublicDocsShell';

export const dynamic = 'force-dynamic';

/**
 * Publicly accessible documentation route (/docs).
 * Signed-in users get the full AppShell sidebar; visitors from the landing page
 * can read all documentation directly without being redirected to /login.
 */
export default async function PublicDocsPage() {
  const session = await getSession();
  if (session) {
    return (
      <AppShell initialUser={session.user}>
        <DocsView />
      </AppShell>
    );
  }
  return (
    <PublicDocsShell>
      <DocsView />
    </PublicDocsShell>
  );
}
