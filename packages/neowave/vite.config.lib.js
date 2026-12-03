import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * ES/CJS 빌드에서 번들에 넣지 않는 패키지.
 * `dependencies`·`peerDependencies`에 있으므로 소비자 쪽에서 한 번만 설치·번들된다.
 * (이전에는 react만 빼서 @base-ui/react, chart.js, lucide-react, react-resizable-panels가
 * 번들과 node_modules에 이중으로 들어갔다.)
 */
const MODULE_EXTERNAL = /^(react|react-dom|@base-ui\/react|chart\.js|lucide-react|react-resizable-panels)(\/|$)/;

/** UMD는 CDN용이라 React만 전역으로 받고 나머지 의존성은 그대로 묶는다. */
const UMD_EXTERNAL = ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime'];

/** 포맷별 산출 파일명 */
const FILE_NAME = {
  es: 'index.js',
  cjs: 'index.cjs',
  umd: 'neowave.umd.js',
};

/**
 * 라이브러리 번들 설정
 *
 * tsc가 타입 선언만 내보내고, 실행 코드는 여기서 번들로 만든다.
 * 파일별로 내보내면 `export * from './react'` 같은 확장자 없는 경로가 그대로
 * 남아 Node ESM에서 깨지기 때문이다.
 *
 * external이 포맷마다 달라서 두 번 빌드한다 (scripts/build-js.js가 둘 다 실행):
 *   npx vite build --config vite.config.lib.js              → ES + CJS (의존성 external)
 *   npx vite build --config vite.config.lib.js --mode umd   → UMD (React만 external)
 */
export default defineConfig(({ mode }) => {
  const umd = mode === 'umd';

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    build: {
      lib: {
        entry: path.resolve(__dirname, 'src/index.ts'),
        name: 'NeowaveCore',
        formats: umd ? ['umd'] : ['es', 'cjs'],
        fileName: (format) => FILE_NAME[format],
      },
      outDir: 'dist',
      // tsc가 먼저 내보낸 .d.ts, build:css가 만든 CSS, 다른 포맷 산출물을 지우지 않도록 한다
      emptyOutDir: false,
      rollupOptions: {
        external: umd ? UMD_EXTERNAL : (id) => MODULE_EXTERNAL.test(id),
        output: {
          globals: {
            react: 'React',
            'react-dom': 'ReactDOM',
            'react-dom/client': 'ReactDOM',
            'react/jsx-runtime': 'jsxRuntime',
          },
        },
      },
      minify: 'esbuild',
      sourcemap: true,
    },
  };
});
