"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Plus, X, Globe, Search, Loader2, Zap } from 'lucide-react';
import { AdData } from './ad-composer-dashboard';
import { suggestRelevantTelegramChannels } from '@/ai/flows/suggest-relevant-telegram-channels-flow';
import { cn } from '@/lib/utils';

interface ChannelTargetingProps {
  adData: AdData;
  onChannelsChange: (channels: string[]) => void;
}

export function ChannelTargeting({ adData, onChannelsChange }: ChannelTargetingProps) {
  const [manualChannels, setManualChannels] = useState<string[]>([]);
  const [aiChannels, setAiChannels] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [hasAutoTriggered, setHasAutoTriggered] = useState(false);

  useEffect(() => {
    onChannelsChange([...manualChannels, ...aiChannels]);
  }, [manualChannels, aiChannels, onChannelsChange]);

  const getAiSuggestions = useCallback(async (seeds: string[] = []) => {
    if (isSuggesting) return;
    
    setIsSuggesting(true);
    try {
      const result = await suggestRelevantTelegramChannels({
        adText: adData.text,
        adTitles: [adData.title],
        promotionUrl: adData.url,
        seedChannels: seeds
      });
      
      // Filter out duplicates
      const currentAll = [...manualChannels, ...aiChannels];
      const newChannels = result.suggestedChannels.filter(c => !currentAll.includes(c));
      
      setAiChannels(prev => [...prev, ...newChannels]);
    } catch (error) {
      console.error("Failed to fetch suggestions:", error);
    } finally {
      setIsSuggesting(false);
    }
  }, [adData, manualChannels, aiChannels, isSuggesting]);

  // Auto-trigger when user reaches 3 manual channels (or any threshold)
  useEffect(() => {
    if (manualChannels.length >= 3 && !hasAutoTriggered && !isSuggesting) {
      setHasAutoTriggered(true);
      getAiSuggestions(manualChannels);
    }
  }, [manualChannels, hasAutoTriggered, isSuggesting, getAiSuggestions]);

  const addManualChannel = () => {
    const trimmed = inputValue.trim();
    if (trimmed && !manualChannels.includes(trimmed)) {
      const formatted = trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
      setManualChannels([...manualChannels, formatted]);
      setInputValue('');
    }
  };

  const removeManualChannel = (channel: string) => {
    setManualChannels(manualChannels.filter(c => c !== channel));
  };

  const removeAiChannel = (channel: string) => {
    setAiChannels(aiChannels.filter(c => c !== channel));
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground font-medium flex items-center gap-2">
            <Globe className="h-4 w-4" /> Seed Channels
          </p>
          <span className={cn(
            "text-[10px] font-bold px-2 py-0.5 rounded-full",
            manualChannels.length >= 3 ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"
          )}>
            {manualChannels.length}/3 for Auto-Discovery
          </span>
        </div>
        
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Enter channel (e.g., @cryptonews)"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addManualChannel()}
              className="pl-9 h-11"
            />
          </div>
          <Button onClick={addManualChannel} variant="default" className="h-11">
            <Plus className="h-5 w-5 mr-1" /> Add
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 min-h-[40px] p-3 rounded-xl bg-slate-50/50 border border-slate-100">
          {manualChannels.map((channel) => (
            <Badge 
              key={channel} 
              variant="secondary" 
              className="pl-3 pr-1 py-1.5 flex items-center gap-1 bg-white border border-slate-200 shadow-sm"
            >
              <span className="font-mono text-xs">{channel}</span>
              <button onClick={() => removeManualChannel(channel)} className="hover:text-destructive transition-colors ml-1 p-0.5">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {manualChannels.length === 0 && (
            <span className="text-xs text-slate-400 italic py-1">Add a few channels to start auto-detection...</span>
          )}
        </div>
      </div>

      <div className="pt-6 border-t border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={cn(
              "h-9 w-9 rounded-xl flex items-center justify-center transition-all",
              isSuggesting ? "bg-accent text-white animate-pulse" : "bg-accent/10 text-accent"
            )}>
              {isSuggesting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Zap className="h-5 w-5" />}
            </div>
            <div>
              <h4 className="text-sm font-bold">Auto-Detected Channels</h4>
              <p className="text-[10px] text-muted-foreground">Smart matching based on your seeds</p>
            </div>
          </div>
          <Button 
            onClick={() => getAiSuggestions(manualChannels)} 
            disabled={isSuggesting || (manualChannels.length === 0 && !adData.text)} 
            size="sm" 
            variant="outline"
            className="border-accent text-accent hover:bg-accent/5"
          >
            {isSuggesting ? "Detecting..." : "Refresh Discovery"}
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2 min-h-[80px]">
          {aiChannels.map((channel) => (
            <div 
              key={channel} 
              className="group flex items-center justify-between p-3 rounded-lg border border-accent/20 bg-accent/5 hover:bg-accent/10 transition-colors"
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <Sparkles className="h-3 w-3 text-accent shrink-0" />
                <span className="text-xs font-medium text-accent truncate">{channel}</span>
              </div>
              <button 
                onClick={() => removeAiChannel(channel)} 
                className="opacity-0 group-hover:opacity-100 text-accent/60 hover:text-destructive transition-all p-1"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          
          {aiChannels.length === 0 && !isSuggesting && (
             <div className="col-span-2 flex flex-col items-center justify-center py-6 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <Sparkles className="h-6 w-6 mb-2 opacity-20" />
                <p className="text-xs">Channels will be auto-detected once you add seeds</p>
             </div>
          )}
          
          {isSuggesting && aiChannels.length === 0 && (
            <div className="col-span-2 flex items-center justify-center py-8 gap-3 text-sm text-accent animate-pulse">
              <Loader2 className="h-4 w-4 animate-spin" /> 
              <span>Analyzing market data for similar channels...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
