"use client";

import React, { useState } from 'react';
import { AdForm } from './ad-form';
import { AdPreview } from './ad-preview';
import { ChannelTargeting } from './channel-targeting';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Send, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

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
  const [adData, setAdData] = useState<AdData>({
    title: 'Limited Offer!',
    text: 'Join our exclusive community and get early access to our premium features. Don\'t miss out on this opportunity!',
    url: 'https://t.me/example_bot',
    cpm: '0.5',
    budget: '50',
  });
  const [channels, setChannels] = useState<string[]>([]);
  const [isDeploying, setIsDeploying] = useState(false);
  const [deployed, setDeployed] = useState(false);

  const handleDeploy = async () => {
    if (channels.length < 5) {
      toast({
        title: "Targeting Required",
        description: "Please select at least 5 target channels before deploying.",
        variant: "destructive"
      });
      return;
    }

    setIsDeploying(true);
    // Simulate deployment
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsDeploying(false);
    setDeployed(true);
    toast({
      title: "Campaign Launched!",
      description: `Your ad has been successfully sent to ${channels.length} channels.`,
    });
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
              Your advertisement is now live across {channels.length} targeted Telegram channels.
            </p>
          </div>
          <Button onClick={() => window.location.reload()} size="lg" className="mt-4">
            Create Another Campaign
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      {/* Column 1: Creation & Config */}
      <div className="space-y-8">
        <Card className="shadow-lg border-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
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
              onChannelsChange={setChannels} 
            />
          </CardContent>
        </Card>
      </div>

      {/* Column 2: Preview & Deployment */}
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
                  <span className="text-sm font-bold">{channels.length}</span>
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
                    <span className="animate-spin rounded-full h-4 w-4 border-2 border-current border-t-transparent"></span>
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