import React, { useState } from 'react';
import { Check, Copy, Download, Send, Share2, X } from 'lucide-react';
import type { PosterItem } from '../types/majalis';
import { buildShareLinks } from '../utils/majalisLogic';

interface ShareSheetProps {
  poster: PosterItem | null;
  onClose: () => void;
}

export const ShareSheet: React.FC<ShareSheetProps> = ({ poster, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!poster) return null;

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?poster=${encodeURIComponent(poster.id)}`
      : '';
  const { text, whatsappUrl, telegramUrl } = buildShareLinks(poster, shareUrl);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMessage('يرجى نسخ الرابط يدوياً من المتصفح.');
    }
  };

  const handleNativeOrInstagramShare = async () => {
    try {
      if (navigator.share) {
        const response = await fetch(poster.imageUrl);
        const blob = await response.blob();
        const file = new File([blob], `majalis-babil-${poster.id}.jpg`, {
          type: blob.type || 'image/jpeg',
        });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: poster.title || 'مجالس بابل',
            text,
            files: [file],
          });
          return;
        }

        await navigator.share({
          title: poster.title || 'مجالس بابل',
          text,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // Fall back to direct image download for Instagram/gallery
    }

    const link = document.createElement('a');
    link.href = poster.imageUrl;
    link.download = `majalis-babil-${poster.id}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setStatusMessage('تم حفظ صورة البوستر بجودتها الكاملة لمشاركتها عبر إنستغرام.');
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-[#E7E2D8] bg-white p-6 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D8D1C5] sm:hidden" />

        <div className="flex items-center justify-between">
          <h3 id="share-sheet-title" className="text-lg font-bold text-[#1A1816]">
            مشاركة البوستر السريعة
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة المشاركة"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#6B655C] hover:bg-[#F3EFE8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 truncate text-sm text-[#6B655C]">{poster.title}</p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#CFE4D8] bg-[#EEF8F2] px-4 py-3 text-sm font-bold text-[#0F5132] transition-colors hover:bg-[#DFF1E6]"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span>واتساب</span>
          </a>

          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#CBE1F2] bg-[#EFF7FD] px-4 py-3 text-sm font-bold text-[#145A8A] transition-colors hover:bg-[#E1F0FA]"
          >
            <Send className="h-4 w-4 shrink-0" />
            <span>تيليجرام</span>
          </a>

          <button
            type="button"
            onClick={handleNativeOrInstagramShare}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#EAD4DC] bg-[#FDF2F6] px-4 py-3 text-sm font-bold text-[#8A244B] transition-colors hover:bg-[#F9E5ED]"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>إنستغرام / حفظ الصورة</span>
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#E7E2D8] bg-[#FAF8F5] px-4 py-3 text-sm font-bold text-[#1A1816] transition-colors hover:bg-[#EFEAE0]"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[#0F5132] shrink-0" />
            ) : (
              <Copy className="h-4 w-4 shrink-0" />
            )}
            <span>{copied ? 'تم النسخ' : 'نسخ التفاصيل'}</span>
          </button>
        </div>

        <a
          href={poster.imageUrl}
          download={`majalis-babil-${poster.id}.jpg`}
          className="mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0F5132] px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-[#0B3D26]"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>تنزيل البوستر بالجودة الأصلية</span>
        </a>

        {statusMessage && (
          <p className="mt-3 rounded-xl bg-[#EEF8F2] px-3 py-2 text-center text-xs font-medium text-[#0F5132]">
            {statusMessage}
          </p>
        )}
      </div>
    </div>
  );
};
