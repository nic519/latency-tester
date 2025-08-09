import { useState, useCallback } from 'preact/hooks';
import { TestService, ServiceConfig, IPInfo } from '../types/index.js';
import { 
  isMobile,
  isPerformanceAPIAvailable
} from '../utils/performance.js';

export function useAppConfig() {
  const [services, setServices] = useState<TestService[]>([]);
  const [config, setConfig] = useState<ServiceConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [ipAddress, setIpAddress] = useState('Loading...');
  const [deviceInfo, setDeviceInfo] = useState<string>('');

  const loadConfig = useCallback(async (): Promise<ServiceConfig | null> => {
    try {
      // 尝试多个可能的路径
      const possiblePaths = [
        '/config/services.json',  // Vite开发服务器路径
        './config/services.json', // 相对路径
        '/public/config/services.json' // 备用路径
      ];
      
      let response: Response | null = null;
      let lastError: Error | null = null;
      
      for (const path of possiblePaths) {
        try {
          console.log(`🔍 尝试加载配置文件: ${path}`);
          response = await fetch(path);
          if (response.ok) {
            console.log(`✅ 成功加载配置文件: ${path}`);
            break;
          } else {
            console.log(`❌ 配置文件不存在或无法访问: ${path} (${response.status})`);
          }
        } catch (error) {
          console.log(`❌ 配置文件加载失败: ${path}`, error);
          lastError = error as Error;
          continue;
        }
      }
      
      if (!response || !response.ok) {
        throw new Error(`无法从任何路径加载配置文件。最后错误: ${lastError?.message || 'Unknown error'}`);
      }
      
      const loadedConfig = await response.json() as ServiceConfig;
      
      // 验证配置文件格式
      if (!loadedConfig.services || !Array.isArray(loadedConfig.services)) {
        throw new Error('配置文件格式错误：缺少 services 数组');
      }
      
      if (loadedConfig.services.length === 0) {
        throw new Error('配置文件错误：services 数组为空');
      }
      
      console.log(`✅ 配置文件加载成功，包含 ${loadedConfig.services.length} 个服务`);
      setConfig(loadedConfig);
      setServices(loadedConfig.services);
      setConfigError(null);
      
      return loadedConfig;
    } catch (error: any) {
      console.error('❌ 配置文件加载失败:', error);
      const errorMessage = error.message || '配置文件加载失败';
      setConfigError(errorMessage);
      return null;
    }
  }, []);

  const fetchUserInfo = useCallback(async (loadedConfig?: ServiceConfig) => {
    try {
      const configToUse = loadedConfig || config;
      const url = configToUse?.ipApiConfig?.url || 'https://ipapi.co/json/';
      const response = await fetch(url);
      const data: IPInfo = await response.json();
      
      setIpAddress(data.ip || 'Unable to get');
    } catch (error) {
      console.error('Failed to fetch IP info:', error);
      setIpAddress('Failed');
    }
  }, [config]);

  const getDeviceInfo = useCallback((): string => {
    const isMobileDevice = isMobile();
    const isPerformanceAvailable = isPerformanceAPIAvailable();
    const connection = (navigator as any).connection;
    const memory = (navigator as any).deviceMemory;
    
    let info = isMobileDevice ? '📱 移动端' : '💻 桌面端';
    if (memory) info += ` | 内存: ${memory}GB`;
    if (connection) {
      info += ` | 网络: ${connection.effectiveType || connection.type || 'Unknown'}`;
    }
    info += ` | Performance API: ${isPerformanceAvailable ? '✅' : '❌'}`;
    
    return info;
  }, []);

  const initializeApp = useCallback(async () => {
    // 设置设备信息
    setDeviceInfo(getDeviceInfo());
    
    // 加载配置
    const loadedConfig = await loadConfig();
    if (loadedConfig) {
      // 获取用户信息
      await fetchUserInfo(loadedConfig);
      return loadedConfig;
    }
    return null;
  }, [loadConfig, fetchUserInfo, getDeviceInfo]);

  return {
    services,
    config,
    configError,
    ipAddress,
    deviceInfo,
    loadConfig,
    fetchUserInfo,
    initializeApp,
    setServices
  };
} 