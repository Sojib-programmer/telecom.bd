import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, Sparkles, Camera, X, History, RotateCcw, AlertTriangle } from "lucide-react";

export type AiDraftMode = "listing" | "request";

type Props = {
  mode: AiDraftMode;
  onApply: (draft: any, files: File[]) => void;
  className?: string;
};

const MAX_FILES = 5;
const MAX_RETRIES = 3;

async function toDataUrl(file: File, maxSide = 1024): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", 0.82);
}

const COPY = {
  listing: {
    title: "Scan to list",
    sub: "Drop up to 5 product photos or type a rough name — AI fills the form, you review before publishing.",
    placeholder: "e.g. iPhone 12 OLED screen high copy",
    cta: "Analyze & fill form",
  },
  request: {
    title: "Show us the part · ছবি দিন",
    sub: "Upload up to 5 photos of the part or device, or type in Bangla/Banglish/English. AI fills the form — you check it before sending.",
    placeholder: "যেমন: samsung a12 er display vanga 2 ta / iPhone 11 battery",
    cta: "Analyze & fill form",
  },
} as const;

const FIELD_LABELS: Record<string, string> = {
  title: "Title",
  description: "Description",
  brand: "Brand",
  category_id: "Category",
  quality_tier: "Quality tier",
  device_model_ids: "Compatible models",
  suggested_price_bdt: "Price",
  sku: "SKU",
  part_description: "Part needed",
  device_model_id: "Device model",
  device_model_text: "Device model",
  part_id: "Part",
  preferred_quality: "Quality tier",
  quantity: "Quantity",
};

type Version = {
  n: number;
  at: number;
  draft: any;
  files: File[];
  text: string;
  photoCount: number;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function AiDraftPanel({ mode, onApply, className }: Props) {
  const copy = COPY[mode];
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [versions, setVersions] = useState<Version[]>([]);
  const [activeVersion, setActiveVersion] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = Array.from(list).slice(0, MAX_FILES - files.length);
    const tooBig = next.find((f) => f.size > 8 * 1024 * 1024);
    if (tooBig) return toast.error("Each photo must be under 8MB");
    setFiles((f) => [...f, ...next]);
    setPreviews((p) => [...p, ...next.map((f) => URL.createObjectURL(f))]);
  };

  const removeAt = (i: number) => {
    setFiles((f) => f.filter((_, x) => x !== i));
    setPreviews((p) => p.filter((_, x) => x !== i));
  };

  const callOnce = async (images: string[]) => {
    const { data, error } = await supabase.functions.invoke("ai-draft", {
      body: { mode, text, images },
    });
    const payload = data as any;
    if (payload?.draft) return payload.draft;
    const message = payload?.error || error?.message || "AI returned nothing usable";
    const status = (error as any)?.context?.status;
    const retryable =
      payload?.retryable === true ||
      (payload?.retryable === undefined && (status === 429 || (status >= 500 && status < 600)));
    const wait = Number(payload?.retry_after_seconds) || (status === 429 ? 20 : 5);
    throw Object.assign(new Error(message), { retryable, wait, terminal: payload?.retryable === false });
  };

  const analyze = async () => {
    if (!text.trim() && files.length === 0) {
      return toast.error("Add a photo or type a few words first");
    }
    setBusy(true);
    setBlocked(null);
    try {
      const images = await Promise.all(files.map((f) => toDataUrl(f)));
      let lastErr: any = null;
      for (let i = 0; i <= MAX_RETRIES; i++) {
        setAttempt(i + 1);
        try {
          const draft = await callOnce(images);
          const v: Version = {
            n: versions.length + 1,
            at: Date.now(),
            draft,
            files,
            text,
            photoCount: files.length,
          };
          setVersions((prev) => [...prev, v]);
          setActiveVersion(v.n);
          onApply(draft, files);
          toast.success(`Draft v${v.n} filled in — review and edit before submitting`);
          return;
        } catch (e: any) {
          lastErr = e;
          if (!e.retryable || i === MAX_RETRIES) break;
          const wait = Math.min(60, (e.wait || 5) * Math.pow(2, i));
          setCooldown(wait);
          toast.message(`AI is rate limited — retrying in ${wait}s (try ${i + 2}/${MAX_RETRIES + 1})`);
          for (let s = wait; s > 0; s--) await sleep(1000);
        }
      }
      setBlocked(
        lastErr?.terminal
          ? `${lastErr.message} You can still fill the form manually and publish.`
          : `${lastErr?.message ?? "AI draft failed"} — retried ${MAX_RETRIES} times. Wait about a minute, or fill the form manually.`,
      );
      toast.error(lastErr?.message ?? "AI draft failed");
    } catch (e: any) {
      setBlocked(e?.message ?? "AI draft failed");
      toast.error(e?.message ?? "AI draft failed");
    } finally {
      setBusy(false);
      setAttempt(0);
      setCooldown(0);
    }
  };

  const restore = (v: Version) => {
    setActiveVersion(v.n);
    onApply(v.draft, v.files);
    toast.success(`Restored draft v${v.n} — your manual edits after it were replaced`);
  };

  const current = versions.find((v) => v.n === activeVersion) ?? null;
  const draft = current?.draft;
  const fc: Record<string, string> = draft?.field_confidence ?? {};
  const checkFields = Object.entries(fc).filter(([, level]) => level !== "high");
  const prev = current ? versions.find((v) => v.n === current.n - 1) : null;
  const changed = prev
    ? Object.keys(draft ?? {}).filter(
        (k) =>
          !["field_confidence", "photo_reads", "raw_text", "notes_for_user", "deterministic_fields"].includes(k) &&
          JSON.stringify(prev.draft?.[k]) !== JSON.stringify(draft?.[k]),
      )
    : [];

  return (
    <Card className={`surface-card border-primary/30 ${className ?? ""}`}>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start gap-2">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary-glow" />
          <div>
            <div className="text-sm font-semibold">{copy.title}</div>
            <p className="text-xs text-muted-foreground">{copy.sub}</p>
          </div>
        </div>

        {previews.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {previews.map((src, i) => (
              <div key={src} className="relative h-16 w-16 overflow-hidden rounded-md border border-border">
                <img src={src} alt={`Upload preview ${i + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeAt(i)}
                  className="absolute right-0.5 top-0.5 rounded bg-background/80 p-0.5"
                  aria-label="Remove photo"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={copy.placeholder}
            maxLength={300}
            className="flex-1"
          />
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => inputRef.current?.click()}
              disabled={busy || files.length >= MAX_FILES}
            >
              <Camera className="mr-1 h-4 w-4" /> Photo {files.length}/{MAX_FILES}
            </Button>
            <Button type="button" onClick={analyze} disabled={busy}>
              {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}
              {busy
                ? cooldown > 0
                  ? `Retrying in ${cooldown}s…`
                  : `Analyzing… (try ${attempt})`
                : versions.length
                  ? "Re-analyze"
                  : copy.cta}
            </Button>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.currentTarget.value = "";
          }}
        />

        {blocked && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-xs">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" />
            <span>{blocked}</span>
          </div>
        )}

        {versions.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-border p-2">
            <History className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Draft history:</span>
            {versions.map((v) => (
              <Button
                key={v.n}
                type="button"
                size="sm"
                variant={v.n === activeVersion ? "secondary" : "ghost"}
                className="h-7 px-2 text-xs"
                onClick={() => restore(v)}
              >
                {v.n === activeVersion ? null : <RotateCcw className="mr-1 h-3 w-3" />}
                v{v.n}
                <span className="ml-1 text-muted-foreground">· {v.photoCount} photo{v.photoCount === 1 ? "" : "s"}</span>
              </Button>
            ))}
          </div>
        )}

        {draft && (
          <div className="rounded-md border border-border bg-secondary/30 p-3 text-xs">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="border-primary/40 text-primary-glow">AI draft v{activeVersion}</Badge>
              {draft.confidence && (
                <span className="text-muted-foreground">overall confidence: {draft.confidence}</span>
              )}
            </div>
            {draft.raw_text && <p className="text-muted-foreground">Read: {draft.raw_text}</p>}
            {Array.isArray(draft.photo_reads) && draft.photo_reads.length > 0 && (
              <ul className="mt-1 space-y-0.5 text-muted-foreground">
                {draft.photo_reads.map((r: string, i: number) => (
                  <li key={i}>Photo {i + 1}: {r}</li>
                ))}
              </ul>
            )}
            {draft.notes_for_user && <p className="mt-1 text-warning">Check: {draft.notes_for_user}</p>}

            {checkFields.length > 0 && (
              <div className="mt-2 rounded border border-warning/40 bg-warning/5 p-2">
                <div className="font-medium text-warning">Double-check before you confirm:</div>
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {checkFields.map(([field, level]) => (
                    <li key={field}>
                      <Badge variant="outline" className="border-warning/50 text-[10px] font-normal">
                        {FIELD_LABELS[field] ?? field} · {level}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(draft.deterministic_fields) && draft.deterministic_fields.length > 0 && (
              <p className="mt-1 text-muted-foreground">
                Matched from your wording: {draft.deterministic_fields.map((f: string) => FIELD_LABELS[f] ?? f).join(", ")}
              </p>
            )}

            {prev && changed.length > 0 && (
              <p className="mt-1 text-muted-foreground">
                Changed vs v{prev.n}: {changed.map((f) => FIELD_LABELS[f] ?? f).join(", ")}
              </p>
            )}

            <p className="mt-1 text-muted-foreground">Nothing is saved yet — edit anything below, then confirm.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
