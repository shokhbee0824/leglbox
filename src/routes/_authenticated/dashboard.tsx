import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Bell, CalendarClock, FileText, MessagesSquare, Plus, Upload } from "lucide-react";
import { dashboardQuery } from "@/lib/queries";
import { daysUntil, formatDate, useMe } from "@/lib/auth";
import { PageHeader, Empty } from "@/components/app/PageHeader";
import { DataError, DataNotFound } from "@/components/app/DataState";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Boshqaruv paneli — LegalBox" },
    { name: "description", content: "Hujjatlar, shartnomalar va yaqin muddatlarni bir joyda kuzating." },
    { property: "og:title", content: "Boshqaruv paneli — LegalBox" },
    { property: "og:description", content: "LegalBox shaxsiy kabineti." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery),
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  component: Dashboard,
});

function Dashboard() {
  const { data: me } = useMe();
  const { data } = useSuspenseQuery(dashboardQuery);
  const stats = [
    { label: "Hujjatlar", value: data.documents, icon: FileText, to: "/documents" },
    { label: "Shartnomalar", value: data.contracts, icon: CalendarClock, to: "/contracts" },
    { label: "Faol eslatmalar", value: data.reminders, icon: Bell, to: "/reminders" },
    { label: "Konsultatsiyalar", value: data.consultations, icon: MessagesSquare, to: "/consultations" },
  ] as const;

  return (
    <div>
      <PageHeader
        title={`Xush kelibsiz${me?.profile?.full_name ? `, ${me.profile.full_name}` : ""}`}
        desc="Bugungi muhim muddatlar va hujjatlaringiz bir qarashda."
        action={<Button asChild className="bg-gold"><Link to="/documents"><Upload />Hujjat yuklash</Link></Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.to} to={stat.to} className="group rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40">
            <div className="flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-primary"><stat.icon className="h-5 w-5" /></span>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </div>
            <p className="mt-5 font-display text-4xl font-semibold">{stat.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between gap-4">
            <div><h2 className="font-display text-xl">Yaqin shartnomalar</h2><p className="mt-1 text-xs text-muted-foreground">Tugash muddati bo‘yicha</p></div>
            <Button asChild variant="outline" size="sm"><Link to="/contracts">Barchasi</Link></Button>
          </div>
          <div className="mt-5 space-y-3">
            {data.nextContracts.length === 0 ? <Empty text="Yaqin muddatli shartnoma yo‘q." /> : data.nextContracts.map((contract) => {
              const days = daysUntil(contract.end_date);
              return (
                <Link to="/contracts" key={contract.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-secondary/50 p-4 hover:bg-secondary">
                  <div className="min-w-0"><p className="truncate text-sm font-medium">{contract.title}</p><p className="mt-1 text-xs text-muted-foreground">{formatDate(contract.end_date)}</p></div>
                  <span className="rounded-full bg-background px-3 py-1 text-xs text-primary">{days === 0 ? "Bugun" : `${days} kun`}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between gap-4">
            <div><h2 className="font-display text-xl">Keyingi eslatmalar</h2><p className="mt-1 text-xs text-muted-foreground">Bajarilmagan vazifalar</p></div>
            <Button asChild variant="outline" size="sm"><Link to="/reminders"><Plus />Qo‘shish</Link></Button>
          </div>
          <div className="mt-5 space-y-3">
            {data.nextReminders.length === 0 ? <Empty text="Faol eslatma yo‘q." /> : data.nextReminders.map((reminder) => (
              <Link to="/reminders" key={reminder.id} className="flex items-center gap-3 rounded-xl bg-secondary/50 p-4 hover:bg-secondary">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-background text-primary"><Bell className="h-4 w-4" /></span>
                <div className="min-w-0"><p className="truncate text-sm font-medium">{reminder.title}</p><p className="mt-1 text-xs text-muted-foreground">{formatDate(reminder.due_date)}</p></div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="relative mt-8 overflow-hidden rounded-2xl border border-primary/25 bg-card p-6 sm:p-8">
        <div className="absolute inset-y-0 right-0 w-1/3 bg-hero" />
        <div className="relative max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-widest text-primary">Yurist yordami kerakmi?</p>
          <h2 className="mt-3 font-display text-2xl">Savolingizni mutaxassisga yuboring</h2>
          <p className="mt-2 text-sm text-muted-foreground">Mavzu va vaziyatni yozing. Javob konsultatsiya sahifasida ko‘rinadi.</p>
          <Button asChild variant="outline" className="mt-5"><Link to="/consultations">So‘rov yuborish<ArrowRight /></Link></Button>
        </div>
      </section>
    </div>
  );
}
