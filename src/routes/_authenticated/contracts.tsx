import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarClock, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { contractsQuery, documentsLiteQuery } from "@/lib/queries";
import { contractDatesValid } from "@/lib/validation";
import { daysUntil, errMsg, formatDate, formatMoney } from "@/lib/auth";
import type { Tables } from "@/integrations/supabase/types";
import { PageHeader, Empty } from "@/components/app/PageHeader";
import { DataError, DataNotFound } from "@/components/app/DataState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/contracts")({
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(contractsQuery),
    context.queryClient.ensureQueryData(documentsLiteQuery),
  ]),
  head: () => ({ meta: [
    { title: "Shartnomalar — LegalBox" },
    { name: "description", content: "Shartnoma summalari va tugash muddatlarini nazorat qiling." },
    { property: "og:title", content: "Shartnomalar — LegalBox" },
    { property: "og:description", content: "Shartnomalar muddat nazorati." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  component: ContractsPage,
});

type ContractRow = Tables<"contracts">;
const initialForm = { title: "", counterparty: "", amount: "", start_date: "", end_date: "", document_id: "none" };

function ContractsPage() {
  const { data: contracts } = useSuspenseQuery(contractsQuery);
  const { data: documents } = useSuspenseQuery(documentsLiteQuery);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const documentMap = new Map(documents.map((document) => [document.id, document.title]));

  const create = useMutation({
    mutationFn: async () => {
      if (!form.title.trim() || !form.end_date) throw new Error("Nomi va tugash sanasini kiriting");
      if (!contractDatesValid(form.start_date, form.end_date)) throw new Error("Tugash sanasi boshlanish sanasidan oldin bo‘lishi mumkin emas");
      const amount = form.amount ? Number(form.amount) : null;
      if (amount !== null && (!Number.isFinite(amount) || amount < 0)) throw new Error("Summani to‘g‘ri kiriting");
      const { error } = await supabase.from("contracts").insert({
        title: form.title.trim(), counterparty: form.counterparty.trim(), amount,
        start_date: form.start_date || null, end_date: form.end_date,
        document_id: form.document_id === "none" ? null : form.document_id,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Shartnoma qo‘shildi"); setOpen(false); setForm(initialForm);
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["contracts"] }), queryClient.invalidateQueries({ queryKey: ["dashboard"] }), queryClient.invalidateQueries({ queryKey: ["activity"] })]);
    },
    onError: (error) => toast.error(errMsg(error)),
  });

  const remove = useMutation({
    mutationFn: async (contract: ContractRow) => {
      const { error } = await supabase.from("contracts").delete().eq("id", contract.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Shartnoma o‘chirildi");
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["contracts"] }), queryClient.invalidateQueries({ queryKey: ["dashboard"] }), queryClient.invalidateQueries({ queryKey: ["activity"] })]);
    },
    onError: (error) => toast.error(errMsg(error)),
  });

  return (
    <div>
      <PageHeader title="Shartnomalar" desc="Muddat, summa va bog‘langan hujjatlarni nazorat qiling." action={
        <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button className="bg-gold"><Plus />Shartnoma qo‘shish</Button></DialogTrigger><DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Yangi shartnoma</DialogTitle><DialogDescription>Muddatlar kabinet va eslatmalarda ko‘rinadi.</DialogDescription></DialogHeader>
          <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="space-y-4">
            <div><Label htmlFor="contract-title">Shartnoma nomi</Label><Input id="contract-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={200} required /></div>
            <div><Label htmlFor="counterparty">Kontragent</Label><Input id="counterparty" value={form.counterparty} onChange={(event) => setForm({ ...form, counterparty: event.target.value })} maxLength={200} /></div>
            <div><Label htmlFor="amount">Summa (so‘m)</Label><Input id="amount" type="number" min="0" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="start-date">Boshlanish sanasi</Label><Input id="start-date" type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} /></div><div><Label htmlFor="end-date">Tugash sanasi</Label><Input id="end-date" type="date" value={form.end_date} onChange={(event) => setForm({ ...form, end_date: event.target.value })} required /></div></div>
            <div><Label>Bog‘langan hujjat</Label><Select value={form.document_id} onValueChange={(value) => setForm({ ...form, document_id: value })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Tanlanmagan</SelectItem>{documents.map((document) => <SelectItem key={document.id} value={document.id}>{document.title}</SelectItem>)}</SelectContent></Select></div>
            <Button type="submit" disabled={create.isPending} className="w-full bg-gold">{create.isPending ? "Saqlanmoqda..." : "Saqlash"}</Button>
          </form>
        </DialogContent></Dialog>
      } />

      {contracts.length === 0 ? <Empty text="Hozircha shartnoma yo‘q. Muddatlarni kuzatish uchun birinchisini qo‘shing." /> : <div className="grid gap-4 lg:grid-cols-2">{contracts.map((contract) => {
        const days = daysUntil(contract.end_date);
        const expired = days < 0;
        const urgent = days >= 0 && days <= 30;
        return <article key={contract.id} className="rounded-2xl border border-border bg-card p-5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="truncate font-medium">{contract.title}</h2><Badge variant={expired ? "destructive" : urgent ? "default" : "secondary"}>{expired ? "Muddati o‘tgan" : days === 0 ? "Bugun tugaydi" : `${days} kun qoldi`}</Badge></div><p className="mt-2 text-sm text-muted-foreground">{contract.counterparty || "Kontragent ko‘rsatilmagan"}</p></div>
            <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="text-destructive" aria-label={`${contract.title} o‘chirish`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Shartnoma o‘chirilsinmi?</AlertDialogTitle><AlertDialogDescription>Faqat shartnoma qaydi o‘chadi, bog‘langan hujjat saqlanib qoladi.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Bekor qilish</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => remove.mutate(contract)}>O‘chirish</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
          </div>
          <div className="mt-5 grid gap-3 rounded-xl bg-secondary/40 p-4 text-sm sm:grid-cols-3"><div><p className="text-xs text-muted-foreground">Tugash sanasi</p><p className="mt-1 flex items-center gap-1.5"><CalendarClock className="h-4 w-4 text-primary" />{formatDate(contract.end_date)}</p></div><div><p className="text-xs text-muted-foreground">Summa</p><p className="mt-1">{formatMoney(contract.amount)}</p></div><div><p className="text-xs text-muted-foreground">Hujjat</p><p className="mt-1 truncate">{contract.document_id ? documentMap.get(contract.document_id) ?? "O‘chirilgan hujjat" : "Bog‘lanmagan"}</p></div></div>
        </article>;
      })}</div>}
    </div>
  );
}
