
"use client";

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AdData } from './ad-composer-dashboard';
import { Upload, Info, Link as LinkIcon, Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { polishAdContent } from '@/ai/flows/polish-ad-content-flow';
import { useToast } from '@/hooks/use-toast';

interface AdFormProps {
  data: AdData;
  onChange: (data: AdData) => void;
}

export function AdForm({ data, onChange }: AdFormProps) {
  const { toast } = useToast();
  const [isPolishing, setIsPolishing] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    onChange({ ...data, [name]: value });
  };

  const handlePolish = async () => {
    if (!data.text) return;
    setIsPolishing(true);
    try {
      const result = await polishAdContent({ text: data.text, tone: 'professional' });
      onChange({ ...data, text: result.polishedText });
      toast({
        title: "Bot Assistant Updated Your Copy",
        description: result.rationale,
      });
    } catch (e) {
      toast({
        variant: "destructive",
        title: "AI Polishing Failed",
        description: "Please try again later.",
      });
    } finally {
      setIsPolishing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      onChange({ ...data, mediaUrl: url });
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-2">
        <Label htmlFor="title" className="text-sm font-semibold flex items-center gap-2">
          Campaign Internal Title
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="h-4 w-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p>Visible only to you</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </Label>
        <Input
          id="title"
          name="title"
          placeholder="e.g., Summer Flash Sale"
          value={data.title}
          onChange={handleChange}
        />
      </div>

      <div className="grid gap-2">
        <div className="flex justify-between items-center mb-1">
          <Label htmlFor="text" className="text-sm font-semibold">Ad Creative Text</Label>
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-7 text-[10px] gap-1 font-bold text-primary bg-primary/5 hover:bg-primary/10 border border-primary/20"
            onClick={handlePolish}
            disabled={isPolishing || !data.text}
          >
            {isPolishing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
            POLISH WITH AI BOT
          </Button>
        </div>
        <Textarea
          id="text"
          name="text"
          placeholder="Describe your offer..."
          className="min-h-[120px] resize-none"
          value={data.text}
          onChange={handleChange}
          maxLength={256}
        />
        <p className="text-right text-[10px] text-muted-foreground">
          {data.text.length} / 256 characters
        </p>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="url" className="text-sm font-semibold flex items-center gap-2">
          <LinkIcon className="h-3 w-3" /> Promotion URL
        </Label>
        <Input
          id="url"
          name="url"
          type="url"
          placeholder="https://t.me/yourchannel"
          value={data.url}
          onChange={handleChange}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="cpm" className="text-sm font-semibold">CPM (TON)</Label>
          <div className="relative">
            <Input
              id="cpm"
              name="cpm"
              type="number"
              step="0.01"
              className="pl-8"
              value={data.cpm}
              onChange={handleChange}
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">₮</span>
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="budget" className="text-sm font-semibold">Initial Budget (TON)</Label>
          <div className="relative">
            <Input
              id="budget"
              name="budget"
              type="number"
              step="1"
              className="pl-8"
              value={data.budget}
              onChange={handleChange}
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs">₮</span>
          </div>
        </div>
      </div>

      <div className="grid gap-2">
        <Label className="text-sm font-semibold">Media Upload</Label>
        <div className="relative group">
          <input
            type="file"
            accept="image/*,video/*"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            onChange={handleFileUpload}
          />
          <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center bg-slate-50 group-hover:bg-slate-100 transition-colors">
            <Upload className="h-5 w-5 text-primary mb-2" />
            <p className="text-xs font-medium">Click to upload media</p>
          </div>
        </div>
      </div>
    </div>
  );
}
