<template>
  <div class="result-page">
    <div class="page-header">
      <el-button text :icon="ArrowLeft" @click="goBack">返回</el-button>
      <h2 class="page-title">合成结果</h2>
    </div>

    <!-- 任务提交中 -->
    <div v-if="pollStatus === 'submitting'" class="status-area">
      <el-skeleton :rows="3" animated />
      <p class="status-text">正在提交合成任务...</p>
    </div>

    <!-- 等待/处理中 -->
    <div v-else-if="pollStatus === 'pending' || pollStatus === 'processing'" class="status-area">
      <TaskProgress
        :status="pollStatus"
        :progress="store.taskProgress"
        :show-chapter-list="true"
      />
      <p class="status-text" v-if="pollStatus === 'pending'">任务已提交，等待处理...</p>
      <p class="status-text" v-else>正在合成，请稍候...</p>
    </div>

    <!-- 任务完成 -->
    <div v-else-if="pollStatus === 'completed' || pollStatus === 'partial'" class="result-area">
      <el-alert
        :title="pollStatus === 'completed' ? '合成完成！' : '部分完成'"
        :type="pollStatus === 'completed' ? 'success' : 'warning'"
        show-icon
        class="result-alert"
      >
        <template #default>
          <p>
            已完成 {{ store.taskProgress?.completedChapters ?? 0 }} /
            {{ store.taskProgress?.totalChapters ?? 0 }} 章
            <template v-if="store.taskProgress?.failedChapters">
              ，{{ store.taskProgress.failedChapters }} 章失败
            </template>
          </p>
        </template>
      </el-alert>

      <!-- 章节音频列表 -->
      <div class="chapter-audio-list" v-if="taskDetail?.chapters">
        <el-card
          v-for="ch in taskDetail.chapters"
          :key="ch.title"
          class="chapter-audio-card"
          shadow="never"
        >
          <div class="chapter-audio-body">
            <!-- 状态图标 -->
            <el-icon v-if="ch.status === 'completed'" :size="20" color="#67c23a">
              <CircleCheck />
            </el-icon>
            <el-icon v-else-if="ch.status === 'cached'" :size="20" color="#909399">
              <Lightning />
            </el-icon>
            <el-icon v-else-if="ch.status === 'failed'" :size="20" color="#f56c6c">
              <CircleClose />
            </el-icon>

            <div class="chapter-info">
              <span class="chapter-title-text">{{ ch.title }}</span>
              <span v-if="ch.duration_seconds" class="chapter-duration">
                {{ formatDuration(ch.duration_seconds) }}
              </span>
              <span v-if="ch.status === 'cached'" class="cache-tag">缓存</span>
            </div>

            <!-- 播放按钮 -->
            <template v-if="ch.status === 'completed' || ch.status === 'cached'">
              <AudioPlayer
                v-if="currentPlaying === ch.title"
                :audio-url="getAudioUrl(ch.output_url)"
                @ended="currentPlaying = null"
              />
              <el-button
                v-else
                :icon="VideoPlay"
                circle
                type="primary"
                plain
                @click="currentPlaying = ch.title"
              />
            </template>

            <!-- 失败错误信息 -->
            <el-tooltip v-if="ch.status === 'failed' && ch.error_message" :content="ch.error_message">
              <el-tag type="danger" size="small">失败</el-tag>
            </el-tooltip>
          </div>
        </el-card>
      </div>
    </div>

    <!-- 全部失败 -->
    <div v-else-if="pollStatus === 'failed'" class="status-area">
      <el-result icon="error" title="合成失败" sub-title="所有章节均合成失败，请检查后重试">
        <template #extra>
          <el-button type="primary" @click="handleRetry">重试</el-button>
          <el-button @click="goBack">返回编辑</el-button>
        </template>
      </el-result>
      <div v-if="errorMsg" class="error-detail">
        <el-alert :title="errorMsg" type="error" show-icon :closable="false" />
      </div>
    </div>

    <!-- 轮询错误 -->
    <div v-else-if="pollError" class="status-area">
      <el-result icon="error" title="查询失败" :sub-title="pollError">
        <template #extra>
          <el-button type="primary" @click="startPolling">重试</el-button>
        </template>
      </el-result>
    </div>

    <!-- 操作按钮 -->
    <div v-if="isFinished" class="action-bar">
      <el-button :icon="Download" @click="handleDownloadAll" :disabled="!hasAudio">
        下载全部
      </el-button>
      <el-button :icon="Edit" @click="goToAnalyze">返回编辑</el-button>
      <el-button type="primary" :icon="Refresh" @click="handleReConvert" :loading="reConverting">
        重新合成
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 合成结果页面（/result?task_id=xxx）
 * 轮询任务进度，展示逐章状态，支持播放和下载音频
 * 使用 SSE 优先，降级为轮询
 */
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  ArrowLeft,
  VideoPlay,
  CircleCheck,
  CircleClose,
  Lightning,
  Download,
  Edit,
  Refresh,
} from '@element-plus/icons-vue'
import { useNovelsStore } from '@/stores/novels'
import { getTaskDetail, pollTask, subscribeTaskSSE } from '@/api/task'
import { convertNovel } from '@/api/novels'
import { getAudioUrl } from '@/api/audio'
import type { TaskDetail, TaskStatus } from '@/types/novels'
import TaskProgress from './components/TaskProgress.vue'
import AudioPlayer from './components/AudioPlayer.vue'

const route = useRoute()
const router = useRouter()
const store = useNovelsStore()

/* ==================== 状态 ==================== */

/** 任务详情 */
const taskDetail = ref<TaskDetail | null>(null)

/** 当前轮询/SSE 状态 */
const pollStatus = ref<
  'idle' | 'submitting' | 'pending' | 'processing' | 'completed' | 'partial' | 'failed'
>('idle')

/** 轮询错误 */
const pollError = ref<string | null>(null)

/** 当前播放的章节标题 */
const currentPlaying = ref<string | null>(null)

/** 重新合成中 */
const reConverting = ref(false)

/** 轮询关闭函数 */
let stopPolling: (() => void) | null = null

/** 错误信息 */
const errorMsg = computed(() => {
  return taskDetail.value?.error_message || null
})

/** 是否有音频可下载 */
const hasAudio = computed(() => {
  return taskDetail.value?.chapters?.some(
    (ch) => ch.output_url && (ch.status === 'completed' || ch.status === 'cached'),
  ) ?? false
})

/** 任务是否已完成 */
const isFinished = computed(() =>
  ['completed', 'partial', 'failed'].includes(pollStatus.value),
)

/* ==================== 方法 ==================== */

/**
 * 开始轮询/SSE
 */
async function startPolling() {
  const taskId = route.query.task_id as string
  if (!taskId) {
    pollError.value = '缺少任务 ID'
    return
  }

  pollStatus.value = 'pending'
  pollError.value = null

  // 尝试 SSE
  stopPolling = subscribeTaskSSE(
    taskId,
    (data) => {
      taskDetail.value = data
      store.updateProgressFromTask(data)
      pollStatus.value = data.status as typeof pollStatus.value
    },
    () => {
      // SSE 失败自动降级为轮询，无需额外操作
    },
  )
}

/**
 * 处理进度回调（轮询模式备用）
 */
function onPollProgress(task: TaskDetail) {
  taskDetail.value = task
  store.updateProgressFromTask(task)
  pollStatus.value = task.status as typeof pollStatus.value
}

/**
 * 下载全部音频
 */
function handleDownloadAll() {
  if (!taskDetail.value?.chapters) return

  const audioChapters = taskDetail.value.chapters.filter(
    (ch) => ch.output_url && (ch.status === 'completed' || ch.status === 'cached'),
  )

  if (audioChapters.length === 0) {
    ElMessage.warning('暂无可用音频')
    return
  }

  // 逐一下载（或打开在新标签页）
  audioChapters.forEach((ch, index) => {
    const url = getAudioUrl(ch.output_url)
    if (url) {
      // 延迟触发，避免浏览器拦截多个弹窗
      setTimeout(() => {
        window.open(url, '_blank')
      }, index * 300)
    }
  })

  ElMessage.success(`正在下载 ${audioChapters.length} 个音频文件`)
}

/**
 * 返回编辑
 */
function goToAnalyze() {
  router.push('/analyze')
}

/**
 * 返回上一页
 */
function goBack() {
  if (store.novelTitle) {
    router.push('/analyze')
  } else {
    router.push('/novels')
  }
}

/**
 * 重新合成
 */
async function handleReConvert() {
  if (!store.novelTitle || store.chapters.length === 0) {
    ElMessage.warning('缺少小说数据')
    return
  }

  reConverting.value = true
  try {
    const result = await convertNovel({
      novel_title: store.novelTitle,
      chapters: store.chapters.map((ch) => ({ title: ch.title, content: ch.content })),
      output_format: 'mp3',
      merge: false,
    })

    store.currentTaskId = result.task_id
    pollStatus.value = 'submitting'
    router.replace(`/result?task_id=${result.task_id}&novel_id=${result.novel_id}`)
    // 重新开始轮询
    await startPolling()
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '重新合成失败'
    ElMessage.error(msg)
  } finally {
    reConverting.value = false
  }
}

/**
 * 重试（轮询出错时）
 */
function handleRetry() {
  startPolling()
}

/**
 * 格式化时长
 */
function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

/* ==================== 生命周期 ==================== */

onMounted(async () => {
  const taskId = route.query.task_id as string
  if (!taskId) {
    pollError.value = '缺少任务 ID'
    return
  }

  store.currentTaskId = taskId

  // 先查询当前任务状态，如果已完成则直接展示
  try {
    const initial = await getTaskDetail(taskId)
    taskDetail.value = initial
    store.updateProgressFromTask(initial)

    if (['completed', 'partial', 'failed'].includes(initial.status)) {
      pollStatus.value = initial.status as typeof pollStatus.value
    } else {
      // 未完成则开始轮询
      startPolling()
    }
  } catch {
    // 初始查询失败，仍然尝试轮询
    startPolling()
  }
})

onUnmounted(() => {
  stopPolling?.()
})
</script>

<style scoped lang="scss">
.result-page {
  max-width: 800px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.page-title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.status-area {
  padding: 16px 0;
}

.status-text {
  text-align: center;
  font-size: 13px;
  color: #909399;
  margin-top: 12px;
}

.result-alert {
  margin-bottom: 20px;

  p {
    margin: 4px 0;
    font-size: 13px;
  }
}

.chapter-audio-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chapter-audio-card {
  :deep(.el-card__body) {
    padding: 12px 16px;
  }
}

.chapter-audio-body {
  display: flex;
  align-items: center;
  gap: 12px;
}

.chapter-info {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
}

.chapter-title-text {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.chapter-duration {
  font-size: 12px;
  color: #909399;
}

.cache-tag {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 4px;
  background: #f5f7fa;
  color: #909399;
}

.error-detail {
  margin-top: 16px;
}

.action-bar {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}
</style>
