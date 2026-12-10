import { mount } from 'svelte';
import './ui/theme';
import App from './app/App.svelte';
import { setupPwa } from './services/pwa';

const target = document.getElementById('app');
if (!target) throw new Error('Élément #app introuvable');

setupPwa();

export default mount(App, { target });
