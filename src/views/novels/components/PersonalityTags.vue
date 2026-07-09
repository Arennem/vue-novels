<template>
  <div class="personality-tags">
    <el-tag
      v-for="(tag, index) in modelValue"
      :key="index"
      closable
      :disable-transitions="true"
      size="small"
      class="personality-tag"
      @close="handleClose(index)"
    >
      {{ tag }}
    </el-tag>

    <el-input
      v-if="inputVisible"
      ref="inputRef"
      v-model="inputValue"
      size="small"
      class="tag-input"
      @keyup.enter="handleInputConfirm"
      @blur="handleInputConfirm"
    />

    <el-button
      v-else
      size="small"
      text
      type="primary"
      @click="showInput"
    >
      + 添加
    </el-button>
  </div>
</template>

<script setup lang="ts">
/**
 * 性格标签组件
 * 支持增删标签，可双向绑定
 */
import { ref, nextTick } from 'vue'

const props = defineProps<{
  /** 标签列表 */
  modelValue: string[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', tags: string[]): void
}>()

/** 输入框是否可见 */
const inputVisible = ref(false)

/** 输入框值 */
const inputValue = ref('')

/** 输入框引用 */
const inputRef = ref<HTMLInputElement | null>(null)

/**
 * 显示输入框
 */
async function showInput() {
  inputVisible.value = true
  await nextTick()
  inputRef.value?.focus()
}

/**
 * 确认添加标签
 */
function handleInputConfirm() {
  const value = inputValue.value.trim()
  if (value && !props.modelValue.includes(value)) {
    emit('update:modelValue', [...props.modelValue, value])
  }
  inputVisible.value = false
  inputValue.value = ''
}

/**
 * 删除标签
 * @param index - 标签索引
 */
function handleClose(index: number) {
  const newTags = props.modelValue.filter((_, i) => i !== index)
  emit('update:modelValue', newTags)
}
</script>

<style scoped lang="scss">
.personality-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.personality-tag {
  margin: 0;
}

.tag-input {
  width: 100px;

  :deep(.el-input__wrapper) {
    padding: 0 8px;
  }
}
</style>
