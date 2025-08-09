import { useState } from 'preact/hooks';
import { TestService, TestResult, PerformanceDetails } from '../types/index.js';

function getNetworkQuality(responseTime: number, performance?: PerformanceDetails): { level: string, color: string, description: string } {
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

export function useCopyResults(testResults: Map<string, TestResult>, services: TestService[]) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copying' | 'success' | 'error'>('idle');

  const generateCopyText = (): string => {
    const timestamp = new Date().toLocaleString('zh-CN');
    let text = `网络连接测试结果 - ${timestamp}\n`;
    text += `${'='.repeat(50)}\n\n`;

    Array.from(testResults.entries()).forEach(([serviceId, result]) => {
      const service = services.find(s => s.id === serviceId);
      if (!service) return;

      const quality = getNetworkQuality(result.responseTime, result.performance);
      const totalTime = result.performance?.totalTime || result.responseTime;

      text += `【${service.name}】\n`;
      text += `URL: ${service.url}\n`;
      text += `总响应时间: ${totalTime}ms\n`;
      text += `网络质量: ${quality.level} (${quality.description})\n`;
      text += `连接状态: ${result.success ? '成功' : (result.error || '失败')}\n`;
      
      if (result.statusCode) {
        text += `HTTP状态码: ${result.statusCode}\n`;
      }

      // 添加详细时序信息（如果可用）
      if (result.performance) {
        const perf = result.performance;
        if (perf.dnsLookup !== undefined) {
          text += `DNS解析: ${perf.dnsLookup === 0 ? '使用缓存' : `${perf.dnsLookup}ms`}\n`;
        }
        if (perf.tcpConnect !== undefined) {
          text += `TCP连接: ${perf.tcpConnect === 0 ? '复用连接' : `${perf.tcpConnect}ms`}\n`;
        }
        if (perf.tlsHandshake !== undefined && service.url.startsWith('https://')) {
          text += `TLS握手: ${perf.tlsHandshake === 0 ? '复用会话' : `${perf.tlsHandshake}ms`}\n`;
        }
        if (perf.firstByteTime !== undefined) {
          text += `首字节时间: ${perf.firstByteTime}ms\n`;
        }
      }

      text += `\n`;
    });

    // 添加总结信息
    const totalServices = testResults.size;
    const successfulServices = Array.from(testResults.values()).filter(r => r.success).length;
    const avgResponseTime = Array.from(testResults.values())
      .reduce((sum, r) => sum + (r.performance?.totalTime || r.responseTime), 0) / totalServices;

    text += `测试总结:\n`;
    text += `总服务数: ${totalServices}\n`;
    text += `成功连接: ${successfulServices}/${totalServices}\n`;
    text += `平均响应时间: ${Math.round(avgResponseTime)}ms\n`;

    return text;
  };

  const copyResults = async () => {
    setCopyStatus('copying');
    
    try {
      const textToCopy = generateCopyText();
      
      // 使用现代 Clipboard API
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        // 降级方案：使用传统方法
        const textArea = document.createElement('textarea');
        textArea.value = textToCopy;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
      }
      
      setCopyStatus('success');
      
      // 3秒后重置状态
      setTimeout(() => setCopyStatus('idle'), 3000);
    } catch (error) {
      console.error('复制失败:', error);
      setCopyStatus('error');
      setTimeout(() => setCopyStatus('idle'), 3000);
    }
  };

  return {
    copyStatus,
    copyResults,
    canCopy: testResults.size > 0
  };
} 