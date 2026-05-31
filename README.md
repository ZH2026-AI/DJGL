# 短剧管理系统

基于 Vue 3 + Element Plus + Express.js 的短剧内容管理与排期系统。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3 + Element Plus + Pinia + Vite |
| 后端 | Express.js |
| 存储 | JSON 文件存储 |

## 项目结构

```
├── frontend/          # 前端项目（Vue 3 + Element Plus）
│   ├── src/
│   │   ├── views/     # Dramas.vue / Schedule.vue 等核心页面
│   │   ├── stores/    # Pinia 状态管理
│   │   └── ...
│   └── ...
├── backend/           # 后端服务（Express.js）
├── docs/              # 项目文档
└── uploads/           # 上传文件目录
```

## 核心功能

- 短剧管理（Dramas.vue）：短剧信息的增删改查
- 短剧排期（Schedule.vue）：短剧上线排期管理
- 表格交互优化：对标 Excel 的可编辑、拖拽、批量操作

## 快速启动

```bash
# 前端
cd frontend
npm install
npm run dev

# 后端
cd backend
npm install
npm start
```
