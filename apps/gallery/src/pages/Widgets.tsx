// 공용 위젯 CSS를 위젯마다의 CSS보다 먼저 싣는다 — 같은 특이성이면 위젯 CSS가 이기게
import '../widgets/widgets.css';
import { useEffect, type ComponentType } from 'react';
import { Link } from '@neowave/core';
import { findWidget, widgetCatalog, widgetCategories, widgetsIn } from '../widgets/catalog';
import { widgetCategorySectionId } from '../widgets/section';
import { WidgetFrame } from '../widgets/WidgetFrame';
import { AnalogClockWidget } from '../widgets/AnalogClockWidget';
import { DigitalClockWidget } from '../widgets/DigitalClockWidget';
import { WorldClockWidget } from '../widgets/WorldClockWidget';
import { CalendarWidget } from '../widgets/CalendarWidget';
import { FocusTimerWidget } from '../widgets/FocusTimerWidget';
import { YearDotsWidget } from '../widgets/YearDotsWidget';
import { WeatherWidget } from '../widgets/WeatherWidget';
import { AirQualityWidget } from '../widgets/AirQualityWidget';
import { CompassWidget } from '../widgets/CompassWidget';
import { SunTrackerWidget } from '../widgets/SunTrackerWidget';
import { StepsWidget } from '../widgets/StepsWidget';
import { HeartRateWidget } from '../widgets/HeartRateWidget';
import { SleepWidget } from '../widgets/SleepWidget';
import { ActivityRingsWidget } from '../widgets/ActivityRingsWidget';
import { WeeklyFocusWidget } from '../widgets/WeeklyFocusWidget';
import { NowPlayingWidget } from '../widgets/NowPlayingWidget';
import { VoiceMemoWidget } from '../widgets/VoiceMemoWidget';
import { AudioStudioWidget } from '../widgets/AudioStudioWidget';
import { EarbudsWidget } from '../widgets/EarbudsWidget';
import { BatteryWidget } from '../widgets/BatteryWidget';
import { QuickTogglesWidget } from '../widgets/QuickTogglesWidget';
import { ScreenTimeWidget } from '../widgets/ScreenTimeWidget';
import { StorageWidget } from '../widgets/StorageWidget';
import { PowerHubWidget } from '../widgets/PowerHubWidget';
import { SystemMonitorWidget } from '../widgets/SystemMonitorWidget';
import { CoolingWidget } from '../widgets/CoolingWidget';
import { StockTickerWidget } from '../widgets/StockTickerWidget';
import { DeliveryWidget } from '../widgets/DeliveryWidget';
import { SmartLightsWidget } from '../widgets/SmartLightsWidget';
import { DotMatrixWidget } from '../widgets/DotMatrixWidget';

const components: Record<string, ComponentType> = {
  'analog-clock': AnalogClockWidget,
  'digital-clock': DigitalClockWidget,
  'world-clock': WorldClockWidget,
  'calendar': CalendarWidget,
  'focus-timer': FocusTimerWidget,
  'year-dots': YearDotsWidget,
  'weather': WeatherWidget,
  'air-quality': AirQualityWidget,
  'compass': CompassWidget,
  'sun-tracker': SunTrackerWidget,
  'steps': StepsWidget,
  'heart-rate': HeartRateWidget,
  'sleep': SleepWidget,
  'activity-rings': ActivityRingsWidget,
  'weekly-focus': WeeklyFocusWidget,
  'now-playing': NowPlayingWidget,
  'voice-memo': VoiceMemoWidget,
  'audio-studio': AudioStudioWidget,
  'earbuds': EarbudsWidget,
  'battery': BatteryWidget,
  'quick-toggles': QuickTogglesWidget,
  'screen-time': ScreenTimeWidget,
  'storage': StorageWidget,
  'power-hub': PowerHubWidget,
  'system-monitor': SystemMonitorWidget,
  'cooling': CoolingWidget,
  'stock-ticker': StockTickerWidget,
  'delivery': DeliveryWidget,
  'smart-lights': SmartLightsWidget,
  'dot-matrix': DotMatrixWidget,
};

/** 위젯 페이지 — 분류별 격자에 위젯을 모두 놓는다. `#/widgets?widget=NW-W-…`면 그 위젯으로 내려간다 */
export function Widgets() {
  useEffect(() => {
    let frame = 0;
    const reveal = () => {
      const requested = new URLSearchParams(window.location.hash.split('?')[1]).get('widget');
      const entry = findWidget(requested);
      if (!entry) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => document.getElementById(entry.pageId)?.scrollIntoView({ block: 'start' }));
    };
    reveal();
    window.addEventListener('hashchange', reveal);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', reveal);
    };
  }, []);
  let order = 0;
  return (
    <div className="widget-library">
      <header className="module-page-heading">
        <span className="eyebrow">WIDGET LIBRARY</span>
        <h1>위젯</h1>
        <p>
          홈 화면에 놓는 작은 타일 {widgetCatalog.length}가지. 시계는 흐르고 심박은 뛰고, 누르고 끌면 바로 반응합니다.
        </p>
      </header>
      {widgetCategories.map((category) => {
        const widgets = widgetsIn(category);
        const headingId = widgetCategorySectionId(category);
        return (
          <section key={category} className="widget-section" aria-labelledby={headingId}>
            <h2 id={headingId} className="widget-category-heading">
              {category}
              <span className="widget-category-count">{widgets.length}개</span>
            </h2>
            <div className="widgets-grid">
              {widgets.map((widget) => {
                const Component = components[widget.id];
                const index = order++;
                return (
                  <WidgetFrame key={widget.id} widget={widget} index={index}>
                    <Component />
                  </WidgetFrame>
                );
              })}
            </div>
          </section>
        );
      })}
      <footer className="widget-library-footer">
        <span>위젯의 값은 이 화면에서만 바뀌는 데모입니다.</span>
        <Link href="#/modules" hoverOnly arrow>
          모듈 보기
        </Link>
      </footer>
    </div>
  );
}
