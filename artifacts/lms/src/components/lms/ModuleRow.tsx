import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface ModuleRowProps {
  icon: ReactNode;
  iconBg: string;
  title: string;
  meta: string;
  progressPct: number;
  progressColor?: string;
  action?: () => void;
}

export function ModuleRow({ icon, iconBg, title, meta, progressPct, progressColor = "bg-primary", action }: ModuleRowProps) {
  return (
    <div className="flex items-center gap-4 py-3 border-b border-border/50 last:border-0 group hover:bg-muted/30 px-2 -mx-2 rounded-lg transition-colors">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
        {icon}
      </div>
      
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <h4 className="text-sm font-semibold text-foreground truncate">{title}</h4>
        <span className="text-xs text-muted-foreground">{meta}</span>
      </div>

      <div className="w-24 shrink-0 flex flex-col items-end gap-1.5">
        <span className="text-[10px] font-bold text-muted-foreground">{progressPct}%</span>
        <Progress value={progressPct} className="h-1.5 w-full" indicatorClassName={progressColor} />
      </div>

      {action && (
        <Button variant="ghost" size="sm" onClick={action} className="opacity-0 group-hover:opacity-100 transition-opacity ml-2 h-8 text-xs font-semibold">
          Resume
        </Button>
      )}
    </div>
  );
}
