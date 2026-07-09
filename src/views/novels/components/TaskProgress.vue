<template>
  <div class="task-progress">
    <!-- 状态标签 -->
    <div class="progress-header">
      <el-tag v-if="status === 'pending'" type="info" effect="dark">等待中</el-tag>
      <el-tag v-else-if="status === 'processing'" type="warning" effect="dark">
        <el-icon class="is-loading"><Loading /></el-icon>
        处理中
      </el-tag>
      <el-tag v-else-if="status === 'completed'" type="success" effect="dark">已完成</el-tag>
      <el-tag v-else-if="status === 'partial'" type="warning" effect="dark">部分完成</el-tag>
      <el-tag v-else-if="status === 'failed'" type="danger" effect="dark">失败</el-tag>

      <span class="progress-text" v-if="progress">
        已完成 {{ progress.completedChapters }} / {{ progress.totalChapters }} 章
      </span>
    </div>

    <!-- 进度条 -->
    <el-progress
      v-if="showProgressBar"
      :percentage="percent"
      :status="progressStatus"
      :stroke-width="12"
      :text-inside="true"
    />

    <!-- 逐章状态列表 -->
    <div v-if="showChapterList && progress?.chapters.length" class="chapter-list">
      <div
        v-for="ch in progress.chapters"
        :key="ch.title"
        class="chapter-row"
      >
        <el-icon v-if="ch.status === 'pending' || ch.status === 'pending'" :size="16" color="#c0c4cc">
          <Clock />
        </el-icon>
        <el-icon v-else-if="ch.status === 'annotating' || ch.status === 'synthesizing' || ch.status === 'merging'" class="is-loading" :size="16" color="#e6a23c">
          <Loading />
        </el-icon>
        <el-icon v-else-if="ch.status === 'completed'" :size="16" color="#67c23a">
          <CircleCheck />
        </el-icon>
        <el-icon v-else-if="ch.status === 'cached'" :size="16" color="#909399">
          <Lightning />
        </el-icon>
        <el-icon v-else-if="ch.status === 'failed'" :size="16" color="#f56c6c">
          <CircleClose />
        </el-icon>

        <span class="chapter-title">{{ ch.title }}</span>

        <span v-if="ch.duration_seconds" class="chapter-duration">
          {{ formatDuration(ch.duration_seconds) }}
        </span>

        <span v-if="ch.status === 'failed' && ch.error_message" class="chapter-error" :title="ch.error_message">
          失败
        </span>

        <span v-else-if="ch.status === 'cached'" class="chapter-cache-tag">缓存</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 任务进度展示组件
 * 显示状态标签、总体进度条、逐章进度列表
 */
import { computed } from 'vue'
import {
  Loading,
  Clock,
  CircleCheck,
  CircleClose,
  Lightning,
} from '@element-plus/icons-vue'
import type { TaskProgress, TaskStatus } from '@/types/novels'

const props = withDefaults(
  defineProps<{
    /** 任务状态 */
    status: TaskStatus | 'idle'
    /** 进度数据 */
    progress: TaskProgress | null
    /** 是否显示逐章列表 */
    showChapterList?: boolean
  }>(),
  {
    showChapterList: true,
  },
)

/** 进度百分比 */
const percent = computed(() => {
  if (!props.progress || props.progress.totalChapters === 0) return 0
  return Math.round(
    (props.progress.completedChapters / props.progress.totalChapters) * 100,
  )
})

/** 进度条状态 */
const progressStatus = computed<'success' | 'exception' | 'warning' | undefined>(() => {
  if (props.status === 'completed') return 'success'
  if (props.status === 'failed') return 'exception'
  if (props.status === 'partial') return 'warning'
  return undefined
})

/** 是否显示进度条 */
const showProgressBar = computed(
  () => props.progress && props.progress.totalChapters > 0 && props.status !== 'idle',
)

/**
 * 格式化时长
 * @param seconds - 秒数
 * @returns mm:ss 格式
 */
function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}
</script>

<style scoped lang="scss">
.task-progress {
  padding: 16px;
  background: #fff;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.progress-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.progress-text {
  font-size: 13px;
  color: #606266;
}

.chapter-list {
  margin-top: 12px;
  max-height: 400px;
  overflow-y: auto;
}

.chapter-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid #f5f5f5;
  font-size: 13px;

  &:last-child {
    border-bottom: none;
  }
}

.chapter-title {
  flex: 1;
  color: #303133;
}

.chapter-duration {
  font-size: 12px;
  color: #909399;
  flex-shrink: 0;
}

.chapter-error {
  font-size: 12px;
  color: #f56c6c;
  cursor: help;
}

.chapter-cache-tag {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 4px;
  background: #f5f7fa;
  color: #909399;
}
</style>
