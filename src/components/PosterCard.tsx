import React, { useState } from 'react';
import {
  Award,
  Flag,
  MessageCircle,
  Send,
  Share2,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import type { PosterItem, ReactionType } from '../types/majalis';
import {
  formatRelativeArabicTime,
  getTimeframeArabicLabel,
} from '../utils/majalisLogic';
import type { ReportTarget } from './ReportModal';

interface PosterCardProps {
  poster: PosterItem;
  clientId: string;
  currentUserName: string;
  isAdmin: boolean;
  onReact: (posterId: string, type: ReactionType) => Promise<void>;
  onAddComment: (posterId: string, text: string) => Promise<void>;
  onOpenLightbox: (poster: PosterItem) => void;
  onOpenShare: (poster: PosterItem) => void;
  onReport: (target: ReportTarget) => void;
  onAdminDeletePoster: (posterId: string) => Promise<void>;
  onAdminDeleteComment: (posterId: string, commentId: string) => Promise<void>;
}

export const PosterCard: React.FC<PosterCardProps> = ({
  poster,
  clientId,
  isAdmin,
  onReact,
  onAddComment,
  onOpenLightbox,
  onOpenShare,
  onReport,
  onAdminDeletePoster,
  onAdminDeleteComment,
}) => {
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const hasLiked = poster.likedBy.includes(clientId);
  const hasMajroorin = poster.majroorinBy.includes(clientId);

  const visibleComments = showAllComments ? poster.comments : poster.comments.slice(-2);

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || submittingComment) return;
    setSubmittingComment(true);
    try {
      await onAddComment(poster.id, trimmed);
      setCommentText('');
      setShowAllComments(true);
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <article
      className="overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white"
      aria-label={poster.title}
    >
      {/* Card Header */}
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0F5132]/10 font-bold text-[#0F5132]"
          >
            {poster.authorName.trim().charAt(0) || 'خ'}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#1A1816]">{poster.authorName}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#6B655C]">
              <span>{poster.location}</span>
              <span aria-hidden="true">·</span>
              <span>{getTimeframeArabicLabel(poster.timeframe)}</span>
              <span aria-hidden="true">·</span>
              <span>{formatRelativeArabicTime(poster.createdAt)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onAdminDeletePoster(poster.id)}
              aria-label={`حذف منشور ${poster.title}`}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#9B1C1C] hover:bg-[#FDF2F2]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              onReport({
                targetType: 'poster',
                posterId: poster.id,
                preview: `${poster.authorName}: ${poster.title}`,
              })
            }
            aria-label={`الإبلاغ عن منشور ${poster.title}`}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#6B655C] hover:bg-[#FAF8F5] hover:text-[#9B1C1C]"
          >
            <Flag className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Clean caption above image so image stays 100% uncluttered */}
      {poster.title && (
        <div className="px-4 pb-3">
          <h2 className="text-base font-bold leading-snug text-[#1A1816]">{poster.title}</h2>
        </div>
      )}

      {/* Clean, unobstructed poster image */}
      <div className="bg-[#F3EFE8]">
        {imgFailed ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center p-6 text-center text-[#6B655C]">
            <p className="text-sm font-bold text-[#1A1816]">{poster.title}</p>
            <p className="mt-1 text-xs">{poster.location}</p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onOpenLightbox(poster)}
            aria-label={`فتح بوستر ${poster.title} بملء الشاشة`}
            className="block w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0F5132]"
          >
            <img
              src={poster.imageUrl}
              alt={poster.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="mx-auto max-h-[560px] w-full object-contain"
            />
          </button>
        )}
      </div>

      {/* Reactions & Share Bar */}
      <div className="border-t border-[#EFECE6] px-3 py-2">
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => onReact(poster.id, 'like')}
            aria-pressed={hasLiked}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              hasLiked
                ? 'bg-[#EEF8F2] text-[#0F5132] font-bold'
                : 'text-[#423E38] hover:bg-[#FAF8F5]'
            }`}
          >
            <ThumbsUp className="h-4 w-4 shrink-0" />
            <span>إعجاب</span>
            <span className="tabular-nums text-xs opacity-80">({poster.reactions.like})</span>
          </button>

          <button
            type="button"
            onClick={() => onReact(poster.id, 'majroorin')}
            aria-pressed={hasMajroorin}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              hasMajroorin
                ? 'bg-[#FDF8EA] text-[#946800] font-bold'
                : 'text-[#423E38] hover:bg-[#FAF8F5]'
            }`}
          >
            <Award className="h-4 w-4 shrink-0" />
            <span>مأجورين</span>
            <span className="tabular-nums text-xs opacity-80">
              ({poster.reactions.majroorin})
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenShare(poster)}
            aria-label={`مشاركة بوستر ${poster.title}`}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs sm:text-sm font-medium text-[#423E38] transition-colors hover:bg-[#FAF8F5] whitespace-nowrap"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span>مشاركة</span>
          </button>
        </div>
      </div>

      {/* Comments Section */}
      <div className="border-t border-[#EFECE6] bg-[#FCFBF8] px-4 py-3">
        <div className="mb-2.5 flex items-center justify-between text-xs text-[#6B655C]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <MessageCircle className="h-3.5 w-3.5" />
            <span>التعليقات ({poster.comments.length})</span>
          </span>
          {poster.comments.length > 2 && !showAllComments && (
            <button
              type="button"
              onClick={() => setShowAllComments(true)}
              className="font-medium text-[#0F5132] hover:underline"
            >
              عرض كل التعليقات
            </button>
          )}
        </div>

        {visibleComments.length > 0 && (
          <ul className="mb-3 space-y-2">
            {visibleComments.map((comment) => (
              <li
                key={comment.id}
                className="flex items-start justify-between gap-2 rounded-xl bg-white px-3 py-2 border border-[#EFECE6]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-bold text-[#1A1816]">{comment.authorName}</span>
                    <span aria-hidden="true" className="text-[#8E877C]">
                      ·
                    </span>
                    <span className="text-[#8E877C]">
                      {formatRelativeArabicTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm leading-snug text-[#2E2B27]">{comment.text}</p>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => onAdminDeleteComment(poster.id, comment.id)}
                      aria-label={`حذف تعليق ${comment.authorName}`}
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#9B1C1C] hover:bg-[#FDF2F2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onReport({
                        targetType: 'comment',
                        posterId: poster.id,
                        commentId: comment.id,
                        preview: `${comment.authorName}: ${comment.text}`,
                      })
                    }
                    aria-label={`إبلاغ عن تعليق ${comment.authorName}`}
                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#8E877C] hover:bg-[#FAF8F5] hover:text-[#9B1C1C]"
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleCommentSubmit} className="flex items-center gap-2">
          <label htmlFor={`comment-input-${poster.id}`} className="sr-only">
            أضف تعليقاً على {poster.title}
          </label>
          <input
            id={`comment-input-${poster.id}`}
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="أضف تعليقاً أو دعاءً..."
            maxLength={400}
            className="min-h-[44px] flex-1 rounded-xl border border-[#DFD9CE] bg-white px-3.5 py-2 text-sm text-[#1A1816] placeholder:text-[#8E877C] focus:border-[#0F5132] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!commentText.trim() || submittingComment}
            aria-label={`إرسال تعليق على ${poster.title}`}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#0F5132] px-3 text-white transition-colors hover:bg-[#0B3D26] disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </article>
  );
};
