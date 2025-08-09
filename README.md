# 网络延迟测试工具

一个基于 TypeScript 的网络连接测试工具，用于测试多个服务的网络延迟和可用性。

## 特性

- ✅ TypeScript 编写，提供类型安全
- ✅ 通过配置文件管理测试服务
- ✅ **构建时自定义配置** - 支持指定不同的URL列表配置
- ✅ **跨平台脚本** - 兼容Windows、macOS、Linux系统
- ✅ 实时显示测试结果和延迟时间
- ✅ 响应式设计，支持移动端和桌面端
- ✅ DNS 解析信息显示
- ✅ IP 地址自动获取
- ✅ 多种预设配置模板（基础、CDN、中国大陆网络）
- ✅ 优雅的HTTP服务器（支持CORS、缓存控制、错误处理）

## 项目结构

```
latency-tester/
├── src/
│   ├── config/
│   │   └── services.json      # 默认服务配置文件
│   ├── types/
│   │   └── index.ts          # TypeScript 类型定义
│   ├── network-tester.ts     # 主要测试逻辑
│   └── main.ts               # 入口文件
├── scripts/                  # 构建和开发脚本
│   ├── clean.js              # 跨平台清理脚本
│   └── serve.js              # 跨平台HTTP服务器脚本
├── configs/                  # 示例配置文件目录
│   ├── example-basic.json    # 基础服务配置
│   ├── example-cdn.json      # CDN测试配置
│   └── example-china.json    # 中国大陆网络配置
├── dist/                     # 编译输出目录
├── build.js                  # 构建脚本
├── index.html               # 主页面
├── tsconfig.json           # TypeScript 配置
└── package.json            # 项目配置
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 编译 TypeScript

```bash
npm run build
```

### 3. 启动服务

```bash
npm start
```

或者分别运行：

```bash
npm run build
npm run serve
```

### 4. 访问应用

打开浏览器访问 `http://localhost:8080`

## 开发模式

启用 TypeScript 监听模式，自动编译：

```bash
npm run dev
```

## 构建时自定义配置

### 使用预设配置

项目提供了多个预设配置模板：

```bash
# 使用基础服务配置（Google DNS、Cloudflare、GitHub等）
npm run build -- --config configs/example-basic.json

# 使用CDN测试配置（AWS CloudFront、Cloudflare CDN、Google Fonts等）
npm run build -- --config configs/example-cdn.json

# 使用中国大陆网络配置（百度、腾讯云、阿里云等）
npm run build -- --config configs/example-china.json
```

### 使用自定义配置

1. 创建您自己的配置文件：

```json
{
  "services": [
    {
      "name": "服务名称",
      "url": "https://example.com/api",
      "id": "unique-id",
      "timeout": 20000
    }
  ],
  "dnsConfig": {
    "url": "DNS查询地址"
  },
  "ipApiConfig": {
    "url": "IP获取API地址"
  }
}
```

2. 使用配置文件构建：

```bash
# 通过命令行参数指定配置文件
npm run build -- --config /path/to/your/config.json

# 或使用环境变量
LATENCY_CONFIG=/path/to/your/config.json npm run build
```

### 配置文件格式

每个服务配置项包含以下字段：

- `name`: 显示名称
- `url`: 测试的URL地址
- `id`: 唯一标识符（用于DOM元素ID）
- `timeout`: 超时时间（毫秒）

### 默认配置

如果不指定配置文件，将使用 `src/config/services.json` 中的默认配置。

## 可用脚本

- `npm run build` - 使用默认配置编译 TypeScript 代码
- `npm run build -- --config <path>` - 使用指定配置文件编译
- `npm run build:custom <config-file>` - 快捷方式使用自定义配置编译
- `npm run dev` - 开发模式（监听文件变化）
- `npm run clean` - 清理编译输出
- `npm run serve` - 启动 HTTP 服务器
- `npm start` - 构建并启动服务

### 构建示例

```bash
# 默认构建
npm run build

# 使用预设配置
npm run build -- --config configs/example-basic.json
npm run build -- --config configs/example-cdn.json
npm run build -- --config configs/example-china.json

# 使用自定义配置
npm run build -- --config my-custom-config.json

# 使用环境变量
LATENCY_CONFIG=configs/example-basic.json npm run build

# 构建并启动（使用自定义配置）
npm run build -- --config configs/example-cdn.json && npm run serve
```

## 跨平台脚本

项目使用纯Node.js编写的跨平台脚本，无需依赖系统特定命令：

### 清理脚本 (`scripts/clean.js`)
- 🗑️ 递归删除dist目录及其所有内容
- 📁 智能检测目录是否存在
- ✅ 兼容Windows、macOS、Linux
- 🛡️ 错误处理和详细日志

### 服务器脚本 (`scripts/serve.js`)
- 🚀 轻量级HTTP服务器
- 🌐 支持CORS跨域请求
- 📄 智能MIME类型识别
- 🚫 开发环境缓存控制
- 📝 详细的访问日志
- 🛑 优雅关闭处理
- 🎨 美观的错误页面

### 优势
- 不依赖系统命令（如rm、http-server等）
- 统一的开发体验，无论在什么操作系统
- 更好的错误处理和用户反馈
- 可自定义端口和主机地址

## 技术栈

- TypeScript 5.0+
- 原生 fetch + AbortController（HTTP 请求与超时）
- 原生 Node.js HTTP 模块（开发服务器）
- 原生 DOM API 