import { useState } from 'react';
import { AppBar, Button, Icon, Progress } from '@neowave/core';
import { TodoModule } from '../modules/TodoModule';
import { MobileApp, MobileBody, MobileSection } from './mobile-app';
import './mb-todo.css';

const DAY = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });

/**
 * NW-MB-TODO — 할 일. 할 일 모듈(오늘 · 예정 · 완료, 오늘 진행률, 순서 바꾸기, 완료 지우기)을 그대로 쓰고
 * 모바일 옵션만 켠다: 행을 오른쪽으로 밀면 완료, 왼쪽으로 밀면 지우기(체크 · 지우기 버튼도 그대로),
 * 추가는 오른쪽 아래 + 버튼 → 아래 시트. 추가를 마치면 시트가 닫히고 새 줄이 튀며 들어온다.
 */
export function TodoScreen() {
  const [adding, setAdding] = useState(false);
  return (
    <MobileApp
      className="mb-todo"
      appBar={<AppBar title="할 일" subtitle={DAY.format(new Date())} large />}
      fab={
        <Button color="primary" shape="circle" size="xl" className="mb-todo-fab" aria-label="할 일 추가" aria-haspopup="dialog" onClick={() => setAdding(true)}>
          <Icon name="plus" size={26} />
        </Button>
      }
    >
      <MobileBody className="mb-todo-body">
        <TodoModule
          swipe
          grouped
          addIn="sheet"
          addOpen={adding}
          onAddOpenChange={setAdding}
          renderSummary={({ total, done, late, upcoming }) => (
            <MobileSection emphasis>
              <div className="mb-todo-summary">
                <p className="mb-todo-summary-label">오늘 할 일</p>
                <p className="mb-todo-summary-count">
                  <strong>{done}</strong> / {total}
                  <span>{total && done === total ? '모두 끝냈어요' : `${total - done}개 남음`}</span>
                </p>
                <Progress value={total ? (done / total) * 100 : 0} size="sm" color={total && done === total ? 'success' : undefined} aria-label={`오늘 할 일 ${total}개 중 ${done}개 끝냄`} />
                <p className="mb-todo-summary-meta">
                  {late > 0 && (
                    <span className="mb-todo-summary-late">
                      <Icon name="triangle-alert" size={14} /> 지난 일 {late}개
                    </span>
                  )}
                  <span>
                    <Icon name="calendar" size={14} /> 예정 {upcoming}개
                  </span>
                </p>
              </div>
            </MobileSection>
          )}
        />
      </MobileBody>
    </MobileApp>
  );
}
