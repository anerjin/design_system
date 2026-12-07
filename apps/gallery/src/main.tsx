import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Preview } from './pages/Preview';
import { MobileScreen } from './pages/MobileScreen';
import { AccessGate } from './components/AccessGate';
import './styles.css';

const container = document.getElementById('root');
if (!container) throw new Error('#root 를 찾지 못했습니다');

createRoot(container).render(
  <StrictMode>
    <AccessGate>
      {window.location.hash.startsWith('#/preview/') ? (
        <Preview />
      ) : window.location.hash.startsWith('#/mobile-screen/') ? (
        <MobileScreen />
      ) : (
        <App />
      )}
    </AccessGate>
  </StrictMode>,
);
