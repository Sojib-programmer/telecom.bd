import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <PublicLayout>
      <Seo
        title="Page not found — Telecom.bd"
        description="This page doesn't exist. Browse phone parts, batteries, displays and accessories on Telecom.bd."
        path={location.pathname}
        noindex
      />
      <section className="container flex min-h-[60vh] flex-col items-center justify-center gap-4 py-16 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">404</p>
        <h1 className="font-display text-3xl font-semibold">We can't find that page</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          The link may be old or mistyped. Everything we stock is one tap away in the shop.
        </p>
        <div className="flex gap-2">
          <Button asChild>
            <Link to="/shop">Browse the shop</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Go to home</Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
};

export default NotFound;
