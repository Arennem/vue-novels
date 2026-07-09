/**
 * 任务 API
 * 任务详情查询、轮询、SSE 实时进度订阅
 */

import novelsRequest, { API_BASE } from './novels-client'
import type { TaskDetail, TaskRow, PaginatedList, ChapterProgress } from '@/types/novels'

/**
 * 获取任务详情
 * GET /task/:id（唯一使用路径参数的接口）
 * @param taskId - 任务 ID
 * @returns 任务详情
 */
export async function getTaskDetail(taskId: string): Promise<TaskDetail> {
  return novelsRequest.get(
    `/task/${encodeURIComponent(taskId)}`,
  ) as unknown as Promise<TaskDetail>
}

/**
 * 获取小说任务列表
 * @param novelId - 小说 ID
 * @param limit - 返回数量限制
 * @returns 任务列表
 */
export async function listTasks(
  novelId: string,
  limit = 20,
): Promise<{ tasks: { list: TaskRow[]; total: number } }> {
  return novelsRequest.get(
    `/tasks?novel_id=${encodeURIComponent(novelId)}&limit=${limit}`,
  ) as unknown as Promise<{ tasks: { list: TaskRow[]; total: number } }>
}

/**
 * 轮询任务进度
 * 每 2 秒查询一次，直到任务到达终态（completed/partial/failed）
 * @param taskId - 任务 ID
 * @param onProgress - 进度回调
 * @param intervalMs - 轮询间隔，默认 2000ms
 * @param timeoutMs - 最大等待时间，默认 30min
 * @returns 最终任务详情
 */
export async function pollTask(
  taskId: string,
  onProgress?: (task: TaskDetail) => void,
  intervalMs = 2000,
  timeoutMs = 30 * 60 * 1000,
): Promise<TaskDetail> {
  const startTime = Date.now()

  return new Promise<TaskDetail>((resolve, reject) => {
    const timer = setInterval(async () => {
      try {
        // 超时检查
        if (Date.now() - startTime > timeoutMs) {
          clearInterval(timer)
          reject(new Error('任务轮询超时'))
          return
        }

        const task = await getTaskDetail(taskId)
        onProgress?.(task)

        if (['completed', 'partial', 'failed'].includes(task.status)) {
          clearInterval(timer)
          resolve(task)
        }
      } catch (err) {
        clearInterval(timer)
        reject(err)
      }
    }, intervalMs)
  })
}

/**
 * 通过 SSE 订阅任务进度
 * 如果浏览器不支持 EventSource 或连接失败，自动降级为轮询
 * @param taskId - 任务 ID
 * @param onMessage - 进度消息回调
 * @param onError - 错误回调
 * @returns 关闭函数
 */
export function subscribeTaskSSE(
  taskId: string,
  onMessage: (data: TaskDetail) => void,
  onError?: (error: Event) => void,
): () => void {
  let closed = false
  const close = () => {
    closed = true
    eventSource?.close()
  }

  // 尝试 SSE 连接
  const eventSource = new EventSource(`${API_BASE}/task/${encodeURIComponent(taskId)}/stream`)

  eventSource.onmessage = (event: MessageEvent) => {
    if (closed) return
    try {
      const data: TaskDetail = JSON.parse(event.data)
      onMessage(data)
      if (['completed', 'partial', 'failed'].includes(data.status)) {
        close()
      }
    } catch {
      // 忽略解析错误
    }
  }

  eventSource.onerror = (err: Event) => {
    if (closed) return
    onError?.(err)
    // SSE 连接失败，自动降级为轮询
    eventSource.close()

    // 启用降级轮询
    let pollingActive = true
    const pollInterval = setInterval(async () => {
      if (closed || !pollingActive) {
        clearInterval(pollInterval)
        return
      }
      try {
        const task = await getTaskDetail(taskId)
        onMessage(task)
        if (['completed', 'partial', 'failed'].includes(task.status)) {
          pollingActive = false
          clearInterval(pollInterval)
        }
      } catch {
        // 轮询出错，继续尝试
      }
    }, 2000)
  }

  return close
}

/**
 * 获取音频缓存记录
 * @param params - 查询参数
 * @returns 音频缓存列表
 */
export async function getNovelAudio(params: {
  novel_id?: string
  novel_title?: string
}): Promise<{ audio: PaginatedList<{ id: string; chapter_title: string; duration_seconds: number | null; file_path: string; format: string; created_at: string }> }> {
  const query = new URLSearchParams()
  if (params.novel_id) query.set('novel_id', params.novel_id)
  if (params.novel_title) query.set('novel_title', params.novel_title)
  return novelsRequest.get(
    `/novel/audio?${query.toString()}`,
  ) as unknown as Promise<{
    audio: PaginatedList<{
      id: string
      chapter_title: string
      duration_seconds: number | null
      file_path: string
      format: string
      created_at: string
    }>
  }>
}

/**
 * 查询单章节音频
 * @param params - 查询参数
 * @returns 章节音频缓存
 */
export async function getChapterAudio(params: {
  chapter_title: string
  novel_id?: string
  novel_title?: string
}): Promise<{ audio: PaginatedList<{ id: string; chapter_title: string; duration_seconds: number | null; file_path: string; format: string; created_at: string }> }> {
  const query = new URLSearchParams({ chapter_title: params.chapter_title })
  if (params.novel_id) query.set('novel_id', params.novel_id)
  if (params.novel_title) query.set('novel_title', params.novel_title)
  return novelsRequest.get(
    `/novel/audio/chapter?${query.toString()}`,
  ) as unknown as Promise<{
    audio: PaginatedList<{
      id: string
      chapter_title: string
      duration_seconds: number | null
      file_path: string
      format: string
      created_at: string
    }>
  }>
}
