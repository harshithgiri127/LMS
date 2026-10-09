import { ReactNode } from "react";
import { AppSidebar } from "./AppSidebar";
import { AppTopbar } from "./AppTopbar";
import { GuidedTour } from "@/components/lms/GuidedTour";

interface AppLayoutProps {
  children: ReactNode;
  title: string;
  /** "default" (padded, max-width) | "full" (no padding, no max-width, no scroll wrapper – child owns scroll) */
  variant?: "default" | "full";
}

export function AppLayout({ children, title, variant = "default" }: AppLayoutProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AppSidebar />
      <GuidedTour />
      <div className="flex-1 flex flex-col min-w-0">
        <AppTopbar title={title} />
        {variant === "full" ? (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {children}
          </div>
        ) : (
          <main className="flex-1 overflow-y-auto p-8">
            <div className="max-w-6xl mx-auto">
              {children}
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
