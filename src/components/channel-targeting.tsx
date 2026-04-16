"use client";

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Plus, X, Globe, Search, Loader2 } from 'lucide-react';
import { AdData } from './ad-composer-dashboard';
import { suggestRelevantTelegramChannels } from '@/ai/flows/suggest-relevant-telegram-channels-flow';

interface ChannelTargetingProps {
  adData: AdData;
  onChannelsChange: (channels: string[]) => void;
}

export function ChannelTargeting({ adData, onChannelsChange }: ChannelTargetingProps) {
  const [manualChannels, setManualChannels] = useState<string[]>([]);
  const [aiChannels, setAiChannels] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSuggesting, setIsSuggesting] = useState(false);

  useEffect(() => {
    onChannelsChange([...manualChannels, ...aiChannels]);
  }, [manualChannels, aiChannels, onChannelsChange]);

  const addManualChannel = () => {
    if (inputValue && !manualChannels.includes(inputValue)) {
      setManualChannels([...manualChannels, inputValue]);
      setInputValue('');
    }
  };

  const removeManualChannel = (channel: string) => {
    setManualChannels(manualChannels.filter(c => c !== channel));
  };

  const removeAiChannel = (channel: string) => {
    setAiChannels(aiChannels.filter(c => c !== channel));
  };

  const getAiSuggestions = async () => {
    setIsSuggesting(true);
    try {
      const result = await suggestRelevantTelegramChannels({
        adText: adData.text,
        adTitles: [adData.title],
        promotionUrl: adData.url
      });
      // Filter out duplicates
      const newChannels = result.suggestedChannels.filter(c => !aiChannels.includes(c) && !manualChannels.includes(c));
      setAiChannels([...aiChannels, ...newChannels]);
    } catch (error) {
      console.error("Failed to fetch suggestions:", error);
    } finally {
      setIsSuggesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground font-medium flex items-center gap-2">
          <Globe className="h-4 w-4" /> Enter 5-10 specific Telegram channels
        </p>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="e.g., @cryptonews"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addManualChannel()}
              className="pl-9"
            />
          </div>
          <Button onClick={addManualChannel} variant="outline" size="icon">
            <Plus className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 min-h-[40px]">
          {manualChannels.map((channel) => (
            <Badge 
              key={channel} 
              variant="secondary" 
              className="pl-3 pr-1 py-1 flex items-center gap-1 bg-white border border-slate-200"
            >
              {channel}
              <button onClick={() => removeManualChannel(channel)} className="hover:text-destructive transition-colors">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {manualChannels.length === 0 && (
            <span className="text-xs text-slate-400 italic">No channels added manually yet...</span>
          )}
        </div>
      </div>

      <div className="pt-6 border-t border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center text-accent">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold">AI Recommendations</h4>
              <p className="text-[10px] text-muted-foreground">Based on your ad content</p>
            </div>
          </div>
          <Button 
            onClick={getAiSuggestions} 
            disabled={isSuggesting || !adData.text} 
            size="sm" 
            variant="outline"
            className="border-accent text-accent hover:bg-accent/5"
          >
            {isSuggesting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Get Suggestions"}
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 min-h-[40px]">
          {aiChannels.map((channel) => (
            <Badge 
              key={channel} 
              className="pl-3 pr-1 py-1 flex items-center gap-1 bg-accent/10 text-accent border-accent/20 hover:bg-accent/20"
            >
              {channel}
              <button onClick={() => removeAiChannel(channel)} className="hover:text-destructive">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {aiChannels.length === 0 && !isSuggesting && (
             <span className="text-xs text-slate-400 italic">Click the button above for AI-powered suggestions.</span>
          )}
          {isSuggesting && (
            <div className="flex items-center gap-2 text-xs text-accent animate-pulse">
              <Loader2 className="h-3 w-3 animate-spin" /> Analyzing ad creative...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}