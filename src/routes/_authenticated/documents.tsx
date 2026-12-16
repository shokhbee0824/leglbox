import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { Download, FileText, FolderPlus, Search, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { errMsg, formatBytes, formatDateTime, useMe } from "@/lib/auth";
import { categoriesQuery, documentsQuery } from "@/lib/queries";
import { FILE_ACCEPT, safeFileName, validateUploadFile } from "@/lib/validation";
import type { Tables } from "@/integrations/supabase/types";
import { PageHeader, Empty } from "@/components/app/PageHeader";
import { DataError, DataNotFound } from "@/components/app/DataState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

const searchSchema = z.object({
  q: z.string().default("").catch(""),
  category: z.string().default("").catch(""),
  page: z.number().int().default(1).catch(1),
});

export const Route = createFileRoute("/_authenticated/documents")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ q: search.q, category: search.category, page: search.page }),
  loader: ({ context, deps }) => Promise.all([
    context.queryClient.ensureQueryData(categoriesQuery),
    context.queryClient.ensureQueryData(documentsQuery(deps)),
  ]),
  head: () => ({ meta: [
    { title: "Hujjatlar — LegalBox" },
    { name: "description", content: "Hujjatlarni xavfsiz yuklang, kategoriyalang va qidiring." },
    { property: "og:title", content: "Hujjatlar — LegalBox" },
    { property: "og:description", content: "Xavfsiz hujjatlar ombori." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  component: DocumentsPage,
});

type DocumentRow = Tables<"documents">;

function DocumentsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const { data: documents } = useSuspenseQuery(documentsQuery(search));
  const [uploadOpen, setUploadOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [categoryId, setCategoryId] = useState("none");
  const [categoryName, setCategoryName] = useState("");
  const [queryText, setQueryText] = useState(search.q);
  const page = Math.max(1, search.page);
  const categoryMap = new Map(categories.map((category) => [category.id, category.name]));

  const upload = useMutation({
    mutationFn: async () => {
      if (!me) throw new Error("Avval hisobga kiring");
      if (!file) throw new Error("Fayl tanlang");
      const validationError = validateUploadFile(file);
      if (validationError) throw new Error(validationError);
      if (!title.trim()) throw new Error("Hujjat nomini kiriting");
      const path = `${me.id}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
      const { error: storageError } = await supabase.storage.from("documents").upload(path, file, { contentType: file.type, upsert: false });
      if (storageError) throw storageError;
      const { error } = await supabase.from("documents").insert({
        user_id: me.id,
        title: title.trim(),
        notes: notes.trim(),
        category_id: categoryId === "none" ? null : categoryId,
        file_path: path,
        file_size: file.size,
        mime_type: file.type,
      });
      if (error) {
        await supabase.storage.from("documents").remove([path]);
        throw error;
      }
    },
    onSuccess: async () => {
      toast.success("Hujjat xavfsiz yuklandi");
      setUploadOpen(false);
      setFile(null); setTitle(""); setNotes(""); setCategoryId("none");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["documents"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["activity"] }),
      ]);
    },
    onError: (error) => toast.error(errMsg(error)),
  });

  const createCategory = useMutation({
    mutationFn: async () => {
      const name = categoryName.trim();
      if (!name) throw new Error("Kategoriya nomini kiriting");
      const { error } = await supabase.from("categories").insert({ name });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Kategoriya yaratildi");
      setCategoryOpen(false); setCategoryName("");
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
    onError: (error) => toast.error(errMsg(error)),
  });

  const download = useMutation({
    mutationFn: async (document: DocumentRow) => {
      const storedName = document.file_path.split("/").pop() ?? "";
      const extension = storedName.match(/\.[A-Za-z0-9]{1,8}$/)?.[0] ?? "";
      const filename = `${document.title}${extension}`;
      const { data, error } = await supabase.storage.from("documents").createSignedUrl(document.file_path, 60, { download: filename });
      if (error) throw error;
      window.location.assign(data.signedUrl);
    },
    onError: (error) => toast.error(`Yuklab bo‘lmadi: ${errMsg(error)}`),
  });

  const remove = useMutation({
    mutationFn: async (document: DocumentRow) => {
      const { error } = await supabase.from("documents").delete().eq("id", document.id);
      if (error) throw error;
      const { error: storageError } = await supabase.storage.from("documents").remove([document.file_path]);
      if (storageError) throw new Error("Qayd o‘chdi, faylni tozalashda xato yuz berdi");
    },
    onSuccess: async () => {
      toast.success("Hujjat o‘chirildi");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["documents"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["activity"] }),
      ]);
    },
    onError: (error) => toast.error(errMsg(error)),
  });

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    navigate({ search: (prev) => ({ ...prev, q: queryText.trim(), page: 1 }) });
  }

  return (
    <div>
      <PageHeader title="Hujjatlar" desc={`${documents.count} ta hujjat · faqat siz ko‘ra oladigan xavfsiz ombor`} action={
        <div className="flex flex-wrap justify-end gap-2">
          <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
            <DialogTrigger asChild><Button variant="outline"><FolderPlus />Kategoriya</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Yangi kategoriya</DialogTitle><DialogDescription>Hujjatlarni tartibli saqlash uchun nom kiriting.</DialogDescription></DialogHeader>
              <form onSubmit={(event) => { event.preventDefault(); createCategory.mutate(); }} className="space-y-4">
                <div><Label htmlFor="category-name">Nomi</Label><Input id="category-name" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} maxLength={60} placeholder="Masalan: Shartnomalar" autoFocus /></div>
                <Button type="submit" disabled={createCategory.isPending} className="w-full bg-gold">{createCategory.isPending ? "Saqlanmoqda..." : "Yaratish"}</Button>
              </form>
            </DialogContent>
          </Dialog>
          <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
            <DialogTrigger asChild><Button className="bg-gold"><Upload />Yuklash</Button></DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Hujjat yuklash</DialogTitle><DialogDescription>PDF, Word, Excel, TXT, JPG yoki PNG · ko‘pi bilan 10 MB.</DialogDescription></DialogHeader>
              <form onSubmit={(event) => { event.preventDefault(); upload.mutate(); }} className="space-y-4">
                <div><Label htmlFor="document-file">Fayl</Label><Input id="document-file" type="file" accept={FILE_ACCEPT} onChange={(event) => setFile(event.target.files?.[0] ?? null)} required /></div>
                <div><Label htmlFor="document-title">Hujjat nomi</Label><Input id="document-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required /></div>
                <div><Label>Kategoriya</Label><Select value={categoryId} onValueChange={setCategoryId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Kategoriyasiz</SelectItem>{categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent></Select></div>
                <div><Label htmlFor="document-notes">Izoh</Label><Textarea id="document-notes" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={2000} placeholder="Qisqacha ma’lumot (ixtiyoriy)" /></div>
                <Button type="submit" disabled={upload.isPending} className="w-full bg-gold">{upload.isPending ? "Xavfsiz yuklanmoqda..." : "Hujjatni saqlash"}</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      } />

      <div className="mb-6 grid gap-3 rounded-2xl border border-border bg-card p-4 md:grid-cols-[minmax(0,1fr)_240px]">
        <form onSubmit={submitSearch} className="flex gap-2">
          <Input value={queryText} onChange={(event) => setQueryText(event.target.value)} placeholder="Nomi yoki izohi bo‘yicha qidirish" aria-label="Hujjat qidirish" maxLength={100} />
          <Button type="submit" variant="secondary" aria-label="Qidirish"><Search /></Button>
        </form>
        <Select value={search.category || "all"} onValueChange={(value) => navigate({ search: (prev) => ({ ...prev, category: value === "all" ? "" : value, page: 1 }) })}>
          <SelectTrigger aria-label="Kategoriya bo‘yicha filter"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Barcha kategoriyalar</SelectItem>{categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      {documents.rows.length === 0 ? <Empty text={search.q || search.category ? "Qidiruv bo‘yicha hujjat topilmadi." : "Hozircha hujjat yo‘q. Birinchi faylingizni yuklang."} /> : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground"><tr><th className="p-4 font-medium">Hujjat</th><th className="p-4 font-medium">Kategoriya</th><th className="p-4 font-medium">Hajmi</th><th className="p-4 font-medium">Sana</th><th className="p-4 text-right font-medium">Amallar</th></tr></thead>
              <tbody>{documents.rows.map((document) => (
                <tr key={document.id} className="border-b border-border last:border-0 hover:bg-secondary/30">
                  <td className="max-w-72 p-4"><div className="flex items-start gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><FileText className="h-4 w-4" /></span><div className="min-w-0"><p className="truncate font-medium">{document.title}</p>{document.notes && <p className="mt-1 truncate text-xs text-muted-foreground">{document.notes}</p>}</div></div></td>
                  <td className="p-4 text-muted-foreground">{document.category_id ? categoryMap.get(document.category_id) ?? "—" : "Kategoriyasiz"}</td>
                  <td className="p-4 text-muted-foreground">{formatBytes(document.file_size)}</td>
                  <td className="p-4 text-muted-foreground">{formatDateTime(document.created_at)}</td>
                  <td className="p-4"><div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" aria-label={`${document.title} yuklab olish`} disabled={download.isPending} onClick={() => download.mutate(document)}><Download /></Button>
                    <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" aria-label={`${document.title} o‘chirish`} className="text-destructive"><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Hujjat o‘chirilsinmi?</AlertDialogTitle><AlertDialogDescription>“{document.title}” va uning fayli butunlay o‘chiriladi. Bu amalni ortga qaytarib bo‘lmaydi.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Bekor qilish</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => remove.mutate(document)}>O‘chirish</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}

      {documents.count > 20 && <div className="mt-6 flex items-center justify-between"><Button variant="outline" disabled={page <= 1} onClick={() => navigate({ search: (prev) => ({ ...prev, page: page - 1 }) })}>Oldingi</Button><span className="text-sm text-muted-foreground">{page} / {Math.ceil(documents.count / 20)}</span><Button variant="outline" disabled={page * 20 >= documents.count} onClick={() => navigate({ search: (prev) => ({ ...prev, page: page + 1 }) })}>Keyingi</Button></div>}
    </div>
  );
}
