import { h, Fragment } from 'preact';

interface CopyButtonProps {
  copyStatus: 'idle' | 'copying' | 'success' | 'error';
  onCopy: () => void;
  disabled?: boolean;
  compact?: boolean; // 紧凑模式，用于header
}

export function CopyButton({ copyStatus, onCopy, disabled = false, compact = false }: CopyButtonProps) {
  const getButtonContent = () => {
    switch (copyStatus) {
      case 'idle':
        return (
          <Fragment>
            <span class="copy-icon">📋</span>
            {compact ? '一键复制结果' : '复制结果'}
          </Fragment>
        );
      case 'copying':
        return (
          <Fragment>
            <span class="copy-icon">⏳</span>
            {compact ? '复制中' : '复制中...'}
          </Fragment>
        );
      case 'success':
        return (
          <Fragment>
            <span class="copy-icon">✅</span>
            {compact ? '已复制' : '复制成功'}
          </Fragment>
        );
      case 'error':
        return (
          <Fragment>
            <span class="copy-icon">❌</span>
            {compact ? '失败' : '复制失败'}
          </Fragment>
        );
      default:
        return null;
    }
  };

  return (
    <button 
      class={`copy-results-btn ${copyStatus} ${compact ? 'compact' : ''}`}
      onClick={onCopy}
      disabled={disabled || copyStatus === 'copying'}
    >
      {getButtonContent()}
    </button>
  );
} 