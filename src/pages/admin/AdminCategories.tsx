import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Plus, Pencil, Trash2 } from "lucide-react";

const GROUPS = [
  { value: "smartphones", label: "Smartphones" },
  { value: "handsets", label: "Handset accessories" },
  { value: "parts", label: "Repair parts" },
];

const empty = { id: "", name: "", slug: "", description: "", category_group: "parts", display_order: 0 };

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function AdminCategories() {
  const [rows, setRows] = useState<any[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<typeof empty | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [{ data: cats }, { data: prods }] = await Promise.all([
      supabase.from("categories").select("*").order("category_group").order("display_order"),
      supabase.from("products").select("category_id").limit(2000),
    ]);
    const c: Record<string, number> = {};
    for (const p of (prods as any[]) ?? []) if (p.category_id) c[p.category_id] = (c[p.category_id] ?? 0) + 1;
    setCounts(c);
    setRows((cats as any[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form) return;
    if (form.name.trim().length < 2) return toast.error("Give the category a name");
    const payload = {
      name: form.name.trim(),
      slug: slugify(form.slug || form.name),
      description: form.description?.trim() || null,
      category_group: form.category_group,
      display_order: Number(form.display_order) || 0,
    };
    setSaving(true);
    const { error } = form.id
      ? await supabase.from("categories").update(payload).eq("id", form.id)
      : await supabase.from("categories").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(form.id ? "Category updated" : "Category added");
    setForm(null);
    load();
  };

  const remove = async (row: any) => {
    if (counts[row.id]) return toast.error("Move or delete its listings first");
    if (!confirm(`Delete "${row.name}"?`)) return;
    const { error } = await supabase.from("categories").delete().eq("id", row.id);
    if (error) return toast.error(error.message);
    toast.success("Category deleted");
    load();
  };

  if (loading) return <DashboardShell title="Categories"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></DashboardShell>;

  return (
    <DashboardShell
      title="Categories"
      subtitle="The groups buyers browse in the shop"
      actions={<Button onClick={() => setForm({ ...empty })}><Plus className="mr-1 h-4 w-4" /> New category</Button>}
    >
      <div className="space-y-2">
        {rows.map((c) => (
          <Card key={c.id} className="surface-card">
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="font-medium">{c.name}</div>
                <div className="text-xs text-muted-foreground">/{c.slug} · order {c.display_order} · {counts[c.id] ?? 0} listings</div>
              </div>
              <Badge variant="outline" className="uppercase text-[10px]">{c.category_group}</Badge>
              <Button size="sm" variant="outline" onClick={() => setForm({ ...empty, ...c, description: c.description ?? "" })}>
                <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
              </Button>
              <Button size="sm" variant="outline" onClick={() => remove(c)}>
                <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={Boolean(form)} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{form?.id ? "Edit category" : "New category"}</DialogTitle></DialogHeader>
          {form && (
            <div className="space-y-3">
              <div>
                <Label htmlFor="cat-name">Name</Label>
                <Input id="cat-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={60} />
              </div>
              <div>
                <Label htmlFor="cat-slug">Web address (optional)</Label>
                <Input id="cat-slug" value={form.slug} placeholder={slugify(form.name)} onChange={(e) => setForm({ ...form, slug: e.target.value })} maxLength={60} />
              </div>
              <div>
                <Label>Group</Label>
                <Select value={form.category_group} onValueChange={(v) => setForm({ ...form, category_group: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {GROUPS.map((g) => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="cat-order">Display order</Label>
                <Input id="cat-order" type="number" value={form.display_order} onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })} />
              </div>
              <div>
                <Label htmlFor="cat-desc">Description</Label>
                <Textarea id="cat-desc" rows={3} maxLength={300} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
