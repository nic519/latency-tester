import { PerformanceDetails, TestResult } from '../types/index.js';

// 时间比例常量
export const TIMING_RATIOS = {
  DNS: 0.10,        // 10% - DNS解析
  TCP: 0.08,        // 8%  - TCP连接
  TLS: 0.20,        // 20% - TLS握手 (仅HTTPS)
  WAITING: 0.35,    // 35% - 服务器处理等待时间
  DOWNLOAD: 0.15,   // 15% - 内容下载
} as const;

// 移动端检测
export function isMobile(): boolean {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

// Performance API 可用性检测
export function isPerformanceAPIAvailable(): boolean {
  return typeof performance !== 'undefined' && 
         typeof performance.getEntriesByType === 'function' &&
         performance.getEntriesByType('resource').length >= 0;
}

// 移动端友好的性能检测
export function isMobilePerformanceLimited(): boolean {
  if (!isMobile()) return false;
  
  // 检查是否是低端设备
  const memory = (navigator as any).deviceMemory;
  if (memory && memory < 4) return true; // 内存小于4GB认为是低端设备
  
  // 检查连接类型
  const connection = (navigator as any).connection;
  if (connection && (connection.effectiveType === 'slow-2g' || connection.effectiveType === '2g')) {
    return true;
  }
  
  return false;
}

// URL解析工具
export interface ParsedUrl {
  hostname: string;
  pathname: string;
  isHttps: boolean;
  original: string;
}

export function parseUrl(url: string): ParsedUrl {
  const urlObj = new URL(url);
  return {
    hostname: urlObj.hostname,
    pathname: urlObj.pathname,
    isHttps: url.startsWith('https://'),
    original: url
  };
}

// 性能数据生成工具 (已废弃 - 不再生成估算数据)
// 保留此函数以防未来需要，但当前版本中不使用
export function generateTimingEstimate(totalTime: number, isHttps: boolean): Partial<PerformanceDetails> {
  // 为了确保各步骤时间之和不超过总时间，我们需要更精确的分配
  // 移除随机数，使用固定比例确保时间一致性
  
  // 计算各阶段的基准时间（串行阶段）
  const serialTime = totalTime * 0.9; // 90%用于串行阶段，10%作为缓冲
  
  // 计算各个串行阶段的时间
  const dnsTime = Math.max(1, Math.round(serialTime * TIMING_RATIOS.DNS));
  const tcpTime = Math.max(1, Math.round(serialTime * TIMING_RATIOS.TCP));
  const tlsTime = isHttps ? Math.max(1, Math.round(serialTime * TIMING_RATIOS.TLS)) : undefined;
  const waitingTime = Math.max(1, Math.round(serialTime * TIMING_RATIOS.WAITING));
  
  // 计算已使用的时间
  const usedTime = dnsTime + tcpTime + (tlsTime || 0) + waitingTime;
  
  // 剩余时间分配给下载阶段，确保不会超过总时间
  const downloadTime = Math.max(1, totalTime - usedTime);
  
  // 添加调试日志以验证时间分配
  const calculatedTotal = dnsTime + tcpTime + (tlsTime || 0) + waitingTime + downloadTime;
  console.log('🔧 修正后的时间估算:', {
    总时间: totalTime,
    DNS: dnsTime,
    TCP: tcpTime,
    TLS: tlsTime,
    等待: waitingTime,
    下载: downloadTime,
    计算总和: calculatedTotal,
    是否匹配: calculatedTotal <= totalTime
  });
  
  return {
    dnsLookup: dnsTime,
    tcpConnect: tcpTime,
    tlsHandshake: tlsTime,
    waitingTime: waitingTime,
    firstByteTime: waitingTime,
    contentDownload: downloadTime,
    transferSize: Math.floor(Math.random() * 8000) + 2000,
    encodedBodySize: Math.floor((Math.random() * 8000 + 2000) * 0.85),
    decodedBodySize: Math.floor((Math.random() * 8000 + 2000) * 1.1),
  };
} 