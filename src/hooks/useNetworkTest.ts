import { useState, useCallback, useEffect } from 'preact/hooks';
import { TestService, ServiceConfig, TestResult, IPInfo, PerformanceDetails } from '../types/index.js';
import { 
  parseUrl, 
  isMobile,
  isPerformanceAPIAvailable,
  isMobilePerformanceLimited
} from '../utils/performance.js';

export function useNetworkTest() {
  const [testResults, setTestResults] = useState<Map<string, TestResult>>(new Map());
  const [overallStatus, setOverallStatus] = useState<'running' | 'finished' | 'error'>('running');
  const [completedTests, setCompletedTests] = useState(0);
  const [totalTests, setTotalTests] = useState(0);

  const parseHeaders = useCallback((headersString: string): Record<string, string> => {
    const headers: Record<string, string> = {};
    const lines = headersString.split('\n');
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (!trimmedLine) continue;
      
      const colonIndex = trimmedLine.indexOf(':');
      if (colonIndex === -1) continue;
      
      const key = trimmedLine.substring(0, colonIndex).trim();
      const value = trimmedLine.substring(colonIndex + 1).trim();
      
      if (key && value) {
        headers[key] = value;
      }
    }
    
    return headers;
  }, []);

  const getPerformanceDetails = useCallback(async (url: string, startTime: number, fetchStartTime: number): Promise<PerformanceDetails> => {
    console.log('🚀 获取性能数据:', { url });
    
    // 计算真实的网络请求时间
    const realNetworkTime = Date.now() - startTime;
    const details: PerformanceDetails = {
      totalTime: realNetworkTime
    };

    // 移动端兼容性检查
    const isMobileDevice = isMobile();
    const isPerformanceAvailable = isPerformanceAPIAvailable();
    const isMobileLimited = isMobilePerformanceLimited();
    
    console.log('🔍 环境检测:', {
      isMobile: isMobileDevice,
      performanceAPI: isPerformanceAvailable,
      isLimited: isMobileLimited
    });

    // 如果是移动端且性能受限，只返回基本时间
    if (isMobileDevice && (isMobileLimited || !isPerformanceAvailable)) {
      console.log('📱 移动端性能受限，仅返回响应时间');
      return details;
    }

    if (!isPerformanceAvailable) {
      console.log('❌ Performance API 不可用，仅返回响应时间');
      return details;
    }

    // 尝试从Performance API获取更精确的总时间
    try {
      await new Promise(resolve => setTimeout(resolve, isMobileDevice ? 300 : 100));

      const resourceEntries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      const targetUrl = parseUrl(url);
      
      // 简化的匹配逻辑
      const matchingEntry = resourceEntries.find(entry => {
        const entryTime = entry.fetchStart || entry.startTime;
        const timeMatch = Math.abs(entryTime - fetchStartTime) < 5000;
        const hostMatch = entry.name.includes(targetUrl.hostname);
        return timeMatch && hostMatch;
      });
      
      if (matchingEntry && matchingEntry.duration > 0) {
        details.totalTime = Math.round(matchingEntry.duration);
        console.log('🕒 使用Performance API精确时间:', details.totalTime, 'ms');
      } else {
        console.log('🕒 使用计算时间:', details.totalTime, 'ms');
      }
      
    } catch (error) {
      console.warn('❌ Performance API处理出错，使用计算时间:', error);
    }

    return details;
  }, []);

  // 监听测试完成状态
  useEffect(() => {
    if (totalTests > 0 && completedTests === totalTests) {
      setOverallStatus('finished');
    } else if (completedTests > 0) {
      setOverallStatus('running');
    }
  }, [completedTests, totalTests]);

  const testService = useCallback(async (service: TestService): Promise<TestResult> => {
    const startTime = Date.now();
    const isMobileDevice = isMobile();
    console.log(`🚀 开始测试 ${service.name}，开始时间: ${startTime}，移动端: ${isMobileDevice}`);
    
    const controller = new AbortController();
    // 移动端延长超时时间
    const adjustedTimeout = isMobileDevice ? service.timeout * 1.5 : service.timeout;
    const timeoutId = window.setTimeout(() => {
      console.log(`⏰ ${service.name} 请求超时 (${adjustedTimeout}ms)`);
      controller.abort();
    }, adjustedTimeout);

    try {
      const testUrl = `${service.url}${service.url.includes('?') ? '&' : '?'}t=${Date.now()}&r=${Math.random()}`;
      const headers = service.headers ? parseHeaders(service.headers) : {};
      
      // 使用no-cors模式的请求配置
      let fetchOptions: RequestInit = {
        signal: controller.signal,
        cache: 'no-store',
        headers: {}, // no-cors模式下不能使用自定义headers
        mode: 'no-cors', // 统一使用no-cors模式，避免CORS限制
        credentials: 'omit',
      };
      
      // 统一使用no-cors模式
      let useNoCorsMode = true;
      
      const fetchStartTime = Date.now(); // 记录实际的fetch开始时间
      console.log(`📡 开始fetch ${service.name}，fetch时间: ${fetchStartTime}，配置:`, {
        timeout: adjustedTimeout,
        mode: fetchOptions.mode,
        mobile: isMobileDevice,
        url: testUrl.substring(0, 50) + '...'
      });

      const response = await fetch(testUrl, fetchOptions);

      const responseTime = Date.now() - startTime;
      console.log(`⏱️ ${service.name} 响应时间: ${responseTime}ms${useNoCorsMode ? ' (no-cors模式)' : ''}`);
      
      const performanceDetails = await getPerformanceDetails(testUrl, startTime, fetchStartTime);
      console.log(`📊 ${service.name} 性能详情总时间: ${performanceDetails.totalTime}ms`);

      // no-cors模式下无法获取状态码，认为请求成功
      const isSuccess = useNoCorsMode ? true : response.ok;
      const statusCode = useNoCorsMode ? 200 : response.status;
      
      const result: TestResult = {
        success: isSuccess,
        responseTime,
        performance: performanceDetails,
        statusCode: statusCode,
        error: isSuccess ? undefined : `HTTP ${statusCode}${useNoCorsMode ? ' (no-cors)' : ''}`
      };

      // 直接更新状态，不依赖外部函数
      setTestResults(prevResults => {
        const newResults = new Map(prevResults);
        newResults.set(service.id, result);
        
        const newCompletedTests = newResults.size;
        setCompletedTests(newCompletedTests);
        
        return newResults;
      });
      
      return result;

    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      let errorMessage = '';
      
      console.error(`❌ ${service.name} 请求失败:`, error);
      
      if (error?.name === 'AbortError') {
        errorMessage = `Timeout ${responseTime}ms`;
        if (isMobileDevice) {
          errorMessage += ' (移动端)';
        }
      } else if (error?.name === 'TypeError' && error.message.includes('Failed to fetch')) {
        // 网络错误，可能是CORS或网络连接问题
        errorMessage = `Network Error ${responseTime}ms`;
        if (isMobileDevice) {
          errorMessage += ' (可能是移动网络或CORS限制)';
        }
      } else if (error?.name === 'TypeError' && error.message.includes('NetworkError')) {
        errorMessage = `Network Error ${responseTime}ms`;
        if (isMobileDevice) {
          errorMessage += ' (移动网络不稳定)';
        }
      } else {
        errorMessage = `Failed ${responseTime}ms`;
        if (isMobileDevice) {
          errorMessage += ` (${error.message || error.name || 'Unknown'})`;
        }
      }

      const result: TestResult = {
        success: false,
        responseTime,
        error: errorMessage
      };

      // 直接更新状态，不依赖外部函数
      setTestResults(prevResults => {
        const newResults = new Map(prevResults);
        newResults.set(service.id, result);
        
        const newCompletedTests = newResults.size;
        setCompletedTests(newCompletedTests);
        
        return newResults;
      });
      
      return result;
    } finally {
      clearTimeout(timeoutId);
    }
  }, []); // 移除所有依赖，避免循环

  const startAllTests = useCallback(async (services: TestService[]) => {
    // 重置状态
    setTestResults(new Map());
    setCompletedTests(0);
    setOverallStatus('running');
    setTotalTests(services.length);
    
    const promises = services.map(service => testService(service));
    await Promise.all(promises);
  }, []); // 移除testService依赖，避免循环

  return {
    testResults,
    overallStatus,
    completedTests,
    totalTests,
    startAllTests,
    testService
  };
} 