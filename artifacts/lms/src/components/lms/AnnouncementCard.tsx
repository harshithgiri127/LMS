interface AnnouncementCardProps {
  title: string;
  body: string;
  priority: "low" | "medium" | "high" | "urgent";
  category?: string;
  createdAt: string;
}

const priorityBorderMap = {
  low: "border-l-gray-400",
  medium: "border-l-[var(--color-blue)]",
  high: "border-l-[var(--color-amber)]",
  urgent: "border-l-primary",
};

export function AnnouncementCard({ title, body, priority, category, createdAt }: AnnouncementCardProps) {
  return (
    <div className={`bg-card rounded-xl border border-border p-5 shadow-sm border-l-4 ${priorityBorderMap[priority]} flex flex-col gap-2 hover:shadow-md transition-shadow`}>
      <div className="flex justify-between items-start gap-2">
        <div className="flex gap-2 items-center flex-wrap">
          {category && (
            <span className="text-[10px] font-bold uppercase tracking-wider bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
              {category}
            </span>
          )}
          {priority === "urgent" && (
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[var(--color-sd-red-50)] text-primary px-2 py-0.5 rounded-full">
              Urgent
            </span>
          )}
        </div>
        <span className="text-xs font-medium text-muted-foreground shrink-0">{new Date(createdAt).toLocaleDateString()}</span>
      </div>
      <h3 className="text-base font-bold text-foreground tracking-tight leading-snug mt-1">{title}</h3>
      <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">{body}</p>
    </div>
  );
}
