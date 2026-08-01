import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, X, Layers } from "lucide-react";

export interface DeviceModel {
  id: string;
  brand: string;
  model_name: string;
  release_year: number | null;
}

interface Props {
  models: DeviceModel[];
  value: string[];
  onChange: (ids: string[]) => void;
  universal: boolean;
  onUniversalChange: (v: boolean) => void;
}

export function sortModels(models: DeviceModel[]) {
  return [...models].sort(
    (a, b) =>
      a.brand.localeCompare(b.brand) ||
      (a.release_year ?? 0) - (b.release_year ?? 0) ||
      a.model_name.localeCompare(b.model_name, undefined, { numeric: true }),
  );
}

export function CompatibilityPicker({ models, value, onChange, universal, onUniversalChange }: Props) {
  const [brand, setBrand] = useState<string>("all");
  const [q, setQ] = useState("");
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");

  const sorted = useMemo(() => sortModels(models), [models]);
  const brands = useMemo(() => Array.from(new Set(sorted.map((m) => m.brand))), [sorted]);
  const byId = useMemo(() => new Map(sorted.map((m) => [m.id, m])), [sorted]);

  const brandModels = useMemo(
    () => (brand === "all" ? sorted : sorted.filter((m) => m.brand === brand)),
    [sorted, brand],
  );

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return brandModels;
    return brandModels.filter((m) => `${m.brand} ${m.model_name}`.toLowerCase().includes(needle));
  }, [brandModels, q]);

  const set = new Set(value);
  const toggle = (id: string) =>
    onChange(set.has(id) ? value.filter((v) => v !== id) : [...value, id]);

  const addMany = (ids: string[]) => onChange(Array.from(new Set([...value, ...ids])));

  const applyRange = () => {
    if (!rangeStart || !rangeEnd) return;
    const list = brandModels;
    const a = list.findIndex((m) => m.id === rangeStart);
    const b = list.findIndex((m) => m.id === rangeEnd);
    if (a < 0 || b < 0) return;
    const [lo, hi] = a <= b ? [a, b] : [b, a];
    addMany(list.slice(lo, hi + 1).map((m) => m.id));
    setRangeStart("");
    setRangeEnd("");
  };

  const allVisibleSelected = visible.length > 0 && visible.every((m) => set.has(m.id));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-md border border-border bg-secondary/30 p-3">
        <div>
          <Label className="text-sm">Universal / not model-specific</Label>
          <p className="text-xs text-muted-foreground">Fits any handset — skip the model list.</p>
        </div>
        <Switch checked={universal} onCheckedChange={onUniversalChange} aria-label="Universal fit" />
      </div>

      {!universal && (
        <>
          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              size="sm"
              variant={brand === "all" ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              onClick={() => setBrand("all")}
            >
              All brands
            </Button>
            {brands.map((b) => (
              <Button
                key={b}
                type="button"
                size="sm"
                variant={brand === b ? "default" : "outline"}
                className="h-7 px-2 text-xs"
                onClick={() => setBrand(b)}
              >
                {b}
              </Button>
            ))}
          </div>

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search models…"
              className="h-9 pl-8"
            />
          </div>

          <div className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_1fr_auto]">
            <div>
              <Label className="text-xs text-muted-foreground">Range from</Label>
              <Select value={rangeStart} onValueChange={setRangeStart}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Start model" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {brandModels.map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.brand} {m.model_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">to</Label>
              <Select value={rangeEnd} onValueChange={setRangeEnd}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="End model" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {brandModels.map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.brand} {m.model_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button type="button" size="sm" variant="secondary" className="h-8" onClick={applyRange} disabled={!rangeStart || !rangeEnd}>
                <Layers className="mr-1 h-3.5 w-3.5" /> Add range
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() =>
                allVisibleSelected
                  ? onChange(value.filter((v) => !visible.some((m) => m.id === v)))
                  : addMany(visible.map((m) => m.id))
              }
              disabled={visible.length === 0}
            >
              {allVisibleSelected ? "Clear shown" : `Select all shown (${visible.length})`}
            </Button>
            {value.length > 0 && (
              <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={() => onChange([])}>
                Clear all
              </Button>
            )}
          </div>

          <ScrollArea className="h-56 rounded-md border border-border">
            <div className="p-2">
              {visible.length === 0 ? (
                <p className="p-4 text-center text-xs text-muted-foreground">No models match.</p>
              ) : (
                visible.map((m) => (
                  <label
                    key={m.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-secondary/50"
                  >
                    <Checkbox checked={set.has(m.id)} onCheckedChange={() => toggle(m.id)} />
                    <span className="flex-1">
                      {m.brand} {m.model_name}
                    </span>
                    {m.release_year && <span className="text-xs text-muted-foreground">{m.release_year}</span>}
                  </label>
                ))
              )}
            </div>
          </ScrollArea>

          <div>
            <Label className="text-xs text-muted-foreground">Selected ({value.length})</Label>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {value.length === 0 && <span className="text-xs text-muted-foreground">Nothing selected yet.</span>}
              {value.map((id) => {
                const m = byId.get(id);
                if (!m) return null;
                return (
                  <Badge key={id} variant="secondary" className="gap-1 pr-1">
                    {m.brand} {m.model_name}
                    <button type="button" onClick={() => toggle(id)} aria-label={`Remove ${m.model_name}`}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
