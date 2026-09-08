import { ReactNode } from "react";

interface ActivityRowProps {
  icon: ReactNode;
  iconBg: string;
  text: string;
  time: string;
}

export function ActivityRow({ icon, iconBg, text, time }: ActivityRowProps) {
  return (
    <div className="flex gap-4 py-3 border-l-2 border-transparent hover:bg-muted/20 px-2 -mx-2 rounded-lg">
      <div className="relative mt-1">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 z-10 relative ring-4 ring-card ${iconBg}`}>
          {icon}
        </div>
        <div className="absolute top-8 bottom-[-16px] left-1/2 -translate-x-1/2 w-[2px] bg-border/60 -z-0 last:hidden" />
      </div>
      
      <div className="flex flex-col gap-0.5">
        <p className="text-sm text-foreground leading-snug">{text}</p>
        <span className="text-xs font-medium text-muted-foreground">{time}</span>
      </div>
    </div>
  );
}
