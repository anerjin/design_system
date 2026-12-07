import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { AutoHeight } from '../src/react/AutoHeight';
import { CountingNumber } from '../src/react/CountingNumber';
import { Highlight } from '../src/react/Highlight';
import { RotatingText } from '../src/react/RotatingText';
import { ScrollProgress } from '../src/react/ScrollProgress';
import { ShimmeringText } from '../src/react/ShimmeringText';
import { Shine } from '../src/react/Shine';
import { SlidingNumber } from '../src/react/SlidingNumber';
import { Tilt } from '../src/react/Tilt';
import { TypingText } from '../src/react/TypingText';

const FAKE = ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] as const;

function mockReduced(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce') ? reduce : false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  }));
}

const hidden = (root: HTMLElement) => root.querySelector('[aria-hidden="true"]');

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Effects — 접근성: 최종 텍스트는 읽히고 움직이는 부분은 숨긴다', () => {
  it('CountingNumber: 세는 숫자는 aria-hidden, 최종값은 sr-only', () => {
    vi.useFakeTimers({ toFake: [...FAKE] });
    const { container } = render(<CountingNumber value={1234} locale="en-US" />);
    const root = container.querySelector('.nw-counting-number') as HTMLElement;
    expect(hidden(root)?.textContent).toBe('0');
    expect(root.querySelector('.nw-sr-only')?.textContent).toBe('1,234');
    act(() => vi.advanceTimersByTime(1500));
    expect(hidden(root)?.textContent).toBe('1,234');
  });

  it('SlidingNumber: 숫자마다 띠, 기호는 그대로, 서식 값은 sr-only', () => {
    const { container, rerender } = render(<SlidingNumber value={-1234.5} locale="en-US" format={{ minimumFractionDigits: 1 }} />);
    const root = container.querySelector('.nw-sliding-number') as HTMLElement;
    expect(root.querySelector('.nw-sr-only')?.textContent).toBe('-1,234.5');
    expect(root.querySelectorAll('.nw-sliding-number__digit')).toHaveLength(5);
    expect(Array.from(root.querySelectorAll('.nw-sliding-number__symbol'), (el) => el.textContent)).toEqual(['-', ',', '.']);
    expect(hidden(root)).not.toBeNull();

    // 오른쪽부터 맞춘 자리는 같은 요소로 남는다 (99 → 100에서 일의 자리가 이어 굴러간다)
    rerender(<SlidingNumber value={99} locale="en-US" />);
    const ones = root.querySelectorAll('.nw-sliding-number__digit')[1];
    rerender(<SlidingNumber value={100} locale="en-US" />);
    const digits = root.querySelectorAll<HTMLElement>('.nw-sliding-number__digit');
    expect(digits).toHaveLength(3);
    expect(digits[2]).toBe(ones);
    expect(digits[2].style.getPropertyValue('--d')).toBe('0');
  });

  it('ShimmeringText: 글자 그대로 읽힌다', () => {
    render(<ShimmeringText duration={1500}>생각하는 중</ShimmeringText>);
    const el = screen.getByText('생각하는 중');
    expect(el.className).toContain('nw-shimmering-text');
    expect(el.style.getPropertyValue('--_duration')).toBe('1500ms');
  });

  it('TypingText: 한 글자씩 치고, 전체 문구는 sr-only로 한 번 읽힌다', () => {
    vi.useFakeTimers({ toFake: [...FAKE] });
    const { container } = render(<TypingText text="안녕하세요" speed={50} />);
    const root = container.querySelector('.nw-typing-text') as HTMLElement;
    expect(root.querySelector('.nw-sr-only')?.textContent).toBe('안녕하세요');
    // 타이머가 이어지므로(효과가 다음 타이머를 건다) act를 나눠 커밋시킨다
    const tick = (ms: number) => {
      for (let t = 0; t < ms; t += 10) act(() => vi.advanceTimersByTime(10));
    };
    tick(110);
    expect(hidden(root)?.textContent).toBe('안녕');
    tick(1000);
    expect(hidden(root)?.textContent).toBe('안녕하세요');
    expect(root.getAttribute('data-state')).toBe('idle');
  });

  it('TypingText: reduced motion이면 처음부터 전체 문구', () => {
    mockReduced(true);
    const { container } = render(<TypingText text={['첫째', '둘째']} />);
    const root = container.querySelector('.nw-typing-text') as HTMLElement;
    expect(hidden(root)?.textContent).toBe('첫째');
    expect(root.querySelector('.nw-sr-only')?.textContent).toBe('첫째, 둘째');
  });

  it('RotatingText: aria-live="off", 낱말 목록은 sr-only, 간격마다 바뀐다', () => {
    vi.useFakeTimers({ toFake: [...FAKE] });
    const { container } = render(<RotatingText words={['하나', '둘', '셋']} interval={1000} />);
    const root = container.querySelector('.nw-rotating-text') as HTMLElement;
    expect(root.getAttribute('aria-live')).toBe('off');
    expect(root.querySelector('.nw-sr-only')?.textContent).toBe('하나, 둘, 셋');
    const current = () => root.querySelector('.nw-rotating-text__word:not(.nw-rotating-text__word--leaving)')?.textContent;
    expect(current()).toBe('하나');
    act(() => vi.advanceTimersByTime(1000));
    expect(current()).toBe('둘');
    expect(root.querySelector('.nw-rotating-text__word--leaving')?.textContent).toBe('하나');
    act(() => vi.advanceTimersByTime(700));
    expect(root.querySelector('.nw-rotating-text__word--leaving')).toBeNull();
  });

  it('ScrollProgress: 장식이라 aria-hidden, container를 주면 JS로 진행률을 쓴다', () => {
    function Box() {
      const ref = useRef<HTMLDivElement>(null);
      return (
        <div ref={ref} data-testid="box">
          <ScrollProgress position="inline" container={ref} data-testid="bar" />
        </div>
      );
    }
    render(<Box />);
    const bar = screen.getByTestId('bar');
    expect(bar.getAttribute('aria-hidden')).toBe('true');
    expect(bar.getAttribute('data-source')).toBe('container');
    expect(bar.style.getPropertyValue('--_progress')).toBe('0.0000');
  });
});

describe('Effects — 동작', () => {
  it('Highlight: 활성 표시가 DOM 속성으로 바뀌면 다시 잰다', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const [left, top, width, height] = (this.dataset.rect ?? '0,0,0,0').split(',').map(Number);
      return { x: left, y: top, left, top, width, height, right: left + width, bottom: top + height, toJSON() {} } as DOMRect;
    });
    function Segmented() {
      const [active, setActive] = useState(0);
      return (
        <Highlight mode="active" data-testid="hl" data-rect="0,0,300,40">
          {[0, 1, 2].map((i) => (
            <button key={i} type="button" role="tab" aria-selected={i === active} data-rect={`${i * 100},0,100,40`} onClick={() => setActive(i)}>
              {i}
            </button>
          ))}
        </Highlight>
      );
    }
    render(<Segmented />);
    const hl = screen.getByTestId('hl');
    expect(hl.style.getPropertyValue('--_ind-x')).toBe('0px');
    await act(async () => {
      screen.getByRole('tab', { name: '2' }).click();
    });
    expect(hl.style.getPropertyValue('--_ind-x')).toBe('200px');
  });

  it('Tilt: 각도를 0~6°로 제한한다', () => {
    const { container } = render(<Tilt max={20}>내용</Tilt>);
    const root = container.querySelector('.nw-tilt') as HTMLElement;
    expect(root.style.getPropertyValue('--_max')).toBe('6deg');
  });

  it('Shine: loop는 간격마다 data-shine을 다시 건다, reduced면 걸지 않는다', () => {
    vi.useFakeTimers({ toFake: [...FAKE] });
    const { container, unmount } = render(<Shine trigger="loop" interval={2000}>x</Shine>);
    const root = container.querySelector('.nw-shine') as HTMLElement;
    expect(root.className).toContain('nw-shine--loop');
    act(() => vi.advanceTimersByTime(1300));
    expect(root.hasAttribute('data-shine')).toBe(true);
    unmount();

    mockReduced(true);
    const again = render(<Shine trigger="loop" interval={2000}>x</Shine>);
    act(() => vi.advanceTimersByTime(5000));
    expect(again.container.querySelector('.nw-shine')!.hasAttribute('data-shine')).toBe(false);
  });

  it('AutoHeight: 내용을 감싸고 ref를 바깥 상자에 건다', () => {
    let node: HTMLDivElement | null = null;
    render(
      <AutoHeight ref={(el) => { node = el; }} data-testid="ah">
        <p>내용</p>
      </AutoHeight>,
    );
    expect(node).toBe(screen.getByTestId('ah'));
    expect(screen.getByText('내용').parentElement?.className).toBe('nw-auto-height__content');
  });
});

describe('Effects — 형태', () => {
  it('Tilt: glare · lift가 클래스로 붙고, radius는 glare에서만', () => {
    const { container, rerender } = render(<Tilt radius="sm">x</Tilt>);
    const root = () => container.querySelector('.nw-tilt') as HTMLElement;
    expect(root().className).toBe('nw-tilt');
    rerender(<Tilt glare lift radius="sm">x</Tilt>);
    expect(root().className).toBe('nw-tilt nw-tilt--glare nw-tilt--radius-sm nw-tilt--lift');
  });

  it('Shine: spotlight는 trigger 클래스가 없고, border는 loop여도 data-shine을 걸지 않는다', () => {
    vi.useFakeTimers({ toFake: [...FAKE] });
    const spot = render(<Shine variant="spotlight" trigger="loop">x</Shine>);
    const spotRoot = spot.container.querySelector('.nw-shine') as HTMLElement;
    expect(spotRoot.className).toBe('nw-shine nw-shine--spotlight nw-shine--radius-lg');
    spot.unmount();

    const { container } = render(<Shine variant="border" trigger="loop" interval={1000}>x</Shine>);
    const root = container.querySelector('.nw-shine') as HTMLElement;
    expect(root.classList.contains('nw-shine--border')).toBe(true);
    expect(root.classList.contains('nw-shine--loop')).toBe(true);
    act(() => vi.advanceTimersByTime(3000));
    expect(root.hasAttribute('data-shine')).toBe(false);
  });

  it('ScrollProgress ring: 고리 그림은 숨기고 children(맨 위로 버튼)은 읽힌다', () => {
    function Box() {
      const ref = useRef<HTMLDivElement>(null);
      return (
        <div ref={ref}>
          <ScrollProgress variant="ring" size="md" position="inline" container={ref} data-testid="ring">
            <button type="button">맨 위로</button>
          </ScrollProgress>
        </div>
      );
    }
    render(<Box />);
    const ring = screen.getByTestId('ring');
    expect(ring.hasAttribute('aria-hidden')).toBe(false);
    expect(ring.className).toContain('nw-scroll-progress--ring');
    expect(ring.className).toContain('nw-scroll-progress--md');
    expect(ring.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(ring.querySelectorAll('circle')).toHaveLength(2);
    expect(screen.getByRole('button', { name: '맨 위로' })).toBeTruthy();
    expect(ring.style.getPropertyValue('--_progress')).toBe('0.0000');
  });

  it('ScrollProgress ring: children이 없으면 통째로 aria-hidden', () => {
    const { container } = render(<ScrollProgress variant="ring" />);
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
  });

  it('AutoHeight: contentKey가 바뀌면 새 내용 상자로 바꿔 끼운다(enter 클래스), 없으면 감싸지 않는다', () => {
    function Steps() {
      const [step, setStep] = useState(0);
      return (
        <>
          <AutoHeight contentKey={step} enter="rise" axis="width" data-testid="ah">
            <span>단계 {step}</span>
          </AutoHeight>
          <button type="button" onClick={() => setStep((n) => n + 1)}>
            다음
          </button>
        </>
      );
    }
    render(<Steps />);
    const box = screen.getByTestId('ah');
    expect(box.className).toBe('nw-auto-height nw-auto-height--width nw-auto-height--enter-rise');
    const first = box.querySelector('.nw-auto-height__swap');
    expect(first?.textContent).toBe('단계 0');
    act(() => screen.getByRole('button', { name: '다음' }).click());
    const second = box.querySelector('.nw-auto-height__swap');
    expect(second?.textContent).toBe('단계 1');
    expect(second).not.toBe(first);
  });
});

describe('CountingNumber 단위', () => {
  it('CountingNumber: prefix · suffix는 숫자 양옆 단위로, 최종값과 함께 읽힌다', () => {
    const { container } = render(<CountingNumber value={1284} prefix="+" suffix="명" locale="ko-KR" />);
    const root = container.querySelector('.nw-counting-number') as HTMLElement;
    const units = root.querySelectorAll('.nw-counting-number__unit');
    expect(Array.from(units).map((u) => u.textContent)).toEqual(['+', '명']);
    expect(units[0].classList.contains('nw-counting-number__unit--prefix')).toBe(true);
    expect(root.firstElementChild).toBe(units[0]);
    expect(root.lastElementChild).toBe(units[1]);
    expect(root.querySelector('.nw-sr-only')?.textContent).toBe('1,284');
  });
});
