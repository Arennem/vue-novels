<template>
  <div class="novel-detail-page">
    <div class="page-header">
      <el-button text :icon="ArrowLeft" @click="$router.push('/novels')">
        返回列表
      </el-button>
      <h2 class="page-title" v-if="novel">{{ novel.title }}</h2>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-area">
      <el-skeleton :rows="5" animated />
    </div>

    <!-- 错误状态 -->
    <el-result v-else-if="error" icon="error" title="加载失败" :sub-title="error">
      <template #extra>
        <el-button type="primary" @click="loadData">重试</el-button>
      </template>
    </el-result>

    <template v-else>
      <!-- 章节列表 -->
      <el-card class="section-card" shadow="never">
        <template #header>
          <div class="section-header">
            <span>章节列表</span>
            <el-tag size="small">{{ chapters.length }} 章</el-tag>
          </div>
        </template>
        <div v-if="chapters.length === 0" class="empty-section">暂无章节数据</div>
        <div v-else class="chapter-list">
          <div v-for="(ch, i) in chapters" :key="ch.id" class="chapter-item" @click="goToChapter(ch)"><span class="chapter-index">{{ i + 1 }}</span>
            <span class="chapter-title">{{ ch.title }}</span>
            <span class="chapter-length">{{ ch.content?.length ?? 0 }} 字</span>
          </div>
        </div>
      </el-card>

      <!-- 任务历史 -->
      <el-card class="section-card" shadow="never">
        <template #header>
          <div class="section-header">
            <span>任务历史</span>
          </div>
        </template>
        <div v-if="tasks.length === 0" class="empty-section">暂无任务记录</div>
        <div v-else class="task-list">
          <el-card
            v-for="task in tasks"
            :key="task.task_id"
            class="task-card"
            shadow="hover"
            @click="goToResult(task.task_id)"
          >
            <div class="task-card-body">
              <el-tag :type="taskStatusType(task.status)" size="small" effect="dark">
                {{ taskStatusLabel(task.status) }}
              </el-tag>
              <span class="task-time">创建: {{ formatTime(task.created_at) }}</span>
              <span class="task-progress-text">
                {{ task.completed_chapters }}/{{ task.total_chapters }} 章
              </span>
              <el-icon><ArrowRight /></el-icon>
            </div>
          </el-card>
        </div>

        <!-- 合成按钮 -->
        <div class="section-actions" v-if="novelId">
          <el-button type="primary" :icon="VideoCamera" @click="handleSynthesize">
            合成全部章节
          </el-button>
        </div>
      </el-card>

      <!-- 角色管理 -->
      <el-card class="section-card" shadow="never">
        <template #header>
          <div class="section-header">
            <span>角色管理</span>
            <el-tag size="small">{{ characters.length }} 个角色</el-tag>
          </div>
        </template>
        <div v-if="characters.length === 0" class="empty-section">暂无角色数据</div>
        <div v-else class="character-grid">
          <div
            v-for="ch in characters"
            :key="ch.roleName"
            class="character-mini-card"
          >
            <el-avatar :size="36" icon="UserFilled" />
            <div class="char-info">
              <div class="char-name">{{ ch.roleName }}</div>
              <div class="char-voice">{{ ch.baseVoice || '未设置音色' }}</div>
            </div>
          </div>
        </div>
      </el-card>
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * 小说详情页面
 * 展示章节列表、任务历史和角色管理信息
 * 支持按需合成章节、查看任务结果
 */
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, ArrowRight, VideoCamera } from '@element-plus/icons-vue'
import { getNovel, getChapters, synthesizeChapters } from '@/api/novels'
import { listCharacters } from '@/api/characters'
import { listTasks } from '@/api/task'
import type { NovelRecord, ChapterRecord, TaskRow, SpeakerProfile } from '@/types/novels'

const route = useRoute()
const router = useRouter()

/** 小说 ID */
const novelId = computed(() => route.query.id as string)

/** 小说详情 */
const novel = ref<NovelRecord | null>(null)

/** 章节列表 */
const chapters = ref<ChapterRecord[]>([])

/** 任务列表 */
const tasks = ref<TaskRow[]>([])

/** 角色列表 */
const characters = ref<SpeakerProfile[]>([])

/** 加载中 */
const loading = ref(true)

/** 错误信息 */
const error = ref<string | null>(null)

/**
 * 加载所有数据
 */
async function loadData() {
  if (!novelId.value) {
    error.value = '缺少小说 ID'
    loading.value = false
    return
  }

  loading.value = true
  error.value = null

  try {
    const [novelData, chaptersData, tasksData, charactersData] = await Promise.all([
      getNovel(novelId.value).catch(() => null),
      getChapters({ novel_id: novelId.value }).catch(() => null),
      listTasks(novelId.value).catch(() => null),
      listCharacters(novelId.value).catch(() => null),
    ])

    novel.value = novelData
    chapters.value = chaptersData?.chapters.list ?? []
    tasks.value = tasksData?.tasks.list ?? []
    characters.value = charactersData?.characters.list ?? []
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '加载失败'
    error.value = msg
  } finally {
    loading.value = false
  }
}

/**
 * 跳转到结果页面
 * @param taskId - 任务 ID
 */
function goToResult(taskId: string) {
  router.push(`/result?task_id=${taskId}`)
}

/**
 * 跳转到章节详情页
 * @param ch - 章节记录
 */
function goToChapter(ch: ChapterRecord) {
  router.push(`/chapter-detail?novel_id=${novelId.value}&chapter_id=${ch.id}`)
}

/**
 * 合成全部章节
 */
async function handleSynthesize() {
  if (!novelId.value) return
  try {
    const result = await synthesizeChapters({
      novel_id: novelId.value,
      all: true,
    })
    ElMessage.success('合成任务已提交')
    router.push(`/result?task_id=${result.task_id}`)
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '提交失败'
    ElMessage.error(msg)
  }
}

/**
 * 获取任务状态标签类型
 */
function taskStatusType(status: string): 'success' | 'warning' | 'danger' | 'info' {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'info'> = {
    completed: 'success',
    partial: 'warning',
    failed: 'danger',
  }
  return map[status] ?? 'info'
}

/**
 * 获取任务状态中文标签
 */
function taskStatusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: '等待中',
    processing: '处理中',
    completed: '已完成',
    partial: '部分完成',
    failed: '失败',
  }
  return map[status] ?? status
}

/**
 * 格式化时间
 */
function formatTime(dateStr: string): string {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

onMounted(loadData)
</script>

<style scoped lang="scss">
.novel-detail-page {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
}

.page-title {
  font-size: 22px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.loading-area {
  padding: 40px;
  background: #fff;
  border-radius: 8px;
}

.section-card {
  margin-bottom: 20px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
}

.empty-section {
  padding: 32px;
  text-align: center;
  color: #909399;
  font-size: 14px;
}

.chapter-list {
  max-height: 300px;
  overflow-y: auto;
}

.chapter-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid #f5f5f5;
  font-size: 13px;

  &:last-child {
    border-bottom: none;
  }
}

.chapter-index {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #ecf5ff;
  color: #409eff;
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
}

.chapter-title {
  flex: 1;
  color: #303133;
}

.chapter-length {
  color: #909399;
  font-size: 12px;
}

.task-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.task-card {
  cursor: pointer;

  :deep(.el-card__body) {
    padding: 14px 16px;
  }
}

.task-card-body {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
}

.task-time {
  color: #909399;
  flex: 1;
}

.task-progress-text {
  color: #606266;
  font-weight: 500;
}

.section-actions {
  margin-top: 16px;
  text-align: center;
}

.character-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
}

.character-mini-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border-radius: 8px;
  border: 1px solid #ebeef5;
  transition: all 0.2s;

  &:hover {
    border-color: #409eff;
    background: #ecf5ff;
  }
}

.char-info {
  flex: 1;
  min-width: 0;
}

.char-name {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
}

.char-voice {
  font-size: 12px;
  color: #909399;
}
</style>







