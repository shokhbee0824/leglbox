import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Logo, DevCredit } from "@/components/app/Logo";
import { useMe } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Boshqaruv paneli — LegalBox" }, { name: "robots", content: "noindex" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="min-h-screen bg-hero px-6 py-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between"><Logo /><Button variant="outline" onClick={signOut}>Chiqish</Button></div>
        <h1 className="mt-12 font-display text-4xl">Xush kelibsiz{me?.profile?.full_name ? `, ${me.profile.full_name}` : ""}</h1>
        <p className="mt-2 text-muted-foreground">{me?.isAdmin ? "Siz administratorsiz." : "Hisobingiz faol."}</p>
        <div className="mt-12"><DevCredit /></div>
      </div>
    </div>
  );
}
