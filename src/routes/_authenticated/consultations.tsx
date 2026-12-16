import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { MessagesSquare, Plus, Reply } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { consultationsQuery } from "@/lib/queries";
import { errMsg, formatDateTime } from "@/lib/auth";
import { PageHeader, Empty } from "@/components/app/PageHeader";
import { DataError, DataNotFound } from "@/components/app/DataState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/consultations")({
  loader: ({ context }) => context.queryClient.ensureQueryData(consultationsQuery),
  head: () => ({ meta: [
    { title: "Konsultatsiya — LegalBox" },
    { name: "description", content: "Yuristga savol yuboring va javoblarni kuzating." },
    { property: "og:title", content: "Konsultatsiya — LegalBox" },
    { property: "og:description", content: "Yurist bilan bog‘laning." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  component: ConsultationsPage,
});

const statusLabels: Record<string, string> = { new: "Yangi", in_progress: "Ko‘rib chiqilmoqda", closed: "Yopilgan" };

function ConsultationsPage() {
  const { data: consultations } = useSuspenseQuery(consultationsQuery);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const create = useMutation({
    mutationFn: async () => {
      if (subject.trim().length < 3 || message.trim().length < 10) throw new Error("Mavzu kamida 3, xabar kamida 10 belgidan iborat bo‘lsin");
      const { error } = await supabase.from("consultations").insert({ subject: subject.trim(), message: message.trim() });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("So‘rovingiz yuborildi"); setOpen(false); setSubject(""); setMessage("");
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["consultations"] }), queryClient.invalidateQueries({ queryKey: ["dashboard"] }), queryClient.invalidateQueries({ queryKey: ["activity"] })]);
    },
    onError: (error) => toast.error(errMsg(error)),
  });

  return <div>
    <PageHeader title="Yurist konsultatsiyasi" desc="Savol yuboring va mutaxassis javobini shu yerda o‘qing." action={<Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button className="bg-gold"><Plus />Savol yuborish</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Yangi konsultatsiya</DialogHeader><DialogDescription>Vaziyatni aniq yozing. Shaxsiy parol yoki maxfiy kalitlarni yubormang.</DialogDescription></DialogHeader><form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="space-y-4"><div><Label htmlFor="consult-subject">Mavzu</Label><Input id="consult-subject" value={subject} onChange={(event) => setSubject(event.target.value)} minLength={3} maxLength={200} required /></div><div><Label htmlFor="consult-message">Savolingiz</Label><Textarea id="consult-message" value={message} onChange={(event) => setMessage(event.target.value)} minLength={10} maxLength={4000} rows={6} required /></div><Button type="submit" disabled={create.isPending} className="w-full bg-gold">{create.isPending ? "Yuborilmoqda..." : "Yuborish"}</Button></form></DialogContent></Dialog>} />
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground"><MessagesSquare className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p>Bu xizmat dastlabki huquqiy ma’lumot uchun. Muhim qarorlardan oldin malakali yurist bilan shaxsan maslahatlashang.</p></div>
    {consultations.length === 0 ? <Empty text="Hali konsultatsiya so‘rovi yo‘q." /> : <div className="space-y-4">{consultations.map((consultation) => <article key={consultation.id} className="rounded-2xl border border-border bg-card p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-medium">{consultation.subject}</h2><p className="mt-1 text-xs text-muted-foreground">{formatDateTime(consultation.created_at)}</p></div><Badge variant={consultation.status === "closed" ? "secondary" : "default"}>{statusLabels[consultation.status] ?? consultation.status}</Badge></div><p className="mt-5 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{consultation.message}</p>{consultation.admin_reply ? <div className="mt-5 rounded-xl border border-primary/20 bg-primary/5 p-4"><p className="flex items-center gap-2 text-sm font-medium text-primary"><Reply className="h-4 w-4" />Yurist javobi</p><p className="mt-3 whitespace-pre-wrap text-sm leading-6">{consultation.admin_reply}</p><p className="mt-3 text-xs text-muted-foreground">Yangilandi: {formatDateTime(consultation.updated_at)}</p></div> : <p className="mt-5 rounded-xl bg-secondary/40 p-4 text-sm text-muted-foreground">Javob kutilmoqda. Holat o‘zgarganda shu sahifada ko‘rinadi.</p>}</article>)}</div>}
  </div>;
}
