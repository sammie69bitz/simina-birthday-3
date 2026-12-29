import react from '@vitejs/plugin-react';
export default { plugins: [react()], base: './', build: { rollupOptions: { output: { inlineDynamicImports: true } } } };
