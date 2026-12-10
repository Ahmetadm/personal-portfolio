import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/jetbrains-mono/400.css';
import './styles/main.scss';
import './styles/type.scss';
import './styles/theme.scss';
import { palette } from './three/ParticleField';

// particle accent colours (shared by the background field and the lab)
palette.accent.set('#ff2bd1');
palette.hot.set('#ff8be6');

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

createRoot(document.getElementById('root')!).render(
  <App />,
);
