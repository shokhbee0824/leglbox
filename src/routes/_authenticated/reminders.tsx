import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bell, Check, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { remindersQuery } from "@/lib/queries";
import { daysUntil, errMsg, formatDate } from "@/lib/auth";
import type { Tables } from "@/integrations/supabase/types";
import { PageHeader, Empty } from "@/components/app/PageHeader";
import { DataError, DataNotFound } from "@/components/app/DataState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/reminders")({
  loader: ({ context }) => context.queryClient.ensureQueryData(remindersQuery),
  head: () => ({ meta: [
    { title: "Eslatmalar — LegalBox" },
    { name: "description", content: "Muhim sanalar va vazifalarni unutmaslik uchun eslatmalar." },
    { property: "og:title", content: "Eslatmalar — LegalBox" },
    { property: "og:description", content: "Shaxsiy eslatmalar." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  component: RemindersPage,
});

type ReminderRow = Tables<"reminders">;

function RemindersPage() {
  const { data: reminders } = useSuspenseQuery(remindersQuery);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");

  async function refresh() {
    await Promise.all([queryClient.invalidateQueries({ queryKey: ["reminders"] }), queryClient.invalidateQueries({ queryKey: ["dashboard"] }), queryClient.invalidateQueries({ queryKey: ["activity"] })]);
  }
  const create = useMutation({
    mutationFn: async () => {
      if (!title.trim() || !dueDate) throw new Error("Eslatma va sanani kiriting");
      const { error } = await supabase.from("reminders").insert({ title: title.trim(), due_date: dueDate });
      if (error) throw error;
    },
    onSuccess: async () => { toast.success("Eslatma qo‘shildi"); setOpen(false); setTitle(""); setDueDate(""); await refresh(); },
    onError: (error) => toast.error(errMsg(error)),
  });
  const toggle = useMutation({
    mutationFn: async (reminder: ReminderRow) => {
      const { error } = await supabase.from("reminders").update({ done: !reminder.done }).eq("id", reminder.id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (error) => toast.error(errMsg(error)),
  });
  const remove = useMutation({
    mutationFn: async (reminder: ReminderRow) => {
      const { error } = await supabase.from("reminders").delete().eq("id", reminder.id);
      if (error) throw error;
    },
    onSuccess: async () => { toast.success("Eslatma o‘chirildi"); await refresh(); },
    onError: (error) => toast.error(errMsg(error)),
  });

  return <div>
    <PageHeader title="Eslatmalar" desc="Muhim vazifalar va sanalarni bir joyda boshqaring." action={<Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button className="bg-gold"><Plus />Eslatma qo‘shish</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Yangi eslatma</DialogTitle><DialogDescription>Vazifa va bajarilish sanasini kiriting.</DialogDescription></DialogHeader><form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="space-y-4"><div><Label htmlFor="reminder-title">Eslatma</Label><Input id="reminder-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required /></div><div><Label htmlFor="due-date">Sana</Label><Input id="due-date" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} required /></div><Button type="submit" disabled={create.isPending} className="w-full bg-gold">{create.isPending ? "Saqlanmoqda..." : "Saqlash"}</Button></form></DialogContent></Dialog>} />
    {reminders.length === 0 ? <Empty text="Hozircha eslatma yo‘q." /> : <div className="space-y-3">{reminders.map((reminder) => {
      const days = daysUntil(reminder.due_date);
      return <article key={reminder.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <Button variant={reminder.done ? "default" : "outline"} size="icon" aria-label={reminder.done ? `${reminder.title} ni faol qilish` : `${reminder.title} ni bajarildi deb belgilash`} onClick={() => toggle.mutate(reminder)}><Check /></Button>
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className={`truncate text-sm font-medium ${reminder.done ? "text-muted-foreground line-through" : ""}`}>{reminder.title}</h2>{!reminder.done && days < 0 && <Badge variant="destructive">Muddati o‘tgan</Badge>}</div><p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground"><Bell className="h-3.5 w-3.5" />{formatDate(reminder.due_date)}{!reminder.done && days >= 0 ? ` · ${days === 0 ? "bugun" : `${days} kun qoldi`}` : ""}</p></div>
        <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="text-destructive" aria-label={`${reminder.title} o‘chirish`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Eslatma o‘chirilsinmi?</AlertDialogTitle><AlertDialogDescription>Bu amalni ortga qaytarib bo‘lmaydi.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Bekor qilish</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => remove.mutate(reminder)}>O‘chirish</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
      </article>;
    })}</div>}
  </div>;
}
