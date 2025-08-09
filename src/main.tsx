import { render } from 'preact';
import { App } from './components/App.js';
import { ErrorBoundary } from './components/ErrorBoundary.js';

// 引入样式文件
import './styles/global.css';
import './styles/components.css';
import './styles/error-boundary.css';

// 渲染应用
render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
  document.getElementById('app')!
);
