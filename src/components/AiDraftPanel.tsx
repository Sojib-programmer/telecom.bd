import { useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, Sparkles, Camera, X } from "lucide-react";

export type AiDraftMode = "listing" | "request";

type Props = {
  mode: AiDraftMode;
  onApply: (draft: any, files: File[]) => void;
  className?: string;
};

const MAX_FILES = 3;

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
    sub: "Drop a product photo or type a rough name — AI fills the form, you review before publishing.",
    placeholder: "e.g. iPhone 12 OLED screen high copy",
    cta: "Analyze & fill form",
  },
  request: {
    title: "Show us the part · ছবি দিন",
    sub: "Upload a photo of the part or device, or type in Bangla/English. AI fills the form — you check it before sending.",
    placeholder: "যেমন: samsung a12 er display vanga / iPhone 11 battery",
    cta: "Analyze & fill form",
  },
} as const;

export function AiDraftPanel({ mode, onApply, className }: Props) {
  const copy = COPY[mode];
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ raw_text?: string; notes_for_user?: string; confidence?: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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

  const analyze = async () => {
    if (!text.trim() && files.length === 0) {
      return toast.error("Add a photo or type a few words first");
    }
    setBusy(true);
    setResult(null);
    try {
      const images = await Promise.all(files.map((f) => toDataUrl(f)));
      const { data, error } = await supabase.functions.invoke("ai-draft", {
        body: { mode, text, images },
      });
      if (error) {
        const detail = (data as any)?.error;
        throw new Error(detail || error.message);
      }
      if ((data as any)?.error) throw new Error((data as any).error);
      const draft = (data as any)?.draft;
      if (!draft) throw new Error("AI returned nothing usable");
      setResult({ raw_text: draft.raw_text, notes_for_user: draft.notes_for_user, confidence: draft.confidence });
      onApply(draft, files);
      toast.success("Draft filled in — review and edit before submitting");
    } catch (e: any) {
      toast.error(e?.message ?? "AI draft failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className={`surface-card border-primary/30 ${className ?? ""}`}>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start gap-2">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div>
            <div className="text-sm font-semibold">{copy.title}</div>
            <p className="text-xs text-muted-foreground">{copy.sub}</p>
          </div>
        </div>

        {previews.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {previews.map((src, i) => (
              <div key={src} className="relative h-16 w-16 overflow-hidden rounded-md border border-border">
                <img src={src} alt="Upload preview" className="h-full w-full object-cover" />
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
              <Camera className="mr-1 h-4 w-4" /> Photo
            </Button>
            <Button type="button" onClick={analyze} disabled={busy}>
              {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}
              {copy.cta}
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

        {result && (
          <div className="rounded-md border border-border bg-secondary/30 p-3 text-xs">
            <div className="mb-1 flex items-center gap-2">
              <Badge variant="outline" className="border-primary/40 text-primary">AI draft</Badge>
              {result.confidence && (
                <span className="text-muted-foreground">confidence: {result.confidence}</span>
              )}
            </div>
            {result.raw_text && <p className="text-muted-foreground">Read: {result.raw_text}</p>}
            {result.notes_for_user && <p className="mt-1 text-warning">Check: {result.notes_for_user}</p>}
            <p className="mt-1 text-muted-foreground">Nothing is saved yet — edit anything below, then confirm.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
