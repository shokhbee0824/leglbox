import { useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { ShieldCheck, Users, MessagesSquare, Clock, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { meQuery, errMsg, formatDateTime } from "@/lib/auth";
import { adminStatsQuery, adminProfilesQuery, adminConsultationsQuery, canChangeAdminRole } from "@/lib/admin";
import type { Tables } from "@/integrations/supabase/types";
import { PageHeader, Empty } from "@/components/app/PageHeader";
import { DataError, DataNotFound } from "@/components/app/DataState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: z.object({ tab: z.string().default("users").catch("users"), q: z.string().default("").catch(""), page: z.number().int().default(1).catch(1) }),
  loaderDeps: ({ search }) => ({ tab: search.tab, q: search.q, page: Math.max(1, search.page) }),
  beforeLoad: async () => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw redirect({ to: "/auth" });
    const { data, error } = await supabase.rpc("has_role", { _user_id: user.user.id, _role: "admin" });
    if (error || !data) throw redirect({ to: "/dashboard" });
  },
  loader: ({ context, deps }) => Promise.all([
    context.queryClient.ensureQueryData(adminStatsQuery),
    deps.tab === "consultations" ? context.queryClient.ensureQueryData(adminConsultationsQuery(deps.page)) : context.queryClient.ensureQueryData(adminProfilesQuery(deps.q, deps.page)),
  ]),
  head: () => ({ meta: [
    { title: "Admin panel — LegalBox" }, { name: "description", content: "Foydalanuvchilar, rollar va konsultatsiyalar boshqaruvi." },
    { property: "og:title", content: "Admin panel — LegalBox" }, { property: "og:description", content: "LegalBox administrator kabineti." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  errorComponent: DataError, notFoundComponent: DataNotFound, component: AdminPage,
});

function AdminPage() {
  const { data: stats } = useSuspenseQuery(adminStatsQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const client = useQueryClient();
  const labels = [{ label: "Foydalanuvchilar", icon: Users }, { label: "Administratorlar", icon: ShieldCheck }, { label: "Konsultatsiyalar", icon: MessagesSquare }, { label: "Ochiq so‘rovlar", icon: Clock }];
  return <div>
    <PageHeader title="Admin panel" desc="Foydalanuvchilar va huquqiy so‘rovlarni boshqaring." action={<Button variant="outline" onClick={() => client.invalidateQueries()}><RefreshCw />Yangilash</Button>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{labels.map((item, index) => <div key={item.label} className="rounded-2xl border border-border bg-card p-5"><item.icon className="h-5 w-5 text-primary" /><p className="mt-4 font-display text-3xl">{stats[index] ?? 0}</p><p className="mt-1 text-sm text-muted-foreground">{item.label}</p></div>)}</div>
    <p className="my-6 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground">Shaxsiy hujjatlar, shartnomalar va eslatmalar administratorga ochilmaydi. Faqat foydalanuvchi profillari va konsultatsiya so‘rovlari boshqariladi.</p>
    <div className="mb-6 flex gap-2" role="group" aria-label="Admin bo‘limlari">
      <Button variant={search.tab !== "consultations" ? "default" : "outline"} onClick={() => navigate({ search: { tab: "users", q: "", page: 1 } })}>Foydalanuvchilar</Button>
      <Button variant={search.tab === "consultations" ? "default" : "outline"} onClick={() => navigate({ search: { tab: "consultations", q: "", page: 1 } })}>Konsultatsiyalar</Button>
    </div>
    {search.tab === "consultations" ? <ConsultationManagement /> : <UserManagement />}
  </div>;
}

function Pagination({ count }: { count: number }) {
  const { page: raw } = Route.useSearch(); const page = Math.max(1, raw); const navigate = Route.useNavigate();
  if (count <= 20) return null;
  return <div className="mt-6 flex items-center justify-between"><Button variant="outline" disabled={page === 1} onClick={() => navigate({ search: (prev) => ({ ...prev, page: page - 1 }) })}>Oldingi</Button><span className="text-sm text-muted-foreground">{page} / {Math.ceil(count / 20)}</span><Button variant="outline" disabled={page * 20 >= count} onClick={() => navigate({ search: (prev) => ({ ...prev, page: page + 1 }) })}>Keyingi</Button></div>;
}

function UserManagement() {
  const search = Route.useSearch(); const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(adminProfilesQuery(search.q, Math.max(1, search.page)));
  const { data: me } = useSuspenseQuery(meQuery);
  const [q, setQ] = useState(search.q);
  const client = useQueryClient();
  const changeRole = useMutation({
    mutationFn: async ({ id, isAdmin }: { id: string; isAdmin: boolean }) => {
      if (!me || !canChangeAdminRole(me.id, id, me.isAdmin)) throw new Error("O‘z administrator huquqingizni o‘zgartira olmaysiz");
      const request = isAdmin ? supabase.from("user_roles").delete().eq("user_id", id).eq("role", "admin") : supabase.from("user_roles").insert({ user_id: id, role: "admin" });
      const { error } = await request; if (error) throw error;
    },
    onSuccess: async () => { toast.success("Huquqlar yangilandi"); await client.invalidateQueries({ queryKey: ["admin"] }); },
    onError: (e) => toast.error(errMsg(e)),
  });
  return <section>
    <form className="mb-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); navigate({ search: (prev) => ({ ...prev, q: q.trim(), page: 1 }) }); }}><Input aria-label="Foydalanuvchi qidirish" placeholder="Ism, email yoki kompaniya" value={q} onChange={(e) => setQ(e.target.value)} maxLength={100} /><Button type="submit" variant="outline">Qidirish</Button></form>
    {data.rows.length === 0 ? <Empty text="Foydalanuvchi topilmadi." /> : <div className="space-y-3">{data.rows.map((profile) => <article key={profile.id} className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div className="min-w-0"><h2 className="truncate font-medium">{profile.full_name || "Foydalanuvchi"} {profile.id === me?.id && <span className="text-xs text-primary">(Siz)</span>}</h2><p className="mt-1 break-all text-sm text-muted-foreground">{profile.email}</p><p className="mt-1 text-xs text-muted-foreground">{profile.company_name || "Kompaniya ko‘rsatilmagan"} · {formatDateTime(profile.created_at)}</p></div><div className="flex items-center gap-3"><Badge variant={profile.isAdmin ? "default" : "secondary"}>{profile.isAdmin ? "Admin" : "Foydalanuvchi"}</Badge><AlertDialog><AlertDialogTrigger asChild><Button variant="outline" disabled={!me || !canChangeAdminRole(me.id, profile.id, me.isAdmin) || changeRole.isPending}>{profile.isAdmin ? "Huquqni olish" : "Admin qilish"}</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Administrator huquqi o‘zgartirilsinmi?</AlertDialogTitle><AlertDialogDescription>{profile.email} {profile.isAdmin ? "endi admin panelni boshqara olmaydi." : "barcha foydalanuvchi profillari va konsultatsiyalarni ko‘ra oladi, rollarni boshqara oladi."}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Bekor qilish</AlertDialogCancel><AlertDialogAction onClick={() => changeRole.mutate({ id: profile.id, isAdmin: profile.isAdmin })}>Tasdiqlash</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></div></article>)}</div>}
    <Pagination count={data.count} />
  </section>;
}

function ConsultationManagement() {
  const { page } = Route.useSearch(); const client = useQueryClient();
  const { data } = useSuspenseQuery(adminConsultationsQuery(Math.max(1, page)));
  const [selected, setSelected] = useState<Tables<"consultations"> | null>(null);
  const [reply, setReply] = useState(""); const [status, setStatus] = useState("in_progress");
  const save = useMutation({
    mutationFn: async () => {
      if (!selected) throw new Error("So‘rov tanlanmagan");
      if (reply.trim().length > 4000 || !["new", "in_progress", "closed"].includes(status)) throw new Error("Javob yoki holat noto‘g‘ri");
      const { error } = await supabase.from("consultations").update({ admin_reply: reply.trim(), status }).eq("id", selected.id); if (error) throw error;
    },
    onSuccess: async () => { toast.success("Javob saqlandi"); setSelected(null); await Promise.all([client.invalidateQueries({ queryKey: ["admin"] }), client.invalidateQueries({ queryKey: ["consultations"] }), client.invalidateQueries({ queryKey: ["activity"] }), client.invalidateQueries({ queryKey: ["dashboard"] })]); },
    onError: (e) => toast.error(errMsg(e)),
  });
  const labels: Record<string, string> = { new: "Yangi", in_progress: "Ko‘rib chiqilmoqda", closed: "Yopilgan" };
  return <section>{data.rows.length === 0 ? <Empty text="Hozircha konsultatsiya so‘rovi yo‘q." /> : <div className="space-y-4">{data.rows.map((item) => <article key={item.id} className="rounded-2xl border border-border bg-card p-5"><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"><div className="min-w-0"><h2 className="break-words font-medium">{item.subject}</h2><p className="mt-1 break-all text-xs text-muted-foreground">Hisob: {item.user_id} · {formatDateTime(item.created_at)}</p></div><Badge className="self-start">{labels[item.status]}</Badge></div><p className="my-4 whitespace-pre-wrap break-words text-sm text-muted-foreground">{item.message}</p>{item.admin_reply && <p className="mb-4 whitespace-pre-wrap break-words rounded-xl bg-secondary p-4 text-sm">{item.admin_reply}</p>}<Button variant="outline" onClick={() => { setSelected(item); setReply(item.admin_reply); setStatus(item.status === "new" ? "in_progress" : item.status); }}>Javob berish</Button></article>)}</div>}<Pagination count={data.count} />
    <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}><DialogContent><DialogHeader><DialogTitle>So‘rovga javob</DialogTitle><DialogDescription>{selected?.subject}</DialogDescription></DialogHeader><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}><div><Label htmlFor="admin-reply">Yurist javobi</Label><Textarea id="admin-reply" rows={6} maxLength={4000} value={reply} onChange={(e) => setReply(e.target.value)} /></div><div><Label htmlFor="consultation-status">Holat</Label><select id="consultation-status" className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}><option value="new">Yangi</option><option value="in_progress">Ko‘rib chiqilmoqda</option><option value="closed">Yopilgan</option></select></div><Button type="submit" className="w-full" disabled={save.isPending}>{save.isPending ? "Saqlanmoqda..." : "Javobni saqlash"}</Button></form></DialogContent></Dialog>
  </section>;
}
