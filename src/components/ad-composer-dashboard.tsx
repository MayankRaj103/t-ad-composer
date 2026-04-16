
"use client";

import React, { useState, useMemo } from 'react';
import { AdForm } from './ad-form';
import { AdPreview } from './ad-preview';
import { ChannelTargeting } from './channel-targeting';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Send, CheckCircle2, LayoutDashboard, Terminal, Loader2, ExternalLink, Zap } from 'lucide-react';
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
    title: 'New Campaign',
    text: 'Check out our latest updates!',
    url: 'https://t.me/yourchannel',
    cpm: '0.5',
    budget: '50',
  });

  const [manualChannels, setManualChannels] = useState<string[]>([]);
  const [isDeploying, setIsDeploying] = useState(false);
  const [deployed, setDeployed] = useState(false);

  const allChannels = useMemo(() => {
    return Array.from(new Set(manualChannels)).map(ch => {
      if (ch.startsWith('http')) return ch;
      const handle = ch.startsWith('@') ? ch.substring(1) : ch;
      return `https://t.me/${handle}`;
    });
  }, [manualChannels]);

  const generatedScript = useMemo(() => {
    return `(function () {
  // ================= T-AD COMPOSER AUTOMATION =================
  const data = {
    title: ${JSON.stringify(adData.title)},
    text: ${JSON.stringify(adData.text)},
    url: ${JSON.stringify(adData.url)},
    cpm: ${JSON.stringify(adData.cpm)},
    budget: ${JSON.stringify(adData.budget)}
  };

  const channels = ${JSON.stringify(allChannels)};

  function fill(el, value) {
    if (!el) return;
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
  }

  // Fill Form Fields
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

  // Channel Targeting Sequence
  setTimeout(() => {
    const box = document.querySelector('[contenteditable="true"]');
    if (!box) {
      console.error("Targeting input not found. Make sure you are on the Campaign Creation page.");
      return;
    }

    function processChannel(i) {
      if (i >= channels.length) {
        console.log("Automation Complete: " + channels.length + " channels added.");
        return;
      }
      box.focus();
      document.execCommand("selectAll", false, null);
      document.execCommand("delete", false, null);
      document.execCommand("insertText", false, channels[i]);
      
      setTimeout(() => {
        box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        box.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true }));
        setTimeout(() => {
          document.body.click(); 
          setTimeout(() => processChannel(i + 1), 1200);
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
      window.open('https://ads.telegram.org/account/ad/new', '_blank');
    }, 1000);
  };

  const handleDeploy = async () => {
    if (!user || !firestore) return;

    if (allChannels.length < 1) {
      toast({
        title: "Targeting Required",
        description: "Please add at least one target channel.",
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
      recommendedChannelIds: [],
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setDocumentNonBlocking(campaignRef, campaignData, { merge: true });

    // Simulate preparation time
    setTimeout(() => {
      setIsDeploying(false);
      setDeployed(true);
      toast({
        title: "Campaign Synchronized",
        description: "Your launch sequence is ready.",
      });
    }, 1500);
  };

  if (deployed) {
    return (
      <div className="max-w-3xl mx-auto mt-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Card className="text-center py-12 shadow-2xl border-none bg-gradient-to-b from-white to-slate-50 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <Zap className="h-48 w-48 text-primary" />
          </div>
          <CardContent className="flex flex-col items-center gap-6 relative z-10">
            <div className="h-24 w-24 rounded-full bg-green-100 flex items-center justify-center mb-4">
              <CheckCircle2 className="h-14 w-14 text-green-600" />
            </div>
            <div>
              <h2 className="text-4xl font-black mb-3">Launch Sequence Ready</h2>
              <p className="text-muted-foreground text-lg max-w-md mx-auto">
                Ready to deploy <span className="text-foreground font-bold">{adData.title}</span> to {allChannels.length} channels.
              </p>
            </div>
            
            <div className="w-full max-w-md space-y-6 pt-4">
              <div className="bg-slate-900 rounded-xl p-6 text-left space-y-4 shadow-inner">
                <p className="text-slate-300 text-sm font-medium flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-green-400" /> Final Step:
                </p>
                <ol className="text-slate-100 text-sm space-y-3 list-decimal pl-5 opacity-90">
                  <li>Click the blue button below</li>
                  <li>In the new tab, press <kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-xs">F12</kbd> (Console)</li>
                  <li>Paste (<kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-xs">Ctrl+V</kbd>) and press <kbd className="bg-slate-700 px-1.5 py-0.5 rounded text-xs">Enter</kbd></li>
                </ol>
              </div>

              <Button 
                onClick={handleCopyAndGo} 
                size="lg" 
                className="w-full h-16 text-xl font-bold gap-3 shadow-lg hover:shadow-xl transition-all bg-[#0088cc] hover:bg-[#0077b5]"
              >
                Copy & Go to Telegram <ExternalLink className="h-6 w-6" />
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-center gap-4">
          <Button onClick={() => setDeployed(false)} variant="ghost" className="text-muted-foreground">
            Modify Campaign
          </Button>
          <Button onClick={() => window.location.reload()} variant="outline">
            New Campaign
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
          <CardHeader className="bg-[#0088cc] text-white">
            <CardTitle>Targeting</CardTitle>
            <CardDescription className="text-white/80">Paste your channel list (up to 100)</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <ChannelTargeting 
              adData={adData} 
              manualChannels={manualChannels}
              setManualChannels={setManualChannels}
            />
          </CardContent>
        </Card>
      </div>

      <div className="space-y-8">
        <div className="sticky top-8 space-y-8">
          <AdPreview data={adData} />
          
          <div className="space-y-4 px-4">
            <div className="rounded-2xl bg-white p-6 shadow-lg border border-slate-100 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Automation Status</span>
                <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-md flex items-center gap-1">
                  <div className="h-1.5 w-1.5 rounded-full bg-green-600 animate-pulse" />
                  Live Syncing
                </span>
              </div>
              <div className="flex justify-between items-end border-t pt-4">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase font-bold tracking-widest">Total Channels</p>
                  <p className="font-black text-3xl text-primary">{allChannels.length}</p>
                </div>
                <div className="text-right space-y-1">
                  <p className="text-xs text-muted-foreground uppercase font-bold tracking-widest">Est. Reach</p>
                  <p className="font-black text-xl text-slate-700">~{allChannels.length * 15}k</p>
                </div>
              </div>
            </div>

            <Button 
              onClick={handleDeploy} 
              disabled={isDeploying} 
              className="w-full h-20 text-2xl font-black shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all bg-primary hover:bg-primary/90"
            >
              {isDeploying ? (
                <span className="flex items-center gap-3">
                  <Loader2 className="h-8 w-8 animate-spin" />
                  PREPARING...
                </span>
              ) : (
                <span className="flex items-center gap-3 uppercase tracking-tight">
                  <Send className="h-7 w-7" />
                  Generate & Launch
                </span>
              )}
            </Button>
            <p className="text-center text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
              Secure Cloud Synchronization Active
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
