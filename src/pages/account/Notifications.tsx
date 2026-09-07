import { Link } from "react-router-dom";
import { DashboardShell } from "@/components/DashboardShell";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState, ListSkeleton } from "@/components/dashboard/EmptyState";
import { useNotifications } from "@/hooks/useNotifications";
import { timeAgo } from "@/lib/format";
import { Bell } from "lucide-react";

export default function Notifications() {
  const { items, unread, loading, markAllRead } = useNotifications();

  return (
    <DashboardShell
      title="Notifications"
      subtitle={unread > 0 ? `${unread} unread` : "You're up to date"}
      actions={
        unread > 0 ? (
          <Button size="sm" variant="outline" onClick={() => void markAllRead()}>
            Mark all as read
          </Button>
        ) : undefined
      }
    >
      <Seo title="Notifications — Telecom.bd" description="Your updates" path="/account/notifications" noIndex />

      {loading ? (
        <ListSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Order updates, listing decisions and invoices show up here."
          actionLabel="Browse the shop"
          actionTo="/shop"
        />
      ) : (
        <div className="space-y-2">
          {items.map((n) => {
            const body = (
              <Card className={`surface-card ${!n.read_at ? "border-primary/40" : ""}`}>
                <CardContent className="flex items-start gap-3 p-4">
                  <div className={`mt-1 h-2 w-2 shrink-0 rounded-full ${n.read_at ? "bg-muted" : "bg-primary"}`} />
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{n.title}</div>
                    {n.body && <div className="mt-0.5 text-sm text-muted-foreground">{n.body}</div>}
                    <div className="mt-1 text-xs text-muted-foreground">{timeAgo(n.created_at)}</div>
                  </div>
                </CardContent>
              </Card>
            );
            return n.link ? (
              <Link key={n.id} to={n.link} className="block">{body}</Link>
            ) : (
              <div key={n.id}>{body}</div>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
