import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { FilePlus2, FilePenLine, Trash2, History } from "lucide-react";
import { activityQuery } from "@/lib/queries";
import { formatDateTime } from "@/lib/auth";
import { PageHeader, Empty } from "@/components/app/PageHeader";
import { DataError, DataNotFound } from "@/components/app/DataState";

export const Route = createFileRoute("/_authenticated/activity")({
  loader: ({ context }) => context.queryClient.ensureQueryData(activityQuery),
  head: () => ({ meta: [
    { title: "Faoliyat tarixi — LegalBox" },
    { name: "description", content: "Hisobingizdagi hujjat va shartnoma o‘zgarishlari tarixi." },
    { property: "og:title", content: "Faoliyat tarixi — LegalBox" },
    { property: "og:description", content: "LegalBox audit jurnali." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  component: ActivityPage,
});

const entityLabels: Record<string, string> = { documents: "Hujjat", contracts: "Shartnoma", consultations: "Konsultatsiya", reminders: "Eslatma", categories: "Kategoriya" };
const actionLabels: Record<string, string> = { insert: "qo‘shildi", update: "yangilandi", delete: "o‘chirildi" };

export function ActivityList({ admin = false }: { admin?: boolean }) {
  const { data: activities } = useSuspenseQuery(activityQuery);
  if (activities.length === 0) return <Empty text="Hozircha faoliyat qaydi yo‘q." />;
  return <div className="overflow-hidden rounded-2xl border border-border bg-card">{activities.map((activity) => {
    const Icon = activity.action === "insert" ? FilePlus2 : activity.action === "update" ? FilePenLine : Trash2;
    return <div key={activity.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-b border-border p-4 last:border-0 sm:px-5"><span className="grid h-9 w-9 place-items-center rounded-lg bg-secondary text-primary"><Icon className="h-4 w-4" /></span><div className="min-w-0"><p className="truncate text-sm"><span className="font-medium">{activity.label || "Nomsiz"}</span> <span className="text-muted-foreground">{actionLabels[activity.action] ?? activity.action}</span></p><p className="mt-1 text-xs text-muted-foreground">{entityLabels[activity.entity] ?? activity.entity}{admin ? ` · ${activity.user_id}` : ""}</p></div><time className="text-right text-xs text-muted-foreground">{formatDateTime(activity.created_at)}</time></div>;
  })}</div>;
}

function ActivityPage() {
  return <div><PageHeader title="Faoliyat tarixi" desc="Hisobingizdagi so‘nggi o‘zgarishlar — o‘zgartirib bo‘lmaydigan audit jurnali." /><div className="mb-6 flex items-center gap-3 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground"><History className="h-4 w-4 text-primary" />So‘nggi 200 ta amal ko‘rsatiladi.</div><ActivityList /></div>;
}
