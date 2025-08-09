import { h, render } from 'preact';
import { App } from './components/App.js';

// 页面加载后挂载Preact应用
document.addEventListener('DOMContentLoaded', () => {
    const appContainer = document.getElementById('app');
    if (appContainer) {
        render(h(App, {}), appContainer);
    }
}); 