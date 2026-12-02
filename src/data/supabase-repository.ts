import { RepositoryError, type ReadingRepository } from './repository';

/**
 * 第二阶段替换点：实现 ReadingRepository 后，在 RepositoryProvider 中切换即可。
 * 第一阶段不引入 Supabase SDK、不读取密钥、不发起网络请求。
 */
export function createSupabaseRepository(): ReadingRepository {
  throw new RepositoryError(
    'Supabase Repository 尚未接入：第一阶段仅使用本地 IndexedDB。',
    'NOT_IMPLEMENTED',
  );
}
