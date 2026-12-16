import './styles/main.css';
import { App } from './game/app';

window.addEventListener('error', (e) => console.error('[9to5] error', e.message));
const app = new App();
app.start();
(window as unknown as { __app: App }).__app = app;
