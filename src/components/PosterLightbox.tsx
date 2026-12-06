import React, { useEffect } from 'react';
import { Share2, X } from 'lucide-react';
import type { PosterItem } from '../types/majalis';

interface PosterLightboxProps {
  poster: PosterItem | null;
  onClose: () => void;
  onShare: (poster: PosterItem) => void;
}

export const PosterLightbox: React.FC<PosterLightboxProps> = ({ poster, onClose, onShare }) => {
  useEffect(() => {
    if (!poster) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [poster, onClose]);

  if (!poster) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black"
      role="dialog"
      aria-modal="true"
      aria-label={`عرض البوستر بملء الشاشة: ${poster.title}`}
      onClick={onClose}
    >
      <div
        className="flex items-center justify-between px-4 py-3 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{poster.title}</p>
          <p className="truncate text-xs text-white/70">{poster.location}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onShare(poster)}
            aria-label="مشاركة البوستر"
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-medium text-white hover:bg-white/20"
          >
            <Share2 className="h-4 w-4" />
            <span>مشاركة</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق العرض الكامل"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        className="flex flex-1 items-center justify-center overflow-auto p-3 sm:p-6"
        onClick={onClose}
      >
        <img
          src={poster.imageUrl}
          alt={poster.title}
          referrerPolicy="no-referrer"
          onClick={(e) => e.stopPropagation()}
          className="max-h-[86dvh] max-w-full rounded-xl object-contain shadow-2xl"
        />
      </div>
    </div>
  );
};
