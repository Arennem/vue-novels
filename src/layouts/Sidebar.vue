<template>
  <div class="sidebar" :class="{ collapsed: appStore.sidebarCollapsed }">
    <div class="logo">
      <span class="logo-text">{{ appStore.sidebarCollapsed ? 'N' : 'Novels Admin' }}</span>
    </div>
    <el-menu
      :default-active="route.path"
      :collapse="appStore.sidebarCollapsed"
      :background-color="sidebarBg"
      :text-color="sidebarText"
      :active-text-color="activeTextColor"
      router
    >
      <template v-for="item in menuRoutes" :key="item.path">
        <el-menu-item v-if="!item.meta?.hidden" :index="'/' + item.path">
          <el-icon v-if="item.meta?.icon">
            <component :is="item.meta.icon" />
          </el-icon>
          <template #title>{{ item.meta?.title }}</template>
        </el-menu-item>
      </template>
    </el-menu>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'
import router from '@/router'

const appStore = useAppStore()
const route = useRoute()

const sidebarBg = 'var(--sidebar-bg)'
const sidebarText = 'var(--sidebar-text)'
const activeTextColor = 'var(--sidebar-active-text)'

const menuRoutes = computed(() => {
  const root = router.options.routes.find((r) => r.path === '/')
  return root?.children?.filter((c) => !c.meta?.hidden) ?? []
})
</script>

<style scoped lang="scss">
.sidebar {
  width: var(--sidebar-width);
  height: 100vh;
  background: var(--sidebar-bg);
  transition: width 0.3s;
  overflow: hidden;
  flex-shrink: 0;

  &.collapsed {
    width: var(--sidebar-collapsed-width);
  }
}

.logo {
  height: var(--navbar-height);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 18px;
  font-weight: 600;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo-text {
  white-space: nowrap;
  overflow: hidden;
}

.el-menu {
  border-right: none;
}
</style>
