import { h, Fragment } from 'preact';
import { TestResult, TestService, PerformanceDetails } from '../types';
import { getNetworkQuality } from '../utils/useCopyResults';

interface MetricsPanelProps {
  testResults: Map<string, TestResult>;
  services: TestService[];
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
        <MetricSection title="">
          <MetricRow 
            name="响应时间"
            value={`${result.performance?.totalTime || result.responseTime}ms`}
            className="primary"
          />
          
          {result.statusCode && (
            <MetricRow 
              name="状态码"
              value={result.statusCode}
              className={result.success ? 'success' : 'error'}
            />
          )}
          
          <MetricRow 
            name="状态"
            value={result.success ? '成功' : (result.error || '失败')}
            className={result.success ? 'success' : 'error'}
          />
        </MetricSection>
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
          网络延迟测试结果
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