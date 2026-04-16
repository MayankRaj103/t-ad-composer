
"use client";

import React, { useState, useMemo } from 'react';
import { AdForm } from './ad-form';
import { AdPreview } from './ad-preview';
import { ChannelTargeting } from './channel-targeting';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Send, CheckCircle2, LayoutDashboard, Terminal, Loader2, ExternalLink, Zap, Bot, Settings, Command } from 'lucide-react';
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
    if (!box) return;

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
      status: 'active',
      botToken: adData.botToken || '',
      botChatId: adData.botChatId || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setDocumentNonBlocking(campaignRef, campaignData, { merge: true });

    // Bot Integration Notification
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
        console.error("Bot notification failed", e);
      }
    }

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
              <div className="bg-slate-900 rounded-xl p-8 text-left space-y-6 shadow-2xl border border-slate-700">
                <div className="flex items-center gap-3 border-b border-slate-700 pb-4">
                   <Command className="h-6 w-6 text-primary" />
                   <h3 className="text-white font-bold text-lg uppercase tracking-tight">Deployment Steps</h3>
                </div>
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white text-xs font-bold">1</span>
                    <p className="text-slate-200 text-sm leading-relaxed">Click the blue button below to open Telegram Ads.</p>
                  </div>
                  <div className="flex gap-4">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white text-xs font-bold">2</span>
                    <p className="text-slate-200 text-sm leading-relaxed">Press <kbd className="bg-slate-700 px-2 py-1 rounded text-white text-xs font-mono shadow-sm">F12</kbd> or <kbd className="bg-slate-700 px-2 py-1 rounded text-white text-xs font-mono shadow-sm">Inspect</kbd> and go to the <b>Console</b> tab.</p>
                  </div>
                  <div className="flex gap-4">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white text-xs font-bold">3</span>
                    <p className="text-slate-200 text-sm leading-relaxed">Paste (<kbd className="bg-slate-700 px-2 py-1 rounded text-white text-xs font-mono shadow-sm">Ctrl+V</kbd>) the code and press <kbd className="bg-slate-700 px-2 py-1 rounded text-white text-xs font-mono shadow-sm">Enter</kbd>.</p>
                  </div>
                </div>
              </div>

              <Button 
                onClick={handleCopyAndGo} 
                size="lg" 
                className="w-full h-20 text-2xl font-black gap-3 shadow-2xl hover:scale-[1.02] transition-all bg-[#0088cc] hover:bg-[#0077b5]"
              >
                Copy Script & Launch <ExternalLink className="h-7 w-7" />
              </Button>
            </div>
          </CardContent>
        </Card>
        <div className="flex justify-center gap-4">
          <Button onClick={() => setDeployed(false)} variant="ghost" className="text-muted-foreground">Modify Campaign</Button>
          <Button onClick={() => window.location.reload()} variant="outline">New Campaign</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div className="space-y-8">
        <Tabs defaultValue="content" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6 bg-white shadow-sm border">
            <TabsTrigger value="content" className="gap-2">
              <LayoutDashboard className="h-4 w-4" /> Content
            </TabsTrigger>
            <TabsTrigger value="targeting" className="gap-2">
              <CheckCircle2 className="h-4 w-4" /> Targeting
            </TabsTrigger>
            <TabsTrigger value="bot" className="gap-2">
              <Bot className="h-4 w-4" /> Bot Integration
            </TabsTrigger>
          </TabsList>

          <TabsContent value="content">
            <Card className="shadow-xl border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold">Ad Creative</CardTitle>
                <CardDescription>Design your message</CardDescription>
              </CardHeader>
              <CardContent>
                <AdForm data={adData} onChange={setAdData} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="targeting">
            <Card className="shadow-xl border-none overflow-hidden">
              <CardHeader className="bg-[#0088cc] text-white">
                <CardTitle>Manual Targeting</CardTitle>
                <CardDescription className="text-white/80">Paste your list of up to 100 channels</CardDescription>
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
                <CardDescription>Get status updates in your Telegram</CardDescription>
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
              className="w-full h-20 text-2xl font-black shadow-2xl hover:scale-[1.02] bg-primary"
            >
              {isDeploying ? (
                <span className="flex items-center gap-3">
                  <Loader2 className="h-8 w-8 animate-spin" /> PREPARING...
                </span>
              ) : (
                <span className="flex items-center gap-3 uppercase tracking-tight">
                  <Send className="h-7 w-7" /> Generate & Launch
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
