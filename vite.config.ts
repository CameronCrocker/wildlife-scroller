import adapter from '@sveltejs/adapter-auto';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in Svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Adapter-auto only supports some environments, so configure a production adapter separately if required.
			adapter: adapter()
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
