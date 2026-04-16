
"use client";

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Plus, X, Globe, Search, ListPlus } from 'lucide-react';
import { AdData } from './ad-composer-dashboard';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ChannelTargetingProps {
  adData: AdData;
  manualChannels: string[];
  setManualChannels: React.Dispatch<React.SetStateAction<string[]>>;
}

export function ChannelTargeting({ 
  adData, 
  manualChannels, 
  setManualChannels 
}: ChannelTargetingProps) {
  const [inputValue, setInputValue] = useState('');
  const [bulkValue, setBulkValue] = useState('');
  const { toast } = useToast();

  const normalizeChannel = (trimmed: string) => {
    if (!trimmed) return null;
    let formatted = trimmed;
    // Handle URLs like https://t.me/channel
    if (trimmed.includes('t.me/')) {
       return trimmed;
    }
    // Handle @handles
    formatted = trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
    return formatted;
  };

  const addManualChannel = () => {
    const trimmed = inputValue.trim();
    const formatted = normalizeChannel(trimmed);
    if (formatted && !manualChannels.includes(formatted)) {
      setManualChannels(prev => [...prev, formatted]);
    }
    setInputValue('');
  };

  const addBulkChannels = () => {
    // Split by comma, space, or newline
    const lines = bulkValue.split(/[\n,\s]+/).map(l => l.trim()).filter(Boolean);
    const normalized = lines.map(normalizeChannel).filter((v): v is string => !!v);
    
    if (normalized.length === 0) return;

    setManualChannels(prev => {
      const combined = [...prev, ...normalized];
      const unique = Array.from(new Set(combined)).slice(0, 100);
      return unique;
    });
    setBulkValue('');
    toast({
      title: "Targeting Updated",
      description: `Processed and added ${normalized.length} unique channels.`,
    });
  };

  const removeChannel = (channel: string) => {
    setManualChannels(prev => prev.filter(c => c !== channel));
  };

  const clearAll = () => {
    setManualChannels([]);
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="bulk" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-4">
          <TabsTrigger value="single" className="flex items-center gap-2">
            <Search className="h-4 w-4" /> Individual
          </TabsTrigger>
          <TabsTrigger value="bulk" className="flex items-center gap-2">
            <ListPlus className="h-4 w-4" /> Bulk List
          </TabsTrigger>
        </TabsList>

        <TabsContent value="single" className="space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="e.g., @cryptonews or t.me/example"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addManualChannel()}
                className="pl-9 h-11"
              />
            </div>
            <Button onClick={addManualChannel} variant="default" className="h-11">
              Add
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="bulk" className="space-y-4">
          <div className="space-y-3">
            <Textarea
              placeholder="Paste your links or handles here (separated by space, comma or new line)..."
              value={bulkValue}
              onChange={(e) => setBulkValue(e.target.value)}
              className="min-h-[150px] resize-none font-mono text-xs p-4"
            />
            <Button onClick={addBulkChannels} className="w-full h-11 bg-slate-800 hover:bg-slate-900" variant="secondary">
              <Plus className="h-5 w-5 mr-2" /> Process List
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground font-bold flex items-center gap-2 uppercase tracking-tight">
            <Globe className="h-4 w-4" /> Target Channels ({manualChannels.length}/100)
          </p>
          {manualChannels.length > 0 && (
            <button 
              onClick={clearAll} 
              className="text-[10px] font-black text-destructive hover:underline uppercase tracking-widest"
            >
              Clear All
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2 min-h-[100px] p-4 rounded-xl bg-slate-50 border border-slate-100 max-h-[300px] overflow-y-auto">
          {manualChannels.map((channel) => (
            <Badge 
              key={channel} 
              variant="secondary" 
              className="pl-3 pr-1 py-1.5 flex items-center gap-1 bg-white border border-slate-200 shadow-sm"
            >
              <span className="font-mono text-[10px] font-bold">{channel}</span>
              <button onClick={() => removeChannel(channel)} className="hover:text-destructive transition-colors ml-1 p-0.5">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {manualChannels.length === 0 && (
            <div className="w-full flex flex-col items-center justify-center py-10 text-slate-300">
              <ListPlus className="h-10 w-10 mb-2 opacity-20" />
              <p className="text-xs font-medium italic">Your target list is empty</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
