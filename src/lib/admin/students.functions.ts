import { createServerFn } from '@tanstack/react-start';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';

export const deleteStudentsSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(500),
});

export async function deleteStudentsByIds(
  supabase: SupabaseClient<Database>,
  userId: string,
  ids: string[],
): Promise<{ deletedCount: number }> {
  const uniqueIds = [...new Set(ids)];
  if (!uniqueIds.length) {
    throw new Error('Select at least one student to remove.');
  }

  const leaderCheck = await supabase.rpc('has_any_role', {
    _user_id: userId,
    _roles: ['super_admin', 'headteacher'],
  });
  if (leaderCheck.error || !leaderCheck.data) {
    throw new Error('Forbidden');
  }

  const financeCheck = await supabase.rpc('has_any_role', {
    _user_id: userId,
    _roles: ['super_admin', 'bursar'],
  });
  const canClearPayments = !financeCheck.error && Boolean(financeCheck.data);

  let deletedCount = 0;
  for (let i = 0; i < uniqueIds.length; i += 50) {
    const chunk = uniqueIds.slice(i, i + 50);

    if (canClearPayments) {
      const paymentRes = await supabase.from('payments').delete().in('student_id', chunk);
      if (paymentRes.error) {
        throw new Error(paymentRes.error.message);
      }
    }

    const studentRes = await supabase.from('students').delete().in('id', chunk).select('id');
    if (studentRes.error) {
      if (!canClearPayments && studentRes.error.message.toLowerCase().includes('payments')) {
        throw new Error(
          'This student has linked payment records. Sign in as Super Admin to remove the student and their payment history.',
        );
      }
      throw new Error(studentRes.error.message);
    }

    deletedCount += studentRes.data?.length ?? 0;
  }

  return { deletedCount };
}

export const deleteStudents = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => deleteStudentsSchema.parse(input))
  .handler(async ({ data, context }) =>
    deleteStudentsByIds(context.supabase, context.userId, data.ids),
  );
