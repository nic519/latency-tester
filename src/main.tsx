import { h, render } from 'preact';
import { App } from './components/App.js';

// 引入样式文件
import './styles/global.css';
import './styles/components.css';

// 渲染应用
render(<App />, document.getElementById('app')!); 