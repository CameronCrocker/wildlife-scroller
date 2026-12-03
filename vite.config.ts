import adapter from '@sveltejs/adapter-cloudflare';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in Svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			adapter: adapter({
				platformProxy: {
					configPath: 'wrangler.jsonc'
				}
			})
		})
	],
	resolve: {
		conditions: ['browser']
	},
	test: {
		globals: false,
		environment: 'jsdom',
		setupFiles: ['./src/vitest/setup.ts'],
		include: ['src/**/*.{test,spec}.{js,ts}'],
		pool: 'threads',
		maxWorkers: 1,
		coverage: {
			provider: 'v8',
			reporter: ['text', 'html', 'json'],
			reportsDirectory: './coverage'
		}
	}
});
