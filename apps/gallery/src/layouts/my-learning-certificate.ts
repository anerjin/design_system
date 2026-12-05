/**
 * 내 학습 — 수료증 PDF. owner: 54
 *
 * 증서를 canvas에 그려(화면과 같은 Pretendard) JPEG 한 장으로 PDF 한 쪽(가로 A4)에 싣는다. 글꼴을 PDF에 넣지
 * 않아도 어느 PDF 보기 프로그램에서나 같은 모양으로 보인다. 인쇄물이라 테마와 상관없이 흰 바탕이다.
 */
import { durationText } from '../shared/time';
import type { CatalogCourse } from './course-catalog-data';

/** A4 가로(pt) */
const PAGE = { width: 842, height: 595 };
/** 1pt를 몇 px로 그릴지 — 인쇄해도 글자가 뭉개지지 않게 */
const SCALE = 2.5;

export interface CertificateInput {
  name: string;
  course: CatalogCourse;
  completedAt: number;
  serial: string;
}

/** 증서 번호 — NWC-2026-SQL-FIRST-1126 */
export const certificateSerial = (course: CatalogCourse, completedAt: number) => {
  const date = new Date(completedAt);
  return `NWC-${date.getFullYear()}-${course.id.toUpperCase()}-${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
};

/** 증서 그림 — 미리 보기에도 쓴다 */
export async function drawCertificate({ name, course, completedAt, serial }: CertificateInput): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE.width * SCALE;
  canvas.height = PAGE.height * SCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(SCALE, SCALE);
  // 화면 본문 글꼴(--nw-font-sans: Pretendard Variable …) — 토큰이 없으면 시스템 한글 글꼴
  const family = getComputedStyle(document.documentElement).getPropertyValue('--nw-font-sans').trim() || '"Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  await Promise.all([document.fonts.load(`700 40px ${family}`, '수료증'), document.fonts.load(`400 12px ${family}`, '수료증')]).catch(() => undefined);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, PAGE.width, PAGE.height);
  ctx.strokeStyle = '#c4c4c4';
  ctx.lineWidth = 1;
  ctx.strokeRect(24, 24, PAGE.width - 48, PAGE.height - 48);
  ctx.strokeStyle = '#262626';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, PAGE.width - 68, PAGE.height - 68);

  const center = PAGE.width / 2;
  const text = (value: string, y: number, size: number, { weight = 400, color = '#171717', spacing = 0, x = center, align = 'center' as CanvasTextAlign, maxWidth = 680 } = {}) => {
    let fontSize = size;
    ctx.font = `${weight} ${fontSize}px ${family}`;
    ctx.letterSpacing = `${spacing}px`;
    // 긴 강의 제목은 한 줄에 들어가게 줄인다
    while (ctx.measureText(value).width > maxWidth && fontSize > 10) {
      fontSize -= 1;
      ctx.font = `${weight} ${fontSize}px ${family}`;
    }
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  };

  text('NEOWAVE CLASS', 88, 11, { weight: 700, color: '#525252', spacing: 3 });
  text('수 료 증', 150, 40, { weight: 700, spacing: 6 });
  text('CERTIFICATE OF COMPLETION', 176, 10, { color: '#737373', spacing: 2.5 });

  text(name, 248, 28, { weight: 700, spacing: 2 });
  ctx.strokeStyle = '#a3a3a3';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(center - 110, 262);
  ctx.lineTo(center + 110, 262);
  ctx.stroke();

  text('위 사람은 NEOWAVE CLASS에서 아래 강의의 모든 수업을 마쳤기에 이 증서를 드립니다.', 300, 12, { color: '#404040' });
  text(course.title, 346, 20, { weight: 700 });
  text(`강사 ${course.instructor.name} · 총 ${durationText(course.minutes * 60)} · 수업 ${course.lessons}개`, 372, 11, { color: '#737373' });

  const date = new Date(completedAt).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
  text(`수료일  ${date}`, 492, 11, { color: '#404040', x: 72, align: 'left' });
  text(`증서 번호  ${serial}`, 510, 9, { color: '#737373', x: 72, align: 'left' });
  text('NEOWAVE CLASS 운영팀', 500, 13, { weight: 700, x: PAGE.width - 72, align: 'right' });
  return canvas;
}

/** JPEG 한 장을 한 쪽에 꽉 채운 PDF */
export function imagePdf(jpeg: Uint8Array<ArrayBuffer>, pixels: { width: number; height: number }, title: string): Blob {
  const hex = (value: string) => Array.from(value, (char) => char.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')).join('');
  const content = `q ${PAGE.width} 0 0 ${PAGE.height} 0 0 cm /Im1 Do Q`;
  const objects: (string | [string, Uint8Array<ArrayBuffer>, string])[] = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /XObject << /Im1 5 0 R >> >> /Contents 4 0 R >>`,
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    [
      `<< /Type /XObject /Subtype /Image /Width ${pixels.width} /Height ${pixels.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
      jpeg,
      '\nendstream',
    ],
    `<< /Title <FEFF${hex(title)}> /Producer (NEOWAVE gallery) >>`,
  ];
  // 머리말·사전은 ASCII라 글자 수 = 바이트 수
  const parts: BlobPart[] = ['%PDF-1.4\n'];
  let size = 9;
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(size);
    const head = `${index + 1} 0 obj\n`;
    if (typeof object === 'string') {
      const body = `${head}${object}\nendobj\n`;
      parts.push(body);
      size += body.length;
    } else {
      const [before, bytes, after] = object;
      parts.push(head + before, bytes, `${after}\nendobj\n`);
      size += head.length + before.length + bytes.length + after.length + 8;
    }
  });
  const xref = size;
  parts.push(
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` +
      offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('') +
      `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${objects.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`,
  );
  return new Blob(parts, { type: 'application/pdf' });
}

export async function certificatePdf(input: CertificateInput): Promise<Blob> {
  const canvas = await drawCertificate(input);
  const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  if (!jpeg) throw new Error('증서 그림을 만들지 못했어요.');
  return imagePdf(new Uint8Array(await jpeg.arrayBuffer()), { width: canvas.width, height: canvas.height }, `${input.course.title} 수료증`);
}
