import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useTranslation } from "@/contexts/LanguageContext";
import { buyerLabel, buyerError, dictionaries, type TKey } from "@/lib/i18n";
import { getPostAuthDestination, getSignupConfirmationPath } from "@/lib/authFlow";
import { BrandMark } from "@/components/BrandLogo";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Loader2, Wrench, ArrowLeft } from "lucide-react";
import { Seo } from "@/components/Seo";

export default function Auth() {
  const { t, lang, num } = useTranslation();
const signInSchema = z.object({
  email: z.string().trim().email(t("buyer.Invalid email")).max(255, t("buyer.Email must be at most 255 characters")),
  password: z.string().min(6, t("buyer.Min 6 characters")).max(72, t("buyer.Password must be at most 72 characters")),
});
const signUpSchema = signInSchema.extend({
  displayName: z.string().trim().min(2, t("buyer.Required")).max(100, t("buyer.Name must be at most 100 characters")),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, t("buyer.Enter a valid date of birth")).refine((v) => {
    const d = new Date(v);
    if (isNaN(d.getTime()) || d > new Date() || d.getFullYear() < 1900) return false;
    return true;
  }, t("buyer.Enter a valid date of birth")).refine((v) => {
    const d = new Date(v); const min = new Date(); min.setFullYear(min.getFullYear() - 13);
    return d <= min;
  }, t("buyer.You must be at least 13")),
  district: z.string().trim().min(2, t("buyer.Required")).max(60),
  area: z.string().trim().max(100),
  street: z.string().trim().min(5, t("buyer.Address is too short")).max(255),
  phone: z.string().trim().max(30, t("buyer.Phone must be at most 30 characters")).optional().or(z.literal("")),
});


  const [params] = useSearchParams();
  const location = useLocation();
  const initialMode = params.get("mode") === "signup" ? "signup" : "signin";
  const intendedRole = params.get("role"); // "supplier" or "buyer"
  const [tab, setTab] = useState(initialMode);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ email: "", password: "", displayName: "", phone: "", dob: "", district: "", area: "", street: "" });
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const { session, roles, rolesLoading } = useAuth();
  const nav = useNavigate();

  // Where the visitor was heading before they were asked to sign in.
  const fromState = (location.state as { from?: string } | null)?.from;
  const redirectParam = params.get("redirect");
  const returnTo =
    [redirectParam, fromState].find((p) => typeof p === "string" && p.startsWith("/") && !p.startsWith("//")) ?? null;

  const storedSupplierIntent = window.localStorage.getItem("tbd-auth-intent") === "supplier";

  useEffect(() => {
    // Wait for roles before redirecting, or an admin/supplier who just
    // signed in gets bounced to the buyer destination.
    if (session && !rolesLoading) {
      const supplierIntent = intendedRole === "supplier" || storedSupplierIntent;
      if (supplierIntent) window.localStorage.removeItem("tbd-auth-intent");
      const dest = getPostAuthDestination(returnTo, supplierIntent, roles ?? []);
      nav(dest, { replace: true });
    }
  }, [session, roles, rolesLoading, nav, intendedRole, returnTo, storedSupplierIntent]);

  const handleForgotPassword = async () => {
    const email = form.email.trim();
    if (!z.string().email().safeParse(email).success) {
      toast.error(t("buyer.Enter your email address first, then tap Forgot password."));
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) toast.error(buyerError(error.message, lang));
    else toast.success(t("buyer.Password reset link sent — check your email."));
  };


  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = signInSchema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setLoading(false);
    if (error) {
      toast.error(buyerError(error.message, lang));
    } else {
      toast.success(t("buyer.Welcome back"));
    }
  };

  const stepSchemas = [
    z.object({ email: signInSchema.shape.email }),
    z.object({ password: signInSchema.shape.password }),
    z.object({ displayName: signUpSchema.shape.displayName, dob: signUpSchema.shape.dob }),
  ];

  const nextStep = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = stepSchemas[step - 1].safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }
    setStep(step + 1);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = signUpSchema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }
    setLoading(true);
    const supplierSignup = intendedRole === "supplier";
    if (supplierSignup) window.localStorage.setItem("tbd-auth-intent", "supplier");
    else window.localStorage.removeItem("tbd-auth-intent");
    const confirmationPath = getSignupConfirmationPath(supplierSignup);
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}${confirmationPath}`,
        data: {
          display_name: parsed.data.displayName,
          phone: parsed.data.phone,
          dob: parsed.data.dob,
          district: parsed.data.district,
          area: parsed.data.area,
          street: parsed.data.street,
        },
      },
    });
    setLoading(false);
    if (error) {
      if (supplierSignup) window.localStorage.removeItem("tbd-auth-intent");
      if (error.message.includes("already")) toast.error(t("buyer.Email already registered. Try signing in."));
      else toast.error(buyerError(error.message, lang));
    } else {
      setPendingEmail(parsed.data.email);
      toast.success(t("buyer.Account created — check your email to confirm before signing in."));
    }
  };


  const handleGoogle = async () => {
    setLoading(true);
    if (intendedRole === "supplier") window.localStorage.setItem("tbd-auth-intent", "supplier");
    const redirectUri = intendedRole === "supplier" ? `${window.location.origin}/auth?role=supplier` : window.location.origin;
    // Direct Supabase Google provider (enabled on the project); no Lovable dependency.
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectUri },
    });
    if (error) {
      if (intendedRole === "supplier") window.localStorage.removeItem("tbd-auth-intent");
      setLoading(false);
      const raw = error.message;
      const known = raw ? dictionaries.bn[`buyer.${raw}` as TKey] : undefined;
      toast.error(raw ? (lang === "bn" && known ? known : raw) : t("buyer.Google sign-in failed"));
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Seo
        title={tab === "signup" ? `${t("buyer.Create your account")} — Telecom.bd` : `${t("buyer.Sign in")} — Telecom.bd`}
        description="Access Telecom.bd to post part requests, receive seller quotes, or manage your seller account."
        path="/auth"
        noIndex
      />
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> {t("buyer.Back to home")}
        </Link>
        <LanguageSwitcher />
      </div>

      <div className="container flex flex-1 items-center justify-center py-8">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <BrandMark size={52} className="mx-auto mb-4" />
            <h1 className="font-display text-2xl font-bold">
              telecom<span className="text-primary-glow">.bd</span>
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {intendedRole === "supplier" ? t("buyer.Seller onboarding") : t("buyer.Buyer & repair shop access")}
            </p>
          </div>

          <Card className="surface-card border-border/60">
            <CardHeader>
              <CardTitle>{tab === "signin" ? t("buyer.Welcome back") : t("buyer.Create your account")}</CardTitle>
              <CardDescription>
                {tab === "signin" ? t("buyer.Sign in to track your orders and shop") : intendedRole === "supplier" ? t("sell.subtitle") : t("buyer.Free for repair shops & technicians")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {pendingEmail && (
                <div className="mb-4 rounded-md border border-primary/30 bg-primary/5 p-3 text-sm text-muted-foreground">
                  {t("buyer.We sent a confirmation link to {email}. Open it to activate your account, then sign in here.", {email: pendingEmail})}
                </div>
              )}
              {tab === "signup" && (<div className="mb-4 grid gap-2 sm:grid-cols-2" aria-label={t("buyer.Choose account type")}>
                <Link to="/auth?mode=signup&role=buyer" aria-current={intendedRole !== "supplier" ? "page" : undefined} className={`rounded-md border p-3 text-sm ${intendedRole !== "supplier" ? "border-primary bg-primary/10" : "border-border"}`}><p className="font-medium text-foreground">{t("buyer.Buyer preview title")}</p><p className="mt-1 text-muted-foreground">{t("buyer.Buyer preview body")}</p></Link>
                <Link to="/auth?mode=signup&role=supplier" aria-current={intendedRole === "supplier" ? "page" : undefined} className={`rounded-md border p-3 text-sm ${intendedRole === "supplier" ? "border-primary bg-primary/10" : "border-border"}`}><p className="font-medium text-foreground">{t("sell.previewTitle")}</p><p className="mt-1 text-muted-foreground">{t("sell.previewBody")}</p></Link>
              </div>)}
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="grid w-full grid-cols-2">

                  <TabsTrigger value="signin">{t("buyer.Sign in")}</TabsTrigger>
                  <TabsTrigger value="signup">{t("buyer.Sign up")}</TabsTrigger>
                </TabsList>

                <TabsContent value="signin">
                  <form onSubmit={handleSignIn} className="space-y-4 pt-4">
                    <Field id="email" label={t("buyer.Email")} type="email" value={form.email}
                      onChange={(v) => setForm({ ...form, email: v })} />
                    <Field id="password" label={t("buyer.Password")} type="password" value={form.password}
                      onChange={(v) => setForm({ ...form, password: v })} />
                    <Button type="submit" className="w-full bg-gradient-primary shadow-glow" disabled={loading}>
                      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {t("buyer.Sign in")}
                    </Button>
                    <Button
                      variant="link"
                      type="button"
                      onClick={handleForgotPassword}
                      disabled={loading}
                      className="w-full text-center text-xs text-muted-foreground underline hover:text-foreground"
                    >
                      {t("buyer.Forgot password?")}
                    </Button>
                  </form>
                </TabsContent>


                <TabsContent value="signup">
                  <form onSubmit={step < 4 ? nextStep : handleSignUp} className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground">{t("buyer.Step {n} of 4", { n: num(step) })}</p>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((s) => (
                          <div key={s} className={`h-1 rounded-full ${s <= step ? "bg-primary" : "bg-muted"}`} />
                        ))}
                      </div>
                    </div>
                    {step === 1 && (
                      <Field id="email" label={t("buyer.Email")} type="email" value={form.email}
                        onChange={(v) => setForm({ ...form, email: v })} autoFocus />
                    )}
                    {step === 2 && (
                      <Field id="password" label={t("buyer.Password")} type="password" value={form.password}
                        onChange={(v) => setForm({ ...form, password: v })} autoFocus />
                    )}
                    {step === 3 && (
                      <>
                        <Field id="displayName" label={t("buyer.Full name")} value={form.displayName}
                          onChange={(v) => setForm({ ...form, displayName: v })} autoFocus />
                        <Field id="dob" label={t("buyer.Date of birth")} type="date" value={form.dob}
                          onChange={(v) => setForm({ ...form, dob: v })} />
                      </>
                    )}
                    {step === 4 && (
                      <>
                        <Field id="district" label={t("buyer.District")} value={form.district}
                          onChange={(v) => setForm({ ...form, district: v })} autoFocus />
                        <Field id="area" label={t("buyer.Area / Thana")} value={form.area}
                          onChange={(v) => setForm({ ...form, area: v })} />
                        <Field id="street" label={t("buyer.Street address")} value={form.street}
                          onChange={(v) => setForm({ ...form, street: v })} />
                        <Field id="phone" label={t("buyer.Phone (optional)")} type="tel" value={form.phone}
                          onChange={(v) => setForm({ ...form, phone: v })} />
                      </>
                    )}
                    <div className="flex gap-2">
                      {step > 1 && (
                        <Button type="button" variant="outline" onClick={() => setStep(step - 1)} disabled={loading}>
                          <ArrowLeft className="mr-1 h-4 w-4" /> {t("buyer.Back")}
                        </Button>
                      )}
                      <Button type="submit" className="flex-1 bg-gradient-primary shadow-glow" disabled={loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {step < 4 ? t("buyer.Continue") : t("buyer.Create account")}
                      </Button>
                    </div>
                  </form>
                </TabsContent>
              </Tabs>

              <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                <div className="h-px flex-1 bg-border" /> {t("buyer.OR")} <div className="h-px flex-1 bg-border" />
              </div>

              <Button variant="outline" className="w-full" onClick={handleGoogle} disabled={loading}>
                <GoogleIcon /> {t("buyer.Continue with Google")}
              </Button>
            </CardContent>
          </Card>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            {t("buyer.By continuing you agree to our terms. Buyers, repair shops and verified sellers are welcome.")}{" "}
            <Link to="/policies/terms" className="text-primary underline">Terms</Link>
            {" · "}
            <Link to="/policies/privacy" className="text-primary underline">Privacy</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ id, label, type = "text", value, onChange, autoFocus }: {
  id: string; label: string; type?: string; value: string; onChange: (v: string) => void; autoFocus?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} required={type !== "tel" && id !== "area"} autoFocus={autoFocus} />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.83z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
    </svg>
  );
}
