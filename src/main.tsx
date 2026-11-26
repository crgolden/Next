import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ZoomTree } from './ZoomTree';
import { DATA_URL } from './tree/load';
import './index.css';

const host = document.getElementById('root');
if (host) {
  createRoot(host).render(
    <StrictMode>
      <ZoomTree dataUrl={DATA_URL} />
    </StrictMode>,
  );
}
