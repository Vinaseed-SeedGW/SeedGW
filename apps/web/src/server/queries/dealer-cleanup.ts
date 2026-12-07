import 'server-only';
import type { ListDuplicatesInput, ListDuplicatesResult } from '@seedgw/contracts/dealer-cleanup';
import { assertCan } from '@/server/auth/can';
import { requireUser } from '@/server/auth/current-user';
import { listDuplicates } from '@/server/services/dealer-cleanup';

export async function getDuplicateGroups(
  input: ListDuplicatesInput,
): Promise<ListDuplicatesResult> {
  const user = await requireUser();
  assertCan(user, 'admin.dealer.cleanup');
  return listDuplicates(input);
}
