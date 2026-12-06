import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';

export interface ReportTarget {
  targetType: 'poster' | 'comment';
  posterId: string;
  commentId?: string;
  preview: string;
}

interface ReportModalProps {
  target: ReportTarget | null;
  reporterName: string;
  onClose: () => void;
  onSubmitted: (message: string) => void;
}

const PRESET_REASONS = [
  'محتوى غير مناسب للمجالس الحسينية',
  'معلومات غير دقيقة أو مكررة',
  'تعليق مسيء أو غير لائق',
];

export const ReportModal: React.FC<ReportModalProps> = ({
  target,
  reporterName,
  onClose,
  onSubmitted,
}) => {
  const [reason, setReason] = useState(PRESET_REASONS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: target.targetType,
          posterId: target.posterId,
          commentId: target.commentId,
          reporterName,
          reason,
        }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || 'تعذر إرسال البلاغ.');
        return;
      }
      onSubmitted(data.message || 'تم إرسال البلاغ إلى الإدارة للمراجعة.');
      onClose();
    } catch {
      setError('تعذر الاتصال بالخادم لإرسال البلاغ.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-[#E7E2D8] bg-white p-6 shadow-xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D8D1C5] sm:hidden" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flag className="h-5 w-5 text-[#9B1C1C]" />
            <h3 id="report-modal-title" className="text-lg font-bold text-[#1A1816]">
              {target.targetType === 'poster' ? 'الإبلاغ عن منشور' : 'الإبلاغ عن تعليق'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الإبلاغ"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#6B655C] hover:bg-[#F3EFE8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-2 truncate rounded-xl bg-[#FAF8F5] px-3 py-2 text-xs text-[#6B655C]">
          {target.preview}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#1A1816]">سبب الإبلاغ</span>
            <div className="flex flex-col gap-2">
              {PRESET_REASONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setReason(item)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-right text-sm transition-colors ${
                    reason === item
                      ? 'border-[#9B1C1C] bg-[#FDF2F2] font-medium text-[#9B1C1C]'
                      : 'border-[#E7E2D8] bg-white text-[#423E38] hover:bg-[#FAF8F5]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="report-reason-input" className="block text-sm font-medium text-[#1A1816]">
              تفاصيل إضافية (اختياري)
            </label>
            <textarea
              id="report-reason-input"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={200}
              className="mt-1.5 w-full rounded-xl border border-[#D8D1C5] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1A1816] focus:border-[#0F5132] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#9B1C1C]">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[46px] flex-1 rounded-xl bg-[#9B1C1C] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#7F1D1D] disabled:opacity-60"
            >
              {submitting ? 'جاري الإرسال...' : 'إرسال البلاغ للإدارة'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] rounded-xl border border-[#E7E2D8] px-4 py-2.5 text-sm font-medium text-[#423E38] hover:bg-[#FAF8F5]"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
