import { Bell, FileText, CheckCircle, Award, Video } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NotificationItemProps {
  id: number;
  title: string;
  body: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  onRead: (id: number) => void;
}

const getIcon = (type: string) => {
  switch (type) {
    case "announcement": return <Bell className="w-4 h-4 text-amber-600" />;
    case "new_video": return <Video className="w-4 h-4 text-blue-600" />;
    case "assessment_due": return <CheckCircle className="w-4 h-4 text-red-600" />;
    case "certificate_earned": return <Award className="w-4 h-4 text-green-600" />;
    case "sop_update": return <FileText className="w-4 h-4 text-purple-600" />;
    default: return <Bell className="w-4 h-4 text-muted-foreground" />;
  }
};

const getIconBg = (type: string) => {
  switch (type) {
    case "announcement": return "bg-amber-100";
    case "new_video": return "bg-blue-100";
    case "assessment_due": return "bg-red-100";
    case "certificate_earned": return "bg-green-100";
    case "sop_update": return "bg-purple-100";
    default: return "bg-muted";
  }
};

export function NotificationItem({ id, title, body, type, isRead, createdAt, onRead }: NotificationItemProps) {
  return (
    <div className={`flex gap-4 p-4 rounded-xl border ${isRead ? 'bg-card border-border' : 'bg-accent/10 border-primary/20'} transition-all`}>
      {!isRead && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-l-xl" />}
      
      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${getIconBg(type)}`}>
        {getIcon(type)}
      </div>
      
      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <div className="flex justify-between items-start gap-4">
          <h4 className={`text-sm ${isRead ? 'font-medium text-foreground' : 'font-bold text-foreground'} truncate`}>{title}</h4>
          <span className="text-[11px] font-medium text-muted-foreground whitespace-nowrap">{new Date(createdAt).toLocaleDateString()}</span>
        </div>
        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">{body}</p>
        
        {!isRead && (
          <div className="mt-2">
            <Button variant="ghost" size="sm" onClick={() => onRead(id)} className="h-7 text-xs font-semibold text-primary hover:text-primary hover:bg-primary/10 -ml-3">
              Mark as read
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
