import { h } from 'preact';
import { TestService, TestResult, PerformanceDetails } from '../types/index.js';

interface MetricsPanelProps {
  testResults: Map<string, TestResult>;
  services: TestService[];
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes === 0) return '-';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
}

function getNetworkQuality(responseTime: number, performance?: PerformanceDetails): { level: string, color: string, description: string } {
  const totalTime = performance?.totalTime || responseTime;
  
  if (totalTime < 100) {
    return { level: '优秀', color: '#28a745', description: '网络连接质量极佳' };
  } else if (totalTime < 300) {
    return { level: '良好', color: '#20c997', description: '网络连接质量良好' };
  } else if (totalTime < 1000) {
    return { level: '一般', color: '#ffc107', description: '网络连接质量一般' };
  } else if (totalTime < 3000) {
    return { level: '较差', color: '#fd7e14', description: '网络连接较慢' };
  } else {
    return { level: '很差', color: '#dc3545', description: '网络连接很慢' };
  }
}

export function MetricsPanel({ testResults, services }: MetricsPanelProps) {
  if (testResults.size === 0) {
    return null; // 没有结果时不显示面板
  }

  return (
    <div class="metrics-panel">
      <div class="metrics-header">
        <h2>详细网络性能指标</h2>
        <p class="metrics-description">
          以下显示了每个服务的详细网络连接指标，包括DNS解析、TCP连接、TLS握手等各个阶段的耗时。
          <br/>
          <small style="color: #6c757d;">
            注意：由于浏览器安全策略，跨域请求的详细时序数据可能受限。
            系统会尽可能提取真实数据，并在必要时基于总响应时间生成合理估算。
          </small>
        </p>
      </div>
      
      <div class="breakdown-grid">
        {Array.from(testResults.entries()).map(([serviceId, result]) => {
          const service = services.find(s => s.id === serviceId);
          if (!service) return null;
          
          const quality = getNetworkQuality(result.responseTime, result.performance);
          
          return (
            <div key={serviceId} class="breakdown-item">
              <div class="breakdown-header">
                <div class="breakdown-service">
                  <div class="service-name-large">{service.name}</div>
                  <div class="breakdown-url">{service.url}</div>
                </div>
                <div class="quality-indicator" style={`background: ${quality.color}`}>
                  {quality.level}
                </div>
              </div>
              
              <div class="breakdown-metrics-grid">
                {/* 基本指标 */}
                <div class="metrics-section">
                  <h4 class="section-title">基本指标</h4>
                  
                  <div class="metric-row">
                    <span class="metric-name">总响应时间</span>
                    <span class="metric-value primary">
                      {result.performance?.totalTime || result.responseTime}ms
                    </span>
                  </div>
                  
                  {result.statusCode && (
                    <div class="metric-row">
                      <span class="metric-name">HTTP状态码</span>
                      <span class={`metric-value ${result.success ? 'success' : 'error'}`}>
                        {result.statusCode}
                      </span>
                    </div>
                  )}
                  
                  <div class="metric-row">
                    <span class="metric-name">连接状态</span>
                    <span class={`metric-value ${result.success ? 'success' : 'error'}`}>
                      {result.success ? '成功' : (result.error || '失败')}
                    </span>
                  </div>
                </div>

                {/* 网络时序指标 */}
                <div class="metrics-section">
                  <h4 class="section-title">网络时序分析</h4>
                  
                  {result.performance?.redirectTime !== undefined && (
                    <div class="metric-row">
                      <span class="metric-name">重定向时间</span>
                      <span class="metric-value">
                        {result.performance.redirectTime === 0 ? '无重定向' : `${result.performance.redirectTime}ms`}
                      </span>
                    </div>
                  )}
                  
                  {result.performance?.dnsLookup !== undefined ? (
                    <div class="metric-row">
                      <span class="metric-name">DNS解析时间</span>
                      <span class="metric-value">
                        {result.performance.dnsLookup === 0 ? '使用缓存' : `${result.performance.dnsLookup}ms`}
                      </span>
                    </div>
                  ) : (
                    <div class="metric-row">
                      <span class="metric-name">DNS解析时间</span>
                      <span class="metric-value unavailable">无法获取</span>
                    </div>
                  )}
                  
                  {result.performance?.tcpConnect !== undefined ? (
                    <div class="metric-row">
                      <span class="metric-name">TCP连接时间</span>
                      <span class="metric-value">
                        {result.performance.tcpConnect === 0 ? '复用连接' : `${result.performance.tcpConnect}ms`}
                      </span>
                    </div>
                  ) : (
                    <div class="metric-row">
                      <span class="metric-name">TCP连接时间</span>
                      <span class="metric-value unavailable">无法获取</span>
                    </div>
                  )}
                  
                  {result.performance?.tlsHandshake !== undefined ? (
                    <div class="metric-row">
                      <span class="metric-name">TLS握手时间</span>
                      <span class="metric-value">
                        {result.performance.tlsHandshake === 0 ? '复用会话' : `${result.performance.tlsHandshake}ms`}
                      </span>
                    </div>
                  ) : service.url.startsWith('https://') ? (
                    <div class="metric-row">
                      <span class="metric-name">TLS握手时间</span>
                      <span class="metric-value unavailable">无法获取</span>
                    </div>
                  ) : null}
                  
                  {result.performance?.networkLatency !== undefined && (
                    <div class="metric-row">
                      <span class="metric-name">网络延迟</span>
                      <span class="metric-value">{result.performance.networkLatency}ms</span>
                    </div>
                  )}
                  
                  {!result.performance && (
                    <div class="metric-row">
                      <span class="metric-name">详细时序</span>
                      <span class="metric-value unavailable">
                        无法获取详细时序数据 - 可能由于跨域限制或浏览器兼容性
                      </span>
                    </div>
                  )}
                </div>

                {/* 数据传输指标 */}
                {result.performance && (
                  <div class="metrics-section">
                    <h4 class="section-title">数据传输分析</h4>
                    
                    {result.performance.firstByteTime && (
                      <div class="metric-row">
                        <span class="metric-name">首字节时间 (TTFB)</span>
                        <span class="metric-value">{result.performance.firstByteTime}ms</span>
                      </div>
                    )}
                    
                    {result.performance.waitingTime && (
                      <div class="metric-row">
                        <span class="metric-name">服务器处理时间</span>
                        <span class="metric-value">{result.performance.waitingTime}ms</span>
                      </div>
                    )}
                    
                    {result.performance.contentDownload && (
                      <div class="metric-row">
                        <span class="metric-name">内容下载时间</span>
                        <span class="metric-value">{result.performance.contentDownload}ms</span>
                      </div>
                    )}
                    
                    {result.performance.transferSize && (
                      <div class="metric-row">
                        <span class="metric-name">传输大小</span>
                        <span class="metric-value">{formatBytes(result.performance.transferSize)}</span>
                      </div>
                    )}
                    
                    {result.performance.encodedBodySize && (
                      <div class="metric-row">
                        <span class="metric-name">编码后大小</span>
                        <span class="metric-value">{formatBytes(result.performance.encodedBodySize)}</span>
                      </div>
                    )}
                    
                    {result.performance.decodedBodySize && (
                      <div class="metric-row">
                        <span class="metric-name">解码后大小</span>
                        <span class="metric-value">{formatBytes(result.performance.decodedBodySize)}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* 性能建议 */}
                <div class="metrics-section">
                  <h4 class="section-title">性能评估</h4>
                  <div class="quality-description">
                    <span style={`color: ${quality.color}`}>● {quality.description}</span>
                  </div>
                  {result.performance && (
                    <div>
                      {/* 时间逻辑验证（调试信息） */}
                      {(() => {
                        const perf = result.performance;
                        const stepsTotal = (perf.redirectTime || 0) + (perf.dnsLookup || 0) + 
                                         (perf.tcpConnect || 0) + (perf.tlsHandshake || 0) + 
                                         (perf.waitingTime || 0) + (perf.contentDownload || 0);
                        const actualTotal = perf.totalTime || result.responseTime;
                        const isLogical = stepsTotal <= actualTotal * 1.1; // 允许10%的误差
                        
                        if (!isLogical && (perf.dnsLookup || perf.tcpConnect || perf.tlsHandshake)) {
                          return (
                            <div class="time-validation" style="margin-top: 8px; padding: 8px; background: #fff3cd; border-radius: 4px; font-size: 12px;">
                              <div style="color: #856404; font-weight: bold;">⚠️ 时间逻辑验证</div>
                              <div>总时间: {actualTotal}ms</div>
                              <div>各步骤总和: {stepsTotal}ms</div>
                              <div style="color: #856404;">
                                {stepsTotal > actualTotal ? '各步骤时间之和超过总时间，可能存在计算误差' : '时间逻辑正常'}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })()}
                      
                      <div class="performance-tips">
                        {result.performance.dnsLookup && result.performance.dnsLookup > 50 && (
                          <div class="tip">• DNS解析较慢，可考虑使用DNS缓存或更快的DNS服务器</div>
                        )}
                        {result.performance.tcpConnect && result.performance.tcpConnect > 100 && (
                          <div class="tip">• TCP连接耗时较长，可能受到网络距离影响</div>
                        )}
                        {result.performance.firstByteTime && result.performance.firstByteTime > 500 && (
                          <div class="tip">• 服务器响应较慢，建议优化服务器性能</div>
                        )}
                        {result.performance.contentDownload && result.performance.contentDownload > 200 && (
                          <div class="tip">• 内容下载较慢，可考虑启用压缩或CDN加速</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
} 