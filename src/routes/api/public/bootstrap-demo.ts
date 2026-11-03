import { createFileRoute } from "@tanstack/react-router";

// One-time setup: creates the demo staff accounts. Refuses to run once a Super Admin exists.
export const Route = createFileRoute("/api/public/bootstrap-demo")({
  server: {
    handlers: {
      POST: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { count } = await supabaseAdmin
          .from("user_roles")
          .select("id", { count: "exact", head: true })
          .eq("role", "super_admin");
        if ((count ?? 0) > 0) return new Response("Already set up", { status: 409 });

        const bytes = crypto.getRandomValues(new Uint8Array(6));
        const password = `Ranchdale-${Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("")}!`;
        const accounts = [
          { email: "superadmin@ranchdale.demo", name: "School Administrator", role: "super_admin", staff: null },
          { email: "headteacher@ranchdale.demo", name: "Dr. Grace Mwale", role: "headteacher", staff: "ST001" },
          { email: "bursar@ranchdale.demo", name: "Mrs. Mirriam Phiri", role: "bursar", staff: "ST003" },
          { email: "teacher@ranchdale.demo", name: "Mrs. Natasha Tembo", role: "teacher", staff: "ST006" },
        ] as const;
        const out = [];
        for (const a of accounts) {
          const { data, error } = await supabaseAdmin.auth.admin.createUser({
            email: a.email,
            password,
            email_confirm: true,
            user_metadata: { full_name: a.name },
          });
          if (error || !data.user) return new Response(`Failed for ${a.email}: ${error?.message}`, { status: 500 });
          await supabaseAdmin.from("user_roles").insert({ user_id: data.user.id, role: a.role });
          if (a.staff) await supabaseAdmin.from("staff").update({ user_id: data.user.id }).eq("staff_no", a.staff);
          out.push(a.email);
        }
        return Response.json({ created: out, password });
      },
    },
  },
});
