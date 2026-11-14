export function getPostAuthDestination(returnTo: string | null, supplierIntent: boolean): string {
  if (supplierIntent) return "/supplier/onboarding";
  return returnTo ?? "/shop";
}

export function getSignupConfirmationPath(supplierIntent: boolean): string {
  const params = new URLSearchParams({ mode: "signup" });
  if (supplierIntent) params.set("role", "supplier");
  return `/auth?${params.toString()}`;
}
