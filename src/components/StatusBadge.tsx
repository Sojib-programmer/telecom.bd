import { Badge } from "@/components/ui/badge";
import { OrderStatus, RequestStatus, QuoteStatus, SupplierApprovalStatus } from "@/lib/types";

const ORDER_LABELS: Record<OrderStatus, { label: string; cls: string }> = {
  accepted:   { label: "Accepted",   cls: "bg-status-quoted/15 text-status-quoted border-status-quoted/30" },
  paid:       { label: "Paid",       cls: "bg-status-paid/15 text-status-paid border-status-paid/30" },
  processing: { label: "Processing", cls: "bg-status-processing/15 text-status-processing border-status-processing/30" },
  dispatched: { label: "Dispatched", cls: "bg-status-dispatched/15 text-status-dispatched border-status-dispatched/30" },
  delivered:  { label: "Delivered",  cls: "bg-status-delivered/15 text-status-delivered border-status-delivered/30" },
  cancelled:  { label: "Cancelled",  cls: "bg-status-cancelled/15 text-status-cancelled border-status-cancelled/30" },
};

const REQUEST_LABELS: Record<RequestStatus, { label: string; cls: string }> = {
  open:      { label: "Open",      cls: "bg-status-open/15 text-status-open border-status-open/30" },
  quoted:    { label: "Quoted",    cls: "bg-status-quoted/15 text-status-quoted border-status-quoted/30" },
  accepted:  { label: "Accepted",  cls: "bg-status-paid/15 text-status-paid border-status-paid/30" },
  closed:    { label: "Closed",    cls: "bg-muted text-muted-foreground border-border" },
  cancelled: { label: "Cancelled", cls: "bg-status-cancelled/15 text-status-cancelled border-status-cancelled/30" },
};

const QUOTE_LABELS: Record<QuoteStatus, { label: string; cls: string }> = {
  pending:   { label: "Pending",   cls: "bg-status-quoted/15 text-status-quoted border-status-quoted/30" },
  accepted:  { label: "Accepted",  cls: "bg-status-delivered/15 text-status-delivered border-status-delivered/30" },
  rejected:  { label: "Rejected",  cls: "bg-status-cancelled/15 text-status-cancelled border-status-cancelled/30" },
  withdrawn: { label: "Withdrawn", cls: "bg-muted text-muted-foreground border-border" },
};

const APPROVAL_LABELS: Record<SupplierApprovalStatus, { label: string; cls: string }> = {
  pending:   { label: "Pending review", cls: "bg-status-processing/15 text-status-processing border-status-processing/30" },
  approved:  { label: "Approved",       cls: "bg-status-delivered/15 text-status-delivered border-status-delivered/30" },
  rejected:  { label: "Rejected",       cls: "bg-status-cancelled/15 text-status-cancelled border-status-cancelled/30" },
  suspended: { label: "Suspended",      cls: "bg-status-cancelled/15 text-status-cancelled border-status-cancelled/30" },
};

export function StatusBadge({ kind, value }: {
  kind: "order" | "request" | "quote" | "approval";
  value: string;
}) {
  const map =
    kind === "order"    ? ORDER_LABELS :
    kind === "request"  ? REQUEST_LABELS :
    kind === "quote"    ? QUOTE_LABELS :
    APPROVAL_LABELS;
  const entry = (map as any)[value] ?? { label: value, cls: "bg-muted text-muted-foreground border-border" };
  return <Badge variant="outline" className={`font-medium ${entry.cls}`}>{entry.label}</Badge>;
}
