import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

import type { AppRole } from "./roles";

export type Student = Tables<"students">;
export type Staff = Tables<"staff">;
export type ClassRow = Tables<"classes">;
export type Term = Tables<"terms">;
export type Payment = Tables<"payments">;
export type FeeStructure = Tables<"fee_structures">;
export type Balance = Tables<"student_term_balances">;

export type StudentWithClass = Student & { classes: Pick<ClassRow, "name" | "grade"> | null };
export type PaymentWithStudent = Payment & {
  students: (Pick<Student, "first_name" | "last_name" | "student_no"> & { classes: Pick<ClassRow, "name"> | null }) | null;
};

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export interface Me {
  id: string;
  email: string;
  fullName: string;
  roles: AppRole[];
  staff: Pick<Staff, "id" | "staff_no" | "first_name" | "last_name" | "title" | "position"> | null;
}

export const meQuery = queryOptions({
  queryKey: ["me"],
  staleTime: 5 * 60_000,
  queryFn: async (): Promise<Me> => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw new Error("Not signed in");
    const user = data.user;
    const [roles, profile, staff] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", user.id),
      supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
      supabase.from("staff").select("id, staff_no, first_name, last_name, title, position").eq("user_id", user.id).maybeSingle(),
    ]);
    return {
      id: user.id,
      email: user.email ?? "",
      fullName: profile.data?.full_name || user.email || "",
      roles: (must(roles) ?? []).map((r) => r.role as AppRole),
      staff: staff.data ?? null,
    };
  },
});

export const termsQuery = queryOptions({
  queryKey: ["terms"],
  staleTime: 5 * 60_000,
  queryFn: async () =>
    must(await supabase.from("terms").select("*").order("academic_year", { ascending: false }).order("term_no", { ascending: false })),
});

export const classesQuery = queryOptions({
  queryKey: ["classes"],
  staleTime: 5 * 60_000,
  queryFn: async () => must(await supabase.from("classes").select("*").order("grade").order("stream")),
});

export const studentsQuery = queryOptions({
  queryKey: ["students"],
  queryFn: async () =>
    must(
      await supabase.from("students").select("*, classes(name, grade)").order("last_name").order("first_name"),
    ) as StudentWithClass[],
});

export const staffQuery = queryOptions({
  queryKey: ["staff"],
  queryFn: async () => must(await supabase.from("staff").select("*").order("staff_no")),
});

export const balancesQuery = (termId: string) =>
  queryOptions({
    queryKey: ["balances", termId],
    queryFn: async () =>
      must(await supabase.from("student_term_balances").select("*").eq("term_id", termId).order("last_name")),
  });

export const paymentsQuery = (termId: string) =>
  queryOptions({
    queryKey: ["payments", termId],
    queryFn: async () =>
      must(
        await supabase
          .from("payments")
          .select("*, students(first_name, last_name, student_no, classes(name))")
          .eq("term_id", termId)
          .order("paid_on", { ascending: false })
          .order("created_at", { ascending: false }),
      ) as PaymentWithStudent[],
  });

export const feeStructureQuery = (termId: string) =>
  queryOptions({
    queryKey: ["fee-structure", termId],
    queryFn: async () => must(await supabase.from("fee_structures").select("*").eq("term_id", termId).order("grade").order("item")),
  });

export const paymentsMonthlyQuery = queryOptions({
  queryKey: ["payments-monthly"],
  queryFn: async () => must(await supabase.from("payments_monthly").select("*").order("month")),
});

export const attendanceDailyQuery = (from: string) =>
  queryOptions({
    queryKey: ["attendance-daily", from],
    queryFn: async () => must(await supabase.from("attendance_daily").select("*").gte("date", from).order("date")),
  });

export const absenceReportQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: ["absence-report", from, to],
    queryFn: async () => must(await supabase.rpc("absence_report", { _from: from, _to: to })),
  });

export const studentRegisterQuery = (classId: string, date: string) =>
  queryOptions({
    queryKey: ["register", classId, date],
    queryFn: async () => {
      const [students, marks] = await Promise.all([
        supabase
          .from("students")
          .select("id, student_no, first_name, last_name, gender, photo_path")
          .eq("class_id", classId)
          .eq("status", "active")
          .order("last_name"),
        supabase.from("student_attendance").select("student_id, status, note").eq("class_id", classId).eq("date", date),
      ]);
      return { students: must(students), marks: must(marks) };
    },
  });

export const staffRegisterQuery = (date: string) =>
  queryOptions({
    queryKey: ["staff-register", date],
    queryFn: async () => must(await supabase.from("staff_attendance").select("staff_id, status, note").eq("date", date)),
  });

/** Signed links for private student photos, valid for one hour. */
export const photoUrlsQuery = (paths: string[]) =>
  queryOptions({
    queryKey: ["photo-urls", paths],
    staleTime: 50 * 60_000,
    enabled: paths.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("student-photos").createSignedUrls(paths, 3600);
      if (error) throw new Error(error.message);
      return Object.fromEntries((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path ?? "", d.signedUrl]));
    },
  });

export function currentTerm(terms: Term[]): Term | undefined {
  return terms.find((t) => t.is_current) ?? terms[0];
}
