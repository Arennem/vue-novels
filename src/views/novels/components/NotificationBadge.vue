<template>
  <el-dropdown
    trigger="click"
    placement="bottom-end"
    @visible-change="handleDropdownChange"
  >
    <el-badge :value="unreadCount" :hidden="unreadCount === 0" class="notification-badge">
      <el-button :icon="Bell" circle size="small" />
    </el-badge>

    <template #dropdown>
      <el-dropdown-menu class="notification-dropdown">
        <div class="notification-header">
          <span class="notification-title">通知</span>
          <el-button
            v-if="notifications.length > 0"
            text
            size="small"
            type="primary"
            @click="handleMarkAllRead"
          >
            全部已读
          </el-button>
        </div>

        <div v-if="loading" class="notification-loading">
          <el-icon class="is-loading"><Loading /></el-icon>
          <span>加载中...</span>
        </div>

        <div v-else-if="notifications.length === 0" class="notification-empty">
          暂无通知
        </div>

        <el-dropdown-item
          v-for="item in notifications"
          :key="item.id"
          :class="{ unread: !item.is_read }"
          @click="handleRead(item)"
        >
          <div class="notification-item">
            <div class="noti-title">{{ item.title }}</div>
            <div v-if="item.message" class="noti-msg">{{ item.message }}</div>
            <div class="noti-time">{{ formatTime(item.created_at) }}</div>
          </div>
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup lang="ts">
/**
 * 通知角标组件
 * 显示未读数量，点击展开通知下拉列表
 * 支持标记单条/全部已读
 */
import { ref, onMounted } from 'vue'
import { Bell, Loading } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { listNotifications, markNotificationRead, markAllNotificationsRead } from '@/api/notifications'
import type { NotificationItem } from '@/types/novels'

/** 未读通知数 */
const unreadCount = ref(0)

/** 通知列表 */
const notifications = ref<NotificationItem[]>([])

/** 加载中 */
const loading = ref(false)

/** 是否已初始化 */
const initialized = ref(false)

/**
 * 格式化时间
 * @param dateStr - 原始时间字符串
 * @returns 格式化后的时间
 */
function formatTime(dateStr: string): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  return date.toLocaleDateString('zh-CN')
}

/**
 * 加载通知列表
 */
async function loadNotifications() {
  loading.value = true
  try {
    const result = await listNotifications({ unread_only: false, limit: 10 })
    notifications.value = result.notifications.list
    unreadCount.value = result.unread_count
  } catch {
    // 静默处理加载失败
  } finally {
    loading.value = false
  }
}

/**
 * 处理下拉菜单显隐
 * @param visible - 是否可见
 */
function handleDropdownChange(visible: boolean) {
  if (visible && !initialized.value) {
    initialized.value = true
    loadNotifications()
  } else if (visible) {
    loadNotifications()
  }
}

/**
 * 标记单条通知已读
 * @param item - 通知项
 */
async function handleRead(item: NotificationItem) {
  if (item.is_read) return
  try {
    await markNotificationRead(item.id)
    item.is_read = true
    unreadCount.value = Math.max(0, unreadCount.value - 1)
  } catch {
    ElMessage.error('标记已读失败')
  }
}

/**
 * 标记全部已读
 */
async function handleMarkAllRead() {
  try {
    const result = await markAllNotificationsRead()
    notifications.value.forEach((n) => (n.is_read = true))
    unreadCount.value = 0
    ElMessage.success(`已标记 ${result.count} 条通知为已读`)
  } catch {
    ElMessage.error('操作失败')
  }
}
</script>

<style scoped lang="scss">
.notification-badge {
  cursor: pointer;
}

.notification-dropdown {
  width: 320px;
  max-height: 400px;
  overflow-y: auto;
}

.notification-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  border-bottom: 1px solid #ebeef5;
}

.notification-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.notification-loading,
.notification-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 24px;
  color: #909399;
  font-size: 13px;
}

.notification-item {
  padding: 4px 0;
  max-width: 100%;
}

.noti-title {
  font-size: 13px;
  color: #303133;
  font-weight: 500;
  margin-bottom: 2px;
}

.noti-msg {
  font-size: 12px;
  color: #909399;
  margin-bottom: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.noti-time {
  font-size: 11px;
  color: #c0c4cc;
}

:deep(.el-dropdown-menu__item) {
  padding: 8px 16px;
  white-space: normal;
  height: auto;
  line-height: 1.4;

  &.unread {
    background: #ecf5ff;
  }
}
</style>
