// 갤러리 빌드(apps/gallery/dist)를 NAS Web Station 폴더로 올린다 — https://ui.xplay.kr
// NAS: Web Station 정적 웹사이트 `neowave-ui`(문서 루트 web/ui) + 이름 기반 포털 ui.xplay.kr.
// 대상 폴더는 NW_DEPLOY_DIR로 바꿀 수 있다(맥: /Volumes/web/ui).
import { cpSync, existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';

const src = path.resolve(import.meta.dirname, '../dist');
const dest = process.env.NW_DEPLOY_DIR ?? String.raw`\\192.168.0.2\web\ui`;

if (!existsSync(path.join(src, 'index.html'))) {
  throw new Error(`빌드가 없다: ${src} — npm run build:gallery를 먼저 실행한다`);
}
if (!existsSync(dest)) {
  throw new Error(`대상 폴더에 접근할 수 없다: ${dest} — 탐색기에서 \\\\192.168.0.2\\web에 한 번 로그인한다(자격 증명 기억)`);
}

// 새 파일을 모두 올린 뒤 이전 빌드의 파일(해시가 바뀐 assets)을 지운다. 올리는 동안에도 사이트가 깨지지 않는다.
cpSync(src, dest, { recursive: true, force: true });

let removed = 0;
const prune = (rel) => {
  for (const name of readdirSync(path.join(dest, rel))) {
    const r = path.join(rel, name);
    if (!existsSync(path.join(src, r))) {
      rmSync(path.join(dest, r), { recursive: true, force: true });
      removed += 1;
    } else if (statSync(path.join(dest, r)).isDirectory()) {
      prune(r);
    }
  }
};
prune('');

console.log(`배포 완료: ${src} → ${dest} (이전 파일 ${removed}개 삭제)`);
