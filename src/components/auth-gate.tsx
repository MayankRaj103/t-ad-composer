
"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Send, LogIn, ShieldCheck, Loader2 } from 'lucide-react';
import { useAuth } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';

export function AuthGate() {
  const auth = useAuth();
  const [isConnecting, setIsConnecting] = useState(false);

  const handleTelegramLogin = () => {
    setIsConnecting(true);
    // Simulate connection
    setTimeout(() => {
      initiateAnonymousSignIn(auth);
    }, 1000);
  };

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <Card className="w-full max-w-md shadow-2xl border-none">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto bg-primary/10 w-20 h-20 rounded-full flex items-center justify-center">
            <Send className="h-10 w-10 text-primary" />
          </div>
          <div className="space-y-2">
            <CardTitle className="text-2xl font-bold">Welcome to T-Ad Composer</CardTitle>
            <CardDescription>
              Connect your Telegram account to start managing high-converting ad campaigns.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100">
              <ShieldCheck className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">
                We use secure authentication. Your personal messages and private data are never accessed.
              </p>
            </div>
          </div>

          <Button 
            onClick={handleTelegramLogin} 
            disabled={isConnecting}
            className="w-full h-12 text-lg font-semibold bg-[#0088cc] hover:bg-[#0077b5] transition-colors gap-2"
          >
            {isConnecting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <LogIn className="h-5 w-5" />
                Login with Telegram
              </>
            )}
          </Button>

          <p className="text-[10px] text-center text-muted-foreground uppercase tracking-widest font-bold">
            Powered by TON Network
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
