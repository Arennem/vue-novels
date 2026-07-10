import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录', hidden: true },
  },
  {
    path: '/',
    component: MainLayout,
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '仪表盘', icon: 'DataAnalysis' },
      },
      {
        path: 'novels',
        name: 'NovelList',
        component: () => import('@/views/novels/NovelListPage.vue'),
        meta: { title: '小说列表', icon: 'Reading' },
      },
      {
        path: 'novels/new',
        name: 'UploadNovel',
        component: () => import('@/views/novels/UploadPage.vue'),
        meta: { title: '上传小说', icon: 'Upload' },
      },
      {
        path: 'analyze',
        name: 'Analyze',
        component: () => import('@/views/novels/AnalyzePage.vue'),
        meta: { title: '角色编辑', hidden: true },
      },
      {
        path: 'result',
        name: 'Result',
        component: () => import('@/views/novels/ResultPage.vue'),
        meta: { title: '合成结果', hidden: true },
      },
      {
        path: 'novel-detail',
        name: 'NovelDetail',
        component: () => import('@/views/novels/NovelDetailPage.vue'),
        meta: { title: '小说详情', hidden: true },
      },
      {
        path: 'chapter-detail',
        name: 'ChapterDetail',
        component: () => import('@/views/novels/ChapterDetailPage.vue'),
        meta: { title: '章节详情', hidden: true },
      },
    ],
  },
  /* ==================== 404 ==================== */
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/error/404.vue'),
    meta: { title: '404', hidden: true },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, _from, next) => {
  const token = localStorage.getItem('token')
  // 小说相关页面不要求登录
  const novelsPaths = ['/novels', '/analyze', '/result', '/novel-detail', '/chapter-detail']
  const isNovelsRoute = novelsPaths.some((p) => to.path.startsWith(p))

  if (isNovelsRoute) {
    next()
  } else if (to.path !== '/login' && !token) {
    next('/login')
  } else if (to.path === '/login' && token) {
    next('/dashboard')
  } else {
    next()
  }
})

export default router
