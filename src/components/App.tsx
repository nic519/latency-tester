import { h } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import { TestService, ServiceConfig, TestResult, IPInfo, PerformanceDetails } from '../types/index.js';
import { StatusIndicator } from './StatusIndicator.js';
import { MetricsPanel } from './MetricsPanel.js';
import { CopyButton } from './CopyButton.js';
import { useCopyResults } from '../utils/useCopyResults.js';
import { 
  parseUrl, 
  generateTimingEstimate, 
  findMatchingPerformanceEntry, 
  extractTimingFromEntry, 
  logPerformanceDebug, 
  logMatchResult, 
  logTimingEstimate 
} from '../utils/performance.js';

export function App() {
  const [services, setServices] = useState<TestService[]>([]);
  const [testResults, setTestResults] = useState<Map<string, TestResult>>(new Map());
  const [overallStatus, setOverallStatus] = useState<'running' | 'finished' | 'error'>('running');
  const [completedTests, setCompletedTests] = useState(0);
  const [totalTests, setTotalTests] = useState(0);
  const [ipAddress, setIpAddress] = useState('Loading...');
  const [config, setConfig] = useState<ServiceConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  // 使用复制功能Hook
  const { copyStatus, copyResults, canCopy } = useCopyResults(testResults, services);

  const parseHeaders = (headersString: string): Record<string, string> => {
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
  };

  const getPerformanceDetails = async (url: string, startTime: number, fetchStartTime: number): Promise<PerformanceDetails> => {
    // 先计算真实的网络请求时间（不包含人为延迟）
    const realNetworkTime = Date.now() - startTime;
    const details: PerformanceDetails = {
      totalTime: realNetworkTime
    };

    try {
      // 等待Performance API数据就绪（这个延迟不应该影响总时间）
      await new Promise(resolve => setTimeout(resolve, 100));

      const resourceEntries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      
      // 解析目标URL
      const targetUrl = parseUrl(url);
      logPerformanceDebug(resourceEntries, targetUrl, startTime, fetchStartTime);
      
      // 寻找匹配的资源条目
      let matchingEntry = findMatchingPerformanceEntry(resourceEntries, targetUrl, fetchStartTime);
      
      if (matchingEntry) {
        logMatchResult(matchingEntry, '精确');
        
        // 使用Performance API的准确总时间（如果可用）
        if (matchingEntry.duration > 0) {
          details.totalTime = Math.round(matchingEntry.duration);
          console.log('🕒 使用Performance API总时间:', details.totalTime, 'ms');
        } else if (matchingEntry.responseEnd > 0 && matchingEntry.startTime > 0) {
          details.totalTime = Math.round(matchingEntry.responseEnd - matchingEntry.startTime);
          console.log('🕒 计算总时间:', details.totalTime, 'ms');
        } else {
          // 如果Performance API时间不可用，使用真实网络时间
          console.log('🕒 使用真实网络时间:', details.totalTime, 'ms');
        }
        
        // 尝试提取详细时序信息（可能因跨域限制而无法获取）
        const { timing, hasValidTiming } = extractTimingFromEntry(matchingEntry);
        
        console.log('🔍 时序提取结果:', timing);
        
        // 检查哪些时序数据有效（非零且非负）
        if (timing.dns > 0) {
          details.dnsLookup = Math.round(timing.dns);
        } else if (matchingEntry.domainLookupStart > 0) {
          details.dnsLookup = 0; // DNS缓存
        }
        
        if (timing.tcp > 0) {
          details.tcpConnect = Math.round(timing.tcp);
        } else if (matchingEntry.connectStart > 0) {
          details.tcpConnect = 0; // 连接复用
        }
        
        if (timing.tls > 0) {
          details.tlsHandshake = Math.round(timing.tls);
        }
        
        if (timing.waiting > 0) {
          details.waitingTime = Math.round(timing.waiting);
          details.firstByteTime = details.waitingTime;
        }
        
        if (timing.download >= 0) {
          details.contentDownload = Math.round(timing.download);
        }
        
        if (timing.redirect > 0) {
          details.redirectTime = Math.round(timing.redirect);
        }
        
        // 传输大小信息
        if (matchingEntry.transferSize >= 0) {
          details.transferSize = matchingEntry.transferSize;
        }
        if (matchingEntry.encodedBodySize >= 0) {
          details.encodedBodySize = matchingEntry.encodedBodySize;
        }
        if (matchingEntry.decodedBodySize >= 0) {
          details.decodedBodySize = matchingEntry.decodedBodySize;
        }
        
        console.log('📈 提取的性能数据:', details);
        console.log('🔒 详细时序可用:', hasValidTiming ? '是' : '否（跨域限制）');
        
        // 如果没有详细时序数据（跨域限制），生成合理估算
        if (!hasValidTiming) {
          console.log('🌐 跨域限制：生成基于总时间的合理估算');
          const estimatedTiming = generateTimingEstimate(details.totalTime, targetUrl.isHttps);
          Object.assign(details, estimatedTiming);
          logTimingEstimate(details);
        }
        
      } else {
        console.warn('❌ 未找到匹配的Performance条目');
        console.log('📋 所有可用条目:');
        resourceEntries.slice(0, 5).forEach((entry, i) => {
          console.log(`  ${i + 1}. ${entry.name} (时间: ${entry.fetchStart || entry.startTime})`);
        });
        
        // 生成估算数据
        console.log('🎭 生成估算数据');
        const estimatedTiming = generateTimingEstimate(details.totalTime, targetUrl.isHttps);
        Object.assign(details, estimatedTiming);
        logTimingEstimate(details);
      }
      
    } catch (error) {
      console.warn('❌ Performance API处理出错:', error);
      const targetUrl = parseUrl(url);
      const estimatedTiming = generateTimingEstimate(details.totalTime, targetUrl.isHttps);
      Object.assign(details, estimatedTiming);
      logTimingEstimate(details);
    }

    return details;
  };
  
  const updateTestResult = (serviceId: string, result: TestResult) => {
    setTestResults(prevResults => {
      const newResults = new Map(prevResults);
      newResults.set(serviceId, result);
      
      const newCompletedTests = newResults.size;
      const newOverallStatus = newCompletedTests === totalTests ? 'finished' : 'running';
      
      setCompletedTests(newCompletedTests);
      setOverallStatus(newOverallStatus);
      
      return newResults;
    });
  };

  const testService = async (service: TestService): Promise<TestResult> => {
    const startTime = Date.now();
    console.log(`🚀 开始测试 ${service.name}，开始时间: ${startTime}`);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), service.timeout);

    try {
      const testUrl = `${service.url}${service.url.includes('?') ? '&' : '?'}t=${Date.now()}&r=${Math.random()}`;
      const headers = service.headers ? parseHeaders(service.headers) : {};
      
      const fetchStartTime = Date.now(); // 记录实际的fetch开始时间
      console.log(`📡 开始fetch ${service.name}，fetch时间: ${fetchStartTime}`);
      const response = await fetch(testUrl, {
        signal: controller.signal,
        cache: 'no-store',
        headers: headers
      });

      const responseTime = Date.now() - startTime;
      console.log(`⏱️ ${service.name} 响应时间: ${responseTime}ms`);
      const performanceDetails = await getPerformanceDetails(testUrl, startTime, fetchStartTime);
      console.log(`📊 ${service.name} 性能详情总时间: ${performanceDetails.totalTime}ms`);

      const result: TestResult = {
        success: response.ok,
        responseTime,
        performance: performanceDetails,
        statusCode: response.status,
        error: response.ok ? undefined : `HTTP ${response.status}`
      };

      updateTestResult(service.id, result);
      return result;

    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      let errorMessage = '';
      
      if (error?.name === 'AbortError') {
        errorMessage = `Timeout ${responseTime}ms`;
      } else {
        errorMessage = `Failed ${responseTime}ms`;
      }

      const result: TestResult = {
        success: false,
        responseTime,
        error: errorMessage
      };

      updateTestResult(service.id, result);
      return result;
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const startAllTests = async () => {
    const promises = services.map(service => testService(service));
    await Promise.all(promises);
  };

  const loadConfig = async () => {
    try {
      const response = await fetch('./config/services.json');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const loadedConfig = await response.json() as ServiceConfig;
      
      // 验证配置文件格式
      if (!loadedConfig.services || !Array.isArray(loadedConfig.services)) {
        throw new Error('配置文件格式错误：缺少 services 数组');
      }
      
      if (loadedConfig.services.length === 0) {
        throw new Error('配置文件错误：services 数组为空');
      }
      
      setConfig(loadedConfig);
      setServices(loadedConfig.services);
      setTotalTests(loadedConfig.services.length);
      setConfigError(null);
      
      return loadedConfig;
    } catch (error: any) {
      console.error('Failed to load config:', error);
      setConfigError(error.message || '配置文件加载失败');
      setOverallStatus('error');
      return null;
    }
  };

  const fetchUserInfo = async (loadedConfig: ServiceConfig) => {
    try {
      const url = loadedConfig?.ipApiConfig?.url || 'https://ipapi.co/json/';
      const response = await fetch(url);
      const data: IPInfo = await response.json();
      
      setIpAddress(data.ip || 'Unable to get');
    } catch (error) {
      console.error('Failed to fetch IP info:', error);
      setIpAddress('Failed');
    }
  };

  const init = async () => {
    const loadedConfig = await loadConfig();
    if (loadedConfig) {
      // 并行执行测试和信息获取
      await Promise.all([
        startAllTests(),
        fetchUserInfo(loadedConfig)
      ]);
    }
  };

  useEffect(() => {
    init();
  }, []);

  // 当services更新时，重新开始测试
  useEffect(() => {
    if (services.length > 0) {
      startAllTests();
    }
  }, [services]);

  if (configError) {
    return (
      <div class="container">
        <div class="header">
          <div class="header-content">
            <h1>Network Connection Test</h1>
            <p>IP: {ipAddress}</p>
          </div>
          <StatusIndicator status="error" />
        </div>
        
        <div class="config-error">
          <h3>配置文件加载失败</h3>
          <p>无法加载 services.json 配置文件，请检查：</p>
          <ul>
            <li>配置文件是否存在：<code>src/config/services.json</code></li>
            <li>配置文件格式是否正确</li>
            <li>网络连接是否正常</li>
          </ul>
          <p>请修复配置文件后刷新页面重试。</p>
          <p>错误详情：{configError}</p>
        </div>
      </div>
    );
  }

  return (
    <div class="container">
      <div class="header">
        <div class="header-content">
          <h1>Connection Test</h1>
          <p>IP: {ipAddress}</p>
        </div>
        <div class="header-actions">
          {canCopy && (
            <CopyButton 
              copyStatus={copyStatus}
              onCopy={copyResults}
              compact={true}
            />
          )} 
          <StatusIndicator 
            status={overallStatus} 
            completedTests={completedTests}
            totalTests={totalTests}
          /> 
        </div>
      </div> 

      <MetricsPanel testResults={testResults} services={services} />

 

    </div>
  );
} 