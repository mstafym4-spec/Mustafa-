export type PosterTimeframe = 'today' | 'week' | 'upcoming';
export type PosterFilter = 'all' | PosterTimeframe;
export type PosterStatus = 'pending' | 'approved';
export type ReactionType = 'like' | 'majroorin';

export interface CommentItem {
  id: string;
  posterId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface PosterItem {
  id: string;
  title: string;
  location: string;
  timeframe: PosterTimeframe;
  imageUrl: string;
  authorName: string;
  status: PosterStatus;
  createdAt: string;
  reactions: {
    like: number;
    majroorin: number;
  };
  likedBy: string[];
  majroorinBy: string[];
  comments: CommentItem[];
}

export interface ReportItem {
  id: string;
  targetType: 'poster' | 'comment';
  posterId: string;
  commentId?: string;
  targetPreview: string;
  reporterName: string;
  reason: string;
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  location: string;
  dateLabel: string;
  details: string;
  createdAt: string;
}

export interface PublicFeedPayload {
  posters: PosterItem[];
  announcements: AnnouncementItem[];
}

export interface AdminDashboardPayload {
  pendingPosters: PosterItem[];
  approvedPosters: PosterItem[];
  reports: ReportItem[];
  announcements: AnnouncementItem[];
}
