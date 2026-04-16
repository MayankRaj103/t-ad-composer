
"use client";

import React, { useState, useMemo } from 'react';
import { AdForm } from './ad-form';
import { AdPreview } from './ad-preview';
import { ChannelTargeting } from './channel-targeting';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Send, CheckCircle2, LayoutDashboard, Loader2, ExternalLink, Bot, Command, Copy, Rocket, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirebase, setDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type AdData = {
  title: string;
  text: string;
  url: string;
  cpm: string;
  budget: string;
  mediaUrl?: string;
  botToken?: string;
  botChatId?: string;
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
    botToken: '',
    botChatId: '',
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

  console.log("🚀 Starting T-Ad Auto-Fill...");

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

  setTimeout(() => {
    const box = document.querySelector('[contenteditable="true"]');
    if (!box) {
      console.error("❌ Targeting box not found. Make sure you are on the 'New Ad' page.");
      return;
    }

    function processChannel(i) {
      if (i >= channels.length) {
        console.log("✅ All channels added successfully!");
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
          setTimeout(() => processChannel(i + 1), 800);
        }, 400);
      }, 800);
    }
    processChannel(0);
  }, 1000);
})();`;
  }, [adData, allChannels]);

  const handleCopyScript = () => {
    navigator.clipboard.writeText(generatedScript);
    toast({
      title: "Script Copied!",
      description: "Paste this into the Telegram Ads Console.",
    });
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
      status: 'active',
      botToken: adData.botToken || '',
      botChatId: adData.botChatId || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setDocumentNonBlocking(campaignRef, campaignData, { merge: true });

    if (adData.botToken && adData.botChatId) {
      try {
        fetch(`https://api.telegram.org/bot${adData.botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: adData.botChatId,
            text: `🚀 *New Campaign Synced*\n\nCampaign: ${adData.title}\nChannels: ${allChannels.length}\nStatus: Ready for Deployment`,
            parse_mode: 'Markdown'
          })
        });
      } catch (e) {
        // Silently fail if bot token is invalid
      }
    }

    setTimeout(() => {
      setIsDeploying(false);
      setDeployed(true);
      toast({
        title: "Campaign Synchronized",
        description: "Your launch sequence is ready.",
      });
    }, 1200);
  };

  if (deployed) {
    return (
      <div className="max-w-4xl mx-auto mt-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="md:col-span-2 border-none shadow-2xl bg-slate-900 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Rocket className="h-40 w-40" />
            </div>
            <CardHeader className="relative z-10 border-b border-white/10">
              <div className="flex items-center gap-3 text-primary mb-2">
                <Rocket className="h-6 w-6" />
                <span className="text-xs font-black uppercase tracking-[0.2em]">Mission Control</span>
              </div>
              <CardTitle className="text-3xl font-black">Launch Deployment</CardTitle>
              <CardDescription className="text-slate-400">Follow the sequence to push your ad to {allChannels.length} channels.</CardDescription>
            </CardHeader>
            <CardContent className="pt-8 space-y-8 relative z-10">
              <div className="space-y-6">
                <div className="flex gap-6 group">
                  <div className="flex flex-col items-center">
                    <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center font-bold text-lg shadow-[0_0_15px_rgba(var(--primary),0.5)]">1</div>
                    <div className="w-px h-full bg-slate-800 mt-2"></div>
                  </div>
                  <div className="pb-8">
                    <h4 className="font-bold text-xl mb-2 group-hover:text-primary transition-colors">Copy Automation Logic</h4>
                    <p className="text-slate-400 text-sm mb-4">Click below to copy the auto-fill script containing your campaign data.</p>
                    <Button 
                      onClick={handleCopyScript} 
                      className="bg-slate-800 hover:bg-slate-700 border border-slate-700 gap-2"
                    >
                      <Copy className="h-4 w-4" /> Copy Script
                    </Button>
                  </div>
                </div>

                <div className="flex gap-6 group">
                  <div className="flex flex-col items-center">
                    <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center font-bold text-lg shadow-[0_0_15px_rgba(var(--primary),0.5)]">2</div>
                    <div className="w-px h-full bg-slate-800 mt-2"></div>
                  </div>
                  <div className="pb-8">
                    <h4 className="font-bold text-xl mb-2 group-hover:text-primary transition-colors">Open Ads Platform</h4>
                    <p className="text-slate-400 text-sm mb-4">The link below will open Telegram Ads directly to the 'New Ad' creation page.</p>
                    <Button 
                      onClick={() => window.open('https://ads.telegram.org/account/ad/new', '_blank')} 
                      className="bg-primary hover:bg-primary/90 gap-2 font-bold"
                    >
                      Open Telegram Ads <ExternalLink className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex gap-6 group">
                  <div className="flex flex-col items-center">
                    <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center font-bold text-lg shadow-[0_0_15px_rgba(var(--primary),0.5)]">3</div>
                  </div>
                  <div>
                    <h4 className="font-bold text-xl mb-2 group-hover:text-primary transition-colors">Execute Launch</h4>
                    <p className="text-slate-400 text-sm leading-relaxed">
                      On the Telegram page: Press <kbd className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 text-xs">F12</kbd>, go to <b>Console</b>, paste (<kbd className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 text-xs">Ctrl+V</kbd>), and hit <b>Enter</b>.
                    </p>
                    <div className="mt-4 flex items-center gap-2 text-green-500 text-xs font-bold uppercase tracking-widest bg-green-500/10 px-3 py-1.5 rounded-full w-fit">
                      <CheckCircle2 className="h-3 w-3" /> Auto-fill will start immediately
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="border-none shadow-xl bg-white">
              <CardHeader>
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Campaign Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-black text-slate-400">Title</p>
                  <p className="font-bold text-slate-900 truncate">{adData.title}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-black text-slate-400">Channels</p>
                  <p className="font-bold text-slate-900">{allChannels.length} targets</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-black text-slate-400">Budget</p>
                  <p className="font-bold text-primary">{adData.budget} TON</p>
                </div>
              </CardContent>
            </Card>
            
            <div className="flex flex-col gap-3">
              <Button onClick={() => setDeployed(false)} variant="outline" className="w-full">Edit Details</Button>
              <Button onClick={() => window.location.reload()} variant="ghost" className="w-full text-muted-foreground">Start New Campaign</Button>
            </div>

            <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex gap-3 items-start">
              <Info className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
              <p className="text-[11px] text-blue-700 leading-relaxed font-medium">
                Browsers prevent sites from automatically typing into other sites for your security. This sequence is the fastest and safest way to deploy.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div className="space-y-8">
        <Tabs defaultValue="content" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6 bg-white shadow-sm border h-12">
            <TabsTrigger value="content" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-white">
              <LayoutDashboard className="h-4 w-4" /> Content
            </TabsTrigger>
            <TabsTrigger value="targeting" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-white">
              <CheckCircle2 className="h-4 w-4" /> Targeting
            </TabsTrigger>
            <TabsTrigger value="bot" className="gap-2 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Bot className="h-4 w-4" /> Integration
            </TabsTrigger>
          </TabsList>

          <TabsContent value="content">
            <Card className="shadow-xl border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold">Ad Creative</CardTitle>
                <CardDescription>Design your message and offer</CardDescription>
              </CardHeader>
              <CardContent>
                <AdForm data={adData} onChange={setAdData} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="targeting">
            <Card className="shadow-xl border-none overflow-hidden">
              <CardHeader className="bg-primary text-white">
                <CardTitle>Channel Targeting</CardTitle>
                <CardDescription className="text-white/80">Paste up to 100 channels to target</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <ChannelTargeting 
                  adData={adData} 
                  manualChannels={manualChannels}
                  setManualChannels={setManualChannels}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="bot">
            <Card className="shadow-xl border-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bot className="h-6 w-6 text-primary" /> Bot Notifier
                </CardTitle>
                <CardDescription>Get deployment updates in Telegram</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="grid gap-2">
                    <Label>Bot Token</Label>
                    <Input 
                      placeholder="Paste your BotFather token..." 
                      value={adData.botToken}
                      onChange={(e) => setAdData({...adData, botToken: e.target.value})}
                      type="password"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Chat ID</Label>
                    <Input 
                      placeholder="Your personal chat ID..." 
                      value={adData.botChatId}
                      onChange={(e) => setAdData({...adData, botChatId: e.target.value})}
                    />
                  </div>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs text-muted-foreground">
                  <p className="font-bold mb-1 text-slate-700">How to get Chat ID?</p>
                  <p>Send a message to your bot, then visit: <code className="bg-slate-100 px-1">api.telegram.org/bot&lt;TOKEN&gt;/getUpdates</code></p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <div className="space-y-8">
        <div className="sticky top-8 space-y-8">
          <AdPreview data={adData} />
          <div className="space-y-4 px-4">
            <Button 
              onClick={handleDeploy} 
              disabled={isDeploying} 
              className="w-full h-20 text-2xl font-black shadow-2xl hover:scale-[1.02] bg-primary group transition-all"
            >
              {isDeploying ? (
                <span className="flex items-center gap-3">
                  <Loader2 className="h-8 w-8 animate-spin" /> PREPARING MISSION...
                </span>
              ) : (
                <span className="flex items-center gap-3 uppercase tracking-tight">
                  <Rocket className="h-7 w-7 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" /> Generate & Launch
                </span>
              )}
            </Button>
            <p className="text-center text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
              Ready to target {allChannels.length} channels
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
