import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/app/Logo";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Yangi parol — LegalBox" },
      { name: "description", content: "LegalBox hisobingiz uchun yangi parol o'rnating." },
      { property: "og:title", content: "Yangi parol — LegalBox" },
      { property: "og:description", content: "Yangi parol o'rnatish." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Reset,
});

function Reset() {
  const [pw, setPw] = useState("");
  const navigate = useNavigate();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8 || !/[0-9]/.test(pw) || !/[A-Za-z]/.test(pw)) { toast.error("Parol kamida 8 belgi, harf va raqamdan iborat bo'lsin"); return; }
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) { toast.error("Parolni yangilab bo'lmadi. Havola eskirgan bo'lishi mumkin."); return; }
    toast.success("Parol yangilandi");
    navigate({ to: "/dashboard" });
  }
  return (
    <div className="grid min-h-screen place-items-center bg-hero px-4">
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-8">
        <Logo />
        <h1 className="font-display text-2xl">Yangi parol</h1>
        <div><Label htmlFor="pw">Parol</Label><Input id="pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} maxLength={72} /></div>
        <Button type="submit" className="w-full bg-gold">Saqlash</Button>
      </form>
    </div>
  );
}
