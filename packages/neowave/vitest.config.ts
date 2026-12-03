import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// 컴포넌트 단위 테스트 설정. 브라우저 대신 jsdom에서 React 컴포넌트를 그린다.
// vite.config.js(스토리북·개발용)와 따로 두어 별칭이나 플러그인이 섞이지 않게 한다.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['./tests/setup.ts'],
    restoreMocks: true,
    // jsdom 첫 렌더는 느린 CI 러너에서 기본 5초에 걸릴 수 있다
    testTimeout: 15_000,
  },
});
