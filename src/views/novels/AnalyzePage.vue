<template>
  <div class="analyze-page">
    <!-- 顶部导航 -->
    <div class="page-header">
      <el-button text :icon="ArrowLeft" @click="goBack">返回</el-button>
      <h2 class="page-title">{{ store.novelTitle || '角色编辑' }} · 角色编辑</h2>
    </div>

    <div v-if="store.characters.length === 0" class="empty-state">
      <el-empty description="暂无角色数据，请先上传小说">
        <el-button type="primary" @click="$router.push('/novels/new')">去上传</el-button>
      </el-empty>
    </div>

    <div v-else class="analyze-layout">
      <!-- 左侧：角色列表 -->
      <div class="character-sidebar">
        <div class="sidebar-header">
          <span>角色列表</span>
          <el-tag size="small" type="primary">{{ store.characters.length }}</el-tag>
        </div>
        <div class="character-list">
          <CharacterCard
            v-for="ch in store.characters"
            :key="ch.name"
            :character="ch"
            :is-active="store.selectedCharacter === ch.name"
            @select="handleSelectCharacter"
          />
        </div>
      </div>

      <!-- 右侧：编辑面板 -->
      <div class="editor-panel" v-if="currentCharacter">
        <h3 class="editor-title">编辑面板: {{ currentCharacter.name }}</h3>

        <el-form label-position="top" size="default" class="editor-form">
          <!-- 基本字段 -->
          <el-row :gutter="16">
            <el-col :span="8">
              <el-form-item label="角色名">
                <el-input v-model="currentCharacter.name" disabled />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="性别">
                <el-select v-model="currentCharacter.gender" class="full-width">
                  <el-option label="男" value="male" />
                  <el-option label="女" value="female" />
                  <el-option label="未知" value="unknown" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="年龄">
                <el-input v-model="currentCharacter.age" placeholder="如: 二十二岁" />
              </el-form-item>
            </el-col>
          </el-row>

          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="身高">
                <el-input v-model="currentCharacter.height" placeholder="如: 178cm" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="体态">
                <el-input v-model="currentCharacter.build" placeholder="如: 健壮" />
              </el-form-item>
            </el-col>
          </el-row>

          <!-- 性格标签 -->
          <el-form-item label="性格标签">
            <PersonalityTags v-model="currentCharacter.personality" />
          </el-form-item>

          <!-- 声音描述（关键字段） -->
          <el-form-item
            label="声音描述（关键）"
            class="key-field"
          >
            <el-input
              v-model="currentCharacter.voice_description"
              type="textarea"
              :rows="3"
              placeholder="描述角色的声音特征，如：低沉浑厚的青年男声，略带磁性，语气沉稳有力"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>

          <!-- 说话风格 -->
          <el-form-item label="说话风格">
            <el-input
              v-model="currentCharacter.speaking_style"
              type="textarea"
              :rows="2"
              placeholder="如：语速中等，吐字清晰，说话干脆利落"
              maxlength="300"
              show-word-limit
            />
          </el-form-item>

          <!-- voice_prompt (CosyVoice prompt) -->
          <el-form-item label="voice_prompt（用于 CosyVoice 音色设计）">
            <el-input
              v-model="currentCharacter.voice_prompt"
              type="textarea"
              :rows="3"
              placeholder="实际发送给 CosyVoice 的 prompt 文本"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>

          <!-- 预置音色 + 试听 -->
          <el-form-item label="预置音色">
            <div class="voice-preview-row">
              <el-select
                v-model="selectedVoice"
                placeholder="选择预置音色"
                :loading="voicesLoading"
                class="voice-select"
              >
                <el-option
                  v-for="v in voices"
                  :key="v.id"
                  :label="`${v.name}（${v.style}）`"
                  :value="v.id"
                >
                  <span>{{ v.name }}</span>
                  <span class="voice-style">（{{ v.style }}）</span>
                </el-option>
              </el-select>
              <el-button
                :icon="VideoCameraFilled"
                :loading="ttsLoading"
                :disabled="!selectedVoice || !ttsTestText.trim()"
                @click="handleTtsTest"
              >
                试听
              </el-button>
            </div>
          </el-form-item>

          <!-- TTS 测试文本 -->
          <el-form-item label="试听文本">
            <el-input
              v-model="ttsTestText"
              type="textarea"
              :rows="2"
              placeholder="输入试听的文本内容，默认为角色的一句台词"
            />
          </el-form-item>

          <!-- TTS 播放器 -->
          <div v-if="ttsAudioUrl" class="tts-player">
            <AudioPlayer :audio-url="ttsAudioUrl" />
          </div>

          <!-- 角色简介 -->
          <el-form-item label="角色简介">
            <el-input
              v-model="currentCharacter.backstory_summary"
              type="textarea"
              :rows="3"
              placeholder="角色的背景故事简介"
              maxlength="1000"
              show-word-limit
            />
          </el-form-item>
        </el-form>

        <!-- 操作按钮 -->
        <div class="editor-actions">
          <el-button @click="handleCancel">取消</el-button>
          <el-button type="primary" size="large" :loading="converting" @click="handleConfirmSynthesize">
            确认并合成
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 角色编辑页面（/analyze）
 * 展示角色列表和编辑面板，支持编辑角色画像、试听和提交合成
 * 数据从 Pinia store 获取（由上传页传递）
 */
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, VideoCameraFilled } from '@element-plus/icons-vue'
import { useNovelsStore } from '@/stores/novels'
import { convertNovel } from '@/api/novels'
import { listVoices } from '@/api/voices'
import { synthesizeTts } from '@/api/tts'
import { getAudioUrl } from '@/api/audio'
import type { CharacterPortrait, VoiceInfo } from '@/types/novels'
import CharacterCard from './components/CharacterCard.vue'
import PersonalityTags from './components/PersonalityTags.vue'
import AudioPlayer from './components/AudioPlayer.vue'

const router = useRouter()
const store = useNovelsStore()

/* ==================== 状态 ==================== */

/** 预置音色列表 */
const voices = ref<VoiceInfo[]>([])

/** 音色加载中 */
const voicesLoading = ref(false)

/** 当前选中的预置音色 ID */
const selectedVoice = ref('longxiaochun')

/** TTS 加载中 */
const ttsLoading = ref(false)

/** TTS 音频 URL */
const ttsAudioUrl = ref<string | null>(null)

/** 合成提交中 */
const converting = ref(false)

/** 试听文本 */
const ttsTestText = ref('')

/* ==================== 计算属性 ==================== */

/**
 * 当前编辑的角色（含已编辑的覆盖）
 * 通过 store 的 selectedCharacter 确定当前编辑对象
 */
const currentCharacter = computed({
  get(): CharacterPortrait | null {
    return store.selectedCharacterData
  },
  set(val: CharacterPortrait | null) {
    if (!val || !store.selectedCharacter) return
    store.editedCharacters[store.selectedCharacter] = val
  },
})

/* ==================== 方法 ==================== */

/**
 * 加载预置音色列表
 */
async function loadVoices() {
  voicesLoading.value = true
  try {
    voices.value = await listVoices()
  } catch {
    // 使用默认音色列表作为降级
    voices.value = [
      { id: 'longfei', name: '龙飞', gender: 'male', style: '成熟稳重', language: 'zh' },
      { id: 'longchuan', name: '龙川', gender: 'male', style: '清新自然', language: 'zh' },
      { id: 'longgang', name: '龙港', gender: 'male', style: '温暖亲切', language: 'zh' },
      { id: 'longyu', name: '龙雨', gender: 'male', style: '明亮', language: 'zh' },
      { id: 'xiaofeng', name: '晓峰', gender: 'male', style: '阳光', language: 'zh' },
      { id: 'longmiao', name: '龙妙', gender: 'female', style: '温柔甜美', language: 'zh' },
      { id: 'longhua', name: '龙华', gender: 'female', style: '自然亲切', language: 'zh' },
      { id: 'longyao', name: '龙瑶', gender: 'female', style: '知性', language: 'zh' },
      { id: 'longshuo', name: '龙硕', gender: 'male', style: '厚重沉稳', language: 'zh' },
      { id: 'longxiaochun', name: '龙小春', gender: 'female', style: '活泼', language: 'zh' },
    ]
  } finally {
    voicesLoading.value = false
  }
}

/**
 * 选择角色
 * @param name - 角色名
 */
function handleSelectCharacter(name: string) {
  store.selectedCharacter = name
  ttsAudioUrl.value = null

  // 初始化试听文本
  const ch = store.characters.find((c) => c.name === name)
  if (ch) {
    ttsTestText.value = `${ch.name}：${ch.voice_description?.slice(0, 50) || '你好，我是' + ch.name}`
  }
}

/**
 * TTS 试听
 */
async function handleTtsTest() {
  if (!selectedVoice.value || !ttsTestText.value.trim()) return

  ttsLoading.value = true
  ttsAudioUrl.value = null

  try {
    const blob = await synthesizeTts({
      text: ttsTestText.value,
      voice: selectedVoice.value,
    })
    ttsAudioUrl.value = URL.createObjectURL(blob)
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '试听合成失败'
    ElMessage.error(msg)
  } finally {
    ttsLoading.value = false
  }
}

/**
 * 构建角色覆盖数据
 * 只提交有修改的角色
 */
function buildOverrides(): Record<string, Partial<CharacterPortrait>> {
  const overrides: Record<string, Partial<CharacterPortrait>> = {}

  for (const [name, edits] of Object.entries(store.editedCharacters)) {
    const original = store.characters.find((c) => c.name === name)
    if (!original) continue

    const changed: Partial<CharacterPortrait> = {}
    for (const key of Object.keys(edits) as (keyof CharacterPortrait)[]) {
      if (JSON.stringify(edits[key]) !== JSON.stringify(original[key])) {
        ;(changed as Record<string, unknown>)[key] = edits[key]
      }
    }

    if (Object.keys(changed).length > 0) {
      overrides[name] = changed
    }
  }

  return overrides
}

/**
 * 确认并提交合成任务
 */
async function handleConfirmSynthesize() {
  if (!store.novelTitle || store.chapters.length === 0) {
    ElMessage.warning('缺少小说数据，请先上传')
    return
  }

  converting.value = true
  try {
    const overrides = buildOverrides()
    const result = await convertNovel({
      novel_title: store.novelTitle,
      chapters: store.chapters.map((ch) => ({ title: ch.title, content: ch.content })),
      character_overrides: overrides,
      output_format: 'mp3',
      merge: false,
    })

    store.novelId = result.novel_id
    store.currentTaskId = result.task_id
    store.taskStatus = 'submitting'

    ElMessage.success('合成任务已提交')
    router.push(`/result?task_id=${result.task_id}&novel_id=${result.novel_id}`)
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '提交合成失败'
    ElMessage.error(msg)
  } finally {
    converting.value = false
  }
}

/**
 * 返回
 */
function goBack() {
  if (store.novelTitle) {
    router.push('/novels')
  } else {
    router.push('/novels/new')
  }
}

/**
 * 取消编辑
 */
function handleCancel() {
  goBack()
}

/* ==================== 初始化 ==================== */

onMounted(() => {
  loadVoices()

  // 默认选中第一个角色
  if (store.characters.length > 0 && !store.selectedCharacter) {
    store.selectedCharacter = store.characters[0].name
    handleSelectCharacter(store.characters[0].name)
  }
})

// 监听角色切换时重置试听
watch(
  () => store.selectedCharacter,
  () => {
    ttsAudioUrl.value = null
  },
)
</script>

<style scoped lang="scss">
.analyze-page {
  max-width: 1200px;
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

.empty-state {
  padding: 60px 0;
}

.analyze-layout {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

/* 左侧角色列表 */
.character-sidebar {
  width: 320px;
  flex-shrink: 0;
  background: #fff;
  border-radius: 8px;
  border: 1px solid #ebeef5;
  overflow: hidden;
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  border-bottom: 1px solid #ebeef5;
}

.character-list {
  max-height: 600px;
  overflow-y: auto;
}

/* 右侧编辑面板 */
.editor-panel {
  flex: 1;
  background: #fff;
  border-radius: 8px;
  border: 1px solid #ebeef5;
  padding: 24px;
  min-width: 0;
}

.editor-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 20px 0;
  padding-bottom: 12px;
  border-bottom: 1px solid #f2f3f5;
}

.editor-form {
  :deep(.el-form-item) {
    margin-bottom: 18px;
  }

  :deep(.el-form-item__label) {
    font-weight: 500;
    color: #606266;
    padding-bottom: 4px;
  }
}

.full-width {
  width: 100%;
}

.key-field {
  :deep(.el-form-item__label) {
    color: #e6a23c;
  }
}

.voice-preview-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.voice-select {
  width: 260px;
}

.voice-style {
  color: #909399;
  font-size: 12px;
}

.tts-player {
  margin-top: 12px;
}

.editor-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #f2f3f5;
}
</style>
