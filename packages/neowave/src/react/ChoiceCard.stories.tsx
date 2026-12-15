import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';
import { Checkbox, CheckboxGroup } from './Checkbox';
import { ChoiceCard } from './ChoiceCard';
import { Radio, RadioGroup } from './Radio';

const meta: Meta<typeof ChoiceCard> = {
  title: 'Data Input/ChoiceCard',
  component: ChoiceCard,
  parameters: {
    layout: 'padded',
    gallery: {
      description:
        '줄 전체가 누르는 자리인 선택지. 이름표가 Radio나 Checkbox를 감싸고, 고른 카드는 선택 색 테두리와 옅은 바탕이 됩니다. 옵션 고르기, 퀴즈 보기, 회차처럼 항목마다 값이나 설명이 붙을 때 씁니다.',
      cssClass: 'nw-choice-card',
      props: [
        { name: 'control', type: 'ReactNode', description: 'label 없는 Radio나 Checkbox — 고름 · 비활성 · 포커스를 카드가 따라간다' },
        { name: 'description', type: 'ReactNode', description: '이름 아래 흐린 한 줄' },
        { name: 'trailing', type: 'ReactNode', description: '줄 끝의 값(가격 · 남은 수 · 결과 아이콘)' },
        { name: 'children', type: 'ReactNode', description: '항목 이름' },
      ],
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** 하나만 고르기 — `RadioGroup` 안의 `Radio`. 방향키로 옮겨 가며 고른다 */
export const Default: Story = {
  render: function ChoiceCardStory() {
    const [time, setTime] = useState('19');
    return (
      <RadioGroup label="12월 20일 회차" name="choice-time" value={time} onChange={(event) => setTime(event.target.value)} style={{ width: 'min(24rem, 90vw)' }}>
        <ChoiceCard control={<Radio value="14" />} description="등대지기 김도현 · 소녀 이서아" trailing="남은 좌석 84석">
          오후 2:00
        </ChoiceCard>
        <ChoiceCard control={<Radio value="19" />} description="등대지기 박준영 · 소녀 최하린" trailing="남은 좌석 12석">
          오후 7:00
        </ChoiceCard>
        <ChoiceCard control={<Radio value="21" disabled />} description="등대지기 김도현 · 소녀 최하린" trailing={<Badge size="sm">매진</Badge>}>
          오후 9:00
        </ChoiceCard>
      </RadioGroup>
    );
  },
};

/** 여러 개 고르기 — `CheckboxGroup` 안의 `Checkbox` */
export const Multiple: Story = {
  render: function MultipleStory() {
    const [picked, setPicked] = useState(['egg']);
    const items = [
      { id: 'egg', name: '반숙 달걀', price: '+1,000원' },
      { id: 'rice', name: '공깃밥', price: '+1,500원' },
      { id: 'noodle', name: '면 추가', price: '+2,000원' },
    ];
    return (
      <CheckboxGroup label="추가 메뉴" style={{ width: 'min(24rem, 90vw)' }}>
        {items.map((item) => (
          <ChoiceCard
            key={item.id}
            trailing={item.price}
            control={
              <Checkbox
                checked={picked.includes(item.id)}
                onChange={(event) => setPicked((list) => (event.target.checked ? [...list, item.id] : list.filter((id) => id !== item.id)))}
              />
            }
          >
            {item.name}
          </ChoiceCard>
        ))}
      </CheckboxGroup>
    );
  },
};

/** 그룹에 `error`를 주면 카드 선도 오류 색이 된다 */
export const Invalid: Story = {
  render: () => (
    <RadioGroup label="맵기" name="choice-spicy" required error="맵기를 골라 주세요." style={{ width: 'min(24rem, 90vw)' }}>
      <ChoiceCard control={<Radio value="mild" />}>순한맛</ChoiceCard>
      <ChoiceCard control={<Radio value="hot" />} trailing="+500원">
        매운맛
      </ChoiceCard>
    </RadioGroup>
  ),
};
