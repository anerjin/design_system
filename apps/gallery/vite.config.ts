import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { storyManifest } from './plugins/story-manifest';
import { themeScript } from '../../packages/neowave/src/react/theme/themeScript';

const dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * index.html의 `<!-- nw-theme-script -->`를 코어 themeScript() 출력으로 바꾼다.
 * 저장값(neowave-appearance, 예전 nw-appearance도 옮겨 온다)이 없으면 모드는 OS를 따른다.
 * 스크립트는 2KB쯤이라 <head> 맨 앞에 넣지 않고 그 자리에 둔다(<meta charset>이 앞 1024바이트 안에 있어야 한다).
 */
function neowaveThemeScript(): Plugin {
  const MARK = '<!-- nw-theme-script -->';
  const script = `<script>${themeScript({ defaults: { mode: 'system' } })}</script>`;
  return {
    name: 'neowave-theme-script',
    transformIndexHtml(html) {
      if (!html.includes(MARK)) throw new Error(`index.html에 ${MARK} 자리표시가 없다`);
      return html.replace(MARK, () => script);
    },
  };
}

export default defineConfig({
  plugins: [neowaveThemeScript(), storyManifest(path.resolve(dirname, '../../packages/neowave/src/react')), react()],
  resolve: {
    alias: {
      // 빌드된 dist가 아니라 소스를 직접 본다.
      // 컴포넌트를 고치면 갤러리에 바로 반영되고, 매번 빌드할 필요가 없다.
      '@neowave/core': path.resolve(dirname, '../../packages/neowave/src/index.ts'),
    },
  },
  server: {
    port: 5180,
  },
});
