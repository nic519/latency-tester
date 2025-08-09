import { h } from 'preact';

interface StatusIndicatorProps {
  status: 'running' | 'finished' | 'error';
  completedTests?: number;
  totalTests?: number;
}

export function StatusIndicator({ status, completedTests = 0, totalTests = 0 }: StatusIndicatorProps) {
  const getStatusConfig = () => {
    switch (status) {
      case 'running':
        return {
          className: 'status-indicator status-running',
          text: `Testing (${completedTests}/${totalTests})`,
          showSpinner: true
        };
      case 'finished':
        return {
          className: 'status-indicator status-finished',
          text: 'Complete',
          showSpinner: false
        };
      case 'error':
        return {
          className: 'status-indicator status-error',
          text: 'Error',
          showSpinner: false
        };
      default:
        return {
          className: 'status-indicator',
          text: '',
          showSpinner: false
        };
    }
  };

  const { className, text, showSpinner } = getStatusConfig();

  return (
    <div class={className}>
      {showSpinner && <div class="spinner"></div>}
      <span>{text}</span>
    </div>
  );
} 