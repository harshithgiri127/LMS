import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import useAuth from "@/hooks/use-auth";
import { User, Pencil, Check, X, Shield, Calendar, Hash } from "lucide-react";

export default function ProfilePage() {
  const { employee, token, login } = useAuth();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(employee?.name ?? "");
  const [saving, setSaving] = useState(false);

  const initials = (employee?.name ?? "SD")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const handleSaveName = async () => {
    if (!nameInput.trim() || nameInput.trim() === employee?.name) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/profile/name", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: nameInput.trim() }),
      });
      if (!res.ok) throw new Error("Failed");
      // Re-fetch /auth/me to update context
      const me = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json());
      login(token!, me);
      toast({ title: "Name updated", description: `Your display name is now "${nameInput.trim()}"` });
      setEditing(false);
    } catch {
      toast({ title: "Failed to update name", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Profile">
      <div className="max-w-xl flex flex-col gap-6">
        {/* Avatar + name */}
        <div className="bg-card border border-border rounded-2xl p-6 flex flex-col items-center gap-4 text-center">
          <Avatar className="h-20 w-20 border-4 border-primary/20">
            <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">{initials}</AvatarFallback>
          </Avatar>

          {editing ? (
            <div className="flex items-center gap-2 w-full max-w-xs">
              <Input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="text-center font-semibold"
                maxLength={60}
                autoFocus
                onKeyDown={(e) => { if (e.key === "Enter") handleSaveName(); if (e.key === "Escape") setEditing(false); }}
              />
              <Button size="icon" variant="default" className="shrink-0" onClick={handleSaveName} disabled={saving}>
                <Check className="w-4 h-4" />
              </Button>
              <Button size="icon" variant="ghost" className="shrink-0" onClick={() => { setEditing(false); setNameInput(employee?.name ?? ""); }}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-foreground">{employee?.name ?? "CX Learner"}</h2>
              <button
                onClick={() => { setNameInput(employee?.name ?? ""); setEditing(true); }}
                className="p-1 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                title="Edit name"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <p className="text-sm text-muted-foreground -mt-2">Click the pencil icon to update your display name.</p>
        </div>

        {/* Details */}
        <div className="bg-card border border-border rounded-2xl p-6 flex flex-col gap-4">
          <h3 className="font-bold text-foreground">Account Details</h3>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 py-2.5 border-b border-border/60 last:border-0">
              <Hash className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground">User ID</span>
                <span className="text-sm font-semibold text-foreground font-mono">{employee?.employeeId ?? "—"}</span>
              </div>
            </div>
            <div className="flex items-center gap-3 py-2.5 border-b border-border/60 last:border-0">
              <Shield className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground">Role</span>
                <Badge className="bg-primary/10 text-primary border-0 text-xs w-fit mt-0.5 capitalize">{employee?.role ?? "employee"}</Badge>
              </div>
            </div>
            <div className="flex items-center gap-3 py-2.5 border-b border-border/60 last:border-0">
              <User className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground">Batch</span>
                <span className="text-sm font-semibold text-foreground">{employee?.batchName ?? "CX Batch"}</span>
              </div>
            </div>
            <div className="flex items-center gap-3 py-2.5 last:border-0">
              <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground">Joining Date</span>
                <span className="text-sm font-semibold text-foreground">
                  {employee?.joiningDate ? new Date(employee.joiningDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "—"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Contact your trainer to update account details other than your display name.
        </p>
      </div>
    </AppLayout>
  );
}
