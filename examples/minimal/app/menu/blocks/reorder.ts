import { defineBlock } from '../../../../../src/app-dir';

// Asks for high emphasis; on the menu the specials come first, so the engine shows it as medium.
export default defineBlock({ label: 'Order again', style: { energy: 0.7 }, actions: [{ id: 'order-again', rank: 'high' }] });
