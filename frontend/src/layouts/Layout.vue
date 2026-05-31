<template>
  <div class="main-layout">
    <!-- Mobile overlay -->
    <div v-if="sidebarOpen" class="sidebar-overlay" @click="sidebarOpen = false" />

    <!-- Sidebar -->
    <aside class="sidebar" :class="{ open: sidebarOpen }">
      <div class="sidebar-header">
        <div class="logo-icon">
          <el-icon :size="18"><Monitor /></el-icon>
        </div>
        <div class="logo-text">
          <div class="logo-title">短剧数据</div>
          <div class="logo-subtitle">管理平台</div>
        </div>
      </div>

      <el-menu
        :default-active="currentRoute"
        :default-openeds="defaultOpeneds"
        class="sidebar-menu"
        background-color="transparent"
        router
      >
        <!-- 短剧管理 -->
        <el-sub-menu index="group-drama">
          <template #title>
            <el-icon><VideoCamera /></el-icon>
            <span>短剧管理</span>
          </template>
          <el-menu-item index="/">
            <el-icon><House /></el-icon>
            <span>数据看板</span>
          </el-menu-item>
          <el-menu-item index="/dramas">
            <el-icon><VideoCamera /></el-icon>
            <span>剧目管理</span>
          </el-menu-item>
          <el-menu-item index="/schedule">
            <el-icon><Calendar /></el-icon>
            <span>短剧排期</span>
          </el-menu-item>
          <el-menu-item v-show="authStore.isAdmin" index="/links">
            <el-icon><Link /></el-icon>
            <span>链接管理</span>
          </el-menu-item>
        </el-sub-menu>

        <!-- 数据分析 -->
        <el-sub-menu index="group-data">
          <template #title>
            <el-icon><DataLine /></el-icon>
            <span>数据分析</span>
          </template>
          <el-menu-item index="/data-list">
            <el-icon><Document /></el-icon>
            <span>数据列表</span>
          </el-menu-item>
          <el-menu-item index="/team-data">
            <el-icon><TrendCharts /></el-icon>
            <span>团队数据</span>
          </el-menu-item>
          <el-menu-item index="/products">
            <el-icon><PieChart /></el-icon>
            <span>产品概览</span>
          </el-menu-item>
          <el-menu-item index="/roi">
            <el-icon><Coin /></el-icon>
            <span>ROI调控台</span>
          </el-menu-item>
          <el-menu-item index="/panel">
            <el-icon><Monitor /></el-icon>
            <span>面板核算</span>
          </el-menu-item>
        </el-sub-menu>

        <!-- 系统管理 -->
        <el-sub-menu index="group-system">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>系统管理</span>
          </template>
          <el-menu-item v-show="authStore.isSuperAdmin" index="/users">
            <el-icon><User /></el-icon>
            <span>用户管理</span>
          </el-menu-item>
          <el-menu-item v-show="authStore.isAdmin" index="/import-export">
            <el-icon><Upload /></el-icon>
            <span>导入导出</span>
          </el-menu-item>
          <el-menu-item v-show="authStore.isSuperAdmin" index="/logs">
            <el-icon><Clock /></el-icon>
            <span>操作日志</span>
          </el-menu-item>
          <el-menu-item index="/profile">
            <el-icon><User /></el-icon>
            <span>个人中心</span>
          </el-menu-item>
        </el-sub-menu>
      </el-menu>

      <div class="sidebar-footer">短剧数据管理平台 v2.0</div>
    </aside>

    <!-- Main content -->
    <main class="main-content">
      <header class="header">
        <div class="header-left">
          <el-button
            :icon="sidebarOpen ? Close : Menu"
            @click="sidebarOpen = !sidebarOpen"
            class="mobile-menu-btn"
            text
            aria-label="切换菜单"
          />
          <div class="header-breadcrumb">
            <span class="breadcrumb-home">后台</span>
            <span class="breadcrumb-sep">/</span>
            <span class="breadcrumb-current">{{ currentPageTitle }}</span>
          </div>
        </div>
        <div class="header-right">
          <el-dropdown @command="handleCommand" trigger="click">
            <span class="user-info">
              <el-avatar :size="36" class="user-avatar">
                {{ authStore.user?.username?.charAt(0)?.toUpperCase() }}
              </el-avatar>
              <div class="user-meta">
                <span class="user-name">{{ authStore.user?.username }}</span>
                <span class="user-role">{{ roleLabel }}</span>
              </div>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">
                  <el-icon><User /></el-icon>
                  个人中心
                </el-dropdown-item>
                <el-dropdown-item command="logout" divided>
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <div class="page-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" v-if="!routeError" />
            <div v-else class="page-error">
              <p>页面加载出错，请刷新重试</p>
              <el-button type="primary" @click="routeError = false; $router.go(0)">刷新页面</el-button>
            </div>
          </transition>
        </router-view>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onErrorCaptured } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { ElMessageBox } from 'element-plus'
import {
  House, Calendar, VideoCamera, Link, Document,
  User, Upload, Clock, Setting, Menu, Close,
  SwitchButton, DataLine, TrendCharts, PieChart,
  Coin, Monitor
} from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const sidebarOpen = ref(false)
const routeError = ref(false)

onErrorCaptured((err) => {
  console.error('[Layout] Component error captured:', err)
  routeError.value = true
  return false
})

const defaultOpeneds = ['group-drama', 'group-data', 'group-system']

const currentRoute = computed(() => route.path)

const pageTitleMap = {
  '/': '数据看板',
  '/dramas': '剧目管理',
  '/schedule': '短剧排期',
  '/links': '链接管理',
  '/data-list': '数据列表',
  '/team-data': '团队数据',
  '/products': '产品概览',
  '/roi': 'ROI调控台',
  '/panel': '面板核算',
  '/users': '用户管理',
  '/import-export': '导入导出',
  '/logs': '操作日志',
  '/profile': '个人中心'
}

const currentPageTitle = computed(() => {
  if (route.path.startsWith('/dramas/') && route.params.id) return '剧目详情'
  return pageTitleMap[route.path] || '首页'
})

const roleLabel = computed(() => {
  const roles = { superadmin: '超级管理员', admin: '管理员', user: '普通用户' }
  return roles[authStore.user?.role] || '用户'
})

async function handleCommand(command) {
  if (command === 'logout') {
    try {
      await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await authStore.logout()
      router.push('/login')
    } catch {
      // user cancelled
    }
  } else if (command === 'profile') {
    router.push('/profile')
  }
}
</script>

<style scoped>
.page-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 50vh;
  gap: 16px;
  color: var(--text-secondary);
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

