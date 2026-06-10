import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/PublicLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Smartphone } from "lucide-react";
import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";

export default function Catalog() {
  const [cats, setCats] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    Promise.all([
      supabase.from("categories").select("*").order("display_order"),
      supabase.from("device_models").select("*").order("brand").order("model_name"),
    ]).then(([c, m]) => { setCats(c.data ?? []); setModels(m.data ?? []); });
  }, []);

  const filtered = models.filter((m) =>
    !q || `${m.brand} ${m.model_name}`.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <PublicLayout>
      <Seo
        title="Parts Catalog — Device Models & Repair Parts | Telecom.bd"
        description="Browse mobile phone repair parts and supported device models sourced through Telecom.bd's verified supplier network across Bangladesh."
        path="/catalog"
      />
      <section className="container py-12">
        <div className="max-w-2xl">
          <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Catalog</div>
          <h1 className="mt-2 font-display text-3xl font-bold md:text-4xl">Parts & devices we source</h1>
          <p className="mt-2 text-muted-foreground">
            Browse for reference. Submit a request to get live quotes from verified suppliers.
          </p>
        </div>

        <h2 className="mt-10 font-display text-xl font-semibold">Categories</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cats.map((c) => (
            <Card key={c.id} className="surface-card">
              <CardContent className="p-5">
                <div className="font-display font-semibold">{c.name}</div>
                <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <h2 className="mt-10 font-display text-xl font-semibold">Devices</h2>
        <div className="mt-3 flex max-w-md gap-2 rounded-lg border border-border bg-card p-2">
          <Search className="ml-2 h-5 w-5 self-center text-muted-foreground" />
          <Input placeholder="Search brand or model" value={q} onChange={(e) => setQ(e.target.value)}
            className="border-0 bg-transparent focus-visible:ring-0" />
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => (
            <Link key={m.id} to={`/request/new?q=${encodeURIComponent(`${m.brand} ${m.model_name}`)}`}>
              <Card className="surface-card transition-all hover:border-primary/40">
                <CardContent className="flex items-center gap-3 p-4">
                  <Smartphone className="h-4 w-4 text-primary" />
                  <div className="flex-1">
                    <div className="font-medium">{m.brand} {m.model_name}</div>
                    <div className="text-xs text-muted-foreground">{m.release_year}</div>
                  </div>
                  <Badge variant="secondary" className="text-xs">Request →</Badge>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}
