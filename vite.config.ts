import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-netlify';
import { sveltekit } from '@sveltejs/kit/vite';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { defineConfig } from 'vite';

export default defineConfig({
	// Inline better-auth and its @better-auth/* packages so the deployed function never resolves
	// a second, mismatched copy of @better-auth/core at runtime.
	ssr: { noExternal: ['better-auth', /^@better-auth\//] },
	// OAuth is tested through an ngrok tunnel to the dev server.
	server: { allowedHosts: ['.ngrok-free.dev', '.ngrok-free.app'] },
	plugins: [
		paraglideVitePlugin({ project: './project.inlang' }),
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			inspector: {
				toggleKeyCombo: 'alt-x',
				holdMode: false,
				showToggleButton: 'always',
				toggleButtonPos: 'bottom-right'
			}
		})
	]
});
