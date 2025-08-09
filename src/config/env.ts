/**
 * 环境变量配置管理
 * 统一管理所有环境变量，提供类型安全的访问方式
 */

export interface AppConfig {
  title: string;
  version: string;
  debug: boolean;
  enableConsoleLog: boolean;
  enablePerformanceMonitoring: boolean;
}

export interface NetworkConfig {
  defaultTimeout: number;
  ipApiUrl: string;
  configType: 'basic' | 'cdn' | 'china';
  customConfigPath: string | undefined;
}

// 获取环境变量的辅助函数
const getEnvVar = (key: string, defaultValue: string = ''): string => {
  return import.meta.env[key] || defaultValue;
};

const getBooleanEnvVar = (
  key: string,
  defaultValue: boolean = false
): boolean => {
  const value = import.meta.env[key];
  if (value === undefined) return defaultValue;
  return value === 'true' || value === '1';
};

const getNumberEnvVar = (key: string, defaultValue: number): number => {
  const value = import.meta.env[key];
  if (value === undefined) return defaultValue;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
};

// 应用配置
export const appConfig: AppConfig = {
  title: getEnvVar('VITE_APP_TITLE', '网络延迟测试工具'),
  version: getEnvVar('VITE_APP_VERSION', '1.0.0'),
  debug: getBooleanEnvVar('VITE_DEBUG', false),
  enableConsoleLog: getBooleanEnvVar('VITE_ENABLE_CONSOLE_LOG', true),
  enablePerformanceMonitoring: getBooleanEnvVar(
    'VITE_ENABLE_PERFORMANCE_MONITORING',
    false
  ),
};

// 网络配置
export const networkConfig: NetworkConfig = {
  defaultTimeout: getNumberEnvVar('VITE_DEFAULT_TIMEOUT', 15000),
  ipApiUrl: getEnvVar('VITE_IP_API_URL', 'https://ipapi.co/json/'),
  configType: getEnvVar('VITE_CONFIG', 'china') as 'basic' | 'cdn' | 'china',
  customConfigPath: getEnvVar('VITE_CONFIG_PATH') || undefined,
};

// 开发环境检查
export const isDevelopment = import.meta.env.DEV;
export const isProduction = import.meta.env.PROD;

// 调试日志函数
export const debugLog = (...args: any[]) => {
  if (appConfig.debug && appConfig.enableConsoleLog) {
    console.log('[DEBUG]', ...args);
  }
};

// 性能监控函数
export const performanceLog = (label: string, fn: () => void) => {
  if (appConfig.enablePerformanceMonitoring) {
    console.time(label);
    fn();
    console.timeEnd(label);
  } else {
    fn();
  }
};

// 导出所有配置
export default {
  app: appConfig,
  network: networkConfig,
  isDevelopment,
  isProduction,
  debugLog,
  performanceLog,
};
