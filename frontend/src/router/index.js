import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('../layouts/Layout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'Home', component: () => import('../views/Dashboard.vue') },
      { path: 'schedule', name: 'Schedule', component: () => import('../views/Schedule.vue') },
      { path: 'dramas', name: 'Dramas', component: () => import('../views/Dramas.vue') },
      { path: 'dramas/:id', name: 'DramaDetail', component: () => import('../views/DramaDetail.vue') },
      { path: 'links', name: 'Links', component: () => import('../views/Links.vue'), meta: { requiresAdmin: true } },
      { path: 'data-list', name: 'DataList', component: () => import('../views/DataList.vue') },
      { path: 'team-data', name: 'TeamData', component: () => import('../views/TeamData.vue') },
      { path: 'products', name: 'Products', component: () => import('../views/Products.vue') },
      { path: 'roi', name: 'RoiControl', component: () => import('../views/RoiControl.vue') },
      { path: 'panel', name: 'PanelCalc', component: () => import('../views/PanelCalc.vue') },
      { path: 'users', name: 'Users', component: () => import('../views/Users.vue'), meta: { requiresSuperAdmin: true } },
      { path: 'import-export', name: 'ImportExport', component: () => import('../views/ImportExport.vue'), meta: { requiresAdmin: true } },
      { path: 'logs', name: 'Logs', component: () => import('../views/Logs.vue'), meta: { requiresSuperAdmin: true } },
      { path: 'profile', name: 'Profile', component: () => import('../views/Profile.vue') }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  const authStore = useAuthStore()

  const requiresAuth = to.meta.requiresAuth !== false
  const requiresAdmin = to.meta.requiresAdmin
  const requiresSuperAdmin = to.meta.requiresSuperAdmin

  // Unauthenticated users trying to access protected pages
  if (requiresAuth && !authStore.isAuthenticated) {
    return '/login'
  }

  // Authenticated users trying to visit login page
  if (to.path === '/login' && authStore.isAuthenticated) {
    return '/'
  }

  // SuperAdmin-only pages
  if (requiresSuperAdmin && !authStore.isSuperAdmin) {
    return '/'
  }

  // Admin-only pages (admin or superadmin)
  if (requiresAdmin && !authStore.isAdmin) {
    return '/'
  }
})

export default router
