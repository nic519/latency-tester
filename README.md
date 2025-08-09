# 网络延迟测试工具

一个基于 TypeScript + Preact + Vite 的现代化网络连接测试工具，用于测试多个服务的网络延迟和可用性。

## 🚀 特性

- ✅ **现代技术栈**: TypeScript + Preact + Vite，提供类型安全和快速开发体验
- ✅ **配置驱动**: 通过JSON配置文件管理测试服务，支持构建时自定义配置
- ✅ **跨平台兼容**: 兼容 Windows、macOS、Linux 系统的构建和部署脚本
- ✅ **实时监控**: 实时显示测试结果、延迟时间和网络质量评级
- ✅ **响应式设计**: 完美适配移动端和桌面端，支持触摸操作
- ✅ **智能适配**: 自动检测移动设备并调整超时时间和错误处理
- ✅ **用户友好**: IP地址自动获取、DNS解析信息显示、一键复制结果
- ✅ **多种预设**: 提供基础服务、CDN、中国大陆网络等多种配置模板
- ✅ **优雅服务**: 内置HTTP服务器支持CORS、缓存控制、错误处理

## 🏗️ 项目架构

### 技术栈
- **前端框架**: Preact 10.x (轻量级React替代方案)
- **开发语言**: TypeScript 5.x (类型安全)
- **构建工具**: Vite 5.x (快速构建和热重载)
- **样式方案**: 原生CSS + CSS变量 (现代CSS特性)
- **HTTP请求**: 原生Fetch API + AbortController (现代浏览器API)
- **状态管理**: Preact Hooks (useState, useEffect, useCallback)

### 目录结构
```
latency-tester/
├── src/
│   ├── components/          # React组件
│   │   ├── App.tsx         # 主应用组件
│   │   ├── MetricsPanel.tsx # 指标面板组件
│   │   ├── StatusIndicator.tsx # 状态指示器
│   │   └── CopyButton.tsx  # 复制按钮组件
│   ├── hooks/              # 自定义Hooks
│   │   ├── useAppConfig.ts # 应用配置管理
│   │   └── useNetworkTest.ts # 网络测试逻辑
│   ├── utils/              # 工具函数
│   │   ├── performance.ts  # 性能测试工具
│   │   └── useCopyResults.ts # 结果复制工具
│   ├── types/              # TypeScript类型定义
│   │   └── index.ts        # 核心类型接口
│   ├── styles/             # 样式文件
│   │   ├── global.css      # 全局样式
│   │   └── components.css  # 组件样式
│   ├── config/             # 默认配置
│   │   └── services.json   # 默认服务配置
│   └── main.tsx            # 应用入口文件
├── configs/                # 预设配置模板
│   ├── example-basic.json  # 基础服务配置
│   ├── example-cdn.json    # CDN测试配置
│   └── example-china.json  # 中国大陆网络配置
├── public/                 # 静态资源
│   └── config/             # 运行时配置目录
├── index.html              # HTML模板
├── vite.config.js          # Vite构建配置
├── tsconfig.json          # TypeScript配置
└── package.json           # 项目配置
```

## 📦 快速开始

### 环境要求
- Node.js 16+ 
- npm 7+ 或 yarn 1.22+

### 1. 克隆并安装
```bash
git clone <repository-url>
cd latency-tester
npm install
```

### 2. 开发模式
```bash
# 启动开发服务器（使用example-china.json配置）
npm run dev

# 访问 http://localhost:3000
```

### 3. 生产构建
```bash
# 构建生产版本
npm run build

# 预览构建结果
npm run preview
```

## ⚙️ 配置管理

### 预设配置模板

项目提供了三种预设配置，适用于不同的测试场景：

#### 基础服务配置 (`example-basic.json`)
```bash
npm run dev  # 默认使用基础配置
```
包含：Google DNS、Cloudflare、GitHub、Stack Overflow等国际服务

#### CDN测试配置 (`example-cdn.json`)  
```bash
VITE_CONFIG=cdn npm run dev
```
包含：AWS CloudFront、Cloudflare CDN、Google Fonts、jsDelivr等CDN服务

#### 中国大陆网络配置 (`example-china.json`)
```bash
VITE_CONFIG=china npm run dev  # 默认配置
```
包含：百度、阿里云、知乎、美团、猫眼等国内服务

### 自定义配置

#### 1. 创建配置文件
```json
{
  "services": [
    {
      "name": "服务显示名称",
      "url": "https://example.com/api/endpoint",
      "id": "unique-service-id",
      "timeout": 15000,
      "headers": "Content-Type: application/json\nAuthorization: Bearer token"
    }
  ],
  "ipApiConfig": {
    "url": "https://ipapi.co/json/"
  }
}
```

#### 2. 配置字段说明
- `name`: 在UI中显示的服务名称
- `url`: 测试目标URL（建议使用小文件如favicon.ico）
- `id`: 唯一标识符（用于DOM元素ID和结果映射）
- `timeout`: 超时时间（毫秒，移动端会自动延长1.5倍）
- `headers`: 可选的HTTP请求头（多行格式）
- `ipApiConfig.url`: 获取用户IP信息的API地址

#### 3. 使用自定义配置
```bash
# 开发模式使用自定义配置
VITE_CONFIG_PATH=./my-config.json npm run dev

# 或者直接替换public/config/services.json文件
cp my-config.json public/config/services.json
npm run dev
```

## 🛠️ 开发指南

### 代码规范

#### TypeScript 最佳实践
- ✅ 启用严格模式 (`strict: true`)
- ✅ 使用接口定义数据结构
- ✅ 避免使用 `any` 类型
- ✅ 为函数参数和返回值添加类型注解

#### 组件设计原则
- ✅ 单一职责：每个组件只负责一个功能
- ✅ Props接口：为所有组件定义Props接口
- ✅ 错误边界：合理处理错误状态
- ✅ 性能优化：使用 `useCallback` 和 `useMemo`

#### Hooks 使用规范
- ✅ 自定义Hooks以 `use` 开头命名
- ✅ 将相关逻辑封装到自定义Hooks中
- ✅ 合理使用依赖数组避免无限循环
- ✅ 清理副作用（定时器、事件监听器）

### 性能优化

#### 网络请求优化
- 使用 `AbortController` 支持请求取消
- 移动端自动延长超时时间
- 使用 `no-cors` 模式避免CORS问题
- 添加随机参数避免缓存影响

#### 渲染性能
- 使用 `Map` 数据结构提高查找效率
- 避免在渲染函数中创建新对象
- 合理使用 `useCallback` 缓存函数引用

### 测试建议

虽然当前项目暂未包含测试，但建议添加：

```bash
# 推荐的测试库
npm install --save-dev @testing-library/preact @testing-library/jest-dom vitest jsdom
```

推荐测试覆盖：
- 组件渲染测试
- Hooks逻辑测试  
- 网络请求模拟测试
- 错误边界测试

## 📱 移动端适配

### 自动检测和优化
- **设备检测**: 自动识别移动设备
- **超时调整**: 移动端超时时间自动延长1.5倍
- **错误处理**: 移动端显示更详细的网络错误信息
- **触摸优化**: 按钮和交互元素适配触摸操作

### 响应式设计
- **断点设置**: 768px为移动端断点
- **布局调整**: 移动端采用垂直布局
- **字体缩放**: 移动端字体大小自动调整
- **间距优化**: 移动端减少组件间距

## 🔧 可用脚本

```bash
# 开发
npm run dev              # 开发模式（热重载）
npm run build            # 生产构建
npm run preview          # 预览构建结果

# 配置相关
VITE_CONFIG=basic npm run dev    # 使用基础配置
VITE_CONFIG=cdn npm run dev      # 使用CDN配置  
VITE_CONFIG=china npm run dev    # 使用中国配置（默认）
```

## 🚀 部署指南

### 静态部署
```bash
# 构建
npm run build

# 部署 dist/ 目录到任意静态服务器
# 如：Nginx, Apache, GitHub Pages, Netlify, Vercel
```

### Docker 部署
```dockerfile
FROM nginx:alpine
COPY dist/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### 环境变量
- `VITE_CONFIG`: 指定配置类型 (basic|cdn|china)
- `VITE_CONFIG_PATH`: 自定义配置文件路径

## 🔍 故障排除

### 常见问题

#### 1. 配置文件加载失败
- 检查 `public/config/services.json` 是否存在
- 验证JSON格式是否正确
- 确认服务器是否正确提供静态文件

#### 2. CORS错误
- 项目使用 `no-cors` 模式避免大部分CORS问题
- 如需获取响应内容，请配置目标服务器的CORS头

#### 3. 移动端网络问题
- 移动网络通常较慢，已自动延长超时时间
- 某些移动网络可能阻止特定域名，这是正常现象

#### 4. 性能问题
- 避免同时测试过多服务（建议≤10个）
- 选择响应较快的测试端点（如favicon.ico）
- 考虑网络环境和设备性能限制

### 调试技巧
```bash
# 启用详细日志
localStorage.setItem('debug', 'true')

# 查看网络请求
# 打开浏览器开发者工具 → Network 标签
```

## 🤝 贡献指南

### 代码提交规范
- 使用语义化提交信息
- 确保代码通过TypeScript检查
- 添加必要的注释和文档

### 功能建议
- 支持更多网络协议测试
- 添加历史数据记录
- 实现测试结果对比
- 支持自定义测试间隔

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 🔗 相关链接

- [Preact 官方文档](https://preactjs.com/)
- [TypeScript 官方文档](https://www.typescriptlang.org/)
- [Vite 官方文档](https://vitejs.dev/)

---

**注意**: 本工具仅用于网络连接测试，请遵守目标服务的使用条款和频率限制。 