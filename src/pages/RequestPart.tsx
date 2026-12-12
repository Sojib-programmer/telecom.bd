import { Link, useSearchParams } from "react-router-dom";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import NewRequest from "@/pages/buyer/NewRequest";
import { Send } from "lucide-react";

/**
 * /request-part — guest-safe entry to the parts-request (RFQ) flow.
 * Signed-in buyers get the full request form; guests get an honest
 * explanation instead of a 404 or a silent bounce to /auth.
 */
export default function RequestPart() {
  const { session, loading } = useAuth();
  const [params] = useSearchParams();
  const q = params.get("q") ?? "";

  if (loading) return null;
  if (session) return <NewRequest />;

  const back = `/request-part${q ? `?q=${encodeURIComponent(q)}` : ""}`;
  return (
    <PublicLayout>
      <Seo
        title="Request a part — Telecom.bd"
        description="Can't find a phone part? Post a request and verified Bangladeshi sellers can quote on it. Cash on delivery."
        path="/request-part"
      />
      <section className="container max-w-2xl py-12">
        <Card className="surface-card">
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <Send className="h-10 w-10 text-primary" />
            <h1 className="font-display text-2xl font-bold">Can't find a part? Ask sellers</h1>
            <p className="max-w-md text-sm text-muted-foreground">
              Post what you need{q ? <> — <span className="font-medium text-foreground">“{q}”</span></> : ""} and
              verified sellers on Telecom.bd can send you a price quote. You pay cash on delivery,
              only if you accept a quote.
            </p>
            <p className="max-w-md text-sm text-muted-foreground">
              A free account is needed to post a request, so sellers can reply to you and you can
              compare quotes in one place. Browsing and guest checkout need no account.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Button asChild className="bg-gradient-primary shadow-glow hover:opacity-90">
                <Link to={`/auth?mode=signup&redirect=${encodeURIComponent(back)}`}>Create free account</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to={`/auth?redirect=${encodeURIComponent(back)}`}>Sign in</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link to="/shop">Browse parts instead</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </PublicLayout>
  );
}
