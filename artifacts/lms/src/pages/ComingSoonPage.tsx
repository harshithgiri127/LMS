import { motion } from "framer-motion";
import { AppLayout } from "@/components/layout/AppLayout";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowLeft } from "lucide-react";

export default function ComingSoonPage({ title = "Practice with AI", pageTitle = "Voice Coach" }: { title?: string; pageTitle?: string }) {
  return (
    <AppLayout title={pageTitle}>
      <div className="max-w-lg mx-auto flex flex-col items-center text-center gap-5 py-20">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 16 }}
          className="w-20 h-20 rounded-full flex items-center justify-center shadow-lg"
          style={{ background: "linear-gradient(135deg, #7C3AED, #4C1D95)" }}
        >
          <Sparkles className="w-9 h-9 text-white" />
        </motion.div>
        <div>
          <p className="text-xs font-bold text-purple-600 uppercase tracking-wider">Coming in a new update</p>
          <h2 className="font-black text-xl text-foreground mt-1">{title}</h2>
          <p className="text-sm text-muted-foreground mt-2">
            We're working on this feature. Check back soon!
          </p>
        </div>
        <Link href="/dashboard">
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Button>
        </Link>
      </div>
    </AppLayout>
  );
}
