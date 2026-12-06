import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  Lock,
  LogOut,
  Megaphone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { AdminDashboardPayload } from '../types/majalis';
import { formatRelativeArabicTime, getTimeframeArabicLabel } from '../utils/majalisLogic';

interface AdminPanelProps {
  adminToken: string | null;
  dashboard: AdminDashboardPayload | null;
  adminAlertText: string | null;
  onDismissAlert: () => void;
  onLogin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onLogout: () => void;
  onApprovePoster: (posterId: string) => Promise<void>;
  onDeletePoster: (posterId: string) => Promise<void>;
  onDeleteComment: (posterId: string, commentId: string) => Promise<void>;
  onDismissReport: (reportId: string) => Promise<void>;
  onAddAnnouncement: (input: {
    title: string;
    location: string;
    dateLabel: string;
    details: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
}

type AdminTab = 'pending' | 'reports' | 'published' | 'announcements';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  adminToken,
  dashboard,
  adminAlertText,
  onDismissAlert,
  onLogin,
  onLogout,
  onApprovePoster,
  onDeletePoster,
  onDeleteComment,
  onDismissReport,
  onAddAnnouncement,
  onDeleteAnnouncement,
}) => {
  const [passcode, setPasscode] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('pending');

  const [annTitle, setAnnTitle] = useState('');
  const [annLocation, setAnnLocation] = useState('');
  const [annDateLabel, setAnnDateLabel] = useState('');
  const [annDetails, setAnnDetails] = useState('');
  const [annError, setAnnError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setLoginError('يرجى إدخال الرمز السري للإدارة.');
      return;
    }
    setLoggingIn(true);
    setLoginError(null);
    const res = await onLogin(passcode.trim());
    setLoggingIn(false);
    if (!res.ok) {
      setLoginError(res.error || 'الرمز السري غير صحيح.');
    } else {
      setPasscode('');
    }
  };

  const handleAnnouncementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnnError(null);
    const res = await onAddAnnouncement({
      title: annTitle,
      location: annLocation,
      dateLabel: annDateLabel,
      details: annDetails,
    });
    if (!res.ok) {
      setAnnError(res.error || 'تعذر إضافة التنويه.');
    } else {
      setAnnTitle('');
      setAnnLocation('');
      setAnnDateLabel('');
      setAnnDetails('');
    }
  };

  if (!adminToken || !dashboard) {
    return (
      <section className="mx-auto max-w-md rounded-3xl border border-[#E7E2D8] bg-white p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F5132]/10 text-[#0F5132]">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-[#1A1816]">لوحة إدارة مجالس بابل</h2>
          <p className="mt-1.5 text-sm text-[#6B655C]">
            أدخل الرمز السري الخاص بالإدارة لمراجعة البوسترات المعلقة والبلاغات.
          </p>
        </div>

        <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-passcode-input" className="block text-sm font-medium text-[#1A1816]">
              الرمز السري للإدارة
            </label>
            <input
              id="admin-passcode-input"
              type="password"
              inputMode="numeric"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                if (loginError) setLoginError(null);
              }}
              placeholder="أدخل الرمز السري"
              className="mt-2 w-full min-h-[48px] rounded-xl border border-[#D8D1C5] bg-[#FAF8F5] px-4 py-2.5 text-center text-lg tracking-widest text-[#1A1816] focus:border-[#0F5132] focus:bg-white focus:outline-none"
            />
          </div>

          {loginError && (
            <p
              role="alert"
              className="rounded-xl border border-[#F2C6C6] bg-[#FDF2F2] px-3.5 py-2.5 text-center text-sm font-medium text-[#9B1C1C]"
            >
              {loginError}
            </p>
          )}

          <button
            type="submit"
            disabled={loggingIn}
            className="min-h-[48px] w-full rounded-xl bg-[#0F5132] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0B3D26] disabled:opacity-60"
          >
            {loggingIn ? 'جاري التحقق...' : 'دخول إلى لوحة الإدارة'}
          </button>
        </form>
      </section>
    );
  }

  return (
    <section aria-label="لوحة الإدارة" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-4">
        <div>
          <h2 className="text-lg font-bold text-[#1A1816]">لوحة الإدارة والمراجعة</h2>
          <p className="text-xs text-[#6B655C]">
            قيد الانتظار: <span className="tabular-nums font-bold">{dashboard.pendingPosters.length}</span>
            {' · '}
            البلاغات: <span className="tabular-nums font-bold">{dashboard.reports.length}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E7E2D8] px-3 py-2 text-xs font-medium text-[#423E38] hover:bg-[#FAF8F5]"
        >
          <LogOut className="h-4 w-4" />
          <span>خروج الإدارة</span>
        </button>
      </div>

      {adminAlertText && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#CFE4D8] bg-[#EEF8F2] px-4 py-3 text-sm font-medium text-[#0F5132]"
        >
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 shrink-0" />
            <span>{adminAlertText}</span>
          </div>
          <button
            type="button"
            onClick={onDismissAlert}
            aria-label="إغلاق التنبيه الإداري"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg hover:bg-white/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Admin Sub-tabs */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E7E2D8] bg-white p-1.5 sm:grid-cols-4">
        {(
          [
            { id: 'pending', label: `قيد الموافقة (${dashboard.pendingPosters.length})` },
            { id: 'reports', label: `البلاغات (${dashboard.reports.length})` },
            { id: 'published', label: `المنشورات (${dashboard.approvedPosters.length})` },
            { id: 'announcements', label: `التنويهات (${dashboard.announcements.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#0F5132] text-white'
                : 'text-[#423E38] hover:bg-[#FAF8F5]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Pending Posters */}
      {activeTab === 'pending' && (
        <div className="space-y-4">
          {dashboard.pendingPosters.length === 0 ? (
            <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center text-sm text-[#6B655C]">
              لا توجد بوسترات معلقة بانتظار الموافقة حالياً.
            </div>
          ) : (
            dashboard.pendingPosters.map((poster) => (
              <article
                key={poster.id}
                className="overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white"
              >
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[#1A1816]">{poster.title}</h3>
                    <span className="text-xs font-medium text-[#B8860B]">بانتظار الموافقة</span>
                  </div>
                  <p className="mt-1 text-xs text-[#6B655C]">
                    الناشر: {poster.authorName} · {poster.location} ·{' '}
                    {getTimeframeArabicLabel(poster.timeframe)} ·{' '}
                    {formatRelativeArabicTime(poster.createdAt)}
                  </p>
                </div>

                <div className="bg-[#F3EFE8]">
                  <img
                    src={poster.imageUrl}
                    alt={poster.title}
                    referrerPolicy="no-referrer"
                    className="mx-auto max-h-[420px] w-full object-contain"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 p-4">
                  <button
                    type="button"
                    disabled={busyId === poster.id}
                    onClick={async () => {
                      setBusyId(poster.id);
                      try {
                        await onApprovePoster(poster.id);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0B3D26] disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" />
                    <span>موافقة ونشر</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyId === poster.id}
                    onClick={async () => {
                      setBusyId(poster.id);
                      try {
                        await onDeletePoster(poster.id);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#F2C6C6] bg-[#FDF2F2] px-4 py-2.5 text-sm font-bold text-[#9B1C1C] hover:bg-[#FBE4E4] disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>رفض وحذف</span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Reports */}
      {activeTab === 'reports' && (
        <div className="space-y-3">
          {dashboard.reports.length === 0 ? (
            <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center text-sm text-[#6B655C]">
              لا توجد بلاغات مفتوحة حالياً.
            </div>
          ) : (
            dashboard.reports.map((report) => (
              <div
                key={report.id}
                className="rounded-2xl border border-[#E7E2D8] bg-white p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#9B1C1C]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>
                      {report.targetType === 'poster' ? 'بلاغ عن منشور' : 'بلاغ عن تعليق'}
                    </span>
                  </div>
                  <span className="text-xs text-[#6B655C]">
                    {formatRelativeArabicTime(report.createdAt)}
                  </span>
                </div>

                <p className="rounded-xl bg-[#FAF8F5] px-3 py-2 text-sm text-[#1A1816]">
                  {report.targetPreview}
                </p>
                <p className="text-xs text-[#6B655C]">
                  المُبلّغ: {report.reporterName} · السبب: {report.reason}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (report.targetType === 'comment' && report.commentId) {
                        return onDeleteComment(report.posterId, report.commentId);
                      }
                      return onDeletePoster(report.posterId);
                    }}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#9B1C1C] px-3 py-2 text-xs font-bold text-white hover:bg-[#7F1D1D]"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>حذف المحتوى</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissReport(report.id)}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E7E2D8] px-3 py-2 text-xs font-medium text-[#423E38] hover:bg-[#FAF8F5]"
                  >
                    <span>تجاهل البلاغ</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Published Posts & Comments Moderation */}
      {activeTab === 'published' && (
        <div className="space-y-3">
          {dashboard.approvedPosters.length === 0 ? (
            <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center text-sm text-[#6B655C]">
              لا توجد منشورات منشورة حالياً.
            </div>
          ) : (
            dashboard.approvedPosters.map((poster) => (
              <div
                key={poster.id}
                className="rounded-2xl border border-[#E7E2D8] bg-white p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={poster.imageUrl}
                      alt={poster.title}
                      referrerPolicy="no-referrer"
                      className="h-16 w-12 shrink-0 rounded-lg object-cover bg-[#F3EFE8]"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#1A1816]">{poster.title}</p>
                      <p className="text-xs text-[#6B655C]">
                        {poster.authorName} · {poster.location}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePoster(poster.id)}
                    aria-label={`حذف منشور ${poster.title}`}
                    className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-[#F2C6C6] bg-[#FDF2F2] px-3 py-1.5 text-xs font-bold text-[#9B1C1C] hover:bg-[#FBE4E4]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>حذف المنشور</span>
                  </button>
                </div>

                {poster.comments.length > 0 && (
                  <div className="space-y-1.5 border-t border-[#EFECE6] pt-2.5">
                    <p className="text-xs font-medium text-[#6B655C]">
                      التعليقات ({poster.comments.length})
                    </p>
                    {poster.comments.map((comment) => (
                      <div
                        key={comment.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF8F5] px-3 py-2 text-xs"
                      >
                        <p className="min-w-0 flex-1 truncate text-[#1A1816]">
                          <span className="font-bold">{comment.authorName}: </span>
                          {comment.text}
                        </p>
                        <button
                          type="button"
                          onClick={() => onDeleteComment(poster.id, comment.id)}
                          aria-label={`حذف تعليق ${comment.authorName}`}
                          className="shrink-0 font-bold text-[#9B1C1C] hover:underline px-2 py-1"
                        >
                          حذف
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Babil Announcements Management */}
      {activeTab === 'announcements' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAnnouncementSubmit}
            className="rounded-2xl border border-[#E7E2D8] bg-white p-4 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F5132]">
              <Megaphone className="h-4 w-4" />
              <span>إضافة تنويه لمناسبات بابل</span>
            </div>

            <input
              type="text"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="عنوان التنويه أو الموعد المهم"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C5] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#0F5132] focus:bg-white focus:outline-none"
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={annLocation}
                onChange={(e) => setAnnLocation(e.target.value)}
                placeholder="المكان في بابل (مثال: الحلة / الكفل)"
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C5] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#0F5132] focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                value={annDateLabel}
                onChange={(e) => setAnnDateLabel(e.target.value)}
                placeholder="التوقيت (مثال: الجمعة · 7:30 مساءً)"
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C5] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#0F5132] focus:bg-white focus:outline-none"
              />
            </div>
            <textarea
              rows={2}
              value={annDetails}
              onChange={(e) => setAnnDetails(e.target.value)}
              placeholder="تفاصيل مختصرة (اختياري)"
              className="w-full rounded-xl border border-[#D8D1C5] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#0F5132] focus:bg-white focus:outline-none"
            />
            {annError && <p className="text-xs font-medium text-[#9B1C1C]">{annError}</p>}
            <button
              type="submit"
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F5132] px-4 py-2 text-sm font-bold text-white hover:bg-[#0B3D26]"
            >
              <Plus className="h-4 w-4" />
              <span>نشر التنويه</span>
            </button>
          </form>

          <div className="space-y-2.5">
            {dashboard.announcements.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#1A1816]">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#6B655C]">
                    {item.location} · {item.dateLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteAnnouncement(item.id)}
                  aria-label={`حذف تنويه ${item.title}`}
                  className="flex min-h-[40px] shrink-0 items-center justify-center rounded-xl px-3 text-xs font-bold text-[#9B1C1C] hover:bg-[#FDF2F2]"
                >
                  حذف
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
