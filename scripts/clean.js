#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.dirname(__dirname);

/**
 * 递归删除目录及其所有内容
 * @param {string} dirPath - 要删除的目录路径
 */
function removeDirectory(dirPath) {
    if (!fs.existsSync(dirPath)) {
        console.log(`📁 目录不存在: ${dirPath}`);
        return;
    }

    try {
        // 获取目录中的所有文件和子目录
        const files = fs.readdirSync(dirPath);
        
        for (const file of files) {
            const filePath = path.join(dirPath, file);
            const stat = fs.lstatSync(filePath);
            
            if (stat.isDirectory()) {
                // 递归删除子目录
                removeDirectory(filePath);
            } else {
                // 删除文件
                fs.unlinkSync(filePath);
                console.log(`🗑️  删除文件: ${filePath}`);
            }
        }
        
        // 删除空目录
        fs.rmdirSync(dirPath);
        console.log(`📂 删除目录: ${dirPath}`);
        
    } catch (error) {
        console.error(`❌ 删除失败: ${error.message}`);
        process.exit(1);
    }
}

// 主程序
const distPath = path.join(projectRoot, 'dist');

console.log('🧹 开始清理构建目录...');
console.log(`📍 项目根目录: ${projectRoot}`);
console.log(`📍 目标目录: ${distPath}`);

removeDirectory(distPath);

console.log('✅ 清理完成！'); 