import { PerformanceDetails, TestResult } from '../types/index.js';

// 时间比例常量
export const TIMING_RATIOS = {
  DNS: 0.08,        // 8%
  TCP: 0.12,        // 12%
  TLS: 0.15,        // 15% (仅HTTPS)
  WAITING: 0.45,    // 45%
  DOWNLOAD: 0.10,   // 10%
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

// 时间计算工具
export function calculateTimingSum(performance: PerformanceDetails): number {
  return (performance.redirectTime || 0) + 
         (performance.dnsLookup || 0) + 
         (performance.tcpConnect || 0) + 
         (performance.tlsHandshake || 0) + 
         (performance.waitingTime || 0) + 
         (performance.contentDownload || 0);
}

export function getTotalTime(result: TestResult): number {
  return result.performance?.totalTime || result.responseTime;
}

export function validateTimingLogic(performance: PerformanceDetails, totalTime: number): {
  isValid: boolean;
  stepsTotal: number;
  tolerance: number;
} {
  const stepsTotal = calculateTimingSum(performance);
  const tolerance = totalTime * 1.1; // 允许10%的误差
  
  return {
    isValid: stepsTotal <= tolerance,
    stepsTotal,
    tolerance
  };
}

// 性能数据生成工具
export function generateTimingEstimate(totalTime: number, isHttps: boolean): Partial<PerformanceDetails> {
  const baseTime = totalTime * (1 - TIMING_RATIOS.DOWNLOAD);
  
  const dnsTime = Math.max(1, Math.round(baseTime * TIMING_RATIOS.DNS + Math.random() * 10));
  const tcpTime = Math.max(1, Math.round(baseTime * TIMING_RATIOS.TCP + Math.random() * 15));
  const tlsTime = isHttps ? Math.max(1, Math.round(baseTime * TIMING_RATIOS.TLS + Math.random() * 20)) : undefined;
  const waitingTime = Math.max(1, Math.round(baseTime * TIMING_RATIOS.WAITING + Math.random() * 25));
  
  const usedTime = dnsTime + tcpTime + (tlsTime || 0) + waitingTime;
  const downloadTime = Math.max(1, totalTime - usedTime);
  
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

// Performance API条目匹配工具
export function findMatchingPerformanceEntry(
  resourceEntries: PerformanceResourceTiming[],
  targetUrl: ParsedUrl,
  fetchStartTime: number
): PerformanceResourceTiming | null {
  
  // 策略1: 精确URL匹配
  let matchingEntry = resourceEntries.find(entry => {
    try {
      const entryUrl = new URL(entry.name);
      const urlMatch = entryUrl.hostname === targetUrl.hostname && 
                      entryUrl.pathname === targetUrl.pathname;
      const timeMatch = Math.abs((entry.fetchStart || entry.startTime) - fetchStartTime) < 2000;
      return urlMatch && timeMatch;
    } catch {
      return false;
    }
  });
  
  // 策略2: 主机名匹配
  if (!matchingEntry) {
    const candidates = resourceEntries
      .filter(entry => {
        const timeMatch = Math.abs((entry.fetchStart || entry.startTime) - fetchStartTime) < 5000;
        const hostMatch = entry.name.includes(targetUrl.hostname);
        return timeMatch && hostMatch;
      })
      .sort((a, b) => Math.abs((a.fetchStart || a.startTime) - fetchStartTime) - 
                     Math.abs((b.fetchStart || b.startTime) - fetchStartTime));
    matchingEntry = candidates[0];
  }
  
  // 策略3: 最近时间匹配
  if (!matchingEntry && resourceEntries.length > 0) {
    const recentEntries = resourceEntries
      .filter(entry => Math.abs((entry.fetchStart || entry.startTime) - fetchStartTime) < 10000)
      .sort((a, b) => Math.abs((a.fetchStart || a.startTime) - fetchStartTime) - 
                     Math.abs((b.fetchStart || b.startTime) - fetchStartTime));
    matchingEntry = recentEntries[0];
  }
  
  return matchingEntry || null;
}

// 从Performance条目提取时序数据
export function extractTimingFromEntry(entry: PerformanceResourceTiming): {
  timing: Record<string, number>;
  hasValidTiming: boolean;
} {
  const timing = {
    dns: entry.domainLookupEnd - entry.domainLookupStart,
    tcp: entry.connectEnd - entry.connectStart,
    tls: entry.secureConnectionStart > 0 ? entry.connectEnd - entry.secureConnectionStart : 0,
    waiting: entry.responseStart - entry.requestStart,
    download: entry.responseEnd - entry.responseStart,
    redirect: entry.redirectEnd - entry.redirectStart
  };
  
  const hasValidTiming = Object.values(timing).some(value => value > 0);
  
  return { timing, hasValidTiming };
}

// 日志工具
export function logPerformanceDebug(
  resourceEntries: PerformanceResourceTiming[],
  targetUrl: ParsedUrl,
  startTime: number,
  fetchStartTime: number
): void {
  console.log('🔍 Performance API调试信息:');
  console.log('  - 总资源条目数:', resourceEntries.length);
  console.log('  - 目标URL:', targetUrl.original);
  console.log('  - 开始时间:', startTime, '| Fetch开始时间:', fetchStartTime);
}

export function logMatchResult(entry: PerformanceResourceTiming | null, strategy: string): void {
  if (entry) {
    console.log(`✅ ${strategy}匹配成功:`, entry.name);
    console.log('📊 找到匹配条目:', {
      name: entry.name,
      startTime: entry.startTime,
      fetchStart: entry.fetchStart,
      responseEnd: entry.responseEnd,
      duration: entry.duration
    });
  }
}

export function logTimingEstimate(details: PerformanceDetails): void {
  const usedTime = calculateTimingSum(details);
  console.log('🎯 估算数据生成完成:', {
    总时间: details.totalTime,
    DNS: details.dnsLookup,
    TCP: details.tcpConnect,
    TLS: details.tlsHandshake,
    等待: details.waitingTime,
    下载: details.contentDownload,
    验证总和: usedTime
  });
} 