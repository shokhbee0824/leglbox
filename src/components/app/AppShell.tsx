import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, CalendarClock, FileText, History, LayoutDashboard, LogOut, Menu, MessagesSquare, Settings, ShieldCheck, UserRound, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/auth";
import { Logo, DevCredit } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navigation = [
  { to: "/dashboard", label: "Boshqaruv", icon: LayoutDashboard },
  { to: "/documents", label: "Hujjatlar", icon: FileText },
  { to: "/contracts", label: "Shartnomalar", icon: CalendarClock },
  { to: "/reminders", label: "Eslatmalar", icon: Bell },
  { to: "/consultations", label: "Konsultatsiya", icon: MessagesSquare },
  { to: "/activity", label: "Faoliyat tarixi", icon: History },
  { to: "/profile", label: "Profil", icon: UserRound },
] as const;

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { data: me } = useMe();
  return (
    <nav className="space-y-1" aria-label="Asosiy menyu">
      {navigation.map((item) => (
        <Link key={item.to} to={item.to} onClick={onNavigate} className={cn(
          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
          pathname === item.to && "bg-accent font-medium text-primary",
        )}>
          <item.icon className="h-4 w-4 shrink-0" />{item.label}
        </Link>
      ))}
      {me?.isAdmin && (
        <Link to="/admin" onClick={onNavigate} className={cn(
          "mt-3 flex items-center gap-3 rounded-xl border border-primary/20 px-3 py-2.5 text-sm text-primary transition-colors hover:bg-accent",
          pathname === "/admin" && "bg-accent",
        )}>
          <ShieldCheck className="h-4 w-4 shrink-0" />Admin panel
        </Link>
      )}
    </nav>
  );
}

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: me } = useMe();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar p-5 lg:flex">
        <Link to="/dashboard" className="mb-8 px-2"><Logo /></Link>
        <div className="flex-1"><Navigation /></div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="truncate text-sm font-medium">{me?.profile?.full_name || "Foydalanuvchi"}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{me?.email}</p>
          <Button variant="ghost" size="sm" onClick={signOut} className="mt-2 w-full justify-start px-0 text-muted-foreground">
            <LogOut />Chiqish
          </Button>
        </div>
      </aside>

      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link to="/dashboard"><Logo /></Link>
        <Button variant="ghost" size="icon" aria-label="Menyuni ochish" onClick={() => setMobileOpen(true)}><Menu /></Button>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Menyuni yopish" className="absolute inset-0 bg-background/80" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-border bg-sidebar p-5 shadow-2xl">
            <div className="mb-8 flex items-center justify-between">
              <Logo />
              <Button variant="ghost" size="icon" aria-label="Menyuni yopish" onClick={() => setMobileOpen(false)}><X /></Button>
            </div>
            <Navigation onNavigate={() => setMobileOpen(false)} />
            <Button variant="outline" onClick={signOut} className="mt-8 w-full"><LogOut />Chiqish</Button>
          </div>
        </div>
      )}

      <main className="min-h-screen lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
          <footer className="mt-16 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <DevCredit />
            <span className="inline-flex items-center gap-1.5"><Settings className="h-3.5 w-3.5" />Ma’lumotlaringiz himoyalangan</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
