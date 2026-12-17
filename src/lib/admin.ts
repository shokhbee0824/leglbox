import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cleanSearchTerm } from "@/lib/validation";

export function canChangeAdminRole(actorId: string, targetId: string, actorIsAdmin: boolean) {
  return actorIsAdmin && actorId !== targetId;
}

export const adminStatsQuery = queryOptions({
  queryKey: ["admin", "stats"],
  queryFn: async () => {
    const results = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin"),
      supabase.from("consultations").select("id", { count: "exact", head: true }),
      supabase.from("consultations").select("id", { count: "exact", head: true }).neq("status", "closed"),
    ]);
    for (const result of results) if (result.error) throw new Error(result.error.message);
    return results.map((result) => result.count ?? 0);
  },
});

export function adminProfilesQuery(q: string, page: number) {
  return queryOptions({
    queryKey: ["admin", "profiles", q, page],
    queryFn: async () => {
      let request = supabase.from("profiles").select("*", { count: "exact" });
      const term = cleanSearchTerm(q);
      if (term) request = request.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,company_name.ilike.%${term}%`);
      const from = (Math.max(1, page) - 1) * 20;
      const { data, error, count } = await request.order("created_at", { ascending: false }).order("id").range(from, from + 19);
      if (error) throw new Error(error.message);
      const ids = (data ?? []).map((profile) => profile.id);
      const roles = ids.length ? await supabase.from("user_roles").select("user_id, role").in("user_id", ids) : { data: [], error: null };
      if (roles.error) throw new Error(roles.error.message);
      return { rows: (data ?? []).map((profile) => ({ ...profile, isAdmin: (roles.data ?? []).some((role) => role.user_id === profile.id && role.role === "admin") })), count: count ?? 0 };
    },
  });
}

export function adminConsultationsQuery(page: number) {
  return queryOptions({
    queryKey: ["admin", "consultations", page],
    queryFn: async () => {
      const from = (Math.max(1, page) - 1) * 20;
      const { data, error, count } = await supabase.from("consultations").select("*", { count: "exact" }).order("created_at", { ascending: false }).order("id").range(from, from + 19);
      if (error) throw new Error(error.message);
      return { rows: data ?? [], count: count ?? 0 };
    },
  });
}
