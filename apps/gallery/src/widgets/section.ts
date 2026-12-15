import { widgetCategories, type WidgetCategory } from './catalog';

/** 위젯 페이지에서 분류 머리의 id — 사이드바가 이 자리로 내려간다 */
export const widgetCategorySectionId = (category: WidgetCategory) =>
  `widget-category-${widgetCategories.indexOf(category) + 1}`;
