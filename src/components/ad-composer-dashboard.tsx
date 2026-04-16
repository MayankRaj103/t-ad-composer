
"use client";

import React, { useState, useMemo } from 'react';
import { AdForm } from './ad-form';
import { AdPreview } from './ad-preview';
import { ChannelTargeting } from './channel-targeting';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Send, CheckCircle2, LayoutDashboard, Copy, Terminal, Plus, Loader2, ExternalLink } from 'lucide-react';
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
    title: 'Finance Special',
    text: 'Join our exclusive finance community for daily insights and market updates.',
    url: 'https://t.me/FinanceWithSunil',
    cpm: '0.5',
    budget: '50',
  });

  const [manualChannels, setManualChannels] = useState<string[]>([]);
  const [aiChannels, setAiChannels] = useState<string[]>([]);
  const [isDeploying, setIsDeploying] = useState(false);
  const [deployed, setDeployed] = useState(false);

  const allChannels = useMemo(() => {
    return Array.from(new Set([...manualChannels, ...aiChannels])).map(ch => {
      if (ch.startsWith('http')) return ch;
      const handle = ch.startsWith('@') ? ch.substring(1) : ch;
      return `https://t.me/${handle}`;
    });
  }, [manualChannels, aiChannels]);

  const generatedScript = useMemo(() => {
    return `(function () {
  // ================= DATA =================
  const data = {
    title: ${JSON.stringify(adData.title)},
    text: ${JSON.stringify(adData.text)},
    url: ${JSON.stringify(adData.url)},
    cpm: ${JSON.stringify(adData.cpm)},
    budget: ${JSON.stringify(adData.budget)}
  };

  const channels = ${JSON.stringify(allChannels)};

  // ================= FORM FILL =================
  function fill(el, value) {
    if (!el) return;
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
  }

  document.querySelectorAll("input, textarea").forEach(el => {
    const p = (el.placeholder || "").toLowerCase();
    const n = (el.name || "").toLowerCase();
    const t = (el.type || "").toLowerCase();

    if (p.includes("title") || n.includes("title")) fill(el, data.title);
    if (p.includes("text") || n.includes("text") || el.tagName === "TEXTAREA") fill(el, data.text);
    if (p.includes("url") || n.includes("url") || t === "url") fill(el, data.url);
    if (p.includes("cpm") || n.includes("cpm")) fill(el, data.cpm);
    if (p.includes("budget") || n.includes("budget")) fill(el, data.budget);
  });

  // ================= CHANNEL PART =================
  setTimeout(() => {
    const box = document.querySelector('[contenteditable="true"]');
    function processChannel(i) {
      if (i >= channels.length) return;
      box.focus();
      document.execCommand("selectAll", false, null);
      document.execCommand("delete", false, null);
      document.execCommand("insertText", false, channels[i]);
      setTimeout(() => {
        box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        box.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true }));
        setTimeout(() => {
          document.body.click();
          setTimeout(() => {
            processChannel(i + 1);
          }, 1200);
        }, 600);
      }, 1200);
    }
    processChannel(0);
  }, 1500);
})();`;
  }, [adData, allChannels]);

  const handleCopyAndGo = () => {
    navigator.clipboard.writeText(generatedScript);
    toast({
      title: "Script Ready!",
      description: "Automation code copied. Opening Telegram Ads platform...",
    });
    setTimeout(() => {
      window.open('https://ads.telegram.org/', '_blank');
    }, 1000);
  };

  const handleDeploy = async () => {
    if (!user || !firestore) return;

    if (allChannels.length < 1) {
      toast({
        title: "Targeting Required",
        description: "Please select at least one target channel.",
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

    setTimeout(() => {
      setIsDeploying(false);
      setDeployed(true);
      toast({
        title: "Success",
        description: "Campaign data synchronized and launcher ready.",
      });
    }, 1200);
  };

  if (deployed) {
    return (
      <div className="max-w-3xl mx-auto mt-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Card className="text-center py-12 shadow-2xl border-none bg-gradient-to-b from-white to-slate-50">
          <CardContent className="flex flex-col items-center gap-6">
            <div className="h-24 w-24 rounded-full bg-green-100 flex items-center justify-center mb-4">
              <CheckCircle2 className="h-14 w-14 text-green-600" />
            </div>
            <div>
              <h2 className="text-4xl font-black mb-3">Launch Sequence Ready</h2>
              <p className="text-muted-foreground text-lg max-w-md mx-auto">
                Your campaign data for <span className="text-foreground font-bold">{adData.title}</span> has been processed. 
                Click below to copy the automation script and open the Telegram Ads platform.
              </p>
            </div>
            
            <div className="w-full max-w-md space-y-4 pt-4">
              <Button 
                onClick={handleCopyAndGo} 
                size="lg" 
                className="w-full h-16 text-xl font-bold gap-3 shadow-lg hover:shadow-xl transition-all bg-[#0088cc] hover:bg-[#0077b5]"
              >
                Copy & Go to Telegram <ExternalLink className="h-6 w-6" />
              </Button>
              <p className="text-xs text-muted-foreground flex items-center justify-center gap-2">
                <Terminal className="h-3 w-3" /> Script updated with {allChannels.length} target channels
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-center gap-4">
          <Button onClick={() => setDeployed(false)} variant="ghost">
            Modify Data
          </Button>
          <Button onClick={() => window.location.reload()} variant="outline">
            Create New Campaign
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div className="space-y-8">
        <Card className="shadow-xl border-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl font-bold">
              <LayoutDashboard className="h-6 w-6 text-primary" />
              Ad Content
            </CardTitle>
            <CardDescription>Fill in your advertisement details</CardDescription>
          </CardHeader>
          <CardContent>
            <AdForm data={adData} onChange={setAdData} />
          </CardContent>
        </Card>

        <Card className="shadow-xl border-none overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-accent to-primary text-white">
            <CardTitle>Channel Targeting</CardTitle>
            <CardDescription className="text-white/80">Add seed channels to trigger auto-detection</CardDescription>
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
        <div className="sticky top-8 space-y-8">
          <AdPreview data={adData} />
          
          <div className="space-y-4 px-4">
            <div className="rounded-2xl bg-white p-6 shadow-lg border border-slate-100 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Automation Status</span>
                <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-md flex items-center gap-1">
                  <div className="h-1.5 w-1.5 rounded-full bg-green-600 animate-pulse" />
                  Live Syncing
                </span>
              </div>
              <div className="flex justify-between border-t pt-3">
                <span className="font-semibold">Total Channels</span>
                <span className="font-black text-primary text-lg">{allChannels.length}</span>
              </div>
            </div>

            <Button 
              onClick={handleDeploy} 
              disabled={isDeploying} 
              className="w-full h-16 text-xl font-black shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              {isDeploying ? (
                <span className="flex items-center gap-3">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  PREPARING...
                </span>
              ) : (
                <span className="flex items-center gap-3">
                  <Send className="h-6 w-6" />
                  GENERATE & LAUNCH
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
