/**
 * 通知 API
 */

import novelsRequest from './novels-client'
import type { NotificationItem, PaginatedList } from '@/types/novels'

/**
 * 获取通知列表
 * @param params - 查询参数
 * @returns 通知列表及未读数
 */
export async function listNotifications(params: {
  novel_id?: string
  unread_only?: boolean
  limit?: number
}): Promise<{ notifications: PaginatedList<NotificationItem>; unread_count: number }> {
  const query = new URLSearchParams()
  if (params.novel_id) query.set('novel_id', params.novel_id)
  if (params.unread_only) query.set('unread_only', 'true')
  if (params.limit) query.set('limit', String(params.limit))
  return novelsRequest.get(
    `/notifications?${query.toString()}`,
  ) as unknown as Promise<{
    notifications: PaginatedList<NotificationItem>
    unread_count: number
  }>
}

/**
 * 标记单条通知已读
 * @param id - 通知 ID
 * @returns 标记结果
 */
export async function markNotificationRead(id: string): Promise<{ id: string }> {
  return novelsRequest.post('/notifications/read', { id }) as unknown as Promise<{
    id: string
  }>
}

/**
 * 标记全部通知已读
 * @param novelId - 可选的小说 ID
 * @returns 已读数量
 */
export async function markAllNotificationsRead(
  novelId?: string,
): Promise<{ count: number }> {
  return novelsRequest.post('/notifications/read-all', {
    novel_id: novelId,
  }) as unknown as Promise<{ count: number }>
}
