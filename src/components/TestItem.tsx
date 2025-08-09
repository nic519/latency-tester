import { h } from 'preact';
import { TestService, TestResult } from '../types/index.js';

interface TestItemProps {
  service: TestService;
  result?: TestResult;
}

export function TestItem({ service, result }: TestItemProps) {
  let statusClass = 'test-status ';
  let statusText = 'Testing';
  let resultContent = 'Connecting...';

  if (result) {
    if (result.success) {
      statusClass += 'success';
      statusText = 'Normal';
      resultContent = `${result.responseTime}ms`;
    } else {
      statusClass += 'error';
      statusText = 'Error';
      resultContent = result.error || `Failed ${result.responseTime}ms`;
    }
  } else {
    statusClass += 'testing';
  }

  return (
    <div class="test-item">
      <div class="test-left">
        <div class="service-name">{service.name}</div>
      </div>
      <div class="test-right">
        <div class={statusClass}>{statusText}</div>
        <div class="result-text">
          <div class="result-main">{resultContent}</div>
        </div>
      </div>
    </div>
  );
} 