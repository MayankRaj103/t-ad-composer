
"use client";

import React, { useState, useMemo } from 'react';
import { AdForm } from './ad-form';
import { AdPreview } from './ad-preview';
import { ChannelTargeting } from './channel-targeting';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Send, CheckCircle2, LayoutDashboard, Loader2, ExternalLink, Bot, Command, Copy, Rocket, Info, ShieldAlert } from 'lucide-react';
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
          setTimeout(() => processChannel(i + 1), 1200);
        }, 600);
      }, 1200);
    }
    processChannel(0);
  }, 1500);
})();`;
  }, [adData, allChannels]);

  const handleCopyScript = () => {
    navigator.clipboard.writeText(generatedScript);
    toast({
      title: "Script Copied!",
      description: "Ready for deployment in the console.",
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
        // Silently fail
      }
    }

    setTimeout(() => {
      setIsDeploying(false);
      setDeployed(true);
      toast({
        title: "Campaign Ready",
        description: "Launch sequence initiated.",
      });
    }, 1200);
  };

  if (deployed) {
    return (
      <div className="max-w-4xl mx-auto mt-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="md:col-span-2 border-none shadow-2xl bg-[#0f172a] text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <Rocket className="h-60 w-60" />
            </div>
            <CardHeader className="relative z-10 border-b border-white/5 pb-8">
              <div className="flex items-center gap-3 text-primary mb-3">
                <Rocket className="h-6 w-6" />
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary/80">Operational Sync Complete</span>
              </div>
              <CardTitle className="text-4xl font-black tracking-tight">Launch Deployment</CardTitle>
              <CardDescription className="text-slate-400 text-lg">Targeting {allChannels.length} channels simultaneously.</CardDescription>
            </CardHeader>
            <CardContent className="pt-8 space-y-10 relative z-10">
              <div className="space-y-10">
                <div className="flex gap-8 group">
                  <div className="flex flex-col items-center">
                    <div className="h-12 w-12 rounded-full bg-primary flex items-center justify-center font-bold text-xl shadow-[0_0_20px_rgba(59,130,246,0.5)] border-4 border-[#0f172a]">1</div>
                    <div className="w-px h-full bg-slate-800 mt-2"></div>
                  </div>
                  <div className="pb-4">
                    <h4 className="font-bold text-2xl mb-2 group-hover:text-primary transition-colors">Copy Automation Logic</h4>
                    <p className="text-slate-400 leading-relaxed mb-6">This script contains your encrypted campaign data and targeting logic for the Telegram Ads platform.</p>
                    <Button 
                      onClick={handleCopyScript} 
                      className="bg-slate-800 hover:bg-slate-700 border border-slate-700 h-12 px-8 rounded-full gap-3 font-bold transition-all hover:scale-105"
                    >
                      <Copy className="h-5 w-5" /> Copy Script
                    </Button>
                  </div>
                </div>

                <div className="flex gap-8 group">
                  <div className="flex flex-col items-center">
                    <div className="h-12 w-12 rounded-full bg-primary flex items-center justify-center font-bold text-xl shadow-[0_0_20px_rgba(59,130,246,0.5)] border-4 border-[#0f172a]">2</div>
                    <div className="w-px h-full bg-slate-800 mt-2"></div>
                  </div>
                  <div className="pb-4">
                    <h4 className="font-bold text-2xl mb-2 group-hover:text-primary transition-colors">Initialize Ads Platform</h4>
                    <p className="text-slate-400 leading-relaxed mb-6">Open the Telegram Ads manager. We will deep-link you directly to the creation workspace.</p>
                    <Button 
                      onClick={() => window.open('https://ads.telegram.org/account/ad/new', '_blank')} 
                      className="bg-primary hover:bg-primary/90 h-12 px-8 rounded-full gap-3 font-bold transition-all hover:scale-105 shadow-xl shadow-primary/20"
                    >
                      Open Telegram Ads <ExternalLink className="h-5 w-5" />
                    </Button>
                  </div>
                </div>

                <div className="flex gap-8 group">
                  <div className="flex flex-col items-center">
                    <div className="h-12 w-12 rounded-full bg-primary flex items-center justify-center font-bold text-xl shadow-[0_0_20px_rgba(59,130,246,0.5)] border-4 border-[#0f172a]">3</div>
                  </div>
                  <div>
                    <h4 className="font-bold text-2xl mb-2 group-hover:text-primary transition-colors">Execute Handshake</h4>
                    <p className="text-slate-400 leading-relaxed max-w-md">
                      On the Telegram page: Press <kbd className="bg-slate-800 px-2 py-1 rounded border border-slate-700 text-xs font-mono">F12</kbd>, select <b>Console</b>, paste (<kbd className="bg-slate-800 px-2 py-1 rounded border border-slate-700 text-xs font-mono">Ctrl+V</kbd>), and press <b>Enter</b>.
                    </p>
                    <div className="mt-6 flex items-center gap-2 text-green-400 text-xs font-black uppercase tracking-widest bg-green-400/10 px-4 py-2 rounded-full w-fit border border-green-400/20">
                      <CheckCircle2 className="h-3 w-3" /> Auto-fill sequence will begin
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="border-none shadow-xl bg-white">
              <CardHeader className="pb-4">
                <CardTitle className="text-[10px] font-black uppercase tracking-widest text-slate-400">Mission Parameters</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-black text-slate-400">Campaign</p>
                  <p className="font-bold text-slate-900 truncate text-lg leading-tight">{adData.title}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-black text-slate-400">Total Reach</p>
                  <p className="font-bold text-slate-900 text-lg leading-tight">{allChannels.length} Channels</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-black text-slate-400">Allocation</p>
                  <p className="font-bold text-primary text-2xl font-black">{adData.budget} TON</p>
                </div>
              </CardContent>
            </Card>
            
            <div className="flex flex-col gap-3">
              <Button onClick={() => setDeployed(false)} variant="outline" className="w-full h-11 font-bold border-slate-200 hover:bg-slate-50">Edit Parameters</Button>
              <Button onClick={() => window.location.reload()} variant="ghost" className="w-full text-slate-400 font-medium hover:text-slate-600">New Campaign</Button>
            </div>

            <div className="p-6 bg-slate-900 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-amber-500">
                <ShieldAlert className="h-4 w-4" />
                <span className="text-[10px] font-black uppercase tracking-widest">Security Protocol</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed font-medium italic">
                Cross-site automation is blocked by browsers for your safety. This "Copy-Paste" handshake is the most secure method to bridge your data to Telegram without compromising your account.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 pb-20">
      <div className="space-y-8">
        <Tabs defaultValue="content" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6 bg-white shadow-sm border h-14 p-1 rounded-xl">
            <TabsTrigger value="content" className="gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white font-bold">
              <LayoutDashboard className="h-4 w-4" /> Content
            </TabsTrigger>
            <TabsTrigger value="targeting" className="gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white font-bold">
              <CheckCircle2 className="h-4 w-4" /> Targeting
            </TabsTrigger>
            <TabsTrigger value="bot" className="gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white font-bold">
              <Bot className="h-4 w-4" /> Bot Integration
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
                    <Label className="font-bold text-xs uppercase tracking-wider text-slate-500">Bot Token</Label>
                    <Input 
                      placeholder="Paste your BotFather token..." 
                      value={adData.botToken}
                      onChange={(e) => setAdData({...adData, botToken: e.target.value})}
                      type="password"
                      className="h-12 border-slate-200 rounded-xl"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label className="font-bold text-xs uppercase tracking-wider text-slate-500">Chat ID</Label>
                    <Input 
                      placeholder="Your personal chat ID..." 
                      value={adData.botChatId}
                      onChange={(e) => setAdData({...adData, botChatId: e.target.value})}
                      className="h-12 border-slate-200 rounded-xl"
                    />
                  </div>
                </div>
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 text-[11px] text-muted-foreground leading-relaxed">
                  <p className="font-black mb-2 text-slate-700 uppercase tracking-widest">Setup Guide</p>
                  <p>1. Send a message to your bot in Telegram.</p>
                  <p>2. Visit: <code className="bg-slate-200 px-1.5 py-0.5 rounded text-slate-800 font-mono">api.telegram.org/bot{"<TOKEN>"}/getUpdates</code></p>
                  <p className="mt-2 text-primary font-bold">This bot will notify you when your campaign is ready to copy.</p>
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
              className="w-full h-24 text-2xl font-black shadow-[0_20px_40px_rgba(59,130,246,0.3)] hover:scale-[1.02] bg-primary group transition-all rounded-3xl"
            >
              {isDeploying ? (
                <span className="flex items-center gap-4">
                  <Loader2 className="h-8 w-8 animate-spin" /> SYNCING...
                </span>
              ) : (
                <span className="flex items-center gap-4 uppercase tracking-tighter">
                  <Rocket className="h-8 w-8 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" /> Generate & Launch
                </span>
              )}
            </Button>
            <p className="text-center text-[10px] text-muted-foreground font-black uppercase tracking-[0.2em]">
              Targeting {allChannels.length} Channels in Deployment script
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
