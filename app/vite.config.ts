import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// The build is one HTML file that opens with a double-click.
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  server: { host: '127.0.0.1', port: 5173, fs: { allow: ['..'] } },
})
