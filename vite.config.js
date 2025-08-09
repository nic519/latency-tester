import { defineConfig, loadEnv } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'path';
import fs from 'fs';

export default defineConfig(({ mode }) => {
  // 加载环境变量
  const env = loadEnv(mode, process.cwd(), '');
  const configType = env.VITE_CONFIG || 'china';

  return {
    root: '.', // 项目根目录
    publicDir: 'public', // 静态资源目录

    // 开发服务器配置
    server: {
      port: 3000,
      open: true,
      host: true,
      cors: true,
    },

    // 预览服务器配置
    preview: {
      port: 4173,
      host: true,
    },

    // 路径解析配置
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
        '@/components': resolve(__dirname, 'src/components'),
        '@/hooks': resolve(__dirname, 'src/hooks'),
        '@/utils': resolve(__dirname, 'src/utils'),
        '@/types': resolve(__dirname, 'src/types'),
        '@/styles': resolve(__dirname, 'src/styles'),
        '@/config': resolve(__dirname, 'src/config'),
      },
    },

    // 构建配置
    build: {
      target: 'es2020',
      minify: 'esbuild',
      sourcemap: mode === 'development',
      outDir: 'dist',
      assetsDir: 'assets',

      // 代码分割配置
      rollupOptions: {
        output: {
          // 手动分包
          manualChunks: {
            // Preact核心
            'vendor-preact': ['preact', 'preact/hooks'],
            // 工具库
            utils: ['src/utils/performance.ts', 'src/utils/useCopyResults.ts'],
            // 组件
            components: [
              'src/components/App.tsx',
              'src/components/MetricsPanel.tsx',
              'src/components/StatusIndicator.tsx',
              'src/components/CopyButton.tsx',
            ],
          },
          // 文件命名
          chunkFileNames: 'js/[name]-[hash].js',
          entryFileNames: 'js/[name]-[hash].js',
          assetFileNames: assetInfo => {
            const info = assetInfo.name.split('.');
            const ext = info[info.length - 1];
            if (/\.(css)$/.test(assetInfo.name)) {
              return `css/[name]-[hash].${ext}`;
            }
            if (/\.(png|jpe?g|gif|svg|ico|webp)$/.test(assetInfo.name)) {
              return `images/[name]-[hash].${ext}`;
            }
            if (/\.(woff2?|eot|ttf|otf)$/.test(assetInfo.name)) {
              return `fonts/[name]-[hash].${ext}`;
            }
            return `assets/[name]-[hash].${ext}`;
          },
        },
      },

      // 资源大小警告阈值
      chunkSizeWarningLimit: 1000,

      // 压缩配置
      cssCodeSplit: true,

      // 清理输出目录
      emptyOutDir: true,
    },

    // CSS配置
    css: {
      devSourcemap: true,
      modules: {
        localsConvention: 'camelCase',
      },
    },

    // 优化配置
    optimizeDeps: {
      include: ['preact', 'preact/hooks'],
      exclude: [],
    },

    // 插件配置
    plugins: [
      preact({
        devToolsEnabled: mode === 'development',
      }),

      // 配置文件复制插件
      {
        name: 'copy-config',
        configureServer(server) {
          setupConfigFiles(configType);
        },
        buildStart() {
          if (mode === 'production') {
            setupConfigFiles(configType);
          }
        },
      },

      // 构建信息插件
      {
        name: 'build-info',
        generateBundle(options, bundle) {
          if (mode === 'production') {
            console.log('\n📦 构建完成统计:');
            const chunks = Object.values(bundle).filter(
              item => item.type === 'chunk'
            );
            const assets = Object.values(bundle).filter(
              item => item.type === 'asset'
            );
            console.log(`  - JS文件: ${chunks.length} 个`);
            console.log(`  - 资源文件: ${assets.length} 个`);

            const totalSize = Object.values(bundle).reduce((total, item) => {
              return (
                total +
                (item.type === 'chunk' ? item.code.length : item.source.length)
              );
            }, 0);
            console.log(`  - 总大小: ${(totalSize / 1024).toFixed(2)} KB\n`);
          }
        },
      },
    ],

    // 定义全局常量
    define: {
      __APP_VERSION__: JSON.stringify(
        process.env.npm_package_version || '1.0.0'
      ),
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    },
  };
});

// 配置文件设置函数
function setupConfigFiles(configType) {
  try {
    // 确保配置目录存在
    if (!fs.existsSync('public')) {
      fs.mkdirSync('public');
    }
    if (!fs.existsSync('public/config')) {
      fs.mkdirSync('public/config');
    }

    // 根据配置类型选择配置文件
    const configFiles = {
      basic: 'configs/example-basic.json',
      cdn: 'configs/example-cdn.json',
      china: 'configs/example-china.json',
    };

    const configFile = configFiles[configType] || configFiles.china;

    if (fs.existsSync(configFile)) {
      const configContent = fs.readFileSync(configFile, 'utf8');
      fs.writeFileSync('public/config/services.json', configContent);
      console.log(
        `✅ 配置文件已复制: ${configFile} → public/config/services.json`
      );
    } else {
      console.warn(`⚠️  配置文件不存在: ${configFile}`);
    }
  } catch (error) {
    console.error('❌ 配置文件设置失败:', error);
  }
}
