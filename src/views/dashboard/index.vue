<template>
  <div class="dashboard">
    <h3 class="page-title">仪表盘</h3>
    <el-row :gutter="20">
      <el-col :span="6" v-for="card in statCards" :key="card.label">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">{{ card.value }}</div>
          <div class="stat-label">{{ card.label }}</div>
        </el-card>
      </el-col>
    </el-row>
    <el-card shadow="never" class="welcome-card">
      <div class="welcome-text">
        欢迎回来，<strong>{{ userStore.userInfo?.username ?? '用户' }}</strong>！
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

const statCards = [
  { label: '用户总数', value: '1,286' },
  { label: '今日活跃', value: '368' },
  { label: '文章数', value: '4,521' },
  { label: '系统消息', value: '12' },
]
</script>

<style scoped lang="scss">
.dashboard {
  max-width: 1200px;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
  margin-bottom: 20px;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--primary-color);
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 4px;
}

.welcome-card {
  margin-top: 12px;
}

.welcome-text {
  font-size: 16px;
  color: #606266;
  line-height: 1.6;
}
</style>