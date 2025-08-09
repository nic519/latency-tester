import { h, Fragment } from 'preact';
import { TestResult, TestService, PerformanceDetails } from '../types';
import { getNetworkQuality } from '../utils/useCopyResults';

interface MetricsPanelProps {
  testResults: Map<string, TestResult>;
  services: TestService[];
}

// 主组件
export function MetricsPanel({ testResults, services }: MetricsPanelProps) {
  if (testResults.size === 0) {
    return null;
  }

  // 准备图表数据
  const chartData = Array.from(testResults.entries())
    .map(([serviceId, result]) => {
      const service = services.find(s => s.id === serviceId);
      if (!service) return null;
      
      const quality = getNetworkQuality(result.responseTime, result.performance);
      const responseTime = result.performance?.totalTime || result.responseTime;
      
      return {
        name: service.name,
        url: service.url,
        responseTime,
        quality,
        success: result.success,
        error: result.error,
        statusCode: result.statusCode
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.responseTime - b.responseTime); // 按响应时间排序

  const maxTime = Math.max(...chartData.map(d => d.responseTime));

  return (
    <div class="metrics-panel">
      <div class="latency-chart">
        {chartData.map((data, index) => (
          <div key={data.name} class="chart-bar-container">
            <div class="service-header">
              <div class="service-info">
                <div class="service-name-row">
                  <div class="service-name">{data.name}</div>
                  <div class="status-info">
                  {data.statusCode && (
                      <div class="status-code" style={`color: ${data.success ? '#28a745' : '#dc3545'}`}>
                        rcode:{data.statusCode}
                      </div>
                    )}
                    <div class="quality-badge-small" style={`background: ${data.quality.color}`}>
                      {data.quality.level}
                    </div>
                    
                  </div>
                </div>
                <div class="service-url">{data.url}</div>
              </div>
            </div>
            <div class="bar-wrapper">
              <div 
                class="latency-bar"
                style={`
                  width: ${(data.responseTime / maxTime) * 100}%;
                  background-color: ${data.success ? data.quality.color : '#dc3545'};
                `}
              >
                <span class="bar-value">
                  {data.responseTime}ms
                </span>
              </div>
              {!data.success && (
                <span class="error-indicator">
                  {data.error || '失败'}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
} 