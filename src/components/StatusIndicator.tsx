import { h } from 'preact';

interface StatusIndicatorProps {
  status: 'running' | 'finished' | 'error';
  completedTests?: number;
  totalTests?: number;
}

export function StatusIndicator({ status, completedTests = 0, totalTests = 0 }: StatusIndicatorProps) {
  let statusClass = 'status-indicator ';
  let statusText = '';
  let showSpinner = false;

  switch (status) {
    case 'running':
      statusClass += 'status-running';
      statusText = `Testing (${completedTests}/${totalTests})`;
      showSpinner = true;
      break;
    case 'finished':
      statusClass += 'status-finished';
      statusText = 'Complete';
      showSpinner = false;
      break;
    case 'error':
      statusClass += 'status-error';
      statusText = 'Error';
      showSpinner = false;
      break;
  }

  return (
    <div class={statusClass}>
      {showSpinner && <div class="spinner"></div>}
      <span>{statusText}</span>
    </div>
  );
} 