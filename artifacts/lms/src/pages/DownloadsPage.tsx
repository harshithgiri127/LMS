import { useEffect, useRef, useState } from "react";
import { FileText, FileSpreadsheet, FileArchive, Image as ImageIcon, Download, Loader2, FolderOpen, Plus, Trash2, Upload, X } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useAuth from "@/hooks/use-auth";

type Item = { id: number; title: string; description: string; section: string; filename: string; sizeKb: number; type: string; uploadedBy: string | null; createdAt: string };

const MAX_MB = 10;

function FileIcon({ type }: { type: string }) {
  const t = type.toLowerCase();
  if (["xlsx", "xls", "csv"].includes(t)) return <FileSpreadsheet className="w-6 h-6" />;
  if (["zip"].includes(t)) return <FileArchive className="w-6 h-6" />;
  if (["png", "jpg", "jpeg"].includes(t)) return <ImageIcon className="w-6 h-6" />;
  return <FileText className="w-6 h-6" />;
}

export default function DownloadsPage() {
  const { token } = useAuth();
  const initial = new URLSearchParams(window.location.search).get("section");
  const [filter, setFilter] = useState<string>(initial ?? "All");
  const [items, setItems] = useState<Item[] | null>(null);
  const [sections, setSections] = useState<string[]>(["All"]);
  const [canManage, setCanManage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  // add-file form
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [section, setSection] = useState("All");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const headers = token ? { Authorization: `Bearer ${token}` } : undefined;

  const load = () => {
    if (!token) return;
    fetch("/api/downloads", { headers })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { setItems(d.items); setCanManage(d.canManage); setSections(d.sections); setError(null); })
      .catch(() => setError("Couldn't load downloads. Please refresh."));
  };
  useEffect(load, [token]);

  const download = async (item: Item) => {
    setBusy(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/downloads/${item.id}/file`, { headers });
      if (!res.ok) throw new Error();
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = item.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError("Download failed. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (item: Item) => {
    if (!window.confirm(`Delete “${item.title}”? Advisors will no longer be able to download it.`)) return;
    setBusy(item.id);
    try {
      const res = await fetch(`/api/downloads/${item.id}`, { method: "DELETE", headers });
      if (!res.ok) throw new Error();
      load();
    } catch {
      setError("Couldn't delete the file.");
    } finally {
      setBusy(null);
    }
  };

  const upload = async () => {
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) { setError(`File is too large (max ${MAX_MB} MB).`); return; }
    setSaving(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ title: title.trim() || file.name, description: description.trim(), section, filename: file.name });
      const res = await fetch(`/api/downloads?${qs}`, { method: "POST", headers: { ...headers, "Content-Type": "application/octet-stream" }, body: file });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Upload failed.");
      setAdding(false); setTitle(""); setDescription(""); setFile(null); setSection("All");
      if (fileInput.current) fileInput.current.value = "";
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setSaving(false);
    }
  };

  const shown = (items ?? []).filter((i) => filter === "All" || i.section === filter || i.section === "All");

  return (
    <AppLayout title="Downloads">
      <div className="flex flex-col gap-6">
        <div className="rounded-2xl bg-gradient-to-br from-primary to-rose-700 text-white p-7 shadow-lg flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center"><FolderOpen className="w-5 h-5" /></div>
              <h1 className="text-2xl font-bold">Downloads</h1>
            </div>
            <p className="text-sm text-white/85 max-w-xl">Scripts and reference files for your training. Keep them open next to you while you practise.</p>
          </div>
          {canManage && (
            <Button onClick={() => setAdding((a) => !a)} className="bg-white text-primary hover:bg-white/90 gap-2" data-testid="button-add-file">
              {adding ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />} {adding ? "Close" : "Add file"}
            </Button>
          )}
        </div>

        {canManage && adding && (
          <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3">
            <p className="text-sm font-bold text-foreground">Add a file for advisors</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-muted-foreground">Title</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. ED Escalation Cheat Sheet" className="text-sm" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-muted-foreground">Which video section?</label>
                <select value={section} onChange={(e) => setSection(e.target.value)} className="h-10 text-sm border border-border rounded-lg px-3 bg-card">
                  {sections.map((s) => <option key={s} value={s}>{s === "All" ? "All sections" : s}</option>)}
                </select>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-muted-foreground">Short description (optional)</label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is inside this file?" className="text-sm" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-muted-foreground">File (xlsx, csv, pdf, docx, pptx, txt, image, zip · max {MAX_MB} MB)</label>
              <input ref={fileInput} type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" />
            </div>
            <div className="flex justify-end">
              <Button onClick={upload} disabled={!file || saving} className="bg-primary hover:bg-primary/90 gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} {saving ? "Uploading…" : "Upload"}
              </Button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 bg-muted/60 rounded-xl p-1.5 w-fit border border-border">
          {sections.map((s) => (
            <button key={s} onClick={() => setFilter(s)} className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${filter === s ? "bg-card text-primary shadow-sm border border-border" : "text-muted-foreground hover:text-foreground"}`}>
              {s === "All" ? "All files" : s}
            </button>
          ))}
        </div>

        {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>}

        {!items ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : shown.length === 0 ? (
          <p className="text-sm text-muted-foreground">No files here yet{canManage ? " — use “Add file” to share one." : "."}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shown.map((item) => (
              <div key={item.id} className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4 hover:shadow-md hover:border-primary/30 transition-all" data-testid={`download-${item.id}`}>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0"><FileIcon type={item.type} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-foreground leading-snug">{item.title}</p>
                    {item.description && <p className="text-xs text-muted-foreground mt-1">{item.description}</p>}
                    <p className="text-[11px] text-muted-foreground mt-2">{item.type} · {item.sizeKb} KB · {item.section === "All" ? "All sections" : item.section}</p>
                  </div>
                  {canManage && (
                    <button onClick={() => remove(item)} disabled={busy === item.id} className="w-8 h-8 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 flex items-center justify-center shrink-0" aria-label="Delete file" data-testid={`delete-${item.id}`}>
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <Button disabled={busy === item.id} onClick={() => download(item)} className="bg-primary hover:bg-primary/90 gap-2 w-full">
                  {busy === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Download
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
