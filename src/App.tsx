import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  Home,
  PlusSquare,
  Search,
  Shield,
  UserRound,
  X,
} from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AnnouncementsFullList, AnnouncementsStrip } from './components/AnnouncementsView';
import { LoginScreen } from './components/LoginScreen';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallControl';
import { PosterCard } from './components/PosterCard';
import { PosterLightbox } from './components/PosterLightbox';
import { ReportModal, type ReportTarget } from './components/ReportModal';
import { ShareSheet } from './components/ShareSheet';
import { UploadPosterModal } from './components/UploadPosterModal';
import type {
  AdminDashboardPayload,
  AnnouncementItem,
  PosterFilter,
  PosterItem,
  PublicFeedPayload,
  ReactionType,
} from './types/majalis';
import { filterPostersByTimeframe } from './utils/majalisLogic';

const STORAGE_NAME_KEY = 'majalis_babil_servant_name';
const STORAGE_CLIENT_ID_KEY = 'majalis_babil_client_id';

type AppTab = 'feed' | 'announcements' | 'admin';

function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_CLIENT_ID_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `client-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(STORAGE_CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return 'client-anonymous';
  }
}

export default function App() {
  const [servantName, setServantName] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_NAME_KEY);
      if (saved && saved.trim().length >= 2) return saved.trim();
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('autostart') === '1') {
          return 'خادم أهل البيت';
        }
      }
      return '';
    } catch {
      return '';
    }
  });

  const [clientId] = useState<string>(() => getOrCreateClientId());
  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [timeFilter, setTimeFilter] = useState<PosterFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [posters, setPosters] = useState<PosterItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [lightboxPoster, setLightboxPoster] = useState<PosterItem | null>(null);
  const [sharePoster, setSharePoster] = useState<PosterItem | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Admin state kept in memory only (never in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminDashboard, setAdminDashboard] = useState<AdminDashboardPayload | null>(null);
  const [adminAlertText, setAdminAlertText] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const fetchFeed = useCallback(async () => {
    try {
      const res = await fetch('/api/feed');
      if (!res.ok) throw new Error('تعذر تحميل البوسترات.');
      const data = (await res.json()) as PublicFeedPayload;
      setPosters(data.posters);
      setAnnouncements(data.announcements);
      setFeedError(null);
    } catch {
      setFeedError('تعذر الاتصال بالخادم، يرجى المحاولة بعد قليل.');
    } finally {
      setLoadingFeed(false);
    }
  }, []);

  const fetchAdminDashboard = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride || adminToken;
      if (!token) return;
      try {
        const res = await fetch('/api/admin/dashboard', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          setAdminToken(null);
          setAdminDashboard(null);
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as AdminDashboardPayload;
          setAdminDashboard(data);
        }
      } catch {
        // Ignore transient network errors
      }
    },
    [adminToken],
  );

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  // Real-time SSE subscription across all users
  useEffect(() => {
    if (!servantName) return;
    const source = new EventSource('/api/events');

    source.addEventListener('feed:updated', () => {
      fetchFeed();
      if (adminToken) {
        fetchAdminDashboard(adminToken);
      }
    });

    source.addEventListener('admin:notification', (event: MessageEvent) => {
      try {
        const payload = JSON.parse(event.data) as {
          type?: string;
          authorName?: string;
          title?: string;
        };
        if (adminToken) {
          const message =
            payload.type === 'new_pending_poster'
              ? `إشعار فوري: بوستر جديد بانتظار الموافقة من ${payload.authorName || 'أحد الخدام'}`
              : 'إشعار فوري: وصل بلاغ جديد يحتاج إلى مراجعة الإدارة';
          setAdminAlertText(message);
          showToast(message);
          fetchAdminDashboard(adminToken);
        }
      } catch {
        // Ignore malformed event data
      }
    });

    return () => {
      source.close();
    };
  }, [servantName, adminToken, fetchFeed, fetchAdminDashboard, showToast]);

  const handleLoginSuccess = (name: string) => {
    try {
      localStorage.setItem(STORAGE_NAME_KEY, name);
    } catch {
      // Ignore storage failures
    }
    setServantName(name);
  };

  const handleSwitchName = () => {
    try {
      localStorage.removeItem(STORAGE_NAME_KEY);
    } catch {
      // Ignore storage failures
    }
    setServantName('');
  };

  const handleReact = async (posterId: string, type: ReactionType) => {
    try {
      const res = await fetch(`/api/posters/${encodeURIComponent(posterId)}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, type }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { poster: PosterItem };
      setPosters((prev) => prev.map((p) => (p.id === posterId ? data.poster : p)));
    } catch {
      showToast('تعذر تحديث التفاعل الآن.');
    }
  };

  const handleAddComment = async (posterId: string, text: string) => {
    const res = await fetch(`/api/posters/${encodeURIComponent(posterId)}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authorName: servantName, text }),
    });
    if (!res.ok) {
      showToast('تعذر إرسال التعليق.');
      return;
    }
    const data = (await res.json()) as { poster: PosterItem };
    setPosters((prev) => prev.map((p) => (p.id === posterId ? data.poster : p)));
  };

  const handleAdminLogin = async (passcode: string) => {
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as {
        token?: string;
        dashboard?: AdminDashboardPayload;
        error?: string;
      };
      if (!res.ok || !data.token || !data.dashboard) {
        return { ok: false, error: data.error || 'الرمز السري غير صحيح.' };
      }
      setAdminToken(data.token);
      setAdminDashboard(data.dashboard);
      return { ok: true };
    } catch {
      return { ok: false, error: 'تعذر الاتصال بالخادم.' };
    }
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    setAdminDashboard(null);
    setAdminAlertText(null);
  };

  const handleApprovePoster = async (posterId: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/posters/${encodeURIComponent(posterId)}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { dashboard: AdminDashboardPayload };
      setAdminDashboard(data.dashboard);
      await fetchFeed();
      showToast('تمت الموافقة على البوستر ونشره للجميع.');
    }
  };

  const handleAdminDeletePoster = async (posterId: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/posters/${encodeURIComponent(posterId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { dashboard: AdminDashboardPayload };
      setAdminDashboard(data.dashboard);
      await fetchFeed();
      showToast('تم حذف المنشور بنجاح.');
    }
  };

  const handleAdminDeleteComment = async (posterId: string, commentId: string) => {
    if (!adminToken) return;
    const res = await fetch(
      `/api/admin/comments/${encodeURIComponent(posterId)}/${encodeURIComponent(commentId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      },
    );
    if (res.ok) {
      const data = (await res.json()) as { dashboard: AdminDashboardPayload };
      setAdminDashboard(data.dashboard);
      await fetchFeed();
      showToast('تم حذف التعليق بنجاح.');
    }
  };

  const handleDismissReport = async (reportId: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/reports/${encodeURIComponent(reportId)}/dismiss`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { dashboard: AdminDashboardPayload };
      setAdminDashboard(data.dashboard);
    }
  };

  const handleAddAnnouncement = async (input: {
    title: string;
    location: string;
    dateLabel: string;
    details: string;
  }) => {
    if (!adminToken) return { ok: false, error: 'انتهت جلسة الإدارة.' };
    const res = await fetch('/api/admin/announcements', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as { dashboard?: AdminDashboardPayload; error?: string };
    if (!res.ok || !data.dashboard) {
      return { ok: false, error: data.error || 'تعذر إضافة التنويه.' };
    }
    setAdminDashboard(data.dashboard);
    await fetchFeed();
    showToast('تم نشر التنويه في قائمة مناسبات بابل.');
    return { ok: true };
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/announcements/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { dashboard: AdminDashboardPayload };
      setAdminDashboard(data.dashboard);
      await fetchFeed();
    }
  };

  const filteredPosters = useMemo(
    () => filterPostersByTimeframe(posters, timeFilter, searchQuery),
    [posters, timeFilter, searchQuery],
  );

  const adminBadgeCount =
    (adminDashboard?.pendingPosters.length || 0) + (adminDashboard?.reports.length || 0);

  if (!servantName) {
    return (
      <>
        <LoginScreen onLoginSuccess={handleLoginSuccess} />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-dvh bg-[#FAF8F5] pb-20 md:pb-8">
      {/* Compact Sticky Top Bar (3 zones: Brand — Nav Links — Primary CTA) */}
      <header className="sticky top-0 z-30 h-[54px] border-b border-[#E7E2D8] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('feed');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-2xl font-bold text-[#0F5132] whitespace-nowrap shrink-0"
          >
            مجالس بابل
          </a>

          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#423E38]"
          >
            <button
              type="button"
              onClick={() => setActiveTab('feed')}
              className={`min-h-[40px] border-b-2 px-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'feed'
                  ? 'border-[#0F5132] text-[#0F5132] font-bold'
                  : 'border-transparent hover:text-[#1A1816]'
              }`}
            >
              الرئيسية
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('announcements')}
              className={`min-h-[40px] border-b-2 px-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'announcements'
                  ? 'border-[#0F5132] text-[#0F5132] font-bold'
                  : 'border-transparent hover:text-[#1A1816]'
              }`}
            >
              مناسبات بابل
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 border-b-2 px-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'admin'
                  ? 'border-[#0F5132] text-[#0F5132] font-bold'
                  : 'border-transparent hover:text-[#1A1816]'
              }`}
            >
              <span>الإدارة</span>
              {adminBadgeCount > 0 && (
                <span className="tabular-nums text-xs font-bold text-[#9B1C1C]">
                  ({adminBadgeCount})
                </span>
              )}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F5132] px-3.5 py-1.5 text-xs sm:text-sm font-bold text-white transition-colors hover:bg-[#0B3D26] whitespace-nowrap shrink-0"
            >
              <PlusSquare className="h-4 w-4 shrink-0" />
              <span>نشر بوستر</span>
            </button>
          </div>
        </div>
      </header>

      {/* Live Toast Feedback positioned cleanly at bottom */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-[72px] left-4 right-4 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[#CFE4D8] bg-[#0F5132] px-4 py-3 text-xs sm:text-sm font-medium text-white shadow-lg md:bottom-6 md:left-6 md:right-auto md:mx-0"
        >
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 shrink-0 text-[#E5C158]" />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="إغلاق الإشعار"
            className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main 3-column Desktop / Clean Mobile Layout */}
      <div className="mx-auto flex max-w-7xl items-start gap-6 px-3 py-4 sm:px-6 lg:px-8 lg:py-6">
        {/* Right Sidebar (RTL Start) */}
        <aside className="hidden lg:block w-72 shrink-0 space-y-4 sticky top-[76px]">
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0F5132]/10 text-[#0F5132]">
                <UserRound className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#6B655C]">مسجل باسم الخادم</p>
                <p className="truncate text-sm font-bold text-[#1A1816]">{servantName}</p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0B3D26]"
              >
                <PlusSquare className="h-4 w-4" />
                <span>نشر بوستر جديد</span>
              </button>

              <button
                type="button"
                onClick={handleSwitchName}
                className="min-h-[40px] w-full rounded-xl border border-[#E7E2D8] px-3 py-2 text-xs font-medium text-[#6B655C] hover:bg-[#FAF8F5] hover:text-[#1A1816]"
              >
                تغيير الاسم
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#1A1816]">تثبيت التطبيق على الهاتف</h2>
            <p className="text-xs leading-relaxed text-[#6B655C]">
              ثبّت مجالس بابل على شاشة الأندرويد أو الآيفون للوصول السريع ومتابعة البوسترات فوراً.
            </p>
            <PWAInstallButton compact />
          </div>
        </aside>

        {/* Center Main Content */}
        <main className="min-w-0 flex-1 max-w-2xl mx-auto space-y-4">
          {activeTab === 'feed' && (
            <>
              {/* Mobile Servant Welcome Row + Install Trigger */}
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E7E2D8] bg-white px-4 py-3 lg:hidden">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#1A1816]">أهلاً بك، {servantName}</p>
                  <button
                    type="button"
                    onClick={handleSwitchName}
                    className="text-xs text-[#6B655C] underline-offset-2 hover:underline"
                  >
                    تغيير الاسم
                  </button>
                </div>
                <PWAInstallButton compact />
              </div>

              {/* Quick Babil Announcements Strip */}
              <AnnouncementsStrip
                announcements={announcements}
                onOpenAll={() => setActiveTab('announcements')}
              />

              {/* Quick Timeframe Filter Tabs & Search */}
              <div className="rounded-2xl border border-[#E7E2D8] bg-white p-3 space-y-3">
                <div
                  role="tablist"
                  aria-label="تصفية البوسترات حسب الموعد"
                  className="grid grid-cols-4 gap-1 rounded-xl bg-[#FAF8F5] p-1"
                >
                  {(
                    [
                      { id: 'all', label: 'الكل' },
                      { id: 'today', label: 'اليوم' },
                      { id: 'week', label: 'هذا الأسبوع' },
                      { id: 'upcoming', label: 'القادمة' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={timeFilter === tab.id}
                      onClick={() => setTimeFilter(tab.id)}
                      className={`min-h-[40px] rounded-lg px-2 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                        timeFilter === tab.id
                          ? 'bg-white text-[#0F5132] font-bold shadow-xs'
                          : 'text-[#6B655C] hover:text-[#1A1816]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E877C]"
                  />
                  <label htmlFor="feed-search-input" className="sr-only">
                    ابحث عن مجلس أو منطقة في بابل
                  </label>
                  <input
                    id="feed-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث باسم المجلس أو المنطقة في بابل..."
                    className="min-h-[44px] w-full rounded-xl border border-[#E7E2D8] bg-[#FAF8F5] pr-10 pl-3.5 py-2 text-sm text-[#1A1816] placeholder:text-[#8E877C] focus:border-[#0F5132] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Feed Posts */}
              {loadingFeed ? (
                <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center text-sm text-[#6B655C]">
                  جاري تحميل بوسترات مجالس بابل...
                </div>
              ) : feedError ? (
                <div className="rounded-2xl border border-[#F2C6C6] bg-white p-6 text-center space-y-3">
                  <p className="text-sm font-medium text-[#9B1C1C]">{feedError}</p>
                  <button
                    type="button"
                    onClick={fetchFeed}
                    className="min-h-[44px] rounded-xl bg-[#0F5132] px-4 py-2 text-sm font-medium text-white"
                  >
                    إعادة المحاولة
                  </button>
                </div>
              ) : filteredPosters.length === 0 ? (
                <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center space-y-3">
                  <p className="text-sm font-medium text-[#6B655C]">
                    لا توجد بوسترات مطابقة لهذا التصفية حالياً.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTimeFilter('all');
                      setSearchQuery('');
                    }}
                    className="min-h-[44px] rounded-xl border border-[#D8D1C5] px-4 py-2 text-xs font-bold text-[#1A1816] hover:bg-[#FAF8F5]"
                  >
                    عرض جميع البوسترات
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredPosters.map((poster) => (
                    <PosterCard
                      key={poster.id}
                      poster={poster}
                      clientId={clientId}
                      currentUserName={servantName}
                      isAdmin={!!adminToken}
                      onReact={handleReact}
                      onAddComment={handleAddComment}
                      onOpenLightbox={setLightboxPoster}
                      onOpenShare={setSharePoster}
                      onReport={setReportTarget}
                      onAdminDeletePoster={handleAdminDeletePoster}
                      onAdminDeleteComment={handleAdminDeleteComment}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'announcements' && (
            <AnnouncementsFullList announcements={announcements} />
          )}

          {activeTab === 'admin' && (
            <AdminPanel
              adminToken={adminToken}
              dashboard={adminDashboard}
              adminAlertText={adminAlertText}
              onDismissAlert={() => setAdminAlertText(null)}
              onLogin={handleAdminLogin}
              onLogout={handleAdminLogout}
              onApprovePoster={handleApprovePoster}
              onDeletePoster={handleAdminDeletePoster}
              onDeleteComment={handleAdminDeleteComment}
              onDismissReport={handleDismissReport}
              onAddAnnouncement={handleAddAnnouncement}
              onDeleteAnnouncement={handleDeleteAnnouncement}
            />
          )}
        </main>

        {/* Left Sidebar (RTL End) */}
        <aside className="hidden xl:block w-80 shrink-0 space-y-4 sticky top-[76px]">
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#1A1816]">مواعيد بابل المهمة</h2>
              <button
                type="button"
                onClick={() => setActiveTab('announcements')}
                className="text-xs font-medium text-[#0F5132] hover:underline"
              >
                عرض الكل
              </button>
            </div>
            <div className="divide-y divide-[#EFECE6]">
              {announcements.slice(0, 3).map((item) => (
                <div key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-sm font-bold text-[#1A1816]">{item.title}</p>
                  <p className="mt-1 text-xs text-[#6B655C]">
                    {item.location} · {item.dateLabel}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-5 space-y-2">
            <h2 className="text-sm font-bold text-[#1A1816]">ضوابط النشر</h2>
            <p className="text-xs leading-relaxed text-[#6B655C]">
              تخضع كافة البوسترات المرفوعة لمراجعة الإدارة قبل نشرها للعامة حفاظاً على قدسية المجالس الحسينية وتنظيم مواعيدها في محافظة بابل.
            </p>
          </div>
        </aside>
      </div>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="شريط التنقل السفلي"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E7E2D8] bg-white/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid h-[60px] grid-cols-4 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 ${
              activeTab === 'feed' ? 'text-[#0F5132] font-bold' : 'text-[#6B655C]'
            }`}
          >
            <Home className="h-5 w-5" />
            <span className="text-[11px] tracking-tight">الرئيسية</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('announcements')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 ${
              activeTab === 'announcements' ? 'text-[#0F5132] font-bold' : 'text-[#6B655C]'
            }`}
          >
            <Calendar className="h-5 w-5" />
            <span className="text-[11px] tracking-tight">المناسبات</span>
          </button>

          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="flex h-full flex-col items-center justify-center gap-0.5 text-[#0F5132] font-bold"
          >
            <PlusSquare className="h-5 w-5" />
            <span className="text-[11px] tracking-tight">نشر بوستر</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={`relative flex h-full flex-col items-center justify-center gap-0.5 ${
              activeTab === 'admin' ? 'text-[#0F5132] font-bold' : 'text-[#6B655C]'
            }`}
          >
            <Shield className="h-5 w-5" />
            <span className="text-[11px] tracking-tight">
              الإدارة{adminBadgeCount > 0 ? ` (${adminBadgeCount})` : ''}
            </span>
          </button>
        </div>
      </nav>

      {/* Modals & Drawers */}
      <UploadPosterModal
        isOpen={uploadOpen}
        authorName={servantName}
        onClose={() => setUploadOpen(false)}
        onSubmitted={(msg) => showToast(msg)}
      />

      <PosterLightbox
        poster={lightboxPoster}
        onClose={() => setLightboxPoster(null)}
        onShare={(poster) => setSharePoster(poster)}
      />

      <ShareSheet poster={sharePoster} onClose={() => setSharePoster(null)} />

      <ReportModal
        target={reportTarget}
        reporterName={servantName}
        onClose={() => setReportTarget(null)}
        onSubmitted={(msg) => showToast(msg)}
      />

      <OfflineIndicator />
    </div>
  );
}
