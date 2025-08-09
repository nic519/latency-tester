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

export interface PerformanceDetails {
  dnsLookup?: number;        // DNS解析时间
  tcpConnect?: number;       // TCP连接时间
  tlsHandshake?: number;     // TLS握手时间
  requestSent?: number;      // 请求发送时间
  waitingTime?: number;      // 服务器处理时间 (TTFB)
  contentDownload?: number;  // 内容下载时间
  totalTime: number;         // 总时间
  redirectTime?: number;     // 重定向时间
  transferSize?: number;     // 传输大小 (字节)
  encodedBodySize?: number;  // 编码后的响应体大小
  decodedBodySize?: number;  // 解码后的响应体大小
  firstByteTime?: number;    // 首字节时间 (TTFB)
  networkLatency?: number;   // 网络延迟
  processingTime?: number;   // 浏览器处理时间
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