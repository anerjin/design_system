/**
 * 첫 페인트 전에 `<html>`에 테마를 적는 인라인 스크립트.
 *
 * React가 뜨기 전에 저장된 스타일·모드·브랜드를 적어야 기본 테마로 그렸다가 바뀌는 깜빡임이 없다.
 * `<head>`의 스타일시트보다 앞에 넣는다.
 *
 * @example
 * ```tsx
 * // Next.js app/layout.tsx
 * <html suppressHydrationWarning>
 *   <head><script dangerouslySetInnerHTML={{ __html: themeScript() }} /></head>
 * ```
 * ```html
 * <!-- Vite index.html: 빌드 때 문자열을 넣거나, 아래 함수 결과를 그대로 붙여 넣는다 -->
 * <script>…themeScript() 결과…</script>
 * ```
 */
import { APPEARANCE_STORAGE_KEY, DEFAULT_APPEARANCE, THEME_CHANGE_EVENT, normalizeAppearance, type NeowaveAppearance } from './appearance';
import { BRAND_PRESETS, NEOWAVE_STYLE_THEMES } from './registry';

export interface ThemeScriptOptions {
  /** 저장 키. 기본 `neowave-appearance` */
  storageKey?: string;
  /** 저장값이 없을 때. 모드를 `system`으로 두면 OS 설정을 따른다 */
  defaults?: Partial<NeowaveAppearance>;
  /** 예전 `data-theme` 모드 속성도 적는다. 기본 true */
  legacyAttribute?: boolean;
  /** 고른 테마의 웹폰트 `<link>`를 넣는다. 기본 true */
  loadFonts?: boolean;
}

export function themeScript({
  storageKey = APPEARANCE_STORAGE_KEY,
  defaults,
  legacyAttribute = true,
  loadFonts = true,
}: ThemeScriptOptions = {}): string {
  const d = normalizeAppearance({ ...DEFAULT_APPEARANCE, ...defaults }); // 잘못된 기본값은 여기서 걸러 스크립트에 싣지 않는다
  const fonts = Object.fromEntries(NEOWAVE_STYLE_THEMES.map((t) => [t.id, loadFonts ? [...t.fonts] : []]));
  const presets = BRAND_PRESETS.map((p) => p.id);
  const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');
  // ES5 문법만 쓴다(번들을 거치지 않고 그대로 실행된다). appearance.ts의 normalizeAppearance·readStoredAppearance와 같은 규칙:
  // - 문자열이 아닌 값은 버린다. 브랜드는 프리셋 id 또는 #rgb/#rrggbb만
  // - 저장값에 brand 키가 있으면(null 포함) 그 값을 쓰고, 없을 때만 기본값
  // - 새 키가 일반 객체가 아니면(없음·깨진 JSON·배열 포함) 예전 키(neowave-theme, nw-appearance)의 정확한 값만 모드로 옮긴다
  // - data-theme은 비어 있거나 neowave-*일 때만 적는다(앱 고유 data-theme을 지키려고)
  return `(function(){try{var k=${json(storageKey)},d=${json(d)},F=${json(fonts)},P=${json(presets)},L=${legacyAttribute},E=${json(THEME_CHANGE_EVENT)};
var S=function(x){return typeof x==='string'?x:null},v=null,i,o;
try{v=JSON.parse(localStorage.getItem(k))}catch(e){}
if(!v||typeof v!=='object'||Array.isArray(v)){v=null;var K=['neowave-theme','nw-appearance'];for(i=0;K.length>i&&!v;i++){try{o=localStorage.getItem(K[i])}catch(e){o=null}
if(o==='dark'||o==='neowave-dark')v={mode:'dark'};else if(o==='light'||o==='neowave-light')v={mode:'light'}}}
v=v||{};var t=S(v.theme),m=S(v.mode),b=v.hasOwnProperty('brand')?S(v.brand):d.brand,r=document.documentElement;
if(!t||!F.hasOwnProperty(t))t=d.theme;if(!/^(light|dark|system)$/.test(m||''))m=d.mode;
r.setAttribute('data-nw-theme',t);r.setAttribute('data-nw-mode',m);
var lg=r.getAttribute('data-theme'),mq=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)');if(L&&(lg===null||lg.indexOf('neowave-')===0)){r.setAttribute('data-theme',m==='dark'||(m==='system'&&mq&&mq.matches)?'neowave-dark':'neowave-light');
if(m==='system'&&mq&&mq.addEventListener)mq.addEventListener('change',function(e){var c=r.getAttribute('data-theme');if(r.getAttribute('data-nw-mode')==='system'&&c&&c.indexOf('neowave-')===0)r.setAttribute('data-theme',e.matches?'neowave-dark':'neowave-light')})}
if(b&&P.indexOf(b)>=0)r.setAttribute('data-nw-brand',b);else if(b&&/^#([0-9a-f]{3}){1,2}$/i.test(b)){r.setAttribute('data-nw-brand','custom');r.style.setProperty('--nw-brand',b.toLowerCase())}
for(i=0;(F[t]||[]).length>i;i++){var l=document.createElement('link');l.rel='stylesheet';l.href=F[t][i];l.setAttribute('data-nw-font',t);
l.onload=function(){try{r.dispatchEvent(new CustomEvent(E,{bubbles:true}))}catch(e){}};document.head.appendChild(l)}
}catch(e){}})();`;
}
