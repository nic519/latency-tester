import { h } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import { TestService, ServiceConfig, TestResult, IPInfo, DNSResult, PerformanceDetails } from '../types/index.js';
import { StatusIndicator } from './StatusIndicator.js';
import { TestItem } from './TestItem.js';
import { MetricsPanel } from './MetricsPanel.js';
import { DNSSection } from './DNSSection.js';

export function App() {
  const [services, setServices] = useState<TestService[]>([]);
  const [testResults, setTestResults] = useState<Map<string, TestResult>>(new Map());
  const [overallStatus, setOverallStatus] = useState<'running' | 'finished' | 'error'>('running');
  const [completedTests, setCompletedTests] = useState(0);
  const [totalTests, setTotalTests] = useState(0);
  const [ipAddress, setIpAddress] = useState('Loading...');
  const [dnsData, setDnsData] = useState('Querying...');
  const [config, setConfig] = useState<ServiceConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);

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

  const getPerformanceDetails = (url: string, startTime: number): PerformanceDetails | undefined => {
    try {
      const details: PerformanceDetails = {
        totalTime: Date.now() - startTime
      };

      // 等待一小段时间让性能条目被记录
      setTimeout(() => {
        try {
          const resourceEntries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
          
          // 查找匹配的资源条目 - 寻找在startTime之后开始的条目
          const matchingEntry = resourceEntries
            .filter(entry => entry.startTime >= startTime - 100) // 允许一些时间误差
            .find(entry => {
              // 尝试匹配URL的一部分
              const entryUrl = entry.name;
              const testUrlParts = url.split('?')[0].split('/');
              const testHost = testUrlParts[2]; // 获取域名部分
              
              return entryUrl.includes(testHost) || entryUrl.includes(url.split('?')[0]);
            });

          if (matchingEntry) {
            console.log('Found matching performance entry:', matchingEntry);
            
            // DNS解析时间
            if (matchingEntry.domainLookupEnd && matchingEntry.domainLookupStart) {
              const dnsTime = matchingEntry.domainLookupEnd - matchingEntry.domainLookupStart;
              if (dnsTime > 0) {
                details.dnsLookup = Math.round(dnsTime);
                console.log('DNS lookup time:', dnsTime);
              }
            }

            // TCP连接时间
            if (matchingEntry.connectEnd && matchingEntry.connectStart) {
              const tcpTime = matchingEntry.connectEnd - matchingEntry.connectStart;
              if (tcpTime > 0) {
                details.tcpConnect = Math.round(tcpTime);
                console.log('TCP connect time:', tcpTime);
              }
            }

            // TLS握手时间
            if (matchingEntry.secureConnectionStart && matchingEntry.secureConnectionStart > 0 && matchingEntry.connectEnd) {
              const tlsTime = matchingEntry.connectEnd - matchingEntry.secureConnectionStart;
              if (tlsTime > 0) {
                details.tlsHandshake = Math.round(tlsTime);
                console.log('TLS handshake time:', tlsTime);
              }
            }

            // 等待时间（服务器处理时间）
            if (matchingEntry.responseStart && matchingEntry.requestStart) {
              const waitTime = matchingEntry.responseStart - matchingEntry.requestStart;
              if (waitTime > 0) {
                details.waitingTime = Math.round(waitTime);
                console.log('Waiting time:', waitTime);
              }
            }

            // 内容下载时间
            if (matchingEntry.responseEnd && matchingEntry.responseStart) {
              const dlTime = matchingEntry.responseEnd - matchingEntry.responseStart;
              if (dlTime > 0) {
                details.contentDownload = Math.round(dlTime);
                console.log('Content download time:', dlTime);
              }
            }
          } else {
            console.log('No matching performance entry found for:', url);
          }
        } catch (error) {
          console.warn('Error processing performance entry:', error);
        }
      }, 100);

      return details;
    } catch (error) {
      console.warn('无法获取性能详情:', error);
      return {
        totalTime: Date.now() - startTime
      };
    }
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
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), service.timeout);

    try {
      const testUrl = `${service.url}${service.url.includes('?') ? '&' : '?'}t=${Date.now()}&r=${Math.random()}`;
      const headers = service.headers ? parseHeaders(service.headers) : {};
      
      const response = await fetch(testUrl, {
        signal: controller.signal,
        cache: 'no-store',
        headers: headers
      });

      const responseTime = Date.now() - startTime;
      const performanceDetails = getPerformanceDetails(testUrl, startTime);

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

  const fetchDNSInfo = async (loadedConfig: ServiceConfig) => {
    try {
      const url = loadedConfig?.dnsConfig?.url || 'https://dns.alidns.com/resolve?name=baidu.com&type=A';
      const response = await fetch(url, { cache: 'no-store' });
      
      if (response.ok) {
        const data = await response.json();
        setDnsData(JSON.stringify(data, null, 2));
      } else {
        setDnsData(`DNS query HTTP${response.status}`);
      }
    } catch (error: any) {
      console.error('DNS query failed:', error);
      setDnsData(`DNS query failed: ${error.message || 'Unknown error'}`);
    }
  };

  const init = async () => {
    const loadedConfig = await loadConfig();
    if (loadedConfig) {
      // 并行执行测试和信息获取
      await Promise.all([
        startAllTests(),
        fetchUserInfo(loadedConfig),
        fetchDNSInfo(loadedConfig)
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
          <h1>Network Connection Test</h1>
          <p>IP: {ipAddress}</p>
        </div>
        <StatusIndicator 
          status={overallStatus} 
          completedTests={completedTests}
          totalTests={totalTests}
        />
      </div>

      <div class="instruction">
        When you see COMPLETE, please take a screenshot and send it back to us.
      </div>

      <MetricsPanel testResults={testResults} services={services} />

{/* 
      <div class="tests-section">
        <div class="tests-grid">
          {services.map(service => (
            <TestItem
              key={service.id}
              service={service}
              result={testResults.get(service.id)}
            />
          ))}
        </div>
      </div> */}

      <DNSSection dnsData={dnsData} />
    </div>
  );
} 