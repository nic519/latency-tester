#!/usr/bin/env node

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.dirname(__dirname);
const staticRoot = path.join(projectRoot, 'dist');

// 配置
const PORT = process.env.PORT || 8080;
const HOST = process.env.HOST || 'localhost';

// MIME 类型映射
const mimeTypes = {
    'html': 'text/html; charset=utf-8',
    'htm': 'text/html; charset=utf-8',
    'js': 'application/javascript; charset=utf-8',
    'mjs': 'application/javascript; charset=utf-8',
    'css': 'text/css; charset=utf-8',
    'json': 'application/json; charset=utf-8',
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'gif': 'image/gif',
    'svg': 'image/svg+xml',
    'ico': 'image/x-icon',
    'txt': 'text/plain; charset=utf-8',
    'md': 'text/markdown; charset=utf-8'
};

function getMimeType(filePath) {
    const ext = path.extname(filePath).toLowerCase().slice(1);
    return mimeTypes[ext] || 'application/octet-stream';
}

function logRequest(method, url, statusCode, filePath) {
    const timestamp = new Date().toISOString();
    const statusEmoji = statusCode === 200 ? '✅' : statusCode === 404 ? '❌' : '⚠️';
    console.log(`${statusEmoji} [${timestamp}] ${method} ${url} -> ${statusCode} (${filePath})`);
}

function safeJoin(base, targetPath) {
    const safePath = path.normalize(path.join(base, targetPath));
    if (!safePath.startsWith(base)) {
        return null;
    }
    return safePath;
}

const server = http.createServer((req, res) => {
    let requestPath = req.url === '/' ? '/index.html' : req.url;

    const urlParts = requestPath.split('?');
    requestPath = urlParts[0];

    const filePath = safeJoin(staticRoot, requestPath);
    if (!filePath) {
        res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h1>403 - 禁止访问</h1>');
        logRequest(req.method, req.url, 403, 'PATH_TRAVERSAL');
        return;
    }

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        logRequest(req.method, req.url, 200, 'OPTIONS');
        return;
    }

    if (!fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>404 - 页面未找到</title>
                <meta charset="utf-8">
                <style>
                    body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
                    h1 { color: #e74c3c; }
                    p { color: #7f8c8d; }
                </style>
            </head>
            <body>
                <h1>404 - 页面未找到</h1>
                <p>请求的文件 <code>${requestPath}</code> 不存在</p>
                <p><a href="/">返回首页</a></p>
            </body>
            </html>
        `);
        logRequest(req.method, req.url, 404, filePath);
        return;
    }

    const stat = fs.lstatSync(filePath);
    if (stat.isDirectory()) {
        const indexPath = path.join(filePath, 'index.html');
        if (fs.existsSync(indexPath)) {
            const content = fs.readFileSync(indexPath);
            res.writeHead(200, { 'Content-Type': getMimeType(indexPath) });
            res.end(content);
            logRequest(req.method, req.url, 200, indexPath);
        } else {
            res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>403 - 禁止访问</title>
                    <meta charset="utf-8">
                </head>
                <body>
                    <h1>403 - 禁止访问目录</h1>
                    <p><a href="/">返回首页</a></p>
                </body>
                </html>
            `);
            logRequest(req.method, req.url, 403, filePath);
        }
        return;
    }

    try {
        const content = fs.readFileSync(filePath);
        const mimeType = getMimeType(filePath);

        res.writeHead(200, { 'Content-Type': mimeType });
        res.end(content);
        logRequest(req.method, req.url, 200, filePath);

    } catch (error) {
        res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>500 - 服务器错误</title>
                <meta charset="utf-8">
            </head>
            <body>
                <h1>500 - 服务器内部错误</h1>
                <p>读取文件时发生错误: ${error.message}</p>
                <p><a href="/">返回首页</a></p>
            </body>
            </html>
        `);
        logRequest(req.method, req.url, 500, filePath);
        console.error(`❌ 读取文件错误: ${error.message}`);
    }
});

server.listen(PORT, HOST, () => {
    console.log('🚀 延迟测试工具开发服务器已启动');
    console.log(`📍 静态根目录: ${staticRoot}`);
    console.log(`🌐 服务器地址: http://${HOST}:${PORT}`);
    console.log(`⏰ 启动时间: ${new Date().toLocaleString()}`);
    console.log('');
    console.log('按 Ctrl+C 停止服务器');
    console.log('');
});

process.on('SIGINT', () => {
    console.log('\n');
    console.log('🛑 正在关闭服务器...');
    server.close(() => {
        console.log('✅ 服务器已关闭');
        process.exit(0);
    });
});

process.on('SIGTERM', () => {
    console.log('\n');
    console.log('🛑 收到终止信号，正在关闭服务器...');
    server.close(() => {
        console.log('✅ 服务器已关闭');
        process.exit(0);
    });
}); 