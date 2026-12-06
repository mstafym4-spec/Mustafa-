import React from 'react';
import { Calendar, ChevronLeft, MapPin, Megaphone } from 'lucide-react';
import type { AnnouncementItem } from '../types/majalis';

interface AnnouncementsStripProps {
  announcements: AnnouncementItem[];
  onOpenAll: () => void;
}

export const AnnouncementsStrip: React.FC<AnnouncementsStripProps> = ({
  announcements,
  onOpenAll,
}) => {
  if (announcements.length === 0) return null;

  const top = announcements[0];

  return (
    <section
      aria-label="تنويهات مجالس بابل المهمة"
      className="rounded-2xl border border-[#E7E2D8] bg-white p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0F5132]">
          <Megaphone className="h-4 w-4 shrink-0" />
          <span>تنويه مهم في محافظة بابل</span>
        </div>
        <button
          type="button"
          onClick={onOpenAll}
          className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#6B655C] hover:text-[#0F5132] whitespace-nowrap shrink-0"
        >
          <span>كل المواعيد ({announcements.length})</span>
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
      </div>

      <h2 className="mt-2 text-sm font-bold text-[#1A1816]">{top.title}</h2>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6B655C]">
        <span>{top.location}</span>
        <span aria-hidden="true">·</span>
        <span>{top.dateLabel}</span>
      </div>
    </section>
  );
};

export const AnnouncementsFullList: React.FC<{ announcements: AnnouncementItem[] }> = ({
  announcements,
}) => {
  return (
    <section aria-label="المناسبات والمواعيد المهمة في بابل" className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#1A1816]">المناسبات والمواعيد المهمة في بابل</h2>
          <p className="text-xs text-[#6B655C]">
            تنويهات المواكب والمجالس المركزية في مركز الحلة والأقضية والنواحي
          </p>
        </div>
      </div>

      {announcements.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center text-sm text-[#6B655C]">
          لا توجد تنويهات مضافة حالياً.
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[#E7E2D8] bg-white p-4 sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-bold text-[#1A1816]">{item.title}</h3>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B655C]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#0F5132]" />
                  {item.location}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#B8860B]" />
                  {item.dateLabel}
                </span>
              </div>
              {item.details && (
                <p className="mt-2.5 text-sm leading-relaxed text-[#423E38]">{item.details}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
