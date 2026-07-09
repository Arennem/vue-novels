<template>
  <div class="character-card" :class="{ active: isActive }" @click="$emit('select', character.name)">
    <div class="card-avatar">
      <el-avatar :size="40" :icon="UserFilled" />
    </div>
    <div class="card-info">
      <div class="card-name-row">
        <span class="card-name">{{ character.name }}</span>
        <el-tag :type="genderTagType" size="small" effect="plain">
          {{ genderLabel }}
        </el-tag>
        <span v-if="character.age" class="card-age">{{ character.age }}</span>
      </div>
      <div class="card-desc" :title="character.voice_description">
        {{ character.voice_description || character.backstory_summary || '暂无描述' }}
      </div>
    </div>
    <div class="card-arrow">
      <el-icon><ArrowRight /></el-icon>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 角色列表卡片组件
 * 展示角色头像、名称、性别标签、年龄和声音描述
 */
import { computed } from 'vue'
import { UserFilled, ArrowRight } from '@element-plus/icons-vue'
import type { CharacterPortrait } from '@/types/novels'

const props = defineProps<{
  /** 角色数据 */
  character: CharacterPortrait
  /** 是否激活选中 */
  isActive?: boolean
}>()

defineEmits<{
  /** 选中角色 */
  (e: 'select', name: string): void
}>()

/** 性别标签映射 */
const genderLabel = computed(() => {
  const map: Record<string, string> = { male: '男', female: '女', unknown: '未知' }
  return map[props.character.gender] ?? '未知'
})

/** 性别标签类型 */
const genderTagType = computed<'success' | 'danger' | 'info'>(() => {
  const map: Record<string, 'success' | 'danger' | 'info'> = {
    male: 'success',
    female: 'danger',
    unknown: 'info',
  }
  return map[props.character.gender] ?? 'info'
})
</script>

<style scoped lang="scss">
.character-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid transparent;

  &:hover {
    background: #f5f7fa;
  }

  &.active {
    background: #ecf5ff;
    border-color: #409eff;
  }
}

.card-avatar {
  flex-shrink: 0;
}

.card-info {
  flex: 1;
  min-width: 0;
}

.card-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.card-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.card-age {
  font-size: 12px;
  color: #909399;
}

.card-desc {
  font-size: 12px;
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.4;
}

.card-arrow {
  flex-shrink: 0;
  color: #c0c4cc;
}
</style>
