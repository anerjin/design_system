import { useId, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Icon,
  Menu,
  Textarea,
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from '@neowave/core';
import { LayoutOptions } from './LayoutOptions';
import { useLayoutDocument } from './useLayoutDocument';
import { useLayoutPanels } from './useLayoutPanels';
import { LayoutChat } from './LayoutChat';
import './three-column.css';

export function ThreeColumnLayout() {
  const {
    workspace,
    contentHeader,
    chatColumn,
    chatPanel,
    panelId,
    chatDocked,
    setChatDocked,
    desktop,
    initialChatWidth,
    rememberChatWidth,
  } = useLayoutPanels();
  const { documents, document, display, selectDocument, updateDocument, updateDisplay, resetDisplay } =
    useLayoutDocument();
  const { compact, showGuide, showCount, fontSize, lineHeight, alignment } = display;
  const { status, priority, readOnly } = document;
  const [optionsOpen, setOptionsOpen] = useState(true);
  const id = useId();
  const menuTitleId = `${id}-menu`;
  const docListId = `${id}-docs`;
  const docTitleId = `${id}-title`;
  const optionsId = `${id}-options`;

  return (
    <Card
      ref={workspace}
      variant="border"
      className="three-column-demo"
      data-compact={compact}
      data-chat-docked={chatDocked}
      data-options={optionsOpen ? 'open' : 'closed'}
    >
      <nav className="three-column-menu" aria-labelledby={menuTitleId}>
        <div className="three-column-brand">
          <span className="three-column-brand-mark" aria-hidden="true">
            <Icon name="blocks" size={18} />
          </span>
          <span>NEOWAVE</span>
        </div>
        <h2 id={menuTitleId} className="three-column-region-title">
          <Icon name="menu" size={16} />
          메뉴
        </h2>
        <p id={docListId} className="three-column-caption">
          워크스페이스
        </p>
        <Menu
          variant="plain"
          size="sm"
          truncate
          className="three-column-doc-menu"
          aria-labelledby={docListId}
          items={documents.map((item) => ({
            id: item.id,
            label: item.name,
            icon: <Icon name={item.readOnly ? 'lock' : 'file'} size={14} />,
            active: item.id === document.id,
            onClick: () => selectDocument(item.id),
          }))}
        />
        <p className="three-column-menu-note">
          NEOWAVE
          <span>팀의 작업을 한곳에서</span>
        </p>
      </nav>

      <ResizablePanelGroup
        className="three-column-content-panels"
        disabled={!chatDocked || !desktop}
        onLayoutChanged={rememberChatWidth}
      >
        <ResizablePanel
          id={`${panelId}-editor`}
          minSize={desktop ? 240 : 0}
          className="three-column-editor-panel"
          style={{ overflow: 'hidden' }}
        >
          <section className="three-column-content" aria-labelledby={docTitleId}>
            <div ref={contentHeader} className="three-column-content-top">
              <p className="three-column-caption three-column-path">워크스페이스 / {document.name}</p>
              <div className="three-column-content-actions">
                <div className="three-column-badges">
                  {priority === 'high' && (
                    <Badge color="warning" variant="soft">
                      우선 처리
                    </Badge>
                  )}
                  <Badge variant="outline">{status === 'draft' ? '작성 중' : '검토 준비'}</Badge>
                  {readOnly && <Badge variant="outline">읽기 전용</Badge>}
                </div>
                <Button
                  size="sm"
                  shape="circle"
                  variant={optionsOpen ? 'soft' : 'ghost'}
                  aria-label="옵션 패널"
                  aria-expanded={optionsOpen}
                  aria-controls={optionsId}
                  title={optionsOpen ? '옵션 패널 숨기기' : '옵션 패널 보기'}
                  onClick={() => setOptionsOpen((current) => !current)}
                >
                  <Icon name="sliders-horizontal" size={16} />
                </Button>
              </div>
            </div>
            <div className="three-column-content-scroll">
              <div className="three-column-editor">
                {/* Keyed so switching documents replays the entrance (three-column.css). */}
                <div key={document.id} className="three-column-editor-body">
                  <span className="eyebrow">CONTENT</span>
                  <h2 id={docTitleId}>{document.title || '제목 없는 문서'}</h2>
                  <p className="three-column-caption">아이디어를 정리하고 내용을 자유롭게 작성해 보세요.</p>
                  <label className="three-column-field">
                    <span>문서 내용</span>
                    <Textarea
                      block
                      value={document.body}
                      rows={9}
                      readOnly={readOnly}
                      style={{ fontSize, lineHeight, textAlign: alignment }}
                      onChange={(event) => updateDocument({ body: event.target.value })}
                    />
                  </label>
                </div>
                {/* The guide folds on grid rows (0fr ↔ 1fr); inert while folded keeps it out of the tab order. */}
                <div
                  className="three-column-guide-fold"
                  data-open={showGuide}
                  aria-hidden={!showGuide || undefined}
                  {...(showGuide ? {} : { inert: '' })}
                >
                  <div className="three-column-guide-clip">
                    <div className="three-column-guide">
                      <Icon name="sliders-horizontal" size={18} />
                      <div>
                        <strong>화면에 맞게 조정하세요</strong>
                        <p>오른쪽 옵션에서 제목, 상태, 콘텐츠 간격을 바꿀 수 있습니다.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <footer className="three-column-content-footer">
              <span>{showCount ? `${document.body.length.toLocaleString()}자` : '문서 편집기'}</span>
              <span>이 화면에서만 유지됩니다.</span>
            </footer>
            <LayoutChat dockContainer={chatColumn} onDockChange={setChatDocked} />
          </section>
        </ResizablePanel>
        {chatDocked && desktop && (
          <ResizableHandle
            withHandle
            className="three-column-chat-divider"
            aria-label="채팅 컬럼 너비 조절"
            title="드래그하거나 방향키로 너비 조절"
          />
        )}
        <ResizablePanel
          id={`${panelId}-chat`}
          panelRef={chatPanel}
          defaultSize={chatDocked ? initialChatWidth : 0}
          minSize={chatDocked && desktop ? 280 : 0}
          maxSize={chatDocked ? undefined : 0}
          groupResizeBehavior="preserve-pixel-size"
          className="three-column-chat-panel"
          style={{ overflow: 'hidden' }}
        >
          <div
            ref={chatColumn}
            className="three-column-chat-slot"
            role="complementary"
            aria-label="채팅"
            hidden={!chatDocked}
          />
        </ResizablePanel>
      </ResizablePanelGroup>
      <LayoutOptions
        id={optionsId}
        open={optionsOpen}
        document={document}
        display={display}
        onDocumentChange={updateDocument}
        onDisplayChange={updateDisplay}
        onResetDisplay={resetDisplay}
      />
    </Card>
  );
}
