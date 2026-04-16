"use client";

import React, { useState } from 'react';
import { AdForm } from './ad-form';
import { AdPreview } from './ad-preview';
import { ChannelTargeting } from './channel-targeting';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Send, CheckCircle2, LayoutDashboard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirebase, setDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';

export type AdData = {
  title: string;
  text: string;
  url: string;
  cpm: string;
  budget: string;
  mediaUrl?: string;
};

export function AdComposerDashboard() {
  const { toast } = useToast();
  const { user } = useUser();
  const { firestore } = useFirebase();

  const [adData, setAdData] = useState<AdData>({
    title: 'Limited Offer!',
    text: 'Join our exclusive community and get early access to our premium features. Don\'t miss out on this opportunity!',
    url: 'https://t.me/example_bot',
    cpm: '0.5',
    budget: '50',
  });

  const [manualChannels, setManualChannels] = useState<string[]>([]);
  const [aiChannels, setAiChannels] = useState<string[]>([]);
  const [isDeploying, setIsDeploying] = useState(false);
  const [deployed, setDeployed] = useState(false);

  const handleDeploy = async () => {
    if (!user || !firestore) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to launch a campaign.",
        variant: "destructive"
      });
      return;
    }

    const totalChannels = manualChannels.length + aiChannels.length;
    if (totalChannels < 3) {
      toast({
        title: "Targeting Required",
        description: "Please select at least 3 target channels before deploying.",
        variant: "destructive"
      });
      return;
    }

    setIsDeploying(true);

    const campaignId = crypto.randomUUID();
    const campaignRef = doc(firestore, 'users', user.uid, 'adCampaigns', campaignId);

    const campaignData = {
      id: campaignId,
      userId: user.uid,
      title: adData.title,
      adText: adData.text,
      promotionUrl: adData.url,
      cpmTon: parseFloat(adData.cpm) || 0,
      initialBudgetTon: parseFloat(adData.budget) || 0,
      dailyViewsLimitPerUser: 1,
      mediaUrl: adData.mediaUrl || '',
      manualChannelIds: manualChannels,
      recommendedChannelIds: aiChannels,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setDocumentNonBlocking(campaignRef, campaignData, { merge: true });

    // Artificial delay for UX feel, though the write is non-blocking
    setTimeout(() => {
      setIsDeploying(false);
      setDeployed(true);
      toast({
        title: "Campaign Launched!",
        description: `Your ad has been successfully saved and deployed to ${totalChannels} channels.`,
      });
    }, 1500);
  };

  if (deployed) {
    return (
      <Card className="max-w-2xl mx-auto mt-12 text-center py-12">
        <CardContent className="flex flex-col items-center gap-6">
          <div className="h-20 w-20 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle2 className="h-12 w-12 text-green-600" />
          </div>
          <div>
            <h2 className="text-3xl font-bold mb-2">Campaign Deployed!</h2>
            <p className="text-muted-foreground text-lg">
              Your advertisement is now live across {manualChannels.length + aiChannels.length} targeted Telegram channels.
            </p>
          </div>
          <div className="flex gap-4">
            <Button onClick={() => setDeployed(false)} variant="outline" size="lg">
              Back to Editor
            </Button>
            <Button onClick={() => window.location.reload()} size="lg">
              <PlusIcon className="h-5 w-5 mr-2" /> Create New
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div className="space-y-8">
        <Card className="shadow-lg border-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LayoutDashboard className="h-5 w-5 text-primary" />
              Campaign Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AdForm data={adData} onChange={setAdData} />
          </CardContent>
        </Card>

        <Card className="shadow-lg border-none overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-accent to-primary text-white">
            <CardTitle>Channel Targeting</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <ChannelTargeting 
              adData={adData} 
              manualChannels={manualChannels}
              setManualChannels={setManualChannels}
              aiChannels={aiChannels}
              setAiChannels={setAiChannels}
            />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-8">
        <Card className="shadow-lg border-none sticky top-8">
          <CardHeader>
            <CardTitle>Ad Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <AdPreview data={adData} />
            
            <div className="mt-12 space-y-4">
              <div className="rounded-xl bg-slate-50 p-6 border border-slate-100">
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Target Channels</span>
                  <span className="text-sm font-bold">{manualChannels.length + aiChannels.length}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Estimated Reach</span>
                  <span className="text-sm font-bold">~{(parseFloat(adData.budget) / parseFloat(adData.cpm) * 1000).toLocaleString()} views</span>
                </div>
                <div className="flex justify-between border-t pt-2 mt-2">
                  <span className="font-medium">Total Budget</span>
                  <span className="font-bold text-primary">{adData.budget} TON</span>
                </div>
              </div>

              <Button 
                onClick={handleDeploy} 
                disabled={isDeploying} 
                className="w-full h-14 text-lg font-semibold shadow-md hover:shadow-lg transition-all"
              >
                {isDeploying ? (
                  <span className="flex items-center gap-2">
                    <Loader2Icon className="h-5 w-5 animate-spin" />
                    Deploying...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Send className="h-5 w-5" />
                    Launch Campaign
                  </span>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
  );
}

function Loader2Icon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
  );
}
