import './course-catalog.css';
import { useEffect, useId, useMemo, useState } from 'react';
import { Button, EmptyState, Icon, Radio, Tabs } from '@neowave/core';
import { formatNumber } from '../shared/format';
import { useHashParam } from '../shared/hash';
import { CatalogBrowse, CatalogFilterChecks, CatalogFilterGroup, CatalogFilters, type CatalogChip } from './catalog-browse';
import { CourseCard, CourseSite, useCourseStore } from './course-site';
import { COURSE_FIELDS, COURSE_LEVELS, COURSES, fieldLabel, isFree, levelLabel, type CatalogCourse, type CourseField, type CourseLevel } from './course-catalog-data';

/*
 * 강의 목록 (NW-L-COURSE-CATALOG) — 온라인 강의 사이트의 첫 화면.
 *   머리줄(course-site) · 소개 띠 · 분야 탭 · 목록 틀(catalog-browse: 필터 · 정렬 · 칩 · 카드 · 더 보기)
 *   필터: 난이도 · 가격(무료/유료/할인) · 수강 시간 · 평점(이상). 도구줄에 '찜한 강의만'.
 *   주소: &field=dev · &q=검색어 · &view=wish — 상세 페이지 머리줄의 검색·찜이 여기로 온다.
 *   카드 제목은 강의 상세(&course=id)로 가는 링크, 찜·수강 중은 상세와 같은 값(useCourseStore).
 */

type Price = 'free' | 'paid' | 'sale';
type Length = 'short' | 'mid' | 'long';
type Sort = 'recommended' | 'popular' | 'new' | 'rating' | 'price-asc';

const SORTS: { value: Sort; label: string }[] = [
  { value: 'recommended', label: '추천순' },
  { value: 'popular', label: '수강생 많은 순' },
  { value: 'new', label: '최신순' },
  { value: 'rating', label: '평점순' },
  { value: 'price-asc', label: '낮은 가격순' },
];
const PRICES: { value: Price; label: string; test: (c: CatalogCourse) => boolean }[] = [
  { value: 'free', label: '무료', test: isFree },
  { value: 'paid', label: '유료', test: (c) => !isFree(c) },
  { value: 'sale', label: '할인 중', test: (c) => !!c.listPrice },
];
const LENGTHS: { value: Length; label: string; test: (c: CatalogCourse) => boolean }[] = [
  { value: 'short', label: '3시간 이하', test: (c) => c.minutes <= 180 },
  { value: 'mid', label: '3~8시간', test: (c) => c.minutes > 180 && c.minutes <= 480 },
  { value: 'long', label: '8시간 넘게', test: (c) => c.minutes > 480 },
];
const RATINGS = [
  { value: 0, label: '전체' },
  { value: 4.5, label: '4.5 이상' },
  { value: 4, label: '4.0 이상' },
];
const PAGE = 8;

interface Filters {
  levels: CourseLevel[];
  prices: Price[];
  lengths: Length[];
  minRating: number;
}
const NO_FILTERS: Filters = { levels: [], prices: [], lengths: [], minRating: 0 };

/** '2026년 11월' → 202611 */
const updatedKey = (c: CatalogCourse) => Number(c.updated.replace(/\D/g, ''));
const isField = (value: string | null): value is CourseField => COURSE_FIELDS.some((field) => field.id === value);

export function CourseCatalogLayout() {
  const id = useId();
  const { wish } = useCourseStore();
  const fieldParam = useHashParam('field');
  const queryParam = useHashParam('q');
  const viewParam = useHashParam('view');
  const [field, setField] = useState<CourseField | 'all'>(isField(fieldParam) ? fieldParam : 'all');
  const [query, setQuery] = useState(queryParam ?? '');
  const [wishOnly, setWishOnly] = useState(viewParam === 'wish');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<Sort>('recommended');
  const [shown, setShown] = useState(PAGE);

  // 다른 페이지 머리줄의 검색·찜 링크로 들어오거나, 이 페이지에서 그 링크를 다시 눌렀을 때
  useEffect(() => setField(isField(fieldParam) ? fieldParam : 'all'), [fieldParam]);
  useEffect(() => setQuery(queryParam ?? ''), [queryParam]);
  useEffect(() => setWishOnly(viewParam === 'wish'), [viewParam]);

  const inField = useMemo(() => (field === 'all' ? COURSES : COURSES.filter((c) => c.field === field)), [field]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = inField.filter(
      (c) =>
        (!q || `${c.title} ${c.subtitle} ${c.instructor.name} ${fieldLabel(c.field)}`.toLowerCase().includes(q)) &&
        (!wishOnly || wish.includes(c.id)) &&
        (!filters.levels.length || filters.levels.includes(c.level)) &&
        (!filters.prices.length || PRICES.filter((p) => filters.prices.includes(p.value)).some((p) => p.test(c))) &&
        (!filters.lengths.length || LENGTHS.filter((l) => filters.lengths.includes(l.value)).some((l) => l.test(c))) &&
        c.rating >= filters.minRating,
    );
    const by: Record<Sort, (a: CatalogCourse, b: CatalogCourse) => number> = {
      recommended: (a, b) => b.rating * Math.log(b.reviews) - a.rating * Math.log(a.reviews),
      popular: (a, b) => b.students - a.students,
      new: (a, b) => updatedKey(b) - updatedKey(a),
      rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
      'price-asc': (a, b) => a.price - b.price,
    };
    return [...list].sort(by[sort]);
  }, [inField, query, wishOnly, wish, filters, sort]);

  const update = (next: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...next }));
    setShown(PAGE);
  };

  const chips: CatalogChip[] = [
    ...(wishOnly ? [{ key: 'wish', label: '찜한 강의', clear: () => setWishOnly(false) }] : []),
    ...filters.levels.map((level) => ({ key: level, label: levelLabel(level), clear: () => update({ levels: filters.levels.filter((x) => x !== level) }) })),
    ...filters.prices.map((price) => ({ key: price, label: PRICES.find((p) => p.value === price)!.label, clear: () => update({ prices: filters.prices.filter((x) => x !== price) }) })),
    ...filters.lengths.map((length) => ({ key: length, label: LENGTHS.find((l) => l.value === length)!.label, clear: () => update({ lengths: filters.lengths.filter((x) => x !== length) }) })),
    ...(filters.minRating ? [{ key: 'rating', label: `평점 ${filters.minRating.toFixed(1)} 이상`, clear: () => update({ minRating: 0 }) }] : []),
  ];

  const count = (test: (c: CatalogCourse) => boolean) => inField.filter(test).length;

  const filterPanel = (where: 'side' | 'drawer') => (
    <CatalogFilters>
      <CatalogFilterChecks
        legend="난이도"
        options={COURSE_LEVELS.map((level) => ({ value: level.id, label: level.label, count: count((c) => c.level === level.id) }))}
        value={filters.levels}
        onChange={(levels) => update({ levels })}
      />
      <CatalogFilterChecks
        legend="가격"
        options={PRICES.map((price) => ({ value: price.value, label: price.label, count: count(price.test) }))}
        value={filters.prices}
        onChange={(prices) => update({ prices })}
      />
      <CatalogFilterChecks
        legend="수강 시간"
        options={LENGTHS.map((length) => ({ value: length.value, label: length.label, count: count(length.test) }))}
        value={filters.lengths}
        onChange={(lengths) => update({ lengths })}
      />
      <CatalogFilterGroup legend="평점">
        {RATINGS.map((rating) => (
          <Radio
            key={rating.value}
            name={`${id}-${where}-rating`}
            value={String(rating.value)}
            label={rating.label}
            checked={filters.minRating === rating.value}
            onChange={() => update({ minRating: rating.value })}
          />
        ))}
      </CatalogFilterGroup>
    </CatalogFilters>
  );

  const students = COURSES.reduce((sum, c) => sum + c.students, 0);
  const average = COURSES.reduce((sum, c) => sum + c.rating * c.reviews, 0) / COURSES.reduce((sum, c) => sum + c.reviews, 0);

  return (
    <CourseSite current="catalog" search={{
        value: query,
        onChange: (value) => {
          setQuery(value);
          setShown(PAGE);
        },
      }}>
      <div className="course-catalog">
        <section className="course-catalog-hero" aria-labelledby={`${id}-title`}>
          <p className="course-catalog-eyebrow">NEOWAVE CLASS</p>
          <h1 id={`${id}-title`}>오늘 배우고, 내일 쓰는 강의</h1>
          <p className="course-catalog-lead">
            강의 {COURSES.length}개 · 수강생 {formatNumber(students)}명 · 평균 평점 {average.toFixed(1)}
          </p>
        </section>

        <Tabs
          className="course-catalog-fields"
          variant="border"
          size="sm"
          listLabel="분야"
          panels={false}
          controls={`${id}-list`}
          activeKey={field}
          items={[
            { key: 'all', label: '전체', icon: <Icon name="layout-grid" size={14} />, count: COURSES.length },
            ...COURSE_FIELDS.map((f) => ({ key: f.id, label: f.label, icon: <Icon name={f.icon} size={14} />, count: COURSES.filter((c) => c.field === f.id).length })),
          ]}
          onChange={(key) => {
            setField(key as CourseField | 'all');
            setShown(PAGE);
          }}
        />

        <div id={`${id}-list`}>
          <CatalogBrowse
            label="강의 목록"
            minItemWidth="232px"
            filters={filterPanel}
            chips={chips}
            onClearFilters={() => {
              update(NO_FILTERS);
              setWishOnly(false);
            }}
            total={results.length}
            countLabel={(n) => (
              <>
                {field === 'all' ? '전체' : fieldLabel(field)} 강의 <strong>{n}</strong>개
              </>
            )}
            showLabel={(n) => `${n}개 강의 보기`}
            toolbar={
              <Button size="sm" variant="surface" pressed={wishOnly} leftIcon={<Icon name="heart" size={14} />} onClick={() => {
                  setWishOnly((on) => !on);
                  setShown(PAGE);
                }}>
                찜한 강의 {wish.length}
              </Button>
            }
            sort={{ value: sort, options: SORTS, onChange: setSort }}
            items={results.slice(0, shown)}
            getKey={(c) => c.id}
            renderItem={(c) => <CourseCard course={c} />}
            pageSize={PAGE}
            onMore={() => setShown((n) => n + PAGE)}
            empty={(clearAll) =>
              wishOnly && !wish.length ? (
                <EmptyState
                  size="lg"
                  role="status"
                  icon={<Icon name="heart" />}
                  title="아직 찜한 강의가 없어요"
                  description="카드의 하트를 누르면 여기에 모아 둡니다."
                  actions={
                    <Button size="sm" variant="surface" onClick={clearAll}>
                      전체 강의 보기
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  size="lg"
                  role="status"
                  icon={<Icon name="search" />}
                  title="조건에 맞는 강의가 없어요"
                  description="필터를 줄이거나 다른 검색어를 써 보세요."
                  actions={
                    <>
                      <Button
                        size="sm"
                        variant="surface"
                        onClick={() => {
                          setQuery('');
                          clearAll();
                        }}
                      >
                        필터와 검색 지우기
                      </Button>
                      {field !== 'all' && (
                        <Button size="sm" variant="ghost" onClick={() => setField('all')}>
                          모든 분야에서 찾기
                        </Button>
                      )}
                    </>
                  }
                />
              )
            }
          />
        </div>
      </div>
    </CourseSite>
  );
}
