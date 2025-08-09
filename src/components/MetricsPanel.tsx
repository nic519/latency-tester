import { h } from 'preact';
import { TestService, TestResult, PerformanceDetails } from '../types/index.js';

interface MetricsPanelProps {
  testResults: Map<string, TestResult>;
  services: TestService[];
}

export function MetricsPanel({ testResults, services }: MetricsPanelProps) {
  if (testResults.size === 0) {
    return null; // 没有结果时不显示面板
  }

  return (
    <div class="metrics-panel">
      <div class="metrics-header">
        <h2>详细技术指标</h2>
      </div>
      
      <div class="breakdown-grid">
        {Array.from(testResults.entries()).map(([serviceId, result]) => {
          const service = services.find(s => s.id === serviceId);
          if (!service) return null;
          
          return (
            <div key={serviceId} class="breakdown-item">
              <div class="breakdown-service">
                {service.name}
                <span class="breakdown-url">{service.url}</span>
              </div>
              
              <div class="breakdown-metrics-grid">
                <div class="metric-row">
                  <span class="metric-name">总响应时间</span>
                  <span class="metric-value">{result.responseTime}ms</span>
                </div>
                
                {result.performance?.dnsLookup && (
                  <div class="metric-row">
                    <span class="metric-name">DNS解析时间</span>
                    <span class="metric-value">{result.performance.dnsLookup}ms</span>
                  </div>
                )}
                
                {result.performance?.tcpConnect && (
                  <div class="metric-row">
                    <span class="metric-name">TCP连接时间</span>
                    <span class="metric-value">{result.performance.tcpConnect}ms</span>
                  </div>
                )}
                
                {result.performance?.tlsHandshake && (
                  <div class="metric-row">
                    <span class="metric-name">TLS握手时间</span>
                    <span class="metric-value">{result.performance.tlsHandshake}ms</span>
                  </div>
                )}
                
                {result.performance?.waitingTime && (
                  <div class="metric-row">
                    <span class="metric-name">服务器处理时间</span>
                    <span class="metric-value">{result.performance.waitingTime}ms</span>
                  </div>
                )}
                
                {result.performance?.contentDownload && (
                  <div class="metric-row">
                    <span class="metric-name">内容下载时间</span>
                    <span class="metric-value">{result.performance.contentDownload}ms</span>
                  </div>
                )}
                
                {result.statusCode && (
                  <div class="metric-row">
                    <span class="metric-name">HTTP状态码</span>
                    <span class="metric-value">{result.statusCode}</span>
                  </div>
                )}
                
                <div class="metric-row">
                  <span class="metric-name">状态</span>
                  <span class={`metric-value ${result.success ? 'success' : 'error'}`}>
                    {result.success ? '成功' : (result.error || '失败')}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
} 