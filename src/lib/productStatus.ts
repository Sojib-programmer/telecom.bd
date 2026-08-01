export type ProductStatus = "draft" | "pending_review" | "active" | "rejected" | "archived";

export const PRODUCT_STATUS_META: Record<
  ProductStatus,
  { label: string; className: string; hint: string }
> = {
  draft: {
    label: "Draft",
    className: "border-border bg-secondary text-muted-foreground",
    hint: "Not submitted. Only you can see this listing.",
  },
  pending_review: {
    label: "Pending approval",
    className: "border-warning/40 bg-warning/10 text-warning",
    hint: "Submitted for moderation. It goes live once an admin approves it.",
  },
  active: {
    label: "Approved · Live",
    className: "border-success/40 bg-success/10 text-success",
    hint: "Approved and visible in the shop.",
  },
  rejected: {
    label: "Rejected",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
    hint: "An admin rejected this listing. Fix the issue and resubmit.",
  },
  archived: {
    label: "Deactivated",
    className: "border-border bg-muted text-muted-foreground",
    hint: "Hidden from the shop by you. Reactivate any time.",
  },
};

export function statusMeta(status: string | null | undefined) {
  return PRODUCT_STATUS_META[(status ?? "draft") as ProductStatus] ?? PRODUCT_STATUS_META.draft;
}

export const QUALITY_TIERS = [
  { value: "oem", label: "OEM / Original" },
  { value: "high_copy", label: "High copy" },
  { value: "copy", label: "Copy" },
] as const;
