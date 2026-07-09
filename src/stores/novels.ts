/**
 * Cloud Novels 全局状态管理
 * 管理上传、分析、编辑、合成全流程状态
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  RawChapter,
  CharacterPortrait,
  TaskProgress,
  ChapterProgress,
} from '@/types/novels'

export const useNovelsStore = defineStore('novels', () => {
  /* ==================== 当前小说信息 ==================== */

  /** 当前小说标题 */
  const novelTitle = ref<string | null>(null)

  /** 当前小说 ID（从 convert/synthesize 响应中获得） */
  const novelId = ref<string | null>(null)

  /* ==================== 上传阶段 ==================== */

  /** 上传后识别的章节列表 */
  const chapters = ref<RawChapter[]>([])

  /** 上传加载中 */
  const uploadLoading = ref(false)

  /** 上传错误信息 */
  const uploadError = ref<string | null>(null)

  /* ==================== 分析阶段 ==================== */

  /** 分析得到的角色画像 */
  const characters = ref<CharacterPortrait[]>([])

  /** 分析加载中 */
  const analyzeLoading = ref(false)

  /** 分析错误信息 */
  const analyzeError = ref<string | null>(null)

  /* ==================== 编辑阶段 ==================== */

  /** 已编辑的角色画像（key 为角色名） */
  const editedCharacters = ref<Record<string, Partial<CharacterPortrait>>>({})

  /** 当前选中的角色名 */
  const selectedCharacter = ref<string | null>(null)

  /* ==================== 合成阶段 ==================== */

  /** 当前任务 ID */
  const currentTaskId = ref<string | null>(null)

  /** 任务状态 */
  const taskStatus = ref<
    'idle' | 'submitting' | 'pending' | 'processing' | 'completed' | 'partial' | 'failed'
  >('idle')

  /** 任务进度 */
  const taskProgress = ref<TaskProgress | null>(null)

  /** 轮询错误 */
  const pollError = ref<string | null>(null)

  /* ==================== 音频播放 ==================== */

  /** 当前正在播放的章节标题 */
  const playingChapter = ref<string | null>(null)

  /* ==================== 通知 ==================== */

  /** 未读通知数 */
  const unreadCount = ref(0)

  /* ==================== 计算属性 ==================== */

  /** 当前上传+分析总加载状态 */
  const isUploadingOrAnalyzing = computed(
    () => uploadLoading.value || analyzeLoading.value,
  )

  /** 当前选中的角色完整数据 */
  const selectedCharacterData = computed<CharacterPortrait | null>(() => {
    if (!selectedCharacter.value) return null
    const original = characters.value.find(
      (c) => c.name === selectedCharacter.value,
    )
    if (!original) return null
    const edits = editedCharacters.value[selectedCharacter.value] ?? {}
    return { ...original, ...edits } as CharacterPortrait
  })

  /** 任务进度百分比 */
  const taskProgressPercent = computed(() => {
    if (!taskProgress.value || taskProgress.value.totalChapters === 0) return 0
    return Math.round(
      (taskProgress.value.completedChapters / taskProgress.value.totalChapters) * 100,
    )
  })

  /** 任务是否正在进行中 */
  const isTaskRunning = computed(
    () =>
      taskStatus.value === 'submitting' ||
      taskStatus.value === 'pending' ||
      taskStatus.value === 'processing',
  )

  /** 任务是否已完成（含部分完成） */
  const isTaskFinished = computed(
    () =>
      taskStatus.value === 'completed' ||
      taskStatus.value === 'partial' ||
      taskStatus.value === 'failed',
  )

  /* ==================== 方法 ==================== */

  /**
   * 重置上传阶段状态
   */
  function resetUpload() {
    novelTitle.value = null
    novelId.value = null
    chapters.value = []
    uploadLoading.value = false
    uploadError.value = null
    characters.value = []
    analyzeLoading.value = false
    analyzeError.value = null
    editedCharacters.value = {}
    selectedCharacter.value = null
  }

  /**
   * 重置合成阶段状态
   */
  function resetTask() {
    currentTaskId.value = null
    taskStatus.value = 'idle'
    taskProgress.value = null
    pollError.value = null
    playingChapter.value = null
  }

  /**
   * 重置所有状态
   */
  function resetAll() {
    resetUpload()
    resetTask()
    unreadCount.value = 0
  }

  /**
   * 从任务详情更新进度
   * @param detail - 任务详情（来自 API）
   */
  function updateProgressFromTask(detail: {
    status: string
    total_chapters: number
    completed_chapters: number
    failed_chapters: number
    chapters: ChapterProgress[]
  }) {
    taskStatus.value = detail.status as typeof taskStatus.value
    taskProgress.value = {
      totalChapters: detail.total_chapters,
      completedChapters: detail.completed_chapters,
      failedChapters: detail.failed_chapters,
      chapters: detail.chapters,
    }
  }

  return {
    // 状态
    novelTitle,
    novelId,
    chapters,
    uploadLoading,
    uploadError,
    characters,
    analyzeLoading,
    analyzeError,
    editedCharacters,
    selectedCharacter,
    currentTaskId,
    taskStatus,
    taskProgress,
    pollError,
    playingChapter,
    unreadCount,
    // 计算属性
    isUploadingOrAnalyzing,
    selectedCharacterData,
    taskProgressPercent,
    isTaskRunning,
    isTaskFinished,
    // 方法
    resetUpload,
    resetTask,
    resetAll,
    updateProgressFromTask,
  }
})
