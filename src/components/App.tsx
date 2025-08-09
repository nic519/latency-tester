import { h } from 'preact';
import { useEffect } from 'preact/hooks';
import { StatusIndicator } from './StatusIndicator.js';
import { MetricsPanel } from './MetricsPanel.js';
import { CopyButton } from './CopyButton.js';
import { useCopyResults } from '../utils/useCopyResults.js';
import { useNetworkTest } from '../hooks/useNetworkTest.js';
import { useAppConfig } from '../hooks/useAppConfig.js';

// 错误状态组件
function ConfigError({ error }: { error: string }) {
  return (
    <div class="container">
      <div class="app-header">
        <div class="header-content">
          <h1 class="header-title">Network Connection Test</h1>
          <p class="header-subtitle">配置加载失败</p>
        </div>
        <StatusIndicator status="error" />
      </div>
      
      <div class="config-error">
        <h3>配置文件加载失败</h3>
        <p>无法加载 services.json 配置文件，请检查：</p>
        <ul>
          <li>配置文件是否存在：<code>src/config/services.json</code></li>
          <li>配置文件格式是否正确</li>
          <li>网络连接是否正常</li>
        </ul>
        <p>请修复配置文件后刷新页面重试。</p>
        <p>错误详情：{error}</p>
      </div>
    </div>
  );
}

// 主应用头部组件
interface AppHeaderProps {
  ipAddress: string;
  deviceInfo: string;
  overallStatus: 'running' | 'finished' | 'error';
  completedTests: number;
  totalTests: number;
  canCopy: boolean;
  copyStatus: 'idle' | 'copying' | 'success' | 'error';
  onCopy: () => void;
}

function AppHeader({ 
  ipAddress, 
  deviceInfo, 
  overallStatus, 
  completedTests, 
  totalTests, 
  canCopy, 
  copyStatus, 
  onCopy 
}: AppHeaderProps) {
  return (
    <div class="app-header">
      <div class="header-content">
        <h1 class="header-title">时延测试</h1>
        <p class="header-subtitle">IP: {ipAddress}</p>
        {deviceInfo && (
          <p class="header-device-info">{deviceInfo}</p>
        )}
      </div>
      <div class="header-actions">
        <StatusIndicator 
          status={overallStatus} 
          completedTests={completedTests}
          totalTests={totalTests}
        /> 
        {canCopy && (
          <CopyButton 
            copyStatus={copyStatus}
            onCopy={onCopy}
            compact={true}
          />
        )} 
      </div>
    </div>
  );
}

// 主应用组件
export function App() {
  // 使用自定义hooks
  const { 
    services, 
    configError, 
    ipAddress, 
    deviceInfo, 
    initializeApp 
  } = useAppConfig();

  const { 
    testResults, 
    overallStatus, 
    completedTests, 
    totalTests, 
    startAllTests 
  } = useNetworkTest();

  const { copyStatus, copyResults, canCopy } = useCopyResults(testResults, services);

  // 初始化应用
  useEffect(() => {
    const init = async () => {
      const loadedConfig = await initializeApp();
      if (loadedConfig && loadedConfig.services.length > 0) {
        await startAllTests(loadedConfig.services);
      }
    };
    
    init();
  }, []); // 移除依赖，只在组件挂载时执行一次

  // 错误状态处理
  if (configError) {
    return <ConfigError error={configError} />;
  }

  // 主界面
  return (
    <div class="container">
      <AppHeader 
        ipAddress={ipAddress}
        deviceInfo={deviceInfo}
        overallStatus={overallStatus}
        completedTests={completedTests}
        totalTests={totalTests}
        canCopy={canCopy}
        copyStatus={copyStatus}
        onCopy={copyResults}
      />

      <MetricsPanel testResults={testResults} services={services} />
    </div>
  );
} 