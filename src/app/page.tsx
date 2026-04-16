
'use client';

import { AdComposerDashboard } from '@/components/ad-composer-dashboard';
import { AuthGate } from '@/components/auth-gate';
import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';

export default function Home() {
  const { user, isUserLoading } = useUser();

  if (isUserLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-headline text-3xl font-bold tracking-tight text-foreground">T-Ad Composer</h1>
            <p className="text-muted-foreground">Design, target, and deploy your Telegram ad campaigns.</p>
          </div>
          {user && (
            <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-sm border border-slate-100">
              <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
              <span className="text-sm font-medium">TON Network Connected</span>
            </div>
          )}
        </header>

        {!user ? <AuthGate /> : <AdComposerDashboard />}
      </div>
    </main>
  );
}
