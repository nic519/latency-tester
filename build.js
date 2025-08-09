#!/usr/bin/env node

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 解析命令行参数
const args = process.argv.slice(2);
let configFile = null;

for (let i = 0; i < args.length; i++) {
    if (args[i] === '--config' || args[i] === '-c') {
        configFile = args[i + 1];
        break;
    }
}

// 如果没有指定配置文件，检查环境变量
if (!configFile) {
    configFile = process.env.LATENCY_CONFIG;
}

console.log('开始构建延迟测试工具...');

function ensureDir(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

function validateConfig(config) {
    if (!config || typeof config !== 'object') {
        throw new Error('配置文件不是有效的 JSON 对象');
    }

    if (!Array.isArray(config.services) || config.services.length === 0) {
        throw new Error('配置文件必须包含非空的 services 数组');
    }

    const idSet = new Set();
    config.services.forEach((service, index) => {
        if (!service || typeof service !== 'object') {
            throw new Error(`服务配置 ${index} 非法`);
        }
        const { name, url, id, timeout } = service;
        if (!name || !url || !id) {
            throw new Error(`服务配置 ${index} 缺少必要字段 (name, url, id)`);
        }
        if (!/^[A-Za-z0-9-]+$/.test(id)) {
            throw new Error(`服务配置 ${index} 的 id 不符合规则（仅允许字母、数字、连字符）: ${id}`);
        }
        if (idSet.has(id)) {
            throw new Error(`服务配置中存在重复 id: ${id}`);
        }
        idSet.add(id);
        if (typeof timeout !== 'number' || !Number.isFinite(timeout) || timeout <= 0) {
            throw new Error(`服务配置 ${index} 的 timeout 必须为正数毫秒`);
        }
    });

    if (config.dnsConfig && typeof config.dnsConfig.url !== 'string') {
        throw new Error('dnsConfig.url 必须为字符串');
    }
    if (config.ipApiConfig && typeof config.ipApiConfig.url !== 'string') {
        throw new Error('ipApiConfig.url 必须为字符串');
    }
}

try {
    // 清理dist目录
    console.log('🧹 清理构建目录...');
    try {
        execSync('node scripts/clean.js', { stdio: 'inherit' });
    } catch (error) {
        console.warn('⚠️ 清理过程中出现警告（可忽略）');
    }

    // 计算有效配置文件路径
    const defaultConfigPath = path.join(__dirname, 'src', 'config', 'services.json');
    const effectiveConfigPath = configFile || defaultConfigPath;

    // 检查配置文件是否存在
    if (!fs.existsSync(effectiveConfigPath)) {
        console.error(`❌ 错误: 配置文件不存在: ${effectiveConfigPath}`);
        process.exit(1);
    }

    // 读取并验证配置
    try {
        const configContent = fs.readFileSync(effectiveConfigPath, 'utf8');
        const parsed = JSON.parse(configContent);
        validateConfig(parsed);
        console.log(`✅ 配置文件验证通过，包含 ${parsed.services.length} 个服务`);
    } catch (error) {
        console.error(`❌ 配置文件格式错误: ${error.message}`);
        process.exit(1);
    }

    // 准备 dist 目录
    const distDir = path.join(__dirname, 'dist');
    const distConfigDir = path.join(distDir, 'config');
    ensureDir(distDir);
    ensureDir(distConfigDir);

    // 复制 index.html 到 dist 根
    const indexSrc = path.join(__dirname, 'index.html');
    const indexDst = path.join(distDir, 'index.html');
    if (fs.existsSync(indexSrc)) {
        fs.copyFileSync(indexSrc, indexDst);
        console.log(`📄 已复制 index.html -> ${indexDst}`);
    }

    // 复制配置文件到 dist/config/services.json
    const configDst = path.join(distConfigDir, 'services.json');
    fs.copyFileSync(effectiveConfigPath, configDst);
    console.log(`📋 配置文件已复制到: ${configDst}`);

    // 执行TypeScript编译
    console.log('🔨 编译TypeScript...');
    execSync('npx tsc', { stdio: 'inherit' });

    console.log('✅ 构建完成！');
    console.log('');
    console.log('使用方法:');
    console.log('  npm run serve    # 启动开发服务器 (将从 dist/ 提供静态文件)');
    console.log('  npm start        # 构建并启动服务器');
    console.log('');

} catch (error) {
    console.error('❌ 构建失败:', error.message);
    process.exit(1);
} 