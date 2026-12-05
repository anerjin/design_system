import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Attachment } from './Attachment';
import { Button } from './Button';
import { Icon } from './Icon';

const meta: Meta<typeof Attachment> = {
  title: 'Data Display/Attachment',
  component: Attachment,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '첨부 파일 한 개 — 아이콘·이름·크기와 첨부 취소. sm은 입력창 위 첨부 대기 알약, md는 업로드 진행·오류를 보여 주는 카드이자 메시지·메일 속 파일. 새로 붙으면 살짝 튀어 나온다. 목록과 간격은 화면이 둔다.',
      cssClass: 'nw-attachment',
      props: [
        { name: 'name', type: 'string', description: '넘치면 말줄임, 전체 이름은 title' },
        { name: 'meta', type: 'ReactNode', description: '크기 등 보조 정보' },
        { name: 'size', type: 'sm | md', defaultValue: 'md' },
        { name: 'icon', type: 'ReactNode', defaultValue: '<Icon name="file" />' },
        { name: 'tone', type: 'neutral | info | success | warning | error', defaultValue: 'neutral', description: '아이콘 색' },
        { name: 'progress', type: 'number', description: '0–100, 100 미만이면 진행 막대' },
        { name: 'error', type: 'ReactNode', description: '오류 문구(role="alert"), 카드가 오류 색' },
        { name: 'onRemove', type: '() => void', description: '주면 ✕(첨부 취소) 버튼' },
        { name: 'removeLabel', type: 'string', defaultValue: '`${name} 첨부 취소`' },
        { name: 'action', type: 'ReactNode', description: '끝에 붙는 다른 동작(내려받기 등)' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const FILES = [
  { id: 'a', name: '회의록_12월.pdf', size: '182 KB' },
  { id: 'b', name: '홈_시안_최종_수정본_v3.png', size: '2.4 MB' },
  { id: 'c', name: 'tokens.json', size: '4 KB' },
];

/** 입력창 위 첨부 대기 목록 — ✕를 누르면 빠진다 */
export const Pending: Story = {
  render: () => {
    const [files, setFiles] = useState(FILES);
    return (
      <ul className="ex-row" style={{ flexWrap: 'wrap', margin: 0, padding: 0, listStyle: 'none' }} aria-label="첨부 대기 파일">
        {files.map((file) => (
          <li key={file.id}>
            <Attachment size="sm" name={file.name} meta={file.size} onRemove={() => setFiles((list) => list.filter((item) => item.id !== file.id))} />
          </li>
        ))}
      </ul>
    );
  },
};

/** 업로드 진행 → 끝나면 크기와 체크, 실패하면 오류 */
export const Upload: Story = {
  render: () => {
    const [progress, setProgress] = useState(8);
    useEffect(() => {
      if (progress >= 100) return undefined;
      const timer = window.setTimeout(() => setProgress((value) => Math.min(100, value + 12)), 400);
      return () => window.clearTimeout(timer);
    }, [progress]);
    return (
      <div className="ex-stack ex-gap-3">
        <Attachment
          name="디자인_리뷰_녹화.mp4"
          icon={<Icon name="film" size={18} />}
          tone="info"
          progress={progress}
          meta={
            <>
              <Icon name="circle-check" size={12} /> 업로드됨 · 18.4 MB
            </>
          }
          onRemove={() => setProgress(8)}
        />
        <Attachment name="원본_512MB.fig" error="100 MB보다 큰 파일은 올릴 수 없습니다" onRemove={() => undefined} />
      </div>
    );
  },
};

/** 메시지·메일 속 파일 — action에 내려받기 */
export const InMessage: Story = {
  render: () => (
    <div className="ex-stack ex-gap-3">
      {[
        { name: '분기_보고서.pdf', size: '1.2 MB', tone: 'error' as const, icon: 'file' as const },
        { name: '레이아웃_검수표.xlsx', size: '84 KB', tone: 'success' as const, icon: 'table' as const },
      ].map((file) => (
        <Attachment
          key={file.name}
          name={file.name}
          meta={file.size}
          tone={file.tone}
          icon={<Icon name={file.icon} size={18} />}
          action={
            <Button size="xs" variant="ghost" shape="square" aria-label={`${file.name} 내려받기`}>
              <Icon name="download" size={14} />
            </Button>
          }
        />
      ))}
    </div>
  ),
};
