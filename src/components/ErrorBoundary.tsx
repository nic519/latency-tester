import { Component, ComponentChildren } from 'preact';
import { debugLog } from '@/config/env';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: string | null;
}

interface ErrorBoundaryProps {
  children: ComponentChildren;
  fallback?: ComponentChildren;
  onError?: (_error: Error, _errorInfo: string) => void;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static override getDerivedStateFromError(
    error: Error
  ): Partial<ErrorBoundaryState> {
    // 更新状态以显示错误UI
    return {
      hasError: true,
      error,
    };
  }

  override componentDidCatch(error: Error, errorInfo: any) {
    debugLog('ErrorBoundary caught an error:', error, errorInfo);

    this.setState({
      error,
      errorInfo: errorInfo.componentStack || 'No component stack available',
    });

    // 调用自定义错误处理函数
    if (this.props.onError) {
      this.props.onError(error, errorInfo.componentStack);
    }

    // 在生产环境中可以将错误发送到错误监控服务
    if (import.meta.env.PROD) {
      this.logErrorToService(error, errorInfo);
    }
  }

  private logErrorToService(error: Error, errorInfo: any) {
    // 这里可以集成错误监控服务，如Sentry、LogRocket等
    console.error('Production Error:', {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
    });
  }

  private handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      // 如果提供了自定义fallback，使用它
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // 默认错误UI
      return (
        <div class="error-boundary">
          <div class="error-boundary-content">
            <div class="error-icon">⚠️</div>
            <h2 class="error-title">出现了意外错误</h2>
            <p class="error-message">
              {this.state.error?.message || '应用程序遇到了一个错误'}
            </p>

            <div class="error-actions">
              <button
                class="error-button error-button-primary"
                onClick={this.handleRetry}
              >
                重试
              </button>
              <button
                class="error-button error-button-secondary"
                onClick={this.handleReload}
              >
                刷新页面
              </button>
            </div>

            {import.meta.env.DEV && this.state.errorInfo && (
              <details class="error-details">
                <summary>开发者信息（仅开发环境显示）</summary>
                <pre class="error-stack">{this.state.error?.stack}</pre>
                <pre class="error-component-stack">{this.state.errorInfo}</pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
