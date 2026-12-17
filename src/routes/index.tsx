import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, CalendarClock, FileLock2, FolderTree, History, MessagesSquare, Search, ShieldCheck, Check, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo, DevCredit } from "@/components/app/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LegalBox — Yuristlar va bizneslar uchun hujjatlar boshqaruvi" },
      { name: "description", content: "Hujjatlarni xavfsiz saqlang, shartnoma muddatlarini kuzating, eslatmalar oling va yurist bilan bog'laning." },
      { property: "og:title", content: "LegalBox — Huquqiy xizmatlarni raqamlashtirish" },
      { property: "og:description", content: "Hujjatlar, shartnomalar va muddatlar — bitta xavfsiz platformada." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const features = [
  { icon: FileLock2, t: "Xavfsiz hujjat ombori", d: "Fayllar faqat hisob egasi kira oladigan yopiq omborda saqlanadi." },
  { icon: FolderTree, t: "Kategoriyalar", d: "Shartnomalar, ishonchnomalar, aktlar — hammasi tartibli papkalarda." },
  { icon: CalendarClock, t: "Muddat nazorati", d: "Shartnoma tugashiga qancha qolganini bir qarashda ko'ring." },
  { icon: Bell, t: "Eslatmalar", d: "Muhim sanalarni hech qachon o'tkazib yubormang." },
  { icon: MessagesSquare, t: "Yurist konsultatsiyasi", d: "Savolingizni yuboring — mutaxassis javob beradi." },
  { icon: Search, t: "Tezkor qidiruv", d: "Nomi yoki izohi bo'yicha istalgan hujjatni soniyalarda toping." },
  { icon: History, t: "Faoliyat tarixi", d: "Kim, qachon, nima qilgani — to'liq audit jurnali." },
  { icon: ShieldCheck, t: "Korporativ xavfsizlik", d: "Qatorma-qator kirish nazorati va rollar asosida ruxsatlar." },
];

const plans = [
  { n: "Start", p: "0", d: "Kichik jamoalar uchun sinov", f: ["50 ta hujjat", "Muddat nazorati", "Eslatmalar"] },
  { n: "Biznes", p: "130 000", d: "O'sayotgan kompaniyalar uchun", f: ["Cheksiz hujjatlar", "Konsultatsiya so'rovlari", "Faoliyat tarixi", "Ustuvor yordam"], hot: true },
  { n: "Yurist Pro", p: "130 000", d: "Professional kabinet", f: ["Mijozlar bilan ishlash", "Kengaytirilgan audit", "Shaxsiy menejer"] },
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border glass">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo />
          <nav className="flex items-center gap-2">
            <Button asChild variant="ghost"><Link to="/auth">Kirish</Link></Button>
            <Button asChild className="bg-gold shadow-gold"><Link to="/auth" search={{ mode: "signup" }}>Boshlash</Link></Button>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden bg-hero">
        <div className="mx-auto max-w-5xl px-6 pb-24 pt-24 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-1.5 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" /> LegalTech — huquqiy xizmatlarni raqamlashtirish
          </span>
          <h1 className="mt-8 font-display text-5xl font-semibold leading-[1.05] tracking-tight md:text-7xl">
            Huquqiy hujjatlaringiz —<br /><span className="text-gold">bitta xavfsiz joyda</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Kichik kompaniyalar shartnomalar va muddatlar bilan vaqt yo'qotmasin. LegalBox hujjatlarni saqlaydi,
            muddatlarni kuzatadi va yuristlar bilan bog'laydi.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="bg-gold shadow-gold"><Link to="/auth" search={{ mode: "signup" }}>Bepul boshlash <ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="outline"><a href="#features">Imkoniyatlar</a></Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-8">
            <p className="text-xs uppercase tracking-widest text-destructive">Muammo</p>
            <p className="mt-3 font-display text-2xl">Shartnomalar, hujjatlar va muddatlarni boshqarishda kompaniyalar ko'p vaqt yo'qotadi.</p>
          </div>
          <div className="rounded-2xl border border-primary/30 bg-card p-8 shadow-gold">
            <p className="text-xs uppercase tracking-widest text-primary">Yechim</p>
            <p className="mt-3 font-display text-2xl">Hujjatlarni saqlash, shartnomalarni kuzatish, eslatmalar va yuristlar bilan ishlash platformasi.</p>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-center font-display text-4xl font-semibold">Hamma narsa bir joyda</h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.t} className="group rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/40">
              <f.icon className="h-6 w-6 text-primary" />
              <h3 className="mt-4 font-semibold">{f.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-center font-display text-4xl font-semibold">Tariflar</h2>
        <p className="mt-2 text-center text-muted-foreground">Tariflar tayyorlanmoqda. Onlayn to‘lov hali yoqilmagan.</p>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {plans.map((p) => (
            <div key={p.n} className={`rounded-2xl border bg-card p-8 ${p.hot ? "border-primary shadow-gold" : "border-border"}`}>
              {p.hot && <span className="rounded-full bg-gold px-3 py-1 text-xs font-medium text-primary-foreground">Mashhur</span>}
              <h3 className="mt-4 font-display text-2xl">{p.n}</h3>
              <p className="text-sm text-muted-foreground">{p.d}</p>
              <p className="mt-6"><span className="font-display text-4xl">{p.p}</span> <span className="text-sm text-muted-foreground">so‘m / oy</span></p>
              <ul className="mt-6 space-y-2 text-sm">
                {p.f.map((x) => <li key={x} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-primary" />{x}</li>)}
              </ul>
              <Button asChild className={`mt-8 w-full ${p.hot ? "bg-gold" : ""}`} variant={p.hot ? "default" : "outline"}>
                <Link to="/auth" search={{ mode: "signup" }}>Hisob yaratish</Link>
              </Button>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-10 md:flex-row">
          <Logo />
          <DevCredit />
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} LegalBox</p>
        </div>
      </footer>
    </div>
  );
}
