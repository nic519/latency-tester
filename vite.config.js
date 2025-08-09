import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'path';
import fs from 'fs';

export default defineConfig({
  root: '.', // 项目根目录
  publicDir: 'public', // 静态资源目录
  server: {
    port: 3000,
    open: true,
    host: true
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  // 插件配置
  plugins: [
    preact(),
    {
      name: 'copy-config',
      configureServer(server) {
        // 确保配置目录存在
        if (!fs.existsSync('public')) {
          fs.mkdirSync('public');
        }
        if (!fs.existsSync('public/config')) {
          fs.mkdirSync('public/config');
        }
        
        // 复制配置文件
        try {
          const configContent = fs.readFileSync('configs/example-china.json', 'utf8');
          fs.writeFileSync('public/config/services.json', configContent);
          console.log('✅ 配置文件已复制到 public/config/services.json');
        } catch (error) {
          console.error('❌ 复制配置文件失败:', error);
        }
      }
    }
  ]
}); 