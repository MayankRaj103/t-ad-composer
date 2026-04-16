
"use client";

import React from 'react';
import Image from 'next/image';
import { AdData } from './ad-composer-dashboard';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { MessageSquare, MoreVertical, Send, Smile } from 'lucide-react';

interface AdPreviewProps {
  data: AdData;
}

export function AdPreview({ data }: AdPreviewProps) {
  const mediaPlaceholder = PlaceHolderImages.find(img => img.id === 'ad-preview-default');
  const avatarPlaceholder = PlaceHolderImages.find(img => img.id === 'telegram-avatar');

  const getDisplayUrl = (url: string) => {
    if (!url) return 'Learn More';
    try {
      // Try to construct with the URL, assuming https if protocol is missing
      const urlToParse = url.startsWith('http') ? url : `https://${url}`;
      const parsed = new URL(urlToParse);
      return parsed.hostname.replace('www.', '');
    } catch {
      // Fallback to the raw string if it's not a valid URL yet
      return url;
    }
  };

  const getHref = (url: string) => {
    if (!url) return '#';
    return url.startsWith('http') ? url : `https://${url}`;
  };

  return (
    <div className="flex flex-col items-center">
      <div className="w-full max-w-[420px] bg-[#E7EBF0] rounded-3xl p-6 shadow-inner border border-slate-200 aspect-[9/16] relative overflow-hidden flex flex-col">
        {/* Telegram Header Mock */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full overflow-hidden relative">
              <Image 
                src={avatarPlaceholder?.imageUrl || ''} 
                alt="Channel" 
                fill 
                className="object-cover"
              />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">Sponsored</p>
              <p className="text-[10px] text-blue-500 font-medium">bot / channel</p>
            </div>
          </div>
          <MoreVertical className="h-5 w-5 text-slate-400" />
        </div>

        {/* Ad Bubble */}
        <div className="telegram-bubble mt-auto mb-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
          {data.mediaUrl ? (
            <div className="rounded-lg overflow-hidden mb-3 relative aspect-video">
              <Image 
                src={data.mediaUrl} 
                alt="Ad Media" 
                fill 
                className="object-cover"
              />
            </div>
          ) : (
             <div className="rounded-lg overflow-hidden mb-3 relative aspect-video bg-slate-100 flex items-center justify-center text-slate-300">
               <Image 
                src={mediaPlaceholder?.imageUrl || ''} 
                alt="Placeholder" 
                fill 
                className="object-cover opacity-50"
              />
             </div>
          )}
          
          <div className="space-y-2">
            <p className="text-[15px] leading-relaxed text-slate-800 break-words">
              {data.text || "Your advertisement text will appear here..."}
            </p>
            
            <a 
              href={getHref(data.url)} 
              target="_blank" 
              rel="noopener noreferrer"
              className="block w-full bg-blue-50 text-blue-600 font-bold text-center py-2.5 rounded-lg text-sm hover:bg-blue-100 transition-colors"
            >
              {getDisplayUrl(data.url)}
            </a>
          </div>
          
          <div className="flex justify-end mt-1">
            <span className="text-[10px] text-slate-400">12:34 PM</span>
          </div>
        </div>

        {/* Bottom Bar Mock */}
        <div className="mt-auto h-12 bg-white rounded-full flex items-center px-4 gap-3 border border-slate-200">
          <Smile className="h-6 w-6 text-slate-400" />
          <div className="flex-1 text-slate-300 text-sm">Message</div>
          <Send className="h-6 w-6 text-blue-500" />
        </div>
      </div>
      <p className="mt-4 text-xs text-muted-foreground font-medium">Visual representation of your ad in Telegram</p>
    </div>
  );
}
