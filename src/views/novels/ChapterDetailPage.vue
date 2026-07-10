<template>
  <div class="chapter-detail-page">
    <div class="page-header">
      <el-button text :icon="ArrowLeft" @click="goBack">
        返回
      </el-button>
    </div>
    <div v-if="loading" class="loading-area">
      <el-skeleton :rows="5" animated />
    </div>
    <el-result v-else-if="error" icon="error" title="加载失败" :sub-title="error">
      <template #extra>
        <el-button type="primary" @click="loadData">重试</el-button>
      </template>
    </el-result>
    <template v-else-if="chapter">
      <div class="chapter-header">
        <h2 class="book-title">{{ novel?.title }}</h2>
        <span class="separator">&mdash;</span>
        <h3 class="chapter-title">{{ chapter.title }}</h3>
      </div>
      <div class="chapter-content">
        <p v-for="(paragraph, i) in paragraphs" :key="i" class="paragraph">{{ paragraph }}</p>
      </div>
    </template>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, onMounted } from "vue"
import { useRoute, useRouter } from "vue-router"
import { ArrowLeft } from "@element-plus/icons-vue"
import { getNovel, getChapter } from "@/api/novels"
import type { NovelRecord, ChapterRecord } from "@/types/novels"
const route = useRoute()
const router = useRouter()
const novelId = computed(() => route.query.novel_id as string)
const chapterId = computed(() => route.query.chapter_id as string)
const novel = ref<NovelRecord | null>(null)
const chapter = ref<ChapterRecord | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const paragraphs = computed(() => {
  if (!chapter.value?.content) return []
  return chapter.value.content.split(/\r?\n/).filter(p => p.trim() !== "")
})
function goBack() {
  if (novelId.value) {
    router.push("/novel-detail?id=" + novelId.value)
  } else {
    router.push("/novels")
  }
}
async function loadData() {
  if (!novelId.value || !chapterId.value) {
    error.value = "缺少参数"
    loading.value = false
    return
  }
  loading.value = true
  error.value = null
  try {
    const [novelData, chapterData] = await Promise.all([
      getNovel(novelId.value).catch(() => null),
      getChapter(chapterId.value),
    ])
    novel.value = novelData
    if (!chapterData) {
      error.value = "未找到该章节"
    } else {
      chapter.value = chapterData
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "加载失败"
    error.value = msg
  } finally {
    loading.value = false
  }
}
onMounted(loadData)
</script>
<style scoped lang="scss">
.chapter-detail-page { max-width: 800px; margin: 0 auto; }
.page-header { margin-bottom: 20px; }
.loading-area { padding: 40px; background: #fff; border-radius: 8px; }
.chapter-header { text-align: center; margin-bottom: 32px; padding-bottom: 20px; border-bottom: 1px solid #e4e7ed; }
.book-title { font-size: 16px; font-weight: 500; color: #909399; margin: 0 0 4px; }
.separator { display: block; color: #dcdfe6; font-size: 14px; margin-bottom: 4px; }
.chapter-title { font-size: 24px; font-weight: 700; color: #303133; margin: 0; }
.chapter-content { background: #fff; border-radius: 8px; padding: 32px 40px; line-height: 2; font-size: 16px; color: #303133; }
.paragraph { margin: 0 0 1em; text-indent: 2em; text-align: justify; word-break: break-word; &:last-child { margin-bottom: 0; } }
</style>
