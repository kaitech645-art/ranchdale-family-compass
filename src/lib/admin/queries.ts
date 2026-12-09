import { queryOptions } from "@tanstack/react-query";

import { getOfflineDemoSession, hasSupabaseConfig, supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

import {
  OFFLINE_DEMO_USER_ID,
  offlineDemoMe,
  sampleAbsenceReport,
  sampleAttendanceDaily,
  sampleBalances,
  sampleClasses,
  sampleFeeStructures,
  samplePayments,
  samplePaymentsMonthly,
  sampleStaff,
  sampleStudents,
  sampleTerms,
} from "./offline-data";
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
    const offlineSession = getOfflineDemoSession();
    if (!hasSupabaseConfig() || offlineSession) {
      return {
        ...offlineDemoMe,
        email: offlineSession?.user.email ?? offlineDemoMe.email,
      };
    }

    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user || data.user.id === OFFLINE_DEMO_USER_ID) {
        return offlineDemoMe;
      }

      const user = data.user;
      const [roles, staff] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", user.id),
        supabase.from("staff").select("id, staff_no, first_name, last_name, title, position").eq("user_id", user.id).maybeSingle(),
      ]);

      if (roles.error || staff.error) {
        return offlineDemoMe;
      }

      const resolvedRoles = (roles.data ?? []).map((r) => r.role as AppRole);
      return {
        id: user.id,
        email: user.email ?? "",
        fullName: staff.data ? [staff.data.first_name, staff.data.last_name].join(" ") : user.email || offlineDemoMe.fullName,
        roles: resolvedRoles,
        staff: staff.data ?? null,
      };
    } catch {
      return offlineDemoMe;
    }
  },
});

export const termsQuery = queryOptions({
  queryKey: ["terms"],
  staleTime: 5 * 60_000,
  queryFn: async () => {
    if (!hasSupabaseConfig() || getOfflineDemoSession()) return sampleTerms;
    try {
      const res = await supabase.from("terms").select("*").order("academic_year", { ascending: false }).order("term_no", { ascending: false });
      if (res.error || !res.data?.length) return sampleTerms;
      return res.data;
    } catch {
      return sampleTerms;
    }
  },
});

export const classesQuery = queryOptions({
  queryKey: ["classes"],
  staleTime: 5 * 60_000,
  queryFn: async () => {
    if (!hasSupabaseConfig() || getOfflineDemoSession()) return sampleClasses;
    try {
      const res = await supabase.from("classes").select("*").order("grade").order("stream");
      if (res.error || !res.data?.length) return sampleClasses;
      return res.data;
    } catch {
      return sampleClasses;
    }
  },
});

export const studentsQuery = queryOptions({
  queryKey: ["students"],
  queryFn: async () => {
    if (!hasSupabaseConfig() || getOfflineDemoSession()) return sampleStudents;
    try {
      const res = await supabase.from("students").select("*, classes(name, grade)").order("last_name").order("first_name");
      if (res.error || !res.data?.length) return sampleStudents;
      return res.data as StudentWithClass[];
    } catch {
      return sampleStudents;
    }
  },
});

export const staffQuery = queryOptions({
  queryKey: ["staff"],
  queryFn: async () => {
    if (!hasSupabaseConfig() || getOfflineDemoSession()) return sampleStaff;
    try {
      const res = await supabase.from("staff").select("*").order("staff_no");
      if (res.error || !res.data?.length) return sampleStaff;
      return res.data;
    } catch {
      return sampleStaff;
    }
  },
});

export const balancesQuery = (termId: string) =>
  queryOptions({
    queryKey: ["balances", termId],
    queryFn: async () => {
      if (!hasSupabaseConfig() || getOfflineDemoSession()) return sampleBalances;
      try {
        const res = await supabase.from("student_term_balances").select("*").eq("term_id", termId).order("last_name");
        if (res.error || !res.data?.length) return sampleBalances;
        return res.data;
      } catch {
        return sampleBalances;
      }
    },
  });

export const paymentsQuery = (termId: string) =>
  queryOptions({
    queryKey: ["payments", termId],
    queryFn: async () => {
      if (!hasSupabaseConfig() || getOfflineDemoSession()) return samplePayments;
      try {
        const res = await supabase
          .from("payments")
          .select("*, students(first_name, last_name, student_no, classes(name))")
          .eq("term_id", termId)
          .order("paid_on", { ascending: false })
          .order("created_at", { ascending: false });
        if (res.error || !res.data?.length) return samplePayments;
        return res.data as PaymentWithStudent[];
      } catch {
        return samplePayments;
      }
    },
  });

export const feeStructureQuery = (termId: string) =>
  queryOptions({
    queryKey: ["fee-structure", termId],
    queryFn: async () => {
      if (!hasSupabaseConfig() || getOfflineDemoSession()) return sampleFeeStructures;
      try {
        const res = await supabase.from("fee_structures").select("*").eq("term_id", termId).order("grade").order("item");
        if (res.error || !res.data?.length) return sampleFeeStructures;
        return res.data;
      } catch {
        return sampleFeeStructures;
      }
    },
  });

export const paymentsMonthlyQuery = queryOptions({
  queryKey: ["payments-monthly"],
  queryFn: async () => {
    if (!hasSupabaseConfig() || getOfflineDemoSession()) return samplePaymentsMonthly;
    try {
      const res = await supabase.from("payments_monthly").select("*").order("month");
      if (res.error || !res.data?.length) return samplePaymentsMonthly;
      return res.data;
    } catch {
      return samplePaymentsMonthly;
    }
  },
});

export const attendanceDailyQuery = (from: string) =>
  queryOptions({
    queryKey: ["attendance-daily", from],
    queryFn: async () => {
      if (!hasSupabaseConfig() || getOfflineDemoSession()) return sampleAttendanceDaily;
      try {
        const res = await supabase.from("attendance_daily").select("*").gte("date", from).order("date");
        if (res.error || !res.data?.length) return sampleAttendanceDaily;
        return res.data;
      } catch {
        return sampleAttendanceDaily;
      }
    },
  });

export const absenceReportQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: ["absence-report", from, to],
    queryFn: async () => {
      if (!hasSupabaseConfig() || getOfflineDemoSession()) return sampleAbsenceReport;
      try {
        const res = await supabase.rpc("absence_report", { _from: from, _to: to });
        if (res.error || !res.data) return sampleAbsenceReport;
        return res.data;
      } catch {
        return sampleAbsenceReport;
      }
    },
  });

export const studentRegisterQuery = (classId: string, date: string) =>
  queryOptions({
    queryKey: ["register", classId, date],
    queryFn: async () => {
      const fallbackStudents = sampleStudents
        .filter((s) => (!classId || s.class_id === classId) && s.status === "active")
        .map(({ id, student_no, first_name, last_name, gender, photo_path }) => ({
          id,
          student_no,
          first_name,
          last_name,
          gender,
          photo_path,
        }));
      if (!hasSupabaseConfig() || getOfflineDemoSession()) {
        return { students: fallbackStudents, marks: [] };
      }
      try {
        const [students, marks] = await Promise.all([
          supabase
            .from("students")
            .select("id, student_no, first_name, last_name, gender, photo_path")
            .eq("class_id", classId)
            .eq("status", "active")
            .order("last_name"),
          supabase.from("student_attendance").select("student_id, status, note").eq("class_id", classId).eq("date", date),
        ]);
        if (students.error || marks.error || !students.data?.length) {
          return { students: fallbackStudents, marks: [] };
        }
        return { students: students.data, marks: marks.data ?? [] };
      } catch {
        return { students: fallbackStudents, marks: [] };
      }
    },
  });

export const staffRegisterQuery = (date: string) =>
  queryOptions({
    queryKey: ["staff-register", date],
    queryFn: async () => {
      if (!hasSupabaseConfig() || getOfflineDemoSession()) return [];
      try {
        const res = await supabase.from("staff_attendance").select("staff_id, status, note").eq("date", date);
        if (res.error || !res.data) return [];
        return res.data;
      } catch {
        return [];
      }
    },
  });

/** Signed links for private student photos, valid for one hour. */
export const photoUrlsQuery = (paths: string[]) =>
  queryOptions({
    queryKey: ["photo-urls", paths],
    staleTime: 50 * 60_000,
    enabled: paths.length > 0,
    queryFn: async () => {
      if (!hasSupabaseConfig() || getOfflineDemoSession()) return {};
      try {
        const { data, error } = await supabase.storage.from("student-photos").createSignedUrls(paths, 3600);
        if (error) return {};
        return Object.fromEntries((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path ?? "", d.signedUrl]));
      } catch {
        return {};
      }
    },
  });

export function currentTerm(terms: Term[]): Term | undefined {
  return terms.find((t) => t.is_current) ?? terms[0];
}
