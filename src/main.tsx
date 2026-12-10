import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource-variable/unbounded/index.css';
import '@fontsource-variable/inter-tight/index.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/main.scss';
import './styles/type.scss';
import './styles/theme.scss';
import './styles/brand.scss';
import './styles/playground.scss';
import { palette } from './three/ParticleField';

// particle accent colours for the background field
palette.accent.set('#ff2bd1');
palette.hot.set('#ff8be6');

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

createRoot(document.getElementById('root')!).render(
  <App />,
);
