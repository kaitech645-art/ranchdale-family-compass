import { describe, it, expect, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { deleteStudentsByIds } from '@/lib/admin/students.functions';

function createMockAdminClient(options: {
  roles: string[];
  existingIds?: string[];
  hasPaymentsConstraint?: boolean;
}) {
  const deletedPayments: string[][] = [];
  const deletedStudents: string[][] = [];
  const existing = new Set(options.existingIds ?? []);

  const supabase = {
    rpc: vi.fn(async (_fn: string, args: { _roles: string[] }) => {
      const allowed = options.roles.some((r) => args._roles.includes(r));
      return { data: allowed, error: null };
    }),
    from: vi.fn((table: string) => {
      if (table === 'payments') {
        return {
          delete: () => ({
            in: async (_col: string, chunk: string[]) => {
              deletedPayments.push(chunk);
              return { error: null };
            },
          }),
        };
      }
      if (table === 'students') {
        return {
          delete: () => ({
            in: (_col: string, chunk: string[]) => ({
              select: async () => {
                if (options.hasPaymentsConstraint && deletedPayments.length === 0) {
                  return {
                    data: null,
                    error: {
                      message:
                        'update or delete on table "students" violates foreign key constraint "payments_student_id_fkey" on table "payments"',
                    },
                  };
                }
                const removed = chunk.filter((id) => existing.has(id));
                deletedStudents.push(removed);
                return {
                  data: removed.map((id) => ({ id })),
                  error: null,
                };
              },
            }),
          }),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    }),
  } as unknown as SupabaseClient<Database>;

  return { supabase, deletedPayments, deletedStudents };
}

describe('Student deletion server function', () => {
  it('rejects non-leader roles such as teacher and director', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    for (const role of ['teacher', 'director', 'bursar']) {
      const { supabase } = createMockAdminClient({ roles: [role], existingIds: [id] });
      await expect(deleteStudentsByIds(supabase, 'user-1', [id])).rejects.toThrow('Forbidden');
    }
  });

  it('deletes linked payments before deleting students for Super Admin in batches of 50', async () => {
    const ids = Array.from({ length: 80 }, (_, idx) => {
      const suffix = String(idx + 1).padStart(12, '0');
      return `11111111-1111-4111-8111-${suffix}`;
    });
    const { supabase, deletedPayments, deletedStudents } = createMockAdminClient({
      roles: ['super_admin'],
      existingIds: ids,
      hasPaymentsConstraint: true,
    });

    const result = await deleteStudentsByIds(supabase, 'admin-1', [...ids, ids[0]!]);

    expect(result.deletedCount).toBe(80);
    expect(deletedPayments).toHaveLength(2);
    expect(deletedPayments[0]).toHaveLength(50);
    expect(deletedPayments[1]).toHaveLength(30);
    expect(deletedStudents.flat()).toHaveLength(80);
  });

  it('gives a clear error when a headteacher without finance permission tries to delete a student with payments', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    const { supabase } = createMockAdminClient({
      roles: ['headteacher'],
      existingIds: [id],
      hasPaymentsConstraint: true,
    });

    await expect(deleteStudentsByIds(supabase, 'head-1', [id])).rejects.toThrow(
      'Sign in as Super Admin to remove the student and their payment history.',
    );
  });
});
