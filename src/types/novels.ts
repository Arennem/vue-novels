/**
 * Cloud Novels 类型定义
 * 对应文档中的所有数据模型
 */

/* ==================== 通用 ==================== */

/** 统一 API 响应信封 */
export interface ApiResponse<T> {
  status: number
  data: T | null
  errorMsg: string | null
  timestamp: string
  traceId: string
}

/** 通用分页结构 */
export interface PaginatedList<T> {
  total: number
  pageNum: number
  pageSize: number
  list: T[]
}

/* ==================== 章节相关 ==================== */

/** 请求/上传用章节格式 */
export interface Chapter {
  title: string
  content: string
}

/** 上传响应中的原始章节格式 */
export type RawChapter = Chapter

/** 数据库持久化章节 */
export interface ChapterRecord {
  id: string
  title: string
  content: string
  sortOrder: number
  createdAt: string
}

/* ==================== 角色相关 ==================== */

/** 角色画像 */
export interface CharacterPortrait {
  name: string
  gender: 'male' | 'female' | 'unknown'
  age: string
  height: string
  build: string
  personality: string[]
  voice_description: string
  speaking_style: string
  voice_prompt?: string
  backstory_summary: string
}

/** 部分画像覆盖（编辑时使用） */
export interface CharacterOverride {
  voice_description?: string
  gender?: 'male' | 'female' | 'unknown'
  age?: string
  height?: string
  build?: string
  personality?: string[]
  speaking_style?: string
  backstory_summary?: string
}

/** 数据库持久化角色 */
export interface SpeakerProfile {
  id: string
  novelId: string
  roleName: string
  baseVoice: string
  description: string | null
  portrait: CharacterPortrait | null
  speakerId: string
  sampleAudioPath: string | null
  createdAt: string
  updatedAt: string
}

/* ==================== 小说相关 ==================== */

/** 小说记录 */
export interface NovelRecord {
  id: string
  title: string
  createdAt: string
  updatedAt: string
}

/* ==================== 音频相关 ==================== */

/** 音频缓存记录 */
export interface AudioCacheRecord {
  id: string
  novel_id: string
  chapter_title: string
  content_hash: string
  format: string
  file_path: string
  duration_seconds: number | null
  created_at: string
}

/* ==================== 任务/合成相关 ==================== */

/** 任务状态 */
export type TaskStatus = 'pending' | 'processing' | 'completed' | 'partial' | 'failed'

/** 章节子任务状态 */
export type ChapterTaskStatus =
  | 'pending'
  | 'annotating'
  | 'synthesizing'
  | 'merging'
  | 'completed'
  | 'failed'
  | 'cached'

/** 章节进度 */
export interface ChapterProgress {
  title: string
  status: ChapterTaskStatus
  output_url: string | null
  duration_seconds: number | null
  error_message: string | null
}

/** 任务详情 */
export interface TaskDetail {
  task_id: string
  novel_id: string
  novel_title: string
  status: TaskStatus
  progress: number
  total_chapters: number
  completed_chapters: number
  failed_chapters: number
  chapters: ChapterProgress[]
  characters_registered: number
  character_analysis: string | null
  created_at: string
  updated_at: string
  error_message?: string
}

/** 任务列表行 */
export interface TaskRow {
  task_id: string
  novel_id: string
  novel_title: string
  status: TaskStatus
  total_chapters: number
  completed_chapters: number
  failed_chapters: number
  created_at: string
  updated_at: string
}

/** 任务进度前端视图 */
export interface TaskProgress {
  totalChapters: number
  completedChapters: number
  failedChapters: number
  chapters: ChapterProgress[]
}

/* ==================== 通知相关 ==================== */

/** 通知项 */
export interface NotificationItem {
  id: string
  novel_id: string
  task_id: string | null
  type:
    | 'task_completed'
    | 'task_failed'
    | 'task_partial'
    | 'chapter_completed'
    | 'chapter_failed'
    | 'chapter_cached'
  title: string
  message: string | null
  data: Record<string, unknown> | null
  is_read: boolean
  created_at: string
}

/* ==================== 音色相关 ==================== */

/** 预置音色 */
export interface VoiceInfo {
  id: string
  name: string
  gender: 'male' | 'female'
  style: string
  language: string
}

/* ==================== TTS 请求 ==================== */

/** TTS 试听请求参数 */
export interface TtsRequest {
  text: string
  voice?: string
  speed?: number
  format?: 'mp3' | 'wav' | 'pcm'
  emotion?: string
}

/* ==================== 上传相关 ==================== */

/** 上传响应数据 */
export interface UploadResult {
  novel_title: string
  chapters: PaginatedList<RawChapter>
}

/** 分析响应数据 */
export interface AnalyzeResult {
  characters: PaginatedList<CharacterPortrait>
  character_count: number
}

/** 异步任务提交响应 */
export interface TaskSubmitResult {
  task_id: string
  task_status: 'pending'
  novel_id: string
  total_chapters: number
}

/** 按需合成提交响应 */
export interface SynthesizeSubmitResult extends TaskSubmitResult {
  chapter_titles: string[]
}

/* ==================== 前端状态 ==================== */

/** 前端应用状态 */
export interface NovelAppState {
  novelTitle: string | null
  novelId: string | null
  chapters: RawChapter[]
  uploadLoading: boolean
  uploadError: string | null
  characters: CharacterPortrait[]
  analyzeLoading: boolean
  analyzeError: string | null
  editedCharacters: Record<string, Partial<CharacterPortrait>>
  selectedCharacter: string | null
  currentTaskId: string | null
  taskStatus: 'idle' | 'submitting' | 'pending' | 'processing' | 'completed' | 'partial' | 'failed'
  taskProgress: TaskProgress | null
  pollError: string | null
  playingChapter: string | null
  unreadCount: number
}
