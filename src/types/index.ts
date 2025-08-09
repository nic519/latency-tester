export interface TestService {
  name: string;
  url: string;
  id: string;
  timeout: number;
  headers?: string;
}

export interface ServiceConfig {
  services: TestService[];
  dnsConfig: {
    url: string;
  };
  ipApiConfig: {
    url: string;
  };
}

export interface PerformanceDetails {
  dnsLookup?: number;        // DNS解析时间
  tcpConnect?: number;       // TCP连接时间
  tlsHandshake?: number;     // TLS握手时间
  requestSent?: number;      // 请求发送时间
  waitingTime?: number;      // 服务器处理时间
  contentDownload?: number;  // 内容下载时间
  totalTime: number;         // 总时间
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

export interface DNSResult {
  [key: string]: any;
}

export type TestStatus = 'testing' | 'success' | 'error';
export type OverallStatus = 'running' | 'finished'; 