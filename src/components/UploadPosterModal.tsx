import React, { useRef, useState } from 'react';
import { CheckCircle2, ImagePlus, Upload, X } from 'lucide-react';
import type { PosterTimeframe } from '../types/majalis';
import { validatePosterSubmission } from '../utils/majalisLogic';

interface UploadPosterModalProps {
  isOpen: boolean;
  authorName: string;
  onClose: () => void;
  onSubmitted: (message: string) => void;
}

function readAndCompressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('ملف الصورة فارغ.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('الصورة غير صالحة.'));
      img.onload = () => {
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export const UploadPosterModal: React.FC<UploadPosterModalProps> = ({
  isOpen,
  authorName,
  onClose,
  onSubmitted,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [timeframe, setTimeframe] = useState<PosterTimeframe>('today');
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const compressed = await readAndCompressImage(file);
      setImageDataUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر معالجة الصورة.');
    }
  };

  const resetAndClose = () => {
    setTitle('');
    setLocation('');
    setTimeframe('today');
    setImageDataUrl('');
    setError(null);
    setSuccessMsg(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validatePosterSubmission({
      title,
      location,
      timeframe,
      hasImage: imageDataUrl.length > 0,
    });
    if (!check.valid) {
      setError(check.error || 'يرجى استكمال بيانات البوستر.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/posters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || 'مجلس حسيني في بابل',
          location: location.trim() || 'محافظة بابل',
          timeframe,
          authorName,
          imageDataUrl,
        }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || 'تعذر إرسال البوستر.');
        return;
      }
      const msg =
        data.message ||
        'تم استلام البوستر وإرساله إلى قائمة انتظار الإدارة، وسيُنشر للجميع فور الموافقة عليه.';
      setSuccessMsg(msg);
      onSubmitted(msg);
    } catch {
      setError('حدث خطأ في الاتصال بالخادم أثناء رفع البوستر.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-poster-title"
      onClick={resetAndClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#E7E2D8] bg-white p-6 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D8D1C5] sm:hidden" />

        <div className="flex items-center justify-between">
          <h2 id="upload-poster-title" className="text-xl font-bold text-[#1A1816]">
            نشر بوستر مجلس أو مناسبة
          </h2>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="إغلاق نافذة نشر البوستر"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#6B655C] hover:bg-[#F3EFE8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {successMsg ? (
          <div className="mt-6 space-y-5 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#EEF8F2] text-[#0F5132]">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#1A1816]">وصل البوستر لقائمة المراجعة</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6B655C]">{successMsg}</p>
            </div>
            <button
              type="button"
              onClick={resetAndClose}
              className="min-h-[48px] w-full rounded-xl bg-[#0F5132] px-5 py-3 text-sm font-medium text-white hover:bg-[#0B3D26]"
            >
              العودة إلى الرئيسية
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="poster-file-input"
                className="block text-sm font-medium text-[#1A1816]"
              >
                صورة البوستر من جهازك
              </label>
              <input
                ref={fileInputRef}
                id="poster-file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 flex min-h-[160px] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#CFC7B9] bg-[#FAF8F5] p-4 text-center transition-colors hover:border-[#0F5132] hover:bg-[#F3EFE8]"
              >
                {imageDataUrl ? (
                  <img
                    src={imageDataUrl}
                    alt="معاينة البوستر المختار"
                    className="max-h-56 w-auto rounded-xl object-contain"
                  />
                ) : (
                  <>
                    <ImagePlus className="h-8 w-8 text-[#0F5132]" />
                    <span className="mt-2 text-sm font-medium text-[#1A1816]">
                      اضغط لاختيار صورة البوستر من الهاتف أو الحاسوب
                    </span>
                    <span className="mt-1 text-xs text-[#6B655C]">
                      يُرسل البوستر أولاً للإدارة للموافقة قبل نشره للعامة
                    </span>
                  </>
                )}
              </button>
            </div>

            <div>
              <span className="block text-sm font-medium text-[#1A1816]">توقيت المجلس / المناسبة</span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(
                  [
                    { value: 'today', label: 'اليوم' },
                    { value: 'week', label: 'هذا الأسبوع' },
                    { value: 'upcoming', label: 'المناسبات القادمة' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setTimeframe(item.value)}
                    className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      timeframe === item.value
                        ? 'border-[#0F5132] bg-[#0F5132] text-white'
                        : 'border-[#E7E2D8] bg-[#FAF8F5] text-[#423E38] hover:bg-[#EFEAE0]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="poster-title-input" className="block text-sm font-medium text-[#1A1816]">
                عنوان المجلس أو المناسبة (اختياري)
              </label>
              <input
                id="poster-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: مجلس عزاء موكب شباب الحلة"
                maxLength={100}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#D8D1C5] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1A1816] focus:border-[#0F5132] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="poster-location-input"
                className="block text-sm font-medium text-[#1A1816]"
              >
                القضاء / الناحية أو الحسينية في بابل
              </label>
              <input
                id="poster-location-input"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="مثال: مركز الحلة - شارع 40 / الكفل / القاسم"
                maxLength={80}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#D8D1C5] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1A1816] focus:border-[#0F5132] focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-[#F2C6C6] bg-[#FDF2F2] px-3 py-2 text-xs font-medium text-[#9B1C1C]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0B3D26] disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              <span>{submitting ? 'جاري الرفع للمراجعة...' : 'إرسال للموافقة الإدارية'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
