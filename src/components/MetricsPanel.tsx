import { h, Fragment } from 'preact';
import { TestService, TestResult, PerformanceDetails } from '../types/index.js';
import { calculateTimingSum, getTotalTime, validateTimingLogic } from '../utils/performance.js';

interface MetricsPanelProps {
  testResults: Map<string, TestResult>;
  services: TestService[];
}

interface QualityInfo {
  level: string;
  color: string;
  description: string;
}

// 工具函数
function formatBytes(bytes?: number): string {
  if (!bytes || bytes === 0) return '-';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
}

function getNetworkQuality(responseTime: number, performance?: PerformanceDetails): QualityInfo {
  const totalTime = performance?.totalTime || responseTime;
  
  if (totalTime < 100) {
    return { level: '优', color: '#28a745', description: '网络连接质量极佳' };
  } else if (totalTime < 300) {
    return { level: '良', color: '#20c997', description: '网络连接质量良好' };
  } else if (totalTime < 1000) {
    return { level: '一般', color: '#ffc107', description: '网络连接质量一般' };
  } else if (totalTime < 3000) {
    return { level: '差', color: '#fd7e14', description: '网络连接较慢' };
  } else {
    return { level: '很差', color: '#dc3545', description: '网络连接很慢' };
  }
}

// 子组件：MetricRow
interface MetricRowProps {
  name: string;
  value: string | number;
  className?: string;
}

function MetricRow({ name, value, className = '' }: MetricRowProps) {
  return (
    <div class="metric-row">
      <span class="metric-name">{name}</span>
      <span class={`metric-value ${className}`}>
        {value}
      </span>
    </div>
  );
}

// 子组件：MetricSection
interface MetricSectionProps {
  title: string;
  children: any;
}

function MetricSection({ title, children }: MetricSectionProps) {
  return (
    <div class="metric-section">
      <h4 class="section-title">{title}</h4>
      {children}
    </div>
  );
}

// 子组件：BasicMetrics
interface BasicMetricsProps {
  result: TestResult;
}

function BasicMetrics({ result }: BasicMetricsProps) {
  return (
    <MetricSection title="基本指标">
      <MetricRow 
        name="总响应时间"
        value={`${result.performance?.totalTime || result.responseTime}ms`}
        className="primary"
      />
      
      {result.statusCode && (
        <MetricRow 
          name="HTTP状态码"
          value={result.statusCode}
          className={result.success ? 'success' : 'error'}
        />
      )}
      
      <MetricRow 
        name="连接状态"
        value={result.success ? '成功' : (result.error || '失败')}
        className={result.success ? 'success' : 'error'}
      />
    </MetricSection>
  );
}

// 子组件：NetworkTimingMetrics
interface NetworkTimingMetricsProps {
  result: TestResult;
  service: TestService;
}

function NetworkTimingMetrics({ result, service }: NetworkTimingMetricsProps) {
  const perf = result.performance;
  
  return (
    <MetricSection title="网络时序分析">
      {perf?.redirectTime !== undefined && (
        <MetricRow 
          name="重定向时间"
          value={perf.redirectTime === 0 ? '无重定向' : `${perf.redirectTime}ms`}
        />
      )}
      
      <MetricRow 
        name="DNS解析时间"
        value={
          perf?.dnsLookup !== undefined 
            ? (perf.dnsLookup === 0 ? '使用缓存' : `${perf.dnsLookup}ms`)
            : '无法获取'
        }
        className={perf?.dnsLookup === undefined ? 'unavailable' : ''}
      />
      
      <MetricRow 
        name="TCP连接时间"
        value={
          perf?.tcpConnect !== undefined 
            ? (perf.tcpConnect === 0 ? '复用连接' : `${perf.tcpConnect}ms`)
            : '无法获取'
        }
        className={perf?.tcpConnect === undefined ? 'unavailable' : ''}
      />
      
      {service.url.startsWith('https://') && (
        <MetricRow 
          name="TLS握手时间"
          value={
            perf?.tlsHandshake !== undefined 
              ? (perf.tlsHandshake === 0 ? '复用会话' : `${perf.tlsHandshake}ms`)
              : '无法获取'
          }
          className={perf?.tlsHandshake === undefined ? 'unavailable' : ''}
        />
      )}
      
      {perf?.networkLatency !== undefined && (
        <MetricRow 
          name="网络延迟"
          value={`${perf.networkLatency}ms`}
        />
      )}
      
      {!perf && (
        <MetricRow 
          name="详细时序"
          value="无法获取详细时序数据 - 可能由于跨域限制或浏览器兼容性"
          className="unavailable"
        />
      )}
    </MetricSection>
  );
}

// 子组件：PerformanceAssessment
interface PerformanceAssessmentProps {
  result: TestResult;
  quality: QualityInfo;
}

function PerformanceAssessment({ result, quality }: PerformanceAssessmentProps) {
  const perf = result.performance;
  
  return (
    <MetricSection title="性能评估">
      <div class="quality-description">
        <span style={`color: ${quality.color}`}>● {quality.description}</span>
      </div>
      
      {perf && (
        <Fragment>
          {/* 时间逻辑验证 */}
          {(() => {
            const actualTotal = getTotalTime(result);
            const validation = validateTimingLogic(perf, actualTotal);
            
            if (!validation.isValid && (perf.dnsLookup || perf.tcpConnect || perf.tlsHandshake)) {
              return (
                <div class="time-validation">
                  <div class="validation-title">⚠️ 时间逻辑验证</div>
                  <div>总时间: {actualTotal}ms</div>
                  <div>各步骤总和: {validation.stepsTotal}ms</div>
                  <div class="validation-detail">
                    {validation.stepsTotal > actualTotal 
                      ? '各步骤时间之和超过总时间，可能存在计算误差' 
                      : '时间逻辑正常'
                    }
                  </div>
                </div>
              );
            }
            return null;
          })()}
          
          <div class="performance-tips">
            {perf.dnsLookup && perf.dnsLookup > 50 && (
              <div class="performance-tip">• DNS解析较慢，可考虑使用DNS缓存或更快的DNS服务器</div>
            )}
            {perf.tcpConnect && perf.tcpConnect > 100 && (
              <div class="performance-tip">• TCP连接耗时较长，可能受到网络距离影响</div>
            )}
            {perf.firstByteTime && perf.firstByteTime > 500 && (
              <div class="performance-tip">• 服务器响应较慢，建议优化服务器性能</div>
            )}
            {perf.contentDownload && perf.contentDownload > 200 && (
              <div class="performance-tip">• 内容下载较慢，可考虑启用压缩或CDN加速</div>
            )}
          </div>
        </Fragment>
      )}
    </MetricSection>
  );
}

// 子组件：MetricCard
interface MetricCardProps {
  service: TestService;
  result: TestResult;
}

function MetricCard({ service, result }: MetricCardProps) {
  const quality = getNetworkQuality(result.responseTime, result.performance);
  
  return (
    <div class="metric-card transition hover:shadow-lg">
      <div class="metric-card-header">
        <div class="service-info">
          <div class="service-name">{service.name}</div>
          <div class="service-url break-words">{service.url}</div>
        </div>
        <div class="quality-badge" style={`background: ${quality.color}`}>
          {quality.level}
        </div>
      </div>
      
      <div class="metric-sections">
        <BasicMetrics result={result} />
        <NetworkTimingMetrics result={result} service={service} />
        <PerformanceAssessment result={result} quality={quality} />
      </div>
    </div>
  );
}

// 主组件
export function MetricsPanel({ testResults, services }: MetricsPanelProps) {
  if (testResults.size === 0) {
    return null;
  }

  return (
    <div class="metrics-panel">
      <div class="metrics-header">
        <p class="metrics-description">
          以下显示了每个服务的详细网络连接指标，包括DNS解析、TCP连接、TLS握手等各个阶段的耗时。
          <br/>
          <small class="text-muted">
            注意：由于浏览器安全策略，跨域请求的详细时序数据可能受限。
            系统会尽可能提取真实数据，并在必要时基于总响应时间生成合理估算。
          </small>
        </p>
      </div>
      
      <div class="metrics-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {Array.from(testResults.entries()).map(([serviceId, result]) => {
          const service = services.find(s => s.id === serviceId);
          if (!service) return null;
          
          return (
            <MetricCard 
              key={serviceId}
              service={service}
              result={result}
            />
          );
        })}
      </div>
    </div>
  );
} 