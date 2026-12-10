export function getPostAuthDestination(
  returnTo: string | null,
  supplierIntent: boolean,
  roles: readonly string[] = [],
): string {
  if (supplierIntent) return "/supplier/onboarding";
  if (returnTo) return returnTo;
  if (roles.includes("admin")) return "/admin";
  if (roles.includes("supplier")) return "/supplier";
  return "/shop";
}

export function getSignupConfirmationPath(supplierIntent: boolean): string {
  const params = new URLSearchParams({ mode: "signup" });
  if (supplierIntent) params.set("role", "supplier");
  return `/auth?${params.toString()}`;
}
