import { TestService, ServiceConfig, TestResult, IPInfo, DNSResult, TestStatus, OverallStatus } from './types/index.js';

export class NetworkTester {
    private testServices: TestService[] = [];
    private completedTests: number = 0;
    private totalTests: number = 0;
    private config: ServiceConfig | null = null;

    constructor() {
        this.init();
    }

    private async init(): Promise<void> {
        await this.loadConfig();
        this.createTestItems();
        this.startAllTests();
        this.fetchUserInfo();
        this.fetchDNSInfo();
    }

    private async loadConfig(): Promise<void> {
        try {
            const response = await fetch('./config/services.json');
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            this.config = await response.json() as ServiceConfig;
            
            // 验证配置文件格式
            if (!this.config.services || !Array.isArray(this.config.services)) {
                throw new Error('配置文件格式错误：缺少 services 数组');
            }
            
            if (this.config.services.length === 0) {
                throw new Error('配置文件错误：services 数组为空');
            }
            
            this.testServices = this.config.services;
            this.totalTests = this.testServices.length;
        } catch (error) {
            console.error('Failed to load config:', error);
            // 显示错误信息而不是使用默认配置
            this.useDefaultConfig();
        }
    }

    private useDefaultConfig(): void {
        // 不使用硬编码的默认配置，而是显示错误信息
        this.testServices = [];
        this.totalTests = 0;
        this.showConfigError();
    }

    private showConfigError(): void {
        const grid = document.getElementById('testsGrid');
        if (!grid) return;
        
        grid.innerHTML = `
            <div class="config-error">
                <h3>配置文件加载失败</h3>
                <p>无法加载 services.json 配置文件，请检查：</p>
                <ul>
                    <li>配置文件是否存在：<code>src/config/services.json</code></li>
                    <li>配置文件格式是否正确</li>
                    <li>网络连接是否正常</li>
                </ul>
                <p>请修复配置文件后刷新页面重试。</p>
            </div>
        `;
        
        // 更新状态指示器
        const statusIndicator = document.getElementById('statusIndicator');
        const statusText = document.getElementById('statusText');
        const spinner = document.getElementById('spinner');
        
        if (statusIndicator && statusText && spinner) {
            statusIndicator.className = 'status-indicator status-error';
            statusText.textContent = 'Config Error';
            spinner.style.display = 'none';
        }
    }

    private createTestItems(): void {
        const grid = document.getElementById('testsGrid');
        if (!grid) return;
        
        this.testServices.forEach(service => {
            const item = document.createElement('div');
            item.className = 'test-item';
            item.innerHTML = `
                <div class="test-left">
                    <div class="service-name">${service.name}</div>
                </div>
                <div class="test-right">
                    <div class="test-status testing" id="status-${service.id}">Testing</div>
                    <div class="result-text" id="result-${service.id}">Connecting...</div>
                </div>
            `;
            grid.appendChild(item);
        });
    }

    private async testService(service: TestService): Promise<TestResult> {
        const startTime = Date.now();
        const statusEl = document.getElementById(`status-${service.id}`);
        const resultEl = document.getElementById(`result-${service.id}`);

        if (!statusEl || !resultEl) {
            throw new Error(`Elements not found for service ${service.id}`);
        }

        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), service.timeout);

        try {
            const testUrl = `${service.url}${service.url.includes('?') ? '&' : '?'}t=${Date.now()}&r=${Math.random()}`;
            const response = await fetch(testUrl, {
                signal: controller.signal,
                cache: 'no-store'
            });

            const responseTime = Date.now() - startTime;

            if (response.ok) {
                statusEl.textContent = 'Normal';
                statusEl.className = 'test-status success';
                resultEl.textContent = `${responseTime}ms`;

                return {
                    success: true,
                    responseTime,
                    statusCode: response.status
                };
            } else {
                statusEl.textContent = 'Error';
                statusEl.className = 'test-status error';
                const errorMessage = `HTTP${response.status} ${responseTime}ms`;
                resultEl.textContent = errorMessage;

                return {
                    success: false,
                    responseTime,
                    error: errorMessage,
                    statusCode: response.status
                };
            }
        } catch (error: any) {
            const responseTime = Date.now() - startTime;

            statusEl.textContent = 'Error';
            statusEl.className = 'test-status error';

            let errorMessage = '';
            if (error?.name === 'AbortError') {
                errorMessage = `Timeout ${responseTime}ms`;
            } else if (error?.message) {
                errorMessage = `Failed ${responseTime}ms`;
            } else {
                errorMessage = `Failed ${responseTime}ms`;
            }

            resultEl.textContent = errorMessage;

            return {
                success: false,
                responseTime,
                error: errorMessage
            };
        } finally {
            clearTimeout(timeoutId);
            this.completedTests++;
            this.updateOverallStatus();
        }
    }

    private async startAllTests(): Promise<void> {
        const promises = this.testServices.map(service => this.testService(service));
        await Promise.all(promises);
    }

    private updateOverallStatus(): void {
        if (this.completedTests === this.totalTests) {
            const statusIndicator = document.getElementById('statusIndicator');
            const statusText = document.getElementById('statusText');
            const spinner = document.getElementById('spinner');
            
            if (statusIndicator && statusText && spinner) {
                statusIndicator.className = 'status-indicator status-finished';
                statusText.textContent = 'Complete';
                spinner.style.display = 'none';
            }
        }
    }

    private async fetchUserInfo(): Promise<void> {
        try {
            const url = this.config?.ipApiConfig?.url || 'https://ipapi.co/json/';
            const response = await fetch(url);
            const data: IPInfo = await response.json();
            
            const ipElement = document.getElementById('ipAddress');
            if (ipElement) {
                ipElement.textContent = data.ip || 'Unable to get';
            }
        } catch (error) {
            console.error('Failed to fetch IP info:', error);
            const ipElement = document.getElementById('ipAddress');
            if (ipElement) {
                ipElement.textContent = 'Failed';
            }
        }
    }

    private async fetchDNSInfo(): Promise<void> {
        try {
            const url = this.config?.dnsConfig?.url || 'https://203.107.1.33/191959/d?host=clavaplus-api.lavamusic.com';
            const response = await fetch(url, { cache: 'no-store' });
            const dnsContent = document.getElementById('dnsContent');
            
            if (dnsContent) {
                if (response.ok) {
                    const data = await response.json();
                    dnsContent.textContent = JSON.stringify(data, null, 2);
                } else {
                    dnsContent.textContent = `DNS query HTTP${response.status}`;
                }
            }
        } catch (error: any) {
            console.error('DNS query failed:', error);
            const dnsElement = document.getElementById('dnsContent');
            if (dnsElement) {
                dnsElement.textContent = `DNS query failed: ${error.message || 'Unknown error'}`;
            }
        }
    }
} 