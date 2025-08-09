# 延迟测试工具使用说明

## 快速开始

### 1. 使用默认配置
```bash
npm run build
npm run serve
```

### 2. 使用预设配置
```bash
# 基础服务测试（Google DNS、Cloudflare、GitHub）
npm run build -- --config configs/example-basic.json

# CDN性能测试（AWS、Cloudflare、Google Fonts等）
npm run build -- --config configs/example-cdn.json

# 中国大陆网络测试（百度、腾讯、阿里等）
npm run build -- --config configs/example-china.json
```

### 3. 使用自定义配置
```bash
# 创建自己的配置文件
cp configs/example-basic.json my-config.json

# 编辑配置文件...

# 使用自定义配置构建
npm run build -- --config my-config.json
```

## 配置文件格式

```json
{
  "services": [
    {
      "name": "显示名称",
      "url": "https://example.com/test-endpoint",
      "id": "unique-identifier",
      "timeout": 10000
    }
  ],
  "dnsConfig": {
    "url": "https://dns-provider.com/resolve?name=example.com&type=A"
  },
  "ipApiConfig": {
    "url": "https://ip-api.com/json/"
  }
}
```

### 字段说明
- `name`: 在界面上显示的服务名称
- `url`: 要测试的URL地址
- `id`: 唯一标识符，用于DOM元素ID（只能包含字母、数字、连字符）
- `timeout`: 超时时间（毫秒）
- `dnsConfig.url`: DNS查询API地址
- `ipApiConfig.url`: IP信息获取API地址

## 环境变量

```bash
# 通过环境变量指定配置文件
LATENCY_CONFIG=configs/example-cdn.json npm run build

# 指定服务器端口
PORT=3000 npm run serve

# 指定服务器主机
HOST=0.0.0.0 npm run serve
```

## 脚本说明

- `npm run build` - 构建项目（使用默认配置）
- `npm run clean` - 清理构建文件
- `npm run serve` - 启动开发服务器
- `npm run dev` - TypeScript监听模式
- `npm start` - 构建并启动服务器

## 常见问题

### Q: 端口被占用怎么办？
A: 使用环境变量指定其他端口：
```bash
PORT=3000 npm run serve
```

### Q: 如何测试内网服务？
A: 创建自定义配置文件，将URL改为内网地址：
```json
{
  "services": [
    {
      "name": "内网API",
      "url": "http://192.168.1.100:8080/health",
      "id": "internal-api",
      "timeout": 5000
    }
  ]
}
```

### Q: 如何添加更多测试服务？
A: 在配置文件的`services`数组中添加更多项目即可。

### Q: 构建时出现配置文件错误？
A: 检查JSON格式是否正确，确保所有必需字段都存在：
- 每个service必须有name、url、id、timeout字段
- id必须唯一且只包含字母、数字、连字符

## 示例用法

### 测试CDN性能
```bash
npm run build -- --config configs/example-cdn.json
npm run serve
# 访问 http://localhost:8080
```

### 测试中国大陆网络
```bash
npm run build -- --config configs/example-china.json
npm run serve
```

### 自定义测试场景
1. 复制一个现有配置文件
2. 修改services数组，添加您要测试的服务
3. 使用自定义配置构建和运行 