/* 자동화 워크플로 — 시작 템플릿과 지난 실행 예시. React 없이. */
import type { IconName } from '@neowave/core';
import { arrange, newNode, type Flow, type FlowAxis, type FlowNode, type NewId } from './workflow-model.ts';
import { completeRun, startRun, type Run } from './workflow-run.ts';
import type { Port, StepType } from './workflow-steps.ts';

interface Draft {
  key: string;
  type: StepType;
  title: string;
  config: Record<string, string>;
  keepGoing?: boolean;
  /** 앞 단계 — 'key' 또는 갈래까지 'key:yes' */
  after?: readonly string[];
}

export interface Template {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  steps: readonly Draft[];
}

export const TEMPLATES: readonly Template[] = [
  {
    id: 'inquiry',
    title: '문의 분류하고 담당자 알리기',
    description: '새 문의를 읽고 급하면 담당자에게, 아니면 기록으로. 보낸 분께는 접수 메일을 보내요.',
    icon: 'message-circle',
    steps: [
      { key: 'form', type: 'form', title: '새 문의', config: { form: '고객 문의' } },
      { key: 'sort', type: 'classify', title: '문의 내용 분류', config: { source: '{{제목}} {{내용}}', labels: '환불, 오류, 배송, 기타' }, after: ['form'] },
      { key: 'urgent', type: 'if', title: '급한 문의인가요?', config: { left: '긴급', op: 'is', right: '예' }, after: ['sort'] },
      { key: 'alert', type: 'message', title: '담당 채널에 알리기', config: { channel: '#문의-긴급', text: '[{{분류}}] {{이름}} 님: {{제목}}' }, after: ['urgent:yes'] },
      { key: 'task', type: 'task', title: '답변 할 일 만들기', config: { title: '{{이름}} 님 {{분류}} 문의 답변', who: '박하은', days: '0' }, after: ['alert'] },
      // 시트를 아직 고르지 않았다 — '고칠 곳'이 이 단계를 가리킨다
      { key: 'log', type: 'sheet', title: '문의 기록 남기기', config: { sheet: '', row: '{{이름}}, {{분류}}, {{제목}}' }, after: ['urgent:no'] },
      {
        key: 'reply',
        type: 'mail',
        title: '접수 확인 메일',
        config: { to: '{{이메일}}', subject: '문의를 잘 받았어요', body: '{{이름}} 님, 안녕하세요.\n‘{{제목}}’ 문의를 잘 받았어요. 담당자가 확인하고 답장드릴게요.' },
        after: ['task', 'log'],
      },
    ],
  },
  {
    id: 'metrics',
    title: '아침마다 지표 요약',
    description: '평일 아침 어제 숫자를 가져와 기록하고, 방문자가 10% 넘게 줄면 채널에 알려요.',
    icon: 'chart-line',
    steps: [
      { key: 'time', type: 'schedule', title: '평일 아침 9시', config: { repeat: '평일마다', time: '09:00' } },
      { key: 'fetch', type: 'fetch', title: '어제 지표 가져오기', config: { url: 'https://api.example.com/stats/daily' }, after: ['time'] },
      { key: 'calc', type: 'code', title: '증감 계산', config: { code: '# 그제와 비교한 비율(%)\n증감 = 반올림((방문자 - 어제방문자) / 어제방문자 * 100)\n한줄 = 날짜 + \' 방문자 \' + 방문자 + \'명\'' }, after: ['fetch'] },
      { key: 'log', type: 'sheet', title: '지표 기록', config: { sheet: '지표 기록', row: '{{날짜}}, {{방문자}}, {{가입}}, {{증감}}' }, keepGoing: true, after: ['calc'] },
      { key: 'drop', type: 'if', title: '많이 줄었나요?', config: { left: '증감', op: 'lt', right: '-10' }, after: ['log'] },
      { key: 'warn', type: 'message', title: '지표 채널에 알리기', config: { channel: '#지표', text: '{{한줄}} — 그제보다 {{증감}}%예요. 확인해 주세요.' }, after: ['drop:yes'] },
      { key: 'mail', type: 'mail', title: '요약 메일', config: { to: 'team@example.com', subject: '{{날짜}} 지표', body: '{{한줄}}, 가입 {{가입}}명이에요.' }, after: ['drop:no'] },
    ],
  },
  {
    id: 'leave',
    title: '휴가 신청 승인',
    description: '신청이 오면 승인을 기다렸다가, 승인하면 대장에 적고 결과를 메일로 알려요.',
    icon: 'calendar',
    steps: [
      { key: 'form', type: 'form', title: '휴가 신청', config: { form: '휴가 신청' } },
      { key: 'ask', type: 'approval', title: '팀장 승인', config: { who: '김서준', text: '{{이름}} 님이 {{시작일}}부터 {{일수}}일 휴가를 신청했어요. 사유: {{사유}}' }, after: ['form'] },
      { key: 'log', type: 'sheet', title: '휴가 대장에 적기', config: { sheet: '휴가 대장', row: '{{이름}}, {{시작일}}, {{일수}}' }, after: ['ask:yes'] },
      { key: 'ok', type: 'mail', title: '승인 메일', config: { to: '{{이메일}}', subject: '휴가가 승인됐어요', body: '{{이름}} 님, {{시작일}}부터 {{일수}}일 휴가가 승인됐어요.' }, after: ['log'] },
      { key: 'no', type: 'mail', title: '거절 메일', config: { to: '{{이메일}}', subject: '휴가 신청을 다시 확인해 주세요', body: '{{이름}} 님, {{시작일}} 휴가가 승인되지 않았어요. {{승인자}} 님과 이야기해 주세요.' }, after: ['ask:no'] },
    ],
  },
];

export function buildTemplate(template: Template, newId: NewId, axis: FlowAxis = 'down'): Flow {
  const ids = new Map<string, string>();
  const nodes: FlowNode[] = template.steps.map((draft) => {
    const node = { ...newNode(draft.type, newId), title: draft.title, config: draft.config, ...(draft.keepGoing ? { keepGoing: true } : {}) };
    ids.set(draft.key, node.id);
    return node;
  });
  const edges = template.steps.flatMap((draft) =>
    (draft.after ?? []).map((source) => {
      const [key, port = 'out'] = source.split(':');
      return { id: newId('edge'), from: ids.get(key)!, port: port as Port, to: ids.get(draft.key)! };
    }),
  );
  return arrange({ axis, nodes, edges });
}

/** 처음 보이는 지난 실행 — 같은 흐름(시트만 골라 둔)으로 실제로 돌린 결과 */
export function seedRuns(flow: Flow, now: number, newId: NewId): Run[] {
  const before: Flow = { ...flow, nodes: flow.nodes.map((node) => (node.type === 'sheet' ? { ...node, config: { ...node.config, sheet: '문의 기록' } } : node)) };
  const MINUTE = 60_000;
  return (
    [
      ['refund', 42 * MINUTE],
      ['no-mail', 3 * 60 * MINUTE],
      ['howto', 27 * 60 * MINUTE],
    ] as const
  ).flatMap(([sample, ago]) => {
    const run = startRun(before, { id: newId('run'), at: now - ago, by: 'auto', sample });
    return run ? [completeRun(run)] : [];
  });
}
