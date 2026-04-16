
"use client";

import React, { useState, useMemo } from 'react';
import { AdForm } from './ad-form';
import { AdPreview } from './ad-preview';
import { ChannelTargeting } from './channel-targeting';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Send, CheckCircle2, LayoutDashboard, Copy, Terminal, Plus, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirebase, setDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

  const allChannels = useMemo(() => {
    return Array.from(new Set([...manualChannels, ...aiChannels]));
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

  const handleCopyScript = () => {
    navigator.clipboard.writeText(generatedScript);
    toast({
      title: "Script Copied!",
      description: "The automation script is ready for use on the Telegram Ads platform.",
    });
  };

  const handleDeploy = async () => {
    if (!user || !firestore) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to launch a campaign.",
        variant: "destructive"
      });
      return;
    }

    if (allChannels.length < 3) {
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

    setTimeout(() => {
      setIsDeploying(false);
      setDeployed(true);
      toast({
        title: "Campaign Data Saved!",
        description: `Your campaign has been archived and your automation script is ready.`,
      });
    }, 1500);
  };

  if (deployed) {
    return (
      <div className="max-w-4xl mx-auto mt-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Card className="text-center py-10">
          <CardContent className="flex flex-col items-center gap-6">
            <div className="h-20 w-20 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            </div>
            <div>
              <h2 className="text-3xl font-bold mb-2">Campaign Ready!</h2>
              <p className="text-muted-foreground text-lg">
                Your data is saved. Copy the script below and run it in the browser console on the Telegram Ads page.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-accent/20 bg-accent/5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-accent">
              <Terminal className="h-5 w-5" />
              Generated Automation Script
            </CardTitle>
            <Button variant="outline" size="sm" onClick={handleCopyScript} className="gap-2 border-accent text-accent hover:bg-accent/10">
              <Copy className="h-4 w-4" /> Copy Script
            </Button>
          </CardHeader>
          <CardContent>
            <pre className="p-4 bg-slate-950 text-slate-50 rounded-lg overflow-x-auto text-xs font-mono leading-relaxed max-h-[400px]">
              {generatedScript}
            </pre>
          </CardContent>
        </Card>

        <div className="flex justify-center gap-4">
          <Button onClick={() => setDeployed(false)} variant="outline" size="lg">
            Modify Campaign
          </Button>
          <Button onClick={() => window.location.reload()} size="lg">
            <Plus className="h-5 w-5 mr-2" /> Create New
          </Button>
        </div>
      </div>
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
            <CardTitle>Campaign Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="preview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="preview">Live Preview</TabsTrigger>
                <TabsTrigger value="script">Automation Script</TabsTrigger>
              </TabsList>
              
              <TabsContent value="preview">
                <AdPreview data={adData} />
              </TabsContent>
              
              <TabsContent value="script">
                <div className="space-y-4">
                  <div className="p-4 bg-slate-100 rounded-lg border border-slate-200">
                    <p className="text-xs text-muted-foreground mb-2 font-medium">Script Preview (Updating Live)</p>
                    <pre className="text-[10px] font-mono text-slate-600 overflow-hidden line-clamp-[12]">
                      {generatedScript}
                    </pre>
                  </div>
                  <Button variant="outline" size="sm" className="w-full gap-2" onClick={handleCopyScript}>
                    <Copy className="h-4 w-4" /> Copy Current Version
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
            
            <div className="mt-8 space-y-4">
              <div className="rounded-xl bg-slate-50 p-6 border border-slate-100">
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Target Channels</span>
                  <span className="text-sm font-bold">{allChannels.length}</span>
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
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Saving...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Send className="h-5 w-5" />
                    Generate & Launch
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
