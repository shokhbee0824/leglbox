import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { LockKeyhole, Save, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { errMsg, meQuery } from "@/lib/auth";
import { PageHeader } from "@/components/app/PageHeader";
import { DataError, DataNotFound } from "@/components/app/DataState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(meQuery),
  head: () => ({ meta: [
    { title: "Profil — LegalBox" },
    { name: "description", content: "Shaxsiy va kompaniya ma’lumotlarini boshqaring." },
    { property: "og:title", content: "Profil — LegalBox" },
    { property: "og:description", content: "LegalBox profil sozlamalari." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  component: ProfilePage,
});

function ProfilePage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ full_name: me?.profile?.full_name ?? "", company_name: me?.profile?.company_name ?? "", phone: me?.profile?.phone ?? "" });
  const save = useMutation({
    mutationFn: async () => {
      if (!me) throw new Error("Hisob topilmadi");
      if (form.full_name.trim().length < 2) throw new Error("To‘liq ismingizni kiriting");
      const { error } = await supabase.from("profiles").update({ full_name: form.full_name.trim(), company_name: form.company_name.trim(), phone: form.phone.trim() }).eq("id", me.id);
      if (error) throw error;
    },
    onSuccess: async () => { toast.success("Profil saqlandi"); await queryClient.invalidateQueries({ queryKey: ["me"] }); },
    onError: (error) => toast.error(errMsg(error)),
  });

  return <div>
    <PageHeader title="Profil" desc="Shaxsiy va kompaniya ma’lumotlaringizni yangilang." />
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <form onSubmit={(event) => { event.preventDefault(); save.mutate(); }} className="space-y-5 rounded-2xl border border-border bg-card p-6">
        <div><Label htmlFor="profile-name">To‘liq ism</Label><Input id="profile-name" value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} maxLength={120} required /></div>
        <div><Label htmlFor="profile-company">Kompaniya</Label><Input id="profile-company" value={form.company_name} onChange={(event) => setForm({ ...form, company_name: event.target.value })} maxLength={160} /></div>
        <div><Label htmlFor="profile-phone">Telefon</Label><Input id="profile-phone" type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} maxLength={40} placeholder="+998 ..." /></div>
        <div><Label htmlFor="profile-email">Email</Label><Input id="profile-email" value={me?.email ?? ""} disabled /><p className="mt-1.5 text-xs text-muted-foreground">Email xavfsizlik sababli bu yerda o‘zgartirilmaydi.</p></div>
        <Button type="submit" disabled={save.isPending} className="bg-gold"><Save />{save.isPending ? "Saqlanmoqda..." : "O‘zgarishlarni saqlash"}</Button>
      </form>
      <aside className="space-y-4">
        <div className="rounded-2xl border border-primary/20 bg-card p-6"><ShieldCheck className="h-7 w-7 text-primary" /><h2 className="mt-4 font-display text-xl">Hisob himoyasi</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Hujjatlar, shartnomalar va eslatmalar faqat sizning hisobingizga tegishli. Ruxsatlar har bir so‘rovda tekshiriladi.</p></div>
        <div className="rounded-2xl border border-border bg-card p-6"><LockKeyhole className="h-6 w-6 text-primary" /><h2 className="mt-4 font-medium">Xavfsiz parol</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Parolni hech kimga bermang. Uni almashtirish uchun chiqib, “Parolni unutdingizmi?” bo‘limidan foydalaning.</p></div>
      </aside>
    </div>
  </div>;
}
