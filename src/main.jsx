import React from 'react';
import { createRoot } from 'react-dom/client';
import { Budget } from './app.jsx';
import './style.css';

function App() {
  return <>
    <main className="wrap">
      <header className="apphead">
        <div className="head-controls">
          <span className="icon" aria-hidden="true">✈</span>
          <a className="source-link" href="https://github.com/akaka63/travel-budget-optimizer">GitHub</a>
        </div>
        <div><h1>旅行予算最適化アプリ</h1><p>費用を自動配分し、旅行プランを比べる。</p></div>
      </header>
      <Budget />
    </main>
    <footer className="wrap footer">入力や進行状況はページの再読み込みでリセットされます。</footer>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
