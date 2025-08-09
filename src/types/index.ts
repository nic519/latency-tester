export interface TestService {
  name: string;
  url: string;
  id: string;
  timeout: number;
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

export interface TestResult {
  success: boolean;
  responseTime: number;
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