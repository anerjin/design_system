import { Icon } from './Icon';
import React, { forwardRef, useId, useState, useRef, useEffect } from 'react';
import { Button } from './Button';
import { usePresence } from './motion';
import { usePopupBounds } from './usePopupBounds';
import { cx } from './utils';

export interface DatePickerProps {
  /**
   * 선택된 날짜 (제어). 주면 화면은 항상 이 값을 따른다 — `onChange`에서 값을 바꾸지 않으면
   * 고른 날짜도 표시되지 않는다. 생략하면 비제어로 동작한다.
   */
  value?: Date | null;

  /**
   * 날짜 변경 핸들러. 날짜는 시각이 없는 지역 자정 값으로 보낸다.
   * 입력을 비우거나 지우기 버튼을 누르면 `null`을 보낸다.
   */
  onChange?: (date: Date | null) => void;

  /**
   * 표시 형식
   * @default 'yyyy-MM-dd'
   */
  format?: 'yyyy-MM-dd' | 'MM/dd/yyyy' | 'dd/MM/yyyy' | 'yyyy년 MM월 dd일';

  /**
   * 최소 날짜. 시각은 무시하고 날짜로만 비교한다 (`new Date()`면 오늘부터 고를 수 있다).
   */
  minDate?: Date;

  /**
   * 최대 날짜. 시각은 무시하고 날짜로만 비교한다.
   */
  maxDate?: Date;

  /**
   * 플레이스홀더
   */
  placeholder?: string;

  /**
   * 비활성화 여부
   * @default false
   */
  disabled?: boolean;

  /**
   * 읽기 전용
   * @default false
   */
  readOnly?: boolean;

  /**
   * 필수 입력
   * @default false
   */
  required?: boolean;

  /**
   * 크기
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg';

  /**
   * 오늘 버튼 표시
   * @default true
   */
  showToday?: boolean;

  /**
   * 클리어 버튼 표시
   * @default true
   */
  clearable?: boolean;

  /**
   * 언어
   * @default 'ko'
   */
  locale?: 'ko' | 'en';

  /**
   * 추가 CSS 클래스
   */
  className?: string;

  /**
   * 에러 상태
   */
  error?: boolean;

  /**
   * 에러 메시지
   */
  errorMessage?: string;

  /**
   * 비활성화할 날짜 배열
   */
  disabledDates?: Date[];

  /** 안쪽 입력칸의 id — `<Label htmlFor>`가 이 칸을 가리킨다 */
  id?: string;
  /** 보이는 라벨이 없을 때 입력칸 이름 */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  /** 도움말 문장 id. `errorMessage`가 보이면 그 문장도 함께 잇는다 */
  'aria-describedby'?: string;
}

/** 입력 줄 높이·달력 칸 크기 */
const SIZE: Record<NonNullable<DatePickerProps['size']>, string> = {
  sm: 'nw-date-picker--sm',
  md: 'nw-date-picker--md',
  lg: 'nw-date-picker--lg',
};

/** 이전·다음 달, 오늘 버튼 크기 */
const BUTTON_SIZE: Record<NonNullable<DatePickerProps['size']>, 'xs' | 'sm' | 'md'> = {
  sm: 'xs',
  md: 'sm',
  lg: 'md',
};

/** 시각을 버린 같은 날의 지역 자정 */
function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * NEOWAVE DatePicker — `nw-date-picker`
 *
 * 입력 줄과 달력 팝업을 직접 그린다. 선택된 날은 `aria-selected`, 오늘은
 * `aria-current="date"`, 오류는 입력의 `aria-invalid`로 스타일이 잡힌다.
 *
 * @example
 * ```tsx
 * <DatePicker
 *   value={selectedDate}
 *   onChange={setSelectedDate}
 *   format="yyyy-MM-dd"
 * />
 * ```
 */
export const DatePicker = forwardRef<HTMLDivElement, DatePickerProps>(
  (
    {
      value,
      onChange,
      format = 'yyyy-MM-dd',
      minDate,
      maxDate,
      placeholder = '날짜를 선택하세요',
      disabled = false,
      readOnly = false,
      required = false,
      size = 'md',
      showToday = true,
      clearable = true,
      locale = 'ko',
      className,
      error,
      errorMessage,
      disabledDates = [],
      id,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledby,
      'aria-describedby': ariaDescribedby,
      ...props
    },
    ref,
  ) => {
    const messageId = useId();
    const showMessage = Boolean(error && errorMessage);
    const describedBy = [ariaDescribedby, showMessage ? messageId : undefined].filter(Boolean).join(' ') || undefined;
    const isControlled = value !== undefined;
    const [isOpen, setIsOpen] = useState(false);
    const [currentMonth, setCurrentMonth] = useState(() => value || new Date());
    // 비제어일 때만 쓰는 선택값. 제어형이면 항상 `value`로 그린다 —
    // 부모가 onChange에서 값을 받지 않으면 화면도 바뀌지 않는다.
    const [innerDate, setInnerDate] = useState<Date | null>(null);
    const selectedDate = isControlled ? (value ?? null) : innerDate;
    // 사용자가 입력창에 치고 있는 글자. null이면 선택된 날짜를 형식에 맞춰 보여준다.
    const [draft, setDraft] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const pickerRef = useRef<HTMLDivElement>(null);
    const popupRef = useRef<HTMLDivElement>(null);
    usePopupBounds(popupRef, isOpen);
    // 닫혀도 퇴장 애니메이션이 끝날 때까지 달력을 남긴다 (data-starting-style / data-ending-style)
    const { isMounted: isCalendarMounted, presenceProps } = usePresence(isOpen, popupRef);
    // 이전·다음 달 버튼으로 옮긴 달만 그 방향으로 미끄러져 들어온다 (직접 입력·value 변경은 그냥 바뀐다)
    const [slide, setSlide] = useState<{ dir: 'prev' | 'next'; month: number } | null>(null);


    const monthNames =
      locale === 'ko'
        ? ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월']
        : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const dayNames =
      locale === 'ko'
        ? ['일', '월', '화', '수', '목', '금', '토']
        : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const formatDate = (date: Date | null): string => {
      if (!date) return '';

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');

      switch (format) {
        case 'MM/dd/yyyy':
          return `${month}/${day}/${year}`;
        case 'dd/MM/yyyy':
          return `${day}/${month}/${year}`;
        case 'yyyy년 MM월 dd일':
          return `${year}년 ${month}월 ${day}일`;
        default:
          return `${year}-${month}-${day}`;
      }
    };

    const parseDate = (dateString: string): Date | null => {
      if (!dateString) return null;

      const patterns = {
        'yyyy-MM-dd': /^(\d{4})-(\d{2})-(\d{2})$/,
        'MM/dd/yyyy': /^(\d{2})\/(\d{2})\/(\d{4})$/,
        'dd/MM/yyyy': /^(\d{2})\/(\d{2})\/(\d{4})$/,
        'yyyy년 MM월 dd일': /^(\d{4})년\s*(\d{2})월\s*(\d{2})일$/,
      };

      const match = dateString.match(patterns[format]);
      if (!match) return null;

      let year, month, day;
      switch (format) {
        case 'MM/dd/yyyy':
          [, month, day, year] = match;
          break;
        case 'dd/MM/yyyy':
          [, day, month, year] = match;
          break;
        case 'yyyy년 MM월 dd일':
          [, year, month, day] = match;
          break;
        default:
          [, year, month, day] = match;
      }

      const y = Number(year);
      const m = Number(month) - 1;
      const d = Number(day);
      const date = new Date(y, m, d);
      // new Date는 넘치는 값을 다음 달·해로 넘긴다(2025-02-30 → 3월 2일, 2024-13-01 → 2025-01-01).
      // 연·월·일이 입력 그대로 돌아오지 않으면 없는 날짜다.
      if (date.getFullYear() !== y || date.getMonth() !== m || date.getDate() !== d) return null;

      return date;
    };

    const inputValue = draft ?? formatDate(selectedDate);

    const getDaysInMonth = (date: Date): number => {
      return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    };

    const getFirstDayOfMonth = (date: Date): number => {
      return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    };

    // 날짜로만 비교한다. 시각까지 비교하면 minDate={new Date()}일 때 오늘이 막힌다.
    const isDateDisabled = (date: Date): boolean => {
      const day = startOfDay(date).getTime();
      if (minDate && day < startOfDay(minDate).getTime()) return true;
      if (maxDate && day > startOfDay(maxDate).getTime()) return true;
      return disabledDates.some(
        (d) =>
          d.getFullYear() === date.getFullYear() &&
          d.getMonth() === date.getMonth() &&
          d.getDate() === date.getDate(),
      );
    };

    const isSameDay = (date1: Date | null, date2: Date | null): boolean => {
      if (!date1 || !date2) return false;
      return (
        date1.getFullYear() === date2.getFullYear() &&
        date1.getMonth() === date2.getMonth() &&
        date1.getDate() === date2.getDate()
      );
    };

    const handleDateSelect = (date: Date) => {
      if (isDateDisabled(date)) return;

      // 달력 칸·오늘 버튼·직접 입력 모두 시각 없는 지역 자정 값을 보낸다
      const day = startOfDay(date);
      if (!isControlled) setInnerDate(day);
      setDraft(null);
      setIsOpen(false);
      onChange?.(day);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const text = e.target.value;
      setDraft(text);

      // 입력을 비우면 선택도 지운다. 그러지 않으면 폼에 옛 날짜가 남는다.
      if (text.trim() === '') {
        if (selectedDate) {
          if (!isControlled) setInnerDate(null);
          onChange?.(null);
        }
        return;
      }

      const date = parseDate(text);
      if (date && !isDateDisabled(date)) {
        if (!isControlled) setInnerDate(date);
        setCurrentMonth(date);
        onChange?.(date);
      }
    };

    const monthKey = currentMonth.getFullYear() * 12 + currentMonth.getMonth();
    const slideDir = slide && slide.month === monthKey ? slide.dir : undefined;

    const handlePrevMonth = () => {
      setSlide({ dir: 'prev', month: monthKey - 1 });
      setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    };

    const handleNextMonth = () => {
      setSlide({ dir: 'next', month: monthKey + 1 });
      setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    };

    const handleToday = () => {
      handleDateSelect(new Date());
    };

    const handleClear = () => {
      if (!isControlled) setInnerDate(null);
      setDraft(null);
      onChange?.(null);
    };

    const renderCalendar = () => {
      const daysInMonth = getDaysInMonth(currentMonth);
      const firstDay = getFirstDayOfMonth(currentMonth);
      const days = [];

      // Empty cells for days before month starts
      for (let i = 0; i < firstDay; i++) {
        days.push(<div key={`empty-${i}`} />);
      }

      // Days of the month
      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
        const isDisabled = isDateDisabled(date);
        const isSelected = isSameDay(date, selectedDate);
        const isToday = isSameDay(date, new Date());

        days.push(
          <button
            key={day}
            type="button"
            className="nw-date-picker__day"
            onClick={() => handleDateSelect(date)}
            disabled={isDisabled}
            aria-selected={isSelected}
            aria-current={isToday ? 'date' : undefined}
          >
            {day}
          </button>,
        );
      }

      return days;
    };

    // Close calendar when clicking outside
    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
          setIsOpen(false);
        }
      };

      if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside);
      }

      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, [isOpen]);

    // 바깥에서 value가 바뀌면 입력 중인 글자를 버리고 새 값과 그 달을 보여준다.
    // 같은 날을 새 Date 객체로 다시 넘겨도 달 이동이 풀리지 않게 시각 값으로 비교한다.
    const valueTime = value ? value.getTime() : null;
    useEffect(() => {
      setDraft(null);
      if (value) {
        setCurrentMonth(value);
      }
    }, [valueTime]);

    return (
      <div ref={ref} className={cx('nw-date-picker', SIZE[size], className)} {...props}>
        <div ref={pickerRef}>
          <label className="nw-date-picker__field">
            <Icon name="calendar" size="1em" className="nw-date-picker__icon" />
            <input
              ref={inputRef}
              type="text"
              className="nw-date-picker__input"
              value={inputValue}
              onChange={handleInputChange}
              onFocus={() => !readOnly && !disabled && setIsOpen(true)}
              onClick={() => !readOnly && !disabled && setIsOpen(true)}
              placeholder={placeholder}
              disabled={disabled}
              readOnly={readOnly}
              required={required}
              aria-invalid={error || undefined}
              id={id}
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledby}
              aria-describedby={describedBy}
            />
            {clearable && inputValue && !disabled && !readOnly && (
              <button
                type="button"
                className="nw-date-picker__clear"
                onClick={(e) => {
                  e.stopPropagation();
                  handleClear();
                }}
                aria-label={locale === 'ko' ? '날짜 지우기' : 'Clear date'}
              >
                <Icon name="x" size="1em" />
              </button>
            )}
          </label>

          {isCalendarMounted && (
            <div ref={popupRef} className="nw-date-picker__calendar" {...presenceProps}>
              <div className="nw-date-picker__header">
                <Button
                  variant="ghost"
                  size={BUTTON_SIZE[size]}
                  shape="circle"
                  onClick={handlePrevMonth}
                  aria-label={locale === 'ko' ? '이전 달' : 'Previous month'}
                >
                  <Icon name="chevron-left" size="1em" />
                </Button>
                <span key={monthKey} className="nw-date-picker__month" data-slide={slideDir}>
                  {locale === 'ko'
                    ? `${currentMonth.getFullYear()}년 ${monthNames[currentMonth.getMonth()]}`
                    : `${monthNames[currentMonth.getMonth()]} ${currentMonth.getFullYear()}`}
                </span>
                <Button
                  variant="ghost"
                  size={BUTTON_SIZE[size]}
                  shape="circle"
                  onClick={handleNextMonth}
                  aria-label={locale === 'ko' ? '다음 달' : 'Next month'}
                >
                  <Icon name="chevron-right" size="1em" />
                </Button>
              </div>

              <div className="nw-date-picker__weekdays">
                {dayNames.map((day, index) => (
                  <div key={index} className="nw-date-picker__weekday">
                    {day}
                  </div>
                ))}
              </div>

              <div key={monthKey} className="nw-date-picker__days" data-slide={slideDir}>
                {renderCalendar()}
              </div>

              {showToday && (
                <div className="nw-date-picker__footer">
                  <Button variant="ghost" size={BUTTON_SIZE[size]} onClick={handleToday}>
                    {locale === 'ko' ? '오늘' : 'Today'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {showMessage && (
          <p id={messageId} className="nw-date-picker__message" role="alert">
            {errorMessage}
          </p>
        )}
      </div>
    );
  },
);

DatePicker.displayName = 'DatePicker';

export default DatePicker;
