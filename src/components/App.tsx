import { h } from 'preact';
import { useEffect } from 'preact/hooks';
import { useAppConfig } from '../hooks/useAppConfig';
import { useNetworkTest } from '../hooks/useNetworkTest';
import { useCopyResults } from '../utils/useCopyResults';
import { MetricsPanel } from './MetricsPanel';
import { StatusIndicator } from './StatusIndicator';
import { CopyButton } from './CopyButton';

// 错误组件
function ConfigError({ error }: { error: string }) {
  return (
    <div class="config-error">
      <h3>配置加载失败</h3>
      <p>{error}</p>
      <p>请检查以下事项：</p>
      <ul>
        <li>配置文件是否存在于 <code>public/config/services.json</code></li>
        <li>配置文件格式是否正确</li>
        <li>是否包含有效的服务列表</li>
        <li>网络连接是否正常</li>
      </ul>
    </div>
  );
}

// Header组件接口
interface AppHeaderProps {
  ipAddress: string;
  overallStatus: 'running' | 'finished' | 'error';
  completedTests: number;
  totalTests: number;
  canCopy: boolean;
  copyStatus: 'idle' | 'copying' | 'success' | 'error';
  onCopy: () => void;
}

// Header组件
function AppHeader({ 
  ipAddress, 
  overallStatus, 
  completedTests, 
  totalTests, 
  canCopy, 
  copyStatus, 
  onCopy 
}: AppHeaderProps) {
  return (
    <header class="app-header">
      <div class="header-content">
        <h1 class="header-title">网络延迟测试</h1>
        <p class="header-subtitle">
          当前IP: {ipAddress} | 测试进度: {completedTests}/{totalTests}
        </p>
      </div>
      
      <div class="header-actions">
        <StatusIndicator status={overallStatus} />
        <CopyButton 
          copyStatus={copyStatus}
          onCopy={onCopy}
          disabled={!canCopy}
          compact={true}
        />
      </div>
    </header>
  );
}

// 主应用组件
export function App() {
  // 使用自定义hooks
  const { 
    services, 
    configError, 
    ipAddress, 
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
  }, []);

  // 错误状态处理
  if (configError) {
    return <ConfigError error={configError} />;
  }

  // 主界面
  return (
    <div class="container">
      <AppHeader 
        ipAddress={ipAddress}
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