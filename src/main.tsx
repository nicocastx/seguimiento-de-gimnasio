import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource/big-shoulders-display/latin-700';
import '@fontsource/big-shoulders-display/latin-800';
import '@fontsource/big-shoulders-display/latin-900';
import '@fontsource/figtree/latin-400.css';
import '@fontsource/figtree/latin-500.css';
import '@fontsource/figtree/latin-600.css';
import '@fontsource/figtree/latin-700.css';
import './estilos/global.css';

const raiz = document.getElementById('root');

if (!raiz) {
  throw new Error('No se encontró el elemento raíz');
}

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
