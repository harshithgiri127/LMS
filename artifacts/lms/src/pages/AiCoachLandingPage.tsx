import { motion } from "framer-motion";
import { Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Sparkles, ArrowLeft, MessageCircle } from "lucide-react";

// The real, already-existing external Saarthi Trainer Bot -- this is not something built in
// this app, just a link out to Snapdeal's own hosted tool.
const SAARTHI_URL = "https://saarthi-ext.snapdeal.com/";

export default function AiCoachLandingPage() {
  return (
    <AppLayout title="Practice with AI">
      <div className="max-w-2xl mx-auto flex flex-col gap-6">
        {/* Saarthi Trainer Bot */}
        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Trainer Bot</p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-border bg-card p-6 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: "linear-gradient(135deg, #E2231A, #A8170F)" }}>
                  <MessageCircle className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-bold text-foreground">Saarthi Trainer Bot</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Open Saarthi only when you are ready to chat with your trainer bot.</p>
                </div>
              </div>
              <Badge className="bg-[var(--color-green-50)] text-[var(--color-green)] border-transparent shrink-0">Live</Badge>
            </div>

            <div className="bg-muted/50 rounded-xl px-3 py-2">
              <p className="text-xs text-muted-foreground font-mono break-all">{SAARTHI_URL}</p>
            </div>

            <a href={SAARTHI_URL} target="_blank" rel="noopener noreferrer">
              <Button className="w-full gap-2 bg-primary hover:bg-primary/90">
                Open Saarthi <ExternalLink className="w-4 h-4" />
              </Button>
            </a>
            <p className="text-[11px] text-muted-foreground text-center -mt-2">Saarthi will open in a new browser tab after you click the button.</p>
          </motion.div>
        </div>

        {/* Voice Coach -- locked, coming soon */}
        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Practice Scenarios</p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-border bg-card p-8 flex flex-col items-center text-center gap-4"
          >
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center shadow-lg"
              style={{ background: "linear-gradient(135deg, #7C3AED, #4C1D95)" }}
            >
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <div>
              <p className="text-xs font-bold text-purple-600 uppercase tracking-wider">Coming in a new update</p>
              <h3 className="font-black text-lg text-foreground mt-1">Voice Coach</h3>
              <p className="text-sm text-muted-foreground mt-1">Practice with AI — we're working on this feature. Check back soon!</p>
            </div>
            <Link href="/dashboard">
              <Button variant="outline" className="gap-2">
                <ArrowLeft className="w-4 h-4" /> Back to Dashboard
              </Button>
            </Link>
          </motion.div>
        </div>
      </div>
    </AppLayout>
  );
}
