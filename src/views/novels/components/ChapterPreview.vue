<template>
  <div class="chapter-preview">
    <div class="preview-header">
      <span>已识别 <el-tag size="small" type="primary">{{ chapters.length }}</el-tag> 章</span>
      <span class="character-count" v-if="characterCount !== undefined">
        · <el-tag size="small" type="warning">{{ characterCount }}</el-tag> 个角色
      </span>
      <el-button v-if="chapters.length > 0" text size="small" type="primary" @click="expanded = !expanded">
        {{ expanded ? '收起' : '展开' }}
      </el-button>
    </div>

    <el-collapse-transition>
      <div v-show="expanded" class="preview-list">
        <div
          v-for="(chapter, index) in chapters"
          :key="index"
          class="chapter-item"
        >
          <div class="chapter-index">{{ index + 1 }}</div>
          <div class="chapter-title">{{ chapter.title || `第 ${index + 1} 章` }}</div>
          <div class="chapter-length">{{ chapter.content.length }} 字</div>
        </div>
      </div>
    </el-collapse-transition>
  </div>
</template>

<script setup lang="ts">
/**
 * 章节预览组件
 * 展示上传后识别到的章节列表，支持展开/收起
 */
import { ref } from 'vue'
import type { RawChapter } from '@/types/novels'

withDefaults(
  defineProps<{
    /** 章节列表 */
    chapters: RawChapter[]
    /** 识别的角色数（可选） */
    characterCount?: number
  }>(),
  {},
)

/** 是否展开 */
const expanded = ref(true)
</script>

<style scoped lang="scss">
.chapter-preview {
  background: #fff;
  border-radius: 8px;
  border: 1px solid #ebeef5;
  overflow: hidden;
}

.preview-header {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 12px 16px;
  font-size: 13px;
  color: #606266;
  border-bottom: 1px solid #f2f3f5;
}

.character-count {
  margin-left: 0;
}

.preview-list {
  max-height: 300px;
  overflow-y: auto;
}

.chapter-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  border-bottom: 1px solid #f5f5f5;
  font-size: 13px;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: #fafafa;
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
  font-weight: 500;
}

.chapter-length {
  color: #909399;
  font-size: 12px;
  flex-shrink: 0;
}
</style>
