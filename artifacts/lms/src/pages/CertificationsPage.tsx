import { AppLayout } from "@/components/layout/AppLayout";
import { Award } from "lucide-react";

export default function CertificationsPage() {
  return (
    <AppLayout title="Certifications">
      <div className="h-[60vh] flex flex-col items-center justify-center text-center p-8 bg-card border border-border rounded-xl shadow-sm mt-8">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
          <Award className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground mb-2">Certifications</h2>
        <p className="text-muted-foreground max-w-md">This section is coming in Phase 2. View and download your completed training certificates.</p>
      </div>
    </AppLayout>
  );
}
