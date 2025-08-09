export interface TestService {
  name: string;
  url: string;
  id: string;
  timeout: number;
  headers?: string;
}

export interface ServiceConfig {
  services: TestService[];
  ipApiConfig: {
    url: string;
  };
}

// 简化的性能详情接口 - 只保留实际使用的字段
export interface PerformanceDetails {
  totalTime: number;         // 总响应时间（主要指标）
  dnsLookup?: number;        // DNS解析时间
  tcpConnect?: number;       // TCP连接时间
  tlsHandshake?: number;     // TLS握手时间
  firstByteTime?: number;    // 首字节时间 (TTFB)
}

export interface TestResult {
  success: boolean;
  responseTime: number;
  performance?: PerformanceDetails;
  error?: string;
  statusCode?: number;
}

export interface IPInfo {
  ip?: string;
  city?: string;
  region?: string;
  country?: string;
  [key: string]: any;
}

export type TestStatus = 'testing' | 'success' | 'error';
export type OverallStatus = 'running' | 'finished'; 