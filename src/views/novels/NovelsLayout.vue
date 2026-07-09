<template>
  <div class="novels-layout">
    <!-- 顶部导航栏 -->
    <header class="novels-header">
      <div class="header-left">
        <router-link to="/novels" class="logo-link">
          <span class="logo-icon">📖</span>
          <span class="logo-text">Cloud Novels</span>
        </router-link>
        <nav class="header-nav">
          <router-link to="/novels" class="nav-link">小说列表</router-link>
          <router-link to="/novels/new" class="nav-link">上传小说</router-link>
          <router-link to="/dashboard" class="nav-link">管理后台</router-link>
        </nav>
      </div>
      <div class="header-right">
        <NotificationBadge />
      </div>
    </header>

    <!-- 主内容区 -->
    <main class="novels-main">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
/**
 * Cloud Novels 专属布局
 * 提供独立的导航栏和内容区域，不包含 Admin 侧边栏
 */
import NotificationBadge from './components/NotificationBadge.vue'
</script>

<style scoped lang="scss">
.novels-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

.novels-header {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 32px;
}

.logo-link {
  display: flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  color: #303133;
}

.logo-icon {
  font-size: 24px;
}

.logo-text {
  font-size: 18px;
  font-weight: 700;
  color: #409eff;
}

.header-nav {
  display: flex;
  gap: 8px;
}

.nav-link {
  padding: 6px 14px;
  border-radius: 6px;
  font-size: 14px;
  color: #606266;
  text-decoration: none;
  transition: all 0.2s;

  &:hover {
    background: #ecf5ff;
    color: #409eff;
  }

  &.router-link-active {
    color: #409eff;
    font-weight: 500;
  }
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.novels-main {
  flex: 1;
  padding: 24px;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
}
</style>
