import { mount } from 'svelte';
import './ui/theme';
import App from './app/App.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('Élément #app introuvable');

export default mount(App, { target });
