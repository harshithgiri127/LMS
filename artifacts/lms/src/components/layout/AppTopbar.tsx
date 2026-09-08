import { Bell, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AppTopbar({ title }: { title: string }) {
  return (
    <header className="h-16 px-8 flex items-center justify-between bg-card border-b border-border sticky top-0 z-10 shrink-0">
      <h1 className="text-xl font-bold text-foreground tracking-tight">{title}</h1>
      
      <div className="flex items-center gap-4 flex-1 justify-end max-w-xl">
        <div className="relative w-full max-w-md hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search modules, videos, SOPs..." 
            className="w-full pl-9 bg-muted/50 border-transparent hover:bg-muted focus:bg-background focus:border-primary/50 transition-colors h-9"
          />
        </div>
        
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground rounded-full w-9 h-9">
            <Bell className="w-5 h-5" />
            <span className="absolute top-2 right-2.5 w-1.5 h-1.5 bg-primary rounded-full ring-2 ring-card" />
          </Button>
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold h-9 px-4 rounded-md shadow-sm">
            Take PKT
          </Button>
        </div>
      </div>
    </header>
  );
}
