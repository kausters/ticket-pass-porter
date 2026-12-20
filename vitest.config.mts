import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig, type Plugin } from 'vitest/config';

/**
 * Loads static image imports as `StaticImageData`-shaped objects, the shape Next.js gives them, so `next/image`
 * gets the `width` and `height` it requires.
 */
const staticImageData: Plugin = {
	name: 'static-image-data',
	enforce: 'pre',
	load(id) {
		if (/\.(png|jpe?g|gif|webp|avif|ico|bmp)$/.test(id)) {
			return `export default { src: ${JSON.stringify(id)}, width: 1, height: 1 };`;
		}
	},
};

export default defineConfig({
	plugins: [react(), staticImageData],
	test: {
		environment: 'jsdom',
		setupFiles: ['./vitest.setup.ts'],
		// Resets every mock to its original implementation before each test
		mockReset: true,
		// Claude Code worktrees in `.claude/worktrees/` hold full copies of the repo's tests
		exclude: [...configDefaults.exclude, '.claude/**'],
	},
});
