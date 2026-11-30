import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo, DevCredit } from "@/components/app/Logo";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signup" } =>
    s["mode"] === "signup" ? { mode: "signup" } : {},
  head: () => ({
    meta: [
      { title: "Kirish — LegalBox" },
      { name: "description", content: "LegalBox hisobingizga kiring yoki ro'yxatdan o'ting." },
      { property: "og:title", content: "Kirish — LegalBox" },
      { property: "og:description", content: "LegalBox hisobingizga kiring." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const signupSchema = z.object({
  full_name: z.string().trim().min(2, "Ism kamida 2 ta belgi").max(120),
  company_name: z.string().trim().max(160),
  email: z.string().trim().email("Email noto'g'ri").max(255),
  password: z.string().min(8, "Parol kamida 8 ta belgi").max(72)
    .regex(/[A-Za-z]/, "Parolda harf bo'lishi kerak").regex(/[0-9]/, "Parolda raqam bo'lishi kerak"),
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(search.mode === "signup" ? "signup" : "signin");
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ full_name: "", company_name: "", email: "", password: "" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const p = signupSchema.safeParse(f);
        if (!p.success) { toast.error(p.error.issues[0]?.message ?? "Xato"); return; }
        const { error } = await supabase.auth.signUp({
          email: p.data.email, password: p.data.password,
          options: { emailRedirectTo: `${window.location.origin}/dashboard`, data: { full_name: p.data.full_name, company_name: p.data.company_name } },
        });
        if (error) throw error;
        toast.success("Emailingizga tasdiqlash havolasi yuborildi");
        setMode("signin");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(f.email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        toast.success("Parolni tiklash havolasi yuborildi");
        setMode("signin");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
        if (error) throw new Error("Email yoki parol noto'g'ri");
        navigate({ to: "/dashboard" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Xatolik");
    } finally { setBusy(false); }
  }

  async function google() {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) { toast.error("Google orqali kirib bo'lmadi"); return; }
    if (r.redirected) return;
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="grid min-h-screen bg-hero place-items-center px-4 py-12">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex justify-center"><Logo /></Link>
        <div className="rounded-2xl border border-border bg-card p-8 shadow-gold">
          <h1 className="font-display text-2xl font-semibold">
            {mode === "signup" ? "Hisob yaratish" : mode === "forgot" ? "Parolni tiklash" : "Xush kelibsiz"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "signup" ? "Kompaniyangiz hujjatlarini tartibga soling" : mode === "forgot" ? "Emailingizni kiriting" : "Hisobingizga kiring"}
          </p>
          {mode !== "forgot" && (
            <>
              <Button type="button" onClick={google} className="mt-6 w-full border border-[#8E918F] bg-[#131314] text-[#E3E3E3] hover:bg-[#131314]/90">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                Continue with Google
              </Button>
              <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />yoki<span className="h-px flex-1 bg-border" /></div>
            </>
          )}
          <form onSubmit={submit} className={`space-y-4 ${mode === "forgot" ? "mt-6" : ""}`}>
            {mode === "signup" && (
              <>
                <div><Label htmlFor="full_name">To'liq ism</Label><Input id="full_name" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} required maxLength={120} /></div>
                <div><Label htmlFor="company">Kompaniya</Label><Input id="company" value={f.company_name} onChange={(e) => setF({ ...f, company_name: e.target.value })} maxLength={160} /></div>
              </>
            )}
            <div><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required maxLength={255} /></div>
            {mode !== "forgot" && (
              <div><Label htmlFor="password">Parol</Label><Input id="password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required maxLength={72} /></div>
            )}
            <Button type="submit" disabled={busy} className="w-full bg-gold">
              {busy ? "Kuting..." : mode === "signup" ? "Ro'yxatdan o'tish" : mode === "forgot" ? "Havola yuborish" : "Kirish"}
            </Button>
          </form>
          <div className="mt-6 flex flex-col gap-2 text-center text-sm text-muted-foreground">
            {mode === "signin" && <button type="button" onClick={() => setMode("forgot")} className="hover:text-foreground">Parolni unutdingizmi?</button>}
            {mode === "signin" ? (
              <button type="button" onClick={() => setMode("signup")}>Hisobingiz yo'qmi? <span className="text-primary">Ro'yxatdan o'ting</span></button>
            ) : (
              <button type="button" onClick={() => setMode("signin")}>Hisobingiz bormi? <span className="text-primary">Kirish</span></button>
            )}
          </div>
        </div>
        <div className="mt-6 text-center"><DevCredit /></div>
      </div>
    </div>
  );
}
