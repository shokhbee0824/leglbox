import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cleanSearchTerm } from "@/lib/validation";

function throwIfError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: async () => {
    const { data, error } = await supabase.from("categories").select("*").order("name");
    throwIfError(error);
    return data ?? [];
  },
});

export const documentsLiteQuery = queryOptions({
  queryKey: ["documents", "lite"],
  queryFn: async () => {
    const { data, error } = await supabase.from("documents").select("id, title").order("title").limit(500);
    throwIfError(error);
    return data ?? [];
  },
});

export function documentsQuery(input: { q: string; category: string; page: number }) {
  const q = cleanSearchTerm(input.q);
  const page = Math.max(1, input.page);
  return queryOptions({
    queryKey: ["documents", "list", q, input.category, page],
    queryFn: async () => {
      let request = supabase.from("documents").select("*", { count: "exact" });
      if (q) request = request.or(`title.ilike.%${q}%,notes.ilike.%${q}%`);
      if (input.category) request = request.eq("category_id", input.category);
      const from = (page - 1) * 20;
      const { data, error, count } = await request.order("created_at", { ascending: false }).order("id").range(from, from + 19);
      throwIfError(error);
      return { rows: data ?? [], count: count ?? 0 };
    },
  });
}

export const contractsQuery = queryOptions({
  queryKey: ["contracts"],
  queryFn: async () => {
    const { data, error } = await supabase.from("contracts").select("*").order("end_date").order("id").limit(500);
    throwIfError(error);
    return data ?? [];
  },
});

export const remindersQuery = queryOptions({
  queryKey: ["reminders"],
  queryFn: async () => {
    const { data, error } = await supabase.from("reminders").select("*").order("done").order("due_date").order("id").limit(500);
    throwIfError(error);
    return data ?? [];
  },
});

export const consultationsQuery = queryOptions({
  queryKey: ["consultations"],
  queryFn: async () => {
    const { data, error } = await supabase.from("consultations").select("*").order("created_at", { ascending: false }).order("id").limit(500);
    throwIfError(error);
    return data ?? [];
  },
});

export const activityQuery = queryOptions({
  queryKey: ["activity"],
  queryFn: async () => {
    const { data, error } = await supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).order("id").limit(200);
    throwIfError(error);
    return data ?? [];
  },
});

export const profilesQuery = queryOptions({
  queryKey: ["admin", "profiles"],
  queryFn: async () => {
    const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(500);
    throwIfError(error);
    return data ?? [];
  },
});

export const rolesQuery = queryOptions({
  queryKey: ["admin", "roles"],
  queryFn: async () => {
    const { data, error } = await supabase.from("user_roles").select("*");
    throwIfError(error);
    return data ?? [];
  },
});

export const dashboardQuery = queryOptions({
  queryKey: ["dashboard"],
  queryFn: async () => {
    const today = new Date().toISOString().slice(0, 10);
    const [documents, contracts, reminders, consultations, nextContracts, nextReminders] = await Promise.all([
      supabase.from("documents").select("id", { count: "exact", head: true }),
      supabase.from("contracts").select("id", { count: "exact", head: true }),
      supabase.from("reminders").select("id", { count: "exact", head: true }).eq("done", false),
      supabase.from("consultations").select("id", { count: "exact", head: true }),
      supabase.from("contracts").select("*").gte("end_date", today).order("end_date").limit(5),
      supabase.from("reminders").select("*").eq("done", false).gte("due_date", today).order("due_date").limit(5),
    ]);
    for (const result of [documents, contracts, reminders, consultations, nextContracts, nextReminders]) throwIfError(result.error);
    return {
      documents: documents.count ?? 0,
      contracts: contracts.count ?? 0,
      reminders: reminders.count ?? 0,
      consultations: consultations.count ?? 0,
      nextContracts: nextContracts.data ?? [],
      nextReminders: nextReminders.data ?? [],
    };
  },
});
