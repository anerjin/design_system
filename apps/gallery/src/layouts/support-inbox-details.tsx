import { useEffect, useId, useRef, useState } from 'react';
import { Accordion, Avatar, Button, DescriptionList, Icon, Label, Select, Status, Tabs, TagInput } from '@neowave/core';
import { AiChatModule } from '../modules/AiChatModule';
import { layoutPage } from '../shared/hash';
import { clock, dayLabel, longDate } from '../shared/time';
import { ContactLines } from './contact-lines';
import type { Agent } from './helpdesk-data';
import type { InboxAgent } from './support-inbox-agents';
import {
  CHANNEL,
  PRIORITY_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
  TEAMS,
  nextSteps,
  summarize,
  timings,
  type Contact,
  type Conversation,
  type InboxPriority,
  type TeamId,
} from './support-inbox-data';

/* 상담 받은편지함의 오른쪽(좁으면 Drawer 안) — 상세(연락처 · 처리 · 정보 · 다른 대화)와 AI 도우미 탭. */

export type DetailsTab = 'details' | 'ai';

export interface InboxDetailsProps {
  conversation: Conversation;
  contact: Contact;
  /** 같은 고객의 다른 대화 */
  others: Conversation[];
  agents: Map<string, Agent>;
  agentList: Agent[];
  me: string;
  now: number;
  tab: DetailsTab;
  onTab: (tab: DetailsTab) => void;
  /** AI 도우미를 맡은 에이전트. 없으면 상담 도우미 */
  assistantAgent?: InboxAgent;
  onAssign: (agentId: string | null) => void;
  onTeam: (teamId: TeamId | null) => void;
  onPriority: (priority: InboxPriority) => void;
  onTags: (tags: string[]) => void;
  onOpen: (id: string) => void;
  /** AI 답을 답장 칸에 */
  onInsert: (text: string) => void;
  onClose: () => void;
  announce: (message: string) => void;
}

type ActionsProps = Pick<InboxDetailsProps, 'conversation' | 'agentList' | 'me' | 'onAssign' | 'onTeam' | 'onPriority' | 'onTags' | 'announce'>;

const PRIORITIES: InboxPriority[] = ['high', 'medium', 'low'];

/** 처리 — 담당자 · 팀 · 우선순위 · 태그(AI 추천) */
function Actions({ conversation, agentList, me, onAssign, onTeam, onPriority, onTags, announce }: ActionsProps) {
  const id = useId();
  const [asked, setAsked] = useState<'idle' | 'loading' | 'done'>('idle');
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const offers = conversation.suggestedTags.filter((tag) => !conversation.tags.includes(tag));

  const ask = () => {
    setAsked('loading');
    timer.current = window.setTimeout(() => {
      setAsked('done');
      announce(`추천 태그 ${offers.length}개: ${offers.join(', ')}`);
    }, 800);
  };

  return (
    <div className="support-inbox-actions">
      <div>
        <Label size="sm" htmlFor={`${id}-agent`}>
          담당자
        </Label>
        <Select
          id={`${id}-agent`}
          block
          size="sm"
          value={conversation.assigneeId ?? ''}
          options={[{ value: '', label: '미배정' }, ...agentList.map((agent) => ({ value: agent.id, label: agent.id === me ? `${agent.name}(나)` : agent.name }))]}
          onChange={(event) => onAssign(event.target.value || null)}
        />
      </div>
      <div>
        <Label size="sm" htmlFor={`${id}-team`}>
          팀
        </Label>
        <Select
          id={`${id}-team`}
          block
          size="sm"
          value={conversation.teamId ?? ''}
          options={[{ value: '', label: '팀 없음' }, ...TEAMS.map((team) => ({ value: team.id, label: team.name }))]}
          onChange={(event) => onTeam((event.target.value || null) as TeamId | null)}
        />
      </div>
      <div>
        <Label size="sm" htmlFor={`${id}-priority`}>
          우선순위
        </Label>
        <Select
          id={`${id}-priority`}
          block
          size="sm"
          value={conversation.priority}
          options={PRIORITIES.map((value) => ({ value, label: PRIORITY_LABEL[value] }))}
          onChange={(event) => onPriority(event.target.value as InboxPriority)}
        />
      </div>
      <div>
        <Label size="sm" htmlFor={`${id}-tags`}>
          태그
        </Label>
        <TagInput
          id={`${id}-tags`}
          size="sm"
          placeholder="태그 추가"
          maxLength={20}
          value={conversation.tags}
          onChange={onTags}
          removeLabel={(tag) => `${tag} 태그 빼기`}
        />
        {asked === 'done' && offers.length > 0 ? (
          <div className="support-inbox-offers" role="group" aria-label="AI가 추천한 태그">
            {offers.map((tag) => (
              <Button
                key={tag}
                size="xs"
                variant="dash"
                leftIcon={<Icon name="plus" size={12} />}
                onClick={() => {
                  onTags([...conversation.tags, tag]);
                  announce(`${tag} 태그를 더했어요.`);
                  document.getElementById(`${id}-tags`)?.focus();
                }}
              >
                {tag}
              </Button>
            ))}
          </div>
        ) : (
          <Button
            size="xs"
            variant="ghost"
            className="support-inbox-ask"
            loading={asked === 'loading'}
            disabled={offers.length === 0}
            leftIcon={asked === 'loading' ? undefined : <Icon name="sparkles" size={13} />}
            onClick={ask}
          >
            {offers.length ? '태그 추천' : '추천할 태그가 없어요'}
          </Button>
        )}
      </div>
    </div>
  );
}

export function InboxDetails(props: InboxDetailsProps) {
  const { conversation, contact, others, agents, now, tab, onTab, assistantAgent, onOpen, onInsert, onClose } = props;
  const moment = (at?: number) => (at === undefined ? '아직 없어요' : `${longDate(at)} ${clock(at)}`);
  const times = timings(conversation);
  const summary = summarize(conversation, (agentId) => agents.get(agentId)?.name ?? '');

  const details = (
    <div className="support-inbox-profile">
      <div className="support-inbox-person">
        <Avatar size="lg" initials={contact.initials} alt="" status={contact.online ? 'online' : 'offline'} />
        <div>
          <h3>{contact.name}</h3>
          <p>{contact.online ? '지금 접속 중' : '접속하지 않음'}</p>
        </div>
      </div>
      <ContactLines
        lines={[
          {
            icon: 'mail',
            label: '이메일',
            text: contact.email,
            copy: contact.email,
            mark: contact.verified ? (
              <span className="support-inbox-verified" title="확인된 주소">
                <Icon name="badge-check" size={14} />
                <span className="nw-sr-only">확인된 주소 </span>
              </span>
            ) : undefined,
          },
          { icon: 'phone', label: '전화', text: contact.phone },
          { icon: 'globe', label: '지역', text: contact.country },
          { icon: 'contact', label: '고객 관리', text: '고객 관리에서 보기', href: layoutPage('NW-L-CRM') },
          { icon: 'credit-card', label: '청구', text: '청구 내역 보기', href: layoutPage('NW-L-INVOICES') },
        ]}
      />
      <Accordion
        variant="flush"
        headingLevel={4}
        defaultActiveIds={['actions', 'info', 'others']}
        items={[
          { id: 'actions', title: '처리', content: <Actions key={conversation.id} {...props} /> },
          {
            id: 'info',
            title: '정보',
            content: (
              <DescriptionList
                size="sm"
                layout="stack"
                className="support-inbox-info"
                items={[
                  { key: 'inbox', label: '받은 곳', value: CHANNEL[conversation.channel].inbox },
                  { key: 'subject', label: '제목', value: conversation.subject },
                  { key: 'number', label: '번호', value: `#${conversation.number}` },
                  { key: 'started', label: '시작', value: moment(times.started) },
                  { key: 'first', label: '첫 답장', value: moment(times.firstReply) },
                  { key: 'last', label: '마지막 답장', value: moment(times.lastReply) },
                ]}
              />
            ),
          },
          {
            id: 'others',
            title: `다른 대화 ${others.length}`,
            content: others.length ? (
              <ul className="support-inbox-others">
                {others.map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => onOpen(item.id)}>
                      <Status color={STATUS_COLOR[item.status]} />
                      <span>
                        <strong>{item.subject}</strong>
                        <small>
                          #{item.number} · {STATUS_LABEL[item.status]} · {dayLabel(item.messages[0].at, now, { weekday: false })}
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="support-inbox-none">이 고객의 첫 대화예요.</p>
            ),
          },
        ]}
      />
    </div>
  );

  const assistant = (
    <AiChatModule
      key={`${conversation.id}:${assistantAgent?.id ?? ''}`}
      embedded
      modelPicker={false}
      name={assistantAgent?.name ?? '상담 도우미'}
      emptyTitle={assistantAgent ? `${assistantAgent.name}가 도와드릴까요?` : '이 대화를 도와드릴까요?'}
      emptyDescription={assistantAgent?.intro ?? '대화를 읽고 요약하거나 답장 초안을 써 드려요.'}
      suggestions={[
        { icon: 'text-align-start', title: '대화 요약', prompt: '이 대화를 요약해 줘.', answers: [summary] },
        {
          icon: 'reply',
          title: '답장 초안',
          prompt: '고객에게 보낼 답장 초안을 써 줘.',
          answers: [conversation.draft, `${contact.name}님, 안녕하세요.\n\n${conversation.draft}\n\n더 궁금한 점이 있으면 언제든 알려 주세요.`],
        },
        { icon: 'clipboard-list', title: '다음에 할 일', prompt: '이 대화에서 다음에 할 일을 알려 줘.', answers: [nextSteps(conversation)] },
      ]}
      answer={(prompt) => [`‘${prompt.length > 24 ? `${prompt.slice(0, 24)}…` : prompt}’에 대해 이 대화에서 찾은 내용이에요.\n\n${summary}`, nextSteps(conversation)]}
      onInsert={onInsert}
    />
  );

  return (
    <div className="support-inbox-details">
      <Tabs
        fill
        justified
        variant="box"
        size="sm"
        panelSpacing="none"
        listLabel="고객 상세"
        activeKey={tab}
        onChange={(key) => onTab(key as DetailsTab)}
        items={[
          { key: 'details', label: '상세', content: details },
          { key: 'ai', label: 'AI 도우미', content: assistant },
        ]}
        actions={
          <Button size="sm" variant="ghost" shape="square" className="support-inbox-tabs-end" aria-label="고객 상세 닫기" onClick={onClose}>
            <Icon name="x" size={16} />
          </Button>
        }
      />
    </div>
  );
}
