<template>
  <div class="novel-list-page">
    <div class="page-header">
      <h2 class="page-title">小说列表</h2>
      <el-button type="primary" :icon="Plus" @click="$router.push('/novels/new')">
        上传新小说
      </el-button>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-area">
      <el-skeleton :rows="3" animated />
    </div>

    <!-- 空状态 -->
    <el-empty v-else-if="novels.length === 0" description="暂无小说，快去上传吧" />

    <!-- 小说列表 -->
    <div v-else class="novel-grid">
      <el-card
        v-for="novel in novels"
        :key="novel.id"
        class="novel-card"
        shadow="hover"
        @click="goToDetail(novel.id)"
      >
        <div class="novel-card-body">
          <div class="novel-icon">📖</div>
          <div class="novel-info">
            <h3 class="novel-title">{{ novel.title }}</h3>
            <div class="novel-meta">
              <span>创建: {{ formatDate(novel.createdAt) }}</span>
              <span>更新: {{ formatDate(novel.updatedAt) }}</span>
            </div>
          </div>
        </div>
        <div class="novel-card-actions" @click.stop>
          <el-tooltip content="查看详情" placement="top">
            <el-button :icon="Document" circle size="small" @click="goToDetail(novel.id)" />
          </el-tooltip>
          <el-tooltip content="删除" placement="top">
            <el-button :icon="Delete" circle size="small" type="danger" plain @click="handleDelete(novel)" />
          </el-tooltip>
        </div>
      </el-card>
    </div>

    <!-- 删除确认弹窗 -->
    <el-dialog
      v-model="deleteDialogVisible"
      title="确认删除"
      width="400px"
      :close-on-click-modal="false"
    >
      <p>确定要删除《{{ deletingNovel?.title }}》吗？</p>
      <p class="delete-warning">此操作将级联删除所有章节、角色和音频缓存记录，但不会删除实体音频文件。</p>
      <template #footer>
        <el-button @click="deleteDialogVisible = false">取消</el-button>
        <el-button type="danger" :loading="deleteLoading" @click="confirmDelete">
          确认删除
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
/**
 * 小说列表页面
 * 展示所有已上传小说，支持点击查看详情和删除操作
 */
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Document, Delete } from '@element-plus/icons-vue'
import { listNovels, deleteNovel } from '@/api/novels'
import type { NovelRecord } from '@/types/novels'

const router = useRouter()

/** 小说列表 */
const novels = ref<NovelRecord[]>([])

/** 加载中 */
const loading = ref(false)

/** 删除弹窗可见 */
const deleteDialogVisible = ref(false)

/** 正在删除的小说 */
const deletingNovel = ref<NovelRecord | null>(null)

/** 删除加载中 */
const deleteLoading = ref(false)

/**
 * 加载小说列表
 */
async function loadNovels() {
  loading.value = true
  try {
    const result = await listNovels()
    novels.value = result.novels.list || []
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '加载失败'
    ElMessage.error(msg)
  } finally {
    loading.value = false
  }
}

/**
 * 跳转小说详情
 * @param id - 小说 ID
 */
function goToDetail(id: string) {
  router.push(`/novel-detail?id=${id}`)
}

/**
 * 打开删除确认弹窗
 * @param novel - 要删除的小说
 */
function handleDelete(novel: NovelRecord) {
  deletingNovel.value = novel
  deleteDialogVisible.value = true
}

/**
 * 确认删除
 */
async function confirmDelete() {
  if (!deletingNovel.value) return
  deleteLoading.value = true
  try {
    await deleteNovel(deletingNovel.value.id)
    ElMessage.success(`已删除《${deletingNovel.value.title}》`)
    novels.value = novels.value.filter((n) => n.id !== deletingNovel.value!.id)
    deleteDialogVisible.value = false
    deletingNovel.value = null
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '删除失败'
    ElMessage.error(msg)
  } finally {
    deleteLoading.value = false
  }
}

/**
 * 格式化日期
 * @param dateStr - 日期字符串
 * @returns 格式化日期
 */
function formatDate(dateStr: string): string {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

onMounted(loadNovels)
</script>

<style scoped lang="scss">
.novel-list-page {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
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

.novel-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.novel-card {
  cursor: pointer;
  transition: transform 0.2s;

  &:hover {
    transform: translateY(-1px);
  }

  :deep(.el-card__body) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 20px;
  }
}

.novel-card-body {
  display: flex;
  align-items: center;
  gap: 16px;
  flex: 1;
  min-width: 0;
}

.novel-icon {
  font-size: 32px;
  flex-shrink: 0;
}

.novel-info {
  flex: 1;
  min-width: 0;
}

.novel-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 4px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.novel-meta {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #909399;
}

.novel-card-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
  margin-left: 16px;
}

.delete-warning {
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
}
</style>
