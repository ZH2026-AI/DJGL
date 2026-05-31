import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import App from './App.vue'
import router from './router'
import './assets/styles.css'

const app = createApp(App)

// 全局错误处理：防止单个组件错误导致整个应用崩溃
app.config.errorHandler = (err, instance, info) => {
  console.error('[Vue Error]', err, info)
}

app.config.warnHandler = (msg) => {
  console.warn('[Vue Warn]', msg)
}

for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.use(createPinia())
app.use(router)
app.use(ElementPlus, { locale: zhCn })

app.mount('#app')
