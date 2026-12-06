import type {
  PosterFilter,
  PosterItem,
  PosterTimeframe,
  ReactionType,
} from '../types/majalis';

export interface LoginValidationResult {
  valid: boolean;
  normalizedName?: string;
  error?: string;
}

export function validateServantLogin(
  name: string,
  salawatConfirmed: boolean,
): LoginValidationResult {
  const normalized = name.trim().replace(/\s+/g, ' ');
  if (normalized.length < 2) {
    return {
      valid: false,
      error: 'يرجى كتابة اسم الخادم أو الكنية (حرفان على الأقل).',
    };
  }
  if (normalized.length > 50) {
    return {
      valid: false,
      error: 'الاسم طويل جداً، يرجى اختصاره إلى 50 حرفاً كحد أقصى.',
    };
  }
  if (!salawatConfirmed) {
    return {
      valid: false,
      error: 'لا يكتمل الدخول إلا بالضغط على عبارة "اللهم عجل لوليك الفرج".',
    };
  }
  return {
    valid: true,
    normalizedName: normalized,
  };
}

export function filterPostersByTimeframe(
  posters: PosterItem[],
  filter: PosterFilter,
  searchQuery = '',
): PosterItem[] {
  const q = searchQuery.trim().toLowerCase();
  return posters
    .filter((poster) => poster.status === 'approved')
    .filter((poster) => (filter === 'all' ? true : poster.timeframe === filter))
    .filter((poster) => {
      if (!q) return true;
      return (
        poster.title.toLowerCase().includes(q) ||
        poster.location.toLowerCase().includes(q) ||
        poster.authorName.toLowerCase().includes(q)
      );
    })
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function toggleReactionState(
  poster: PosterItem,
  clientId: string,
  reactionType: ReactionType,
): PosterItem {
  const normalizedClient = clientId.trim();
  if (!normalizedClient) return poster;

  if (reactionType === 'like') {
    const alreadyLiked = poster.likedBy.includes(normalizedClient);
    const likedBy = alreadyLiked
      ? poster.likedBy.filter((id) => id !== normalizedClient)
      : [...poster.likedBy, normalizedClient];
    return {
      ...poster,
      likedBy,
      reactions: {
        ...poster.reactions,
        like: Math.max(0, likedBy.length),
      },
    };
  }

  const alreadyMajroorin = poster.majroorinBy.includes(normalizedClient);
  const majroorinBy = alreadyMajroorin
    ? poster.majroorinBy.filter((id) => id !== normalizedClient)
    : [...poster.majroorinBy, normalizedClient];
  return {
    ...poster,
    majroorinBy,
    reactions: {
      ...poster.reactions,
      majroorin: Math.max(0, majroorinBy.length),
    },
  };
}

export function formatRelativeArabicTime(isoDate: string, nowMs = Date.now()): string {
  const targetMs = new Date(isoDate).getTime();
  if (Number.isNaN(targetMs)) return 'منذ لحظات';

  const diffSeconds = Math.max(0, Math.floor((nowMs - targetMs) / 1000));
  if (diffSeconds < 60) return 'الآن';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    if (diffMinutes === 1) return 'منذ دقيقة';
    if (diffMinutes === 2) return 'منذ دقيقتين';
    if (diffMinutes <= 10) return `منذ ${diffMinutes} دقائق`;
    return `منذ ${diffMinutes} دقيقة`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    if (diffHours === 1) return 'منذ ساعة';
    if (diffHours === 2) return 'منذ ساعتين';
    if (diffHours <= 10) return `منذ ${diffHours} ساعات`;
    return `منذ ${diffHours} ساعة`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'منذ يوم';
  if (diffDays === 2) return 'منذ يومين';
  if (diffDays <= 10) return `منذ ${diffDays} أيام`;
  return `منذ ${diffDays} يوماً`;
}

export function getTimeframeArabicLabel(timeframe: PosterTimeframe): string {
  switch (timeframe) {
    case 'today':
      return 'اليوم';
    case 'week':
      return 'هذا الأسبوع';
    case 'upcoming':
      return 'المناسبات القادمة';
  }
}

export function validatePosterSubmission(input: {
  title: string;
  location: string;
  timeframe: string;
  hasImage: boolean;
}): { valid: boolean; error?: string } {
  if (!input.hasImage) {
    return { valid: false, error: 'يرجى اختيار صورة البوستر من جهازك أولاً.' };
  }
  if (!['today', 'week', 'upcoming'].includes(input.timeframe)) {
    return { valid: false, error: 'يرجى تحديد موعد المجلس أو المناسبة.' };
  }
  if (input.title.trim().length > 100) {
    return { valid: false, error: 'عنوان المجلس يجب ألا يتجاوز 100 حرف.' };
  }
  if (input.location.trim().length > 80) {
    return { valid: false, error: 'اسم المنطقة أو الحسينية يجب ألا يتجاوز 80 حرفاً.' };
  }
  return { valid: true };
}

export function buildShareLinks(
  poster: Pick<PosterItem, 'title' | 'location' | 'timeframe'>,
  shareUrl: string,
): {
  text: string;
  whatsappUrl: string;
  telegramUrl: string;
} {
  const titlePart = poster.title.trim() || 'مجلس حسيني في محافظة بابل';
  const locPart = poster.location.trim() ? ` - ${poster.location.trim()}` : '';
  const text = `${titlePart}${locPart}\n(${getTimeframeArabicLabel(poster.timeframe)}) عبر تطبيق مجالس بابل`;
  const encodedText = encodeURIComponent(`${text}\n${shareUrl}`);
  const encodedOnlyText = encodeURIComponent(text);
  const encodedUrl = encodeURIComponent(shareUrl);

  return {
    text,
    whatsappUrl: `https://wa.me/?text=${encodedText}`,
    telegramUrl: `https://t.me/share/url?url=${encodedUrl}&text=${encodedOnlyText}`,
  };
}
