<template>
  <div class="audio-player" v-if="audioUrl">
    <audio
      ref="audioRef"
      :src="audioUrl"
      @timeupdate="onTimeUpdate"
      @loadedmetadata="onLoaded"
      @ended="onEnded"
      @error="onError"
    />

    <div class="player-controls">
      <!-- 播放/暂停 -->
      <el-button
        :icon="isPlaying ? VideoPause : VideoPlay"
        circle
        :type="isPlaying ? 'primary' : 'default'"
        :loading="loading"
        @click="togglePlay"
      />

      <!-- 进度条 -->
      <div class="progress-area" ref="progressRef" @click="seek">
        <el-progress
          :percentage="progressPercent"
          :stroke-width="6"
          :show-text="false"
          color="#409eff"
          track-color="#e4e7ed"
        />
        <div class="progress-thumb" :style="{ left: `${progressPercent}%` }" />
      </div>

      <!-- 时间显示 -->
      <span class="time-display">{{ formatTime(currentTime) }} / {{ formatTime(duration) }}</span>

      <!-- 音量 -->
      <div class="volume-control">
        <el-icon
          :size="16"
          class="volume-icon"
          @click="muted = !muted"
        >
          <MuteNotification v-if="muted || volume === 0" />
          <VideoCameraFilled v-else-if="volume < 0.5" />
          <Headset v-else />
        </el-icon>
        <el-slider
          v-model="volume"
          :min="0"
          :max="1"
          :step="0.05"
          :show-input="false"
          size="small"
          class="volume-slider"
          @input="onVolumeChange"
        />
      </div>
    </div>

    <!-- 错误提示 -->
    <div v-if="errorMsg" class="player-error">
      <el-alert :title="errorMsg" type="error" :closable="true" @close="errorMsg = ''" show-icon />
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 音频播放器组件
 * 支持播放/暂停、进度控制、音量调节
 */
import { ref, computed, watch, onUnmounted } from 'vue'
import {
  VideoPlay,
  VideoPause,
  MuteNotification,
  VideoCameraFilled,
  Headset,
} from '@element-plus/icons-vue'

const props = withDefaults(
  defineProps<{
    /** 音频 URL */
    audioUrl: string | null
    /** 自动播放 */
    autoPlay?: boolean
  }>(),
  {
    autoPlay: false,
  },
)

const emit = defineEmits<{
  /** 播放状态变化 */
  (e: 'playStateChange', playing: boolean): void
  /** 播放结束 */
  (e: 'ended'): void
}>()

/* ==================== 状态 ==================== */

/** 音频元素引用 */
const audioRef = ref<HTMLAudioElement | null>(null)

/** 进度条区域引用 */
const progressRef = ref<HTMLElement | null>(null)

/** 播放状态 */
const isPlaying = ref(false)

/** 加载中 */
const loading = ref(false)

/** 当前播放时间（秒） */
const currentTime = ref(0)

/** 总时长（秒） */
const duration = ref(0)

/** 音量（0-1） */
const volume = ref(1)

/** 静音 */
const muted = ref(false)

/** 错误信息 */
const errorMsg = ref('')

/** 进度百分比 */
const progressPercent = computed(() => {
  if (duration.value === 0) return 0
  return (currentTime.value / duration.value) * 100
})

/* ==================== 方法 ==================== */

/**
 * 切换播放/暂停
 */
function togglePlay() {
  if (!audioRef.value) return
  if (isPlaying.value) {
    audioRef.value.pause()
  } else {
    loading.value = true
    audioRef.value.play().catch((err) => {
      errorMsg.value = '播放失败: ' + (err.message || '未知错误')
    })
  }
}

/**
 * 进度更新回调
 */
function onTimeUpdate() {
  if (audioRef.value) {
    currentTime.value = audioRef.value.currentTime
  }
}

/**
 * 音频元数据加载完成
 */
function onLoaded() {
  loading.value = false
  if (audioRef.value) {
    duration.value = audioRef.value.duration
  }
  if (props.autoPlay && !isPlaying.value) {
    togglePlay()
  }
}

/**
 * 播放结束
 */
function onEnded() {
  isPlaying.value = false
  emit('playStateChange', false)
  emit('ended')
}

/**
 * 播放错误
 */
function onError() {
  loading.value = false
  isPlaying.value = false
  errorMsg.value = '音频加载失败，请检查网络或重试'
}

/**
 * 点击进度条跳转
 * @param event - 鼠标事件
 */
function seek(event: MouseEvent) {
  if (!progressRef.value || !audioRef.value || duration.value === 0) return
  const rect = progressRef.value.getBoundingClientRect()
  const ratio = (event.clientX - rect.left) / rect.width
  const seekTime = ratio * duration.value
  audioRef.value.currentTime = seekTime
  currentTime.value = seekTime
}

/**
 * 音量变化
 * @param val - 音量值
 */
function onVolumeChange(val: number) {
  if (audioRef.value) {
    audioRef.value.volume = val
    audioRef.value.muted = false
    muted.value = false
  }
}

/**
 * 格式化时间 mm:ss
 * @param seconds - 秒数
 * @returns 格式化字符串
 */
function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/* ==================== 监听 ==================== */

watch(isPlaying, (val) => {
  emit('playStateChange', val)
})

watch(
  () => props.audioUrl,
  () => {
    currentTime.value = 0
    duration.value = 0
    isPlaying.value = false
    errorMsg.value = ''
  },
)

onUnmounted(() => {
  if (audioRef.value) {
    audioRef.value.pause()
    audioRef.value.src = ''
  }
})
</script>

<style scoped lang="scss">
.audio-player {
  width: 100%;
  padding: 12px 16px;
  background: #fff;
  border-radius: 8px;
  border: 1px solid #ebeef5;
}

.player-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.progress-area {
  flex: 1;
  position: relative;
  cursor: pointer;
  padding: 8px 0;
}

.progress-thumb {
  display: none;
}

.time-display {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
  min-width: 80px;
  text-align: center;
}

.volume-control {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 120px;
}

.volume-icon {
  cursor: pointer;
  color: #909399;
  flex-shrink: 0;

  &:hover {
    color: #409eff;
  }
}

.volume-slider {
  width: 80px;
}

.player-error {
  margin-top: 8px;
}
</style>
