import { PerformanceDetails } from '../types/index.js';

// 移动端检测
export function isMobile(): boolean {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

// URL解析工具
export interface ParsedUrl {
  hostname: string;
  pathname: string;
  isHttps: boolean;
  original: string;
}

export function parseUrl(url: string): ParsedUrl {
  try {
    const urlObj = new URL(url);
    return {
      hostname: urlObj.hostname,
      pathname: urlObj.pathname,
      isHttps: url.startsWith('https://'),
      original: url
    };
  } catch {
    // 如果 URL 解析失败，返回基本信息
    return {
      hostname: url,
      pathname: '',
      isHttps: url.startsWith('https://'),
      original: url
    };
  }
} 