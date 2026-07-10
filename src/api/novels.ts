/**
 * 小说管理 API
 * 包含上传、分析、合成、查询、删除等
 */

import novelsRequest from './novels-client'
import type {
  UploadResult,
  AnalyzeResult,
  TaskSubmitResult,
  SynthesizeSubmitResult,
  NovelRecord,
  ChapterRecord,
  Chapter,
  RawChapter,
  PaginatedList,
} from '@/types/novels'

/**
 * 上传小说文本（JSON 方式）
 * @param novelTitle - 小说标题
 * @param content - 小说文本内容
 * @returns 上传结果，含 novel_title 和 chapters 分页列表
 */
export async function uploadNovel(novelTitle: string, content: string): Promise<UploadResult> {
  return novelsRequest.post('/novel/upload', {
    novel_title: novelTitle,
    content,
  }) as unknown as Promise<UploadResult>
}

/**
 * 上传小说文件（multipart 方式）
 * @param novelTitle - 小说标题
 * @param file - 上传的文本文件
 * @returns 上传结果
 */
export async function uploadNovelFile(novelTitle: string, file: File): Promise<UploadResult> {
  const formData = new FormData()
  formData.append('novel_title', novelTitle)
  formData.append('file', file)
  const response = await novelsRequest.post('/novel/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response as unknown as UploadResult
}

/**
 * 分析角色画像（同步，耗时 10-30s）
 * @param novelTitle - 小说标题
 * @param chapters - 章节列表
 * @param characterDescriptions - 可选的已有角色描述
 * @returns 角色分析结果
 */
export async function analyzeCharacters(
  novelTitle: string,
  chapters: Chapter[],
  characterDescriptions?: Record<string, string>,
): Promise<AnalyzeResult> {
  return novelsRequest.post('/novel/analyze', {
    novel_title: novelTitle,
    chapters,
    character_descriptions: characterDescriptions,
  }) as unknown as Promise<AnalyzeResult>
}

/**
 * 异步合成（完整管线），立即返回 task_id
 * @param body - 合成参数
 * @returns 任务提交结果
 */
export async function convertNovel(body: {
  novel_title: string
  chapters: Chapter[]
  character_overrides?: Record<string, Partial<RawChapter>>
  output_format?: 'mp3' | 'wav' | 'pcm'
  merge?: boolean
}): Promise<TaskSubmitResult> {
  return novelsRequest.post('/novel/convert', {
    ...body,
    output_format: body.output_format ?? 'mp3',
    merge: body.merge ?? false,
  }) as unknown as Promise<TaskSubmitResult>
}

/**
 * 按需合成章节（异步）
 * @param body - 合成参数
 * @returns 任务提交结果
 */
export async function synthesizeChapters(body: {
  novel_id?: string
  novel_title?: string
  chapter_ids?: string[]
  chapter_titles?: string[]
  all?: boolean
  output_format?: 'mp3' | 'wav' | 'pcm'
  merge?: boolean
}): Promise<SynthesizeSubmitResult> {
  return novelsRequest.post('/novel/synthesize', {
    ...body,
    output_format: body.output_format ?? 'mp3',
    merge: body.merge ?? false,
  }) as unknown as Promise<SynthesizeSubmitResult>
}

/**
 * 获取小说列表
 * @returns 小说列表
 */
export async function listNovels(): Promise<{ novels: PaginatedList<NovelRecord> }> {
  return novelsRequest.get('/novels') as unknown as Promise<{
    novels: PaginatedList<NovelRecord>
  }>
}

/**
 * 获取小说详情
 * @param id - 小说 ID
 * @returns 小说记录
 */
export async function getNovel(id: string): Promise<NovelRecord> {
  return novelsRequest.get(`/novel?id=${encodeURIComponent(id)}`) as unknown as Promise<NovelRecord>
}

/**
 * 删除小说（级联删除）
 * @param id - 小说 ID
 * @returns 被删除的小说 ID
 */
export async function deleteNovel(id: string): Promise<{ novel_id: string }> {
  return novelsRequest.post('/novel/delete', { id }) as unknown as Promise<{
    novel_id: string
  }>
}

/**
 * 查询章节列表
 * @param params - 查询参数（按标题或按 ID）
 * @returns 章节列表
 */
export async function getChapters(
  params: { novel_title?: string; novel_id?: string },
): Promise<{ chapters: PaginatedList<ChapterRecord> }> {
  const query = new URLSearchParams()
  if (params.novel_title) query.set('novel_title', params.novel_title)
  if (params.novel_id) query.set('novel_id', params.novel_id)
  return novelsRequest.get(
    `/novel/chapters?${query.toString()}`,
  ) as unknown as Promise<{ chapters: PaginatedList<ChapterRecord> }>
}
/**
 * 获取单个章节详情
 * @param id - 章节 ID
 * @returns 章节记录
 */
export async function getChapter(id: string): Promise<ChapterRecord> {
  return novelsRequest.get(
    `/novel/chapter/detail?chapter_id=${encodeURIComponent(id)}`,
  ) as unknown as Promise<ChapterRecord>
}




