<template>
  <div class="upload-page">
    <h2 class="page-title">上传小说</h2>

    <!-- 小说标题 -->
    <el-form label-position="top" class="upload-form">
      <el-form-item label="小说名称">
        <el-input
          v-model="novelTitle"
          placeholder="输入小说标题"
          :disabled="isAnyLoading"
          clearable
          size="large"
        />
      </el-form-item>

      <!-- 输入方式切换 -->
      <el-form-item label="上传方式">
        <el-radio-group v-model="inputMode" :disabled="isAnyLoading">
          <el-radio-button value="paste">粘贴文本</el-radio-button>
          <el-radio-button value="file">上传文件</el-radio-button>
        </el-radio-group>
      </el-form-item>

      <!-- 粘贴模式 -->
      <el-form-item v-if="inputMode === 'paste'" label="文本内容">
        <el-input
          v-model="content"
          type="textarea"
          :rows="15"
          placeholder="在此粘贴小说文本内容..."
          :disabled="isAnyLoading"
          :maxlength="500000"
          show-word-limit
        />
      </el-form-item>

      <!-- 文件模式 -->
      <el-form-item v-else label="选择文件">
        <el-upload
          ref="uploadRef"
          :auto-upload="false"
          :show-file-list="true"
          :limit="1"
          accept=".txt,.md"
          :on-change="handleFileChange"
          :disabled="isAnyLoading"
        >
          <el-button :icon="Upload" :disabled="isAnyLoading">选择 .txt 文件</el-button>
          <template #tip>
            <div class="upload-tip">支持 .txt 和 .md 格式，文件名将自动作为小说标题</div>
          </template>
        </el-upload>
      </el-form-item>
    </el-form>

    <!-- 章节预览 -->
    <ChapterPreview
      v-if="store.chapters.length > 0"
      :chapters="store.chapters"
      :character-count="store.characters.length || undefined"
      class="preview-section"
    />

    <!-- 操作按钮组 -->
    <div class="action-bar">
      <el-button @click="handleReset" :disabled="isAnyLoading">重置</el-button>
      <div class="action-btn-group">
        <el-button
          type="default"
          size="large"
          :loading="uploadOnlyLoading"
          :disabled="!canSubmit || uploadOnlyLoading"
          icon="UploadFilled"
          @click="handleUploadOnly"
        >
          {{ uploadOnlyLoading ? '上传中...' : '上传' }}
        </el-button>
        <el-button
          type="primary"
          size="large"
          :loading="uploadAnalyzeLoading"
          :disabled="!canSubmit || uploadOnlyLoading"
          icon="MagicStick"
          @click="handleUploadAndAnalyze"
        >
          {{ uploadAnalyzeLoading ? '分析角色中...' : '上传并分析角色' }}
        </el-button>
        <el-button
          type="success"
          size="large"
          :loading="uploadConvertLoading"
          :disabled="!canSubmit || uploadOnlyLoading"
          icon="Headset"
          @click="handleUploadAndConvert"
        >
          {{ uploadConvertLoading ? '提交合成中...' : '上传并生成音频' }}
        </el-button>
      </div>
    </div>

    <!-- 进度提示 -->
    <div v-if="isAnyLoading" class="progress-tip">
      <el-progress
        :percentage="uploadAnalyzeLoading ? 60 : uploadConvertLoading ? 50 : 30"
        :stroke-width="8"
        :text-inside="true"
        :status="uploadAnalyzeLoading || uploadConvertLoading ? 'warning' : undefined"
      />
      <p class="tip-text">
        <template v-if="uploadAnalyzeLoading">正在分析角色画像（约 10-30 秒）...</template>
        <template v-else-if="uploadConvertLoading">正在提交合成任务...</template>
        <template v-else>正在上传文本...</template>
      </p>
    </div>

    <!-- 错误提示 -->
    <el-alert
      v-if="errorMsg"
      :title="errorMsg"
      type="error"
      show-icon
      closable
      class="error-alert"
      @close="errorMsg = ''"
    />

    <!-- 上传成功后提示 -->
    <el-alert
      v-if="uploadSuccess"
      :title="uploadOnlySuccess ? '上传完成！' : uploadConvertSuccess ? '合成任务已提交！' : '上传并分析完成！'"
      :type="uploadConvertSuccess ? 'warning' : 'success'"
      show-icon
      class="success-alert"
    >
      <template #default>
        <p>已识别 {{ store.chapters.length }} 章{{ store.characters.length ? `，${store.characters.length} 个角色` : '' }}</p>
        <template v-if="uploadOnlySuccess">
          <el-button type="primary" link @click="handleUploadAndAnalyze">继续分析角色 →</el-button>
        </template>
        <template v-else-if="uploadConvertSuccess && taskId">
          <el-button type="primary" link @click="goToResult">查看合成进度 →</el-button>
        </template>
        <template v-else>
          <el-button type="primary" link @click="goToAnalyze">前往编辑角色 →</el-button>
        </template>
      </template>
    </el-alert>
  </div>
</template>

<script setup lang="ts">
/**
 * 上传小说页面
 * 支持三种上传模式：
 *   1. 仅上传 — 解析章节后停止
 *   2. 上传并分析角色 — 上传后自动角色分析
 *   3. 上传并生成音频 — 上传后提交完整合成管线
 * 支持粘贴文本和上传文件两种输入方式
 */
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { UploadFilled, MagicStick, Headset } from '@element-plus/icons-vue'
import type { UploadInstance, UploadProps } from 'element-plus'
import { useNovelsStore } from '@/stores/novels'
import { uploadNovel, uploadNovelFile, analyzeCharacters, convertNovel } from '@/api/novels'
import ChapterPreview from './components/ChapterPreview.vue'

const router = useRouter()
const store = useNovelsStore()

/** 小说标题 */
const novelTitle = ref('')

/** 文本内容（粘贴模式） */
const content = ref('')

/** 输入模式：粘贴/文件 */
const inputMode = ref<'paste' | 'file'>('paste')

/** 上传文件引用 */
const uploadRef = ref<UploadInstance>()

/** 选中的文件 */
const selectedFile = ref<File | null>(null)

/* ==================== 三种操作的独立加载状态 ==================== */

/** 仅上传加载中 */
const uploadOnlyLoading = ref(false)

/** 上传 + 分析角色加载中 */
const uploadAnalyzeLoading = ref(false)

/** 上传 + 合成音频加载中 */
const uploadConvertLoading = ref(false)

/** 错误信息 */
const errorMsg = ref('')

/** 上传成功标志（任意模式） */
const uploadSuccess = ref(false)

/** 是否为仅上传模式的成功 */
const uploadOnlySuccess = ref(false)

/** 是否为上传 + 合成模式的成功 */
const uploadConvertSuccess = ref(false)

/** 合成任务 ID */
const taskId = ref<string | null>(null)

/** 合成任务小说 ID */
const novelId = ref<string | null>(null)

/** 是否任一操作进行中 */
const isAnyLoading = computed(
  () => uploadOnlyLoading.value || uploadAnalyzeLoading.value || uploadConvertLoading.value,
)

/** 是否可以提交 */
const canSubmit = computed(() => {
  if (!novelTitle.value.trim()) return false
  if (inputMode.value === 'paste') return content.value.trim().length > 0
  return selectedFile.value !== null
})

/* ==================== 公共上传逻辑 ==================== */

/**
 * 上传文本或文件，返回上传结果
 */
async function doUpload() {
  const title = novelTitle.value.trim()
  if (inputMode.value === 'paste') {
    return uploadNovel(title, content.value)
  } else if (selectedFile.value) {
    return uploadNovelFile(title, selectedFile.value)
  }
  throw new Error('请选择上传方式')
}

/* ==================== 模式 1：仅上传 ==================== */

async function handleUploadOnly() {
  if (!canSubmit.value || isAnyLoading.value) return

  errorMsg.value = ''
  uploadSuccess.value = false
  uploadOnlySuccess.value = false
  uploadConvertSuccess.value = false

  try {
    uploadOnlyLoading.value = true
    store.uploadLoading = true

    const result = await doUpload()
    store.novelTitle = result.novel_title
    store.chapters = result.chapters.list
    store.characters = []

    uploadOnlySuccess.value = true
    uploadSuccess.value = true
    ElMessage.success('上传完成！')
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '上传失败'
    errorMsg.value = msg
    ElMessage.error(msg)
  } finally {
    uploadOnlyLoading.value = false
    store.uploadLoading = false
  }
}

/* ==================== 模式 2：上传 + 分析角色 ==================== */

async function handleUploadAndAnalyze() {
  if (!canSubmit.value || uploadOnlyLoading.value || uploadConvertLoading.value) return

  errorMsg.value = ''
  uploadSuccess.value = false
  uploadOnlySuccess.value = false
  uploadConvertSuccess.value = false

  try {
    // 1. 上传
    uploadAnalyzeLoading.value = true
    store.uploadLoading = true

    const uploadResult = await doUpload()
    store.novelTitle = uploadResult.novel_title
    store.chapters = uploadResult.chapters.list

    // 2. 分析角色
    store.uploadLoading = false
    store.analyzeLoading = true

    const analyzeResult = await analyzeCharacters(
      uploadResult.novel_title,
      store.chapters,
    )

    store.characters = analyzeResult.characters.list
    store.analyzeLoading = false
    uploadSuccess.value = true

    ElMessage.success('上传并分析完成！')

    // 3. 自动跳转到角色编辑页
    setTimeout(() => {
      router.push('/analyze')
    }, 1500)
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '操作失败'
    errorMsg.value = msg
    ElMessage.error(msg)
  } finally {
    uploadAnalyzeLoading.value = false
    store.uploadLoading = false
    store.analyzeLoading = false
  }
}

/* ==================== 模式 3：上传 + 生成音频 ==================== */

async function handleUploadAndConvert() {
  if (!canSubmit.value || uploadOnlyLoading.value || uploadAnalyzeLoading.value) return

  errorMsg.value = ''
  uploadSuccess.value = false
  uploadOnlySuccess.value = false
  uploadConvertSuccess.value = false

  try {
    // 1. 上传
    uploadConvertLoading.value = true
    store.uploadLoading = true

    const uploadResult = await doUpload()
    store.novelTitle = uploadResult.novel_title
    store.chapters = uploadResult.chapters.list

    // 2. 提交合成任务
    store.uploadLoading = false

    const convertResult = await convertNovel({
      novel_title: uploadResult.novel_title,
      chapters: store.chapters.map((ch) => ({ title: ch.title, content: ch.content })),
      output_format: 'mp3',
      merge: false,
    })

    taskId.value = convertResult.task_id
    novelId.value = convertResult.novel_id
    store.currentTaskId = convertResult.task_id
    store.novelId = convertResult.novel_id

    uploadConvertSuccess.value = true
    uploadSuccess.value = true

    ElMessage.success('合成任务已提交！')
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '操作失败'
    errorMsg.value = msg
    ElMessage.error(msg)
  } finally {
    uploadConvertLoading.value = false
    store.uploadLoading = false
  }
}

/**
 * 跳转到合成结果页
 */
function goToResult() {
  const query: Record<string, string> = { task_id: taskId.value! }
  if (novelId.value) query.novel_id = novelId.value
  router.push({ path: '/result', query })
}

/**
 * 重置所有输入
 */
function handleReset() {
  novelTitle.value = ''
  content.value = ''
  selectedFile.value = null
  inputMode.value = 'paste'
  errorMsg.value = ''
  uploadSuccess.value = false
  uploadOnlySuccess.value = false
  uploadConvertSuccess.value = false
  taskId.value = null
  novelId.value = null
  uploadRef.value?.clearFiles()
  store.resetUpload()
}

/**
 * 手动跳转到角色编辑页
 */
function goToAnalyze() {
  router.push('/analyze')
}

// 切换输入模式时清空文件
watch(inputMode, () => {
  selectedFile.value = null
  uploadRef.value?.clearFiles()
})

/**
 * 处理文件选择
 */
const handleFileChange: UploadProps['onChange'] = (uploadFile) => {
  selectedFile.value = uploadFile.raw as File

  // 自动用文件名填充小说标题
  if (selectedFile.value && !novelTitle.value.trim()) {
    const name = selectedFile.value.name
    // 去掉扩展名
    novelTitle.value = name.replace(/\.(txt|md)$/i, '')
  }
}
</script>

<style scoped lang="scss">
.upload-page {
  max-width: 800px;
  margin: 0 auto;
}

.page-title {
  font-size: 22px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 24px;
}

.upload-form {
  background: #fff;
  padding: 24px;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.upload-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.preview-section {
  margin-top: 20px;
}

.action-bar {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  margin-top: 24px;
}

.action-btn-group {
  display: flex;
  gap: 8px;
}

.progress-tip {
  margin-top: 20px;
  text-align: center;
}

.tip-text {
  margin-top: 8px;
  font-size: 13px;
  color: #909399;
}

.error-alert {
  margin-top: 16px;
}

.success-alert {
  margin-top: 16px;

  p {
    margin: 4px 0;
    font-size: 13px;
  }
}
</style>
