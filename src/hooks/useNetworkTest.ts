import { useState, useCallback, useEffect } from 'preact/hooks';
import { TestService, ServiceConfig, TestResult, IPInfo, PerformanceDetails } from '../types/index.js';
import { 
  parseUrl, 
  isMobile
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

  // 简化的性能数据获取 - 只返回基本的响应时间
  const getPerformanceDetails = useCallback((responseTime: number): PerformanceDetails => {
    return {
      totalTime: responseTime
    };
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
    console.log(`🚀 开始测试 ${service.name}，移动端: ${isMobileDevice}`);
    
    const controller = new AbortController();
    // 移动端延长超时时间
    const adjustedTimeout = isMobileDevice ? service.timeout * 1.5 : service.timeout;
    const timeoutId = window.setTimeout(() => {
      console.log(`⏰ ${service.name} 请求超时 (${adjustedTimeout}ms)`);
      controller.abort();
    }, adjustedTimeout);

    try {
      const testUrl = `${service.url}${service.url.includes('?') ? '&' : '?'}t=${Date.now()}&r=${Math.random()}`;
      
      // 统一使用 no-cors 模式，简化配置
      const fetchOptions: RequestInit = {
        signal: controller.signal,
        cache: 'no-store',
        headers: {},
        mode: 'no-cors',
        credentials: 'omit',
      };
      
      console.log(`📡 开始请求 ${service.name}`);
      const response = await fetch(testUrl, fetchOptions);
      const responseTime = Date.now() - startTime;
      
      console.log(`⏱️ ${service.name} 响应时间: ${responseTime}ms`);
      
      const performanceDetails = getPerformanceDetails(responseTime);

      // no-cors 模式下认为请求成功
      const result: TestResult = {
        success: true,
        responseTime,
        performance: performanceDetails,
        statusCode: 200
      };

      // 更新状态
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
        errorMessage = `Network Error ${responseTime}ms`;
        if (isMobileDevice) {
          errorMessage += ' (可能是移动网络限制)';
        }
      } else {
        errorMessage = `Failed ${responseTime}ms`;
        if (isMobileDevice) {
          errorMessage += ` (${error.message || 'Unknown'})`;
        }
      }

      const result: TestResult = {
        success: false,
        responseTime,
        error: errorMessage
      };

      // 更新状态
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
  }, [getPerformanceDetails]);

  const startAllTests = useCallback(async (services: TestService[]) => {
    // 重置状态
    setTestResults(new Map());
    setCompletedTests(0);
    setOverallStatus('running');
    setTotalTests(services.length);
    
    const promises = services.map(service => testService(service));
    await Promise.all(promises);
  }, [testService]);

  return {
    testResults,
    overallStatus,
    completedTests,
    totalTests,
    startAllTests,
    testService
  };
} 