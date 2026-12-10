/** API 테스트(NW-L-API-CLIENT) 처음 자료 — 요청 모음, 환경, 헤더 이름 후보 */
import type { BadgeCategory } from '@neowave/core';
import { newId } from '../shared/ids';
import { BLANK, NO_AUTH, NO_BODY, setUrl, type ApiNode, type ApiRequest, type Auth, type Environment, type Field, type Method } from './api-client-model';
import { LOGIN, SERVERS } from './api-client-server';

/** 메서드의 분류색 — 번호를 고정한다 */
export const METHOD_CATEGORY: Record<Method, BadgeCategory> = { GET: 3, POST: 1, PUT: 2, PATCH: 5, DELETE: 4 };

/** 답이 이보다 늦으면 멈춘다(ms) */
export const TIMEOUT = 5000;

const field = (key: string, value: string, on = true): Field => ({ id: newId('field'), key, value, on });
const request = (method: Method, url: string, more: Partial<ApiRequest> = {}): ApiRequest =>
  setUrl({ ...BLANK, method, ...more }, url, () => newId('field'));
const bearer: Auth = { ...NO_AUTH, type: 'bearer', token: '{{token}}' };
const json = (value: object) => ({ ...NO_BODY, type: 'json' as const, json: JSON.stringify(value, null, 2) });

export const NODES: readonly ApiNode[] = [
  { id: 'users', name: '회원', parent: '' },
  {
    id: 'users-list',
    name: '회원 목록',
    parent: 'users',
    request: request('GET', '{{baseUrl}}/users?page=1&limit=3', { params: [field('page', '1'), field('limit', '3'), field('role', 'admin', false)], headers: [field('Accept', 'application/json')] }),
  },
  { id: 'users-one', name: '회원 한 명', parent: 'users', request: request('GET', '{{baseUrl}}/users/{{userId}}') },
  {
    id: 'users-create',
    name: '회원 만들기',
    parent: 'users',
    request: request('POST', '{{baseUrl}}/users', { auth: bearer, body: json({ name: '서다온', email: 'daon@example.com', role: 'member' }) }),
  },
  { id: 'users-role', name: '역할 바꾸기', parent: 'users', request: request('PATCH', '{{baseUrl}}/users/{{userId}}', { auth: bearer, body: json({ role: 'admin' }) }) },
  { id: 'users-remove', name: '회원 지우기', parent: 'users', request: request('DELETE', '{{baseUrl}}/users/8', { auth: bearer }) },
  { id: 'login', name: '로그인', parent: '' },
  {
    id: 'login-create',
    name: '로그인하기',
    parent: 'login',
    request: request('POST', '{{baseUrl}}/sessions', { body: { ...NO_BODY, type: 'form', fields: [field('email', LOGIN.email), field('password', '{{password}}')] } }),
  },
  { id: 'login-me', name: '내 정보', parent: 'login', request: request('GET', '{{baseUrl}}/me', { auth: bearer }) },
  { id: 'orders', name: '주문', parent: '' },
  { id: 'orders-paid', name: '결제한 주문', parent: 'orders', request: request('GET', '{{baseUrl}}/orders?status=paid', { auth: bearer }) },
  { id: 'errors', name: '오류 살펴보기', parent: '' },
  { id: 'errors-401', name: '토큰 없이 부르기', parent: 'errors', request: request('GET', '{{baseUrl}}/orders') },
  { id: 'errors-404', name: '없는 회원', parent: 'errors', request: request('GET', '{{baseUrl}}/users/999') },
  { id: 'errors-422', name: '규칙에 안 맞는 값', parent: 'errors', request: request('POST', '{{baseUrl}}/users', { auth: bearer, body: json({ name: '', email: 'daon', role: 'owner' }) }) },
  { id: 'errors-500', name: '서버 오류', parent: 'errors', request: request('GET', '{{baseUrl}}/reports/broken') },
  { id: 'errors-timeout', name: '너무 오래 걸리는 보고서', parent: 'errors', request: request('GET', '{{baseUrl}}/reports/yearly') },
  { id: 'status', name: '서버 상태', parent: '', request: request('GET', '{{baseUrl}}/status') },
];

const environment = (id: string, name: string, host: string, userId: string): Environment => ({
  id,
  name,
  variables: [
    { id: `${id}-base`, name: 'baseUrl', value: `https://${host}/v1`, secret: false },
    { id: `${id}-token`, name: 'token', value: SERVERS[host], secret: true },
    { id: `${id}-password`, name: 'password', value: LOGIN.password, secret: true },
    { id: `${id}-user`, name: 'userId', value: userId, secret: false },
  ],
});

export const ENVIRONMENTS: readonly Environment[] = [
  environment('staging', '개발', 'staging.example.com', '2'),
  environment('live', '운영', 'api.example.com', '1'),
];

export const HEADER_NAMES = [
  'Accept',
  'Accept-Language',
  'Authorization',
  'Cache-Control',
  'Content-Type',
  'Idempotency-Key',
  'If-Match',
  'If-None-Match',
  'Origin',
  'Referer',
  'User-Agent',
  'X-Request-Id',
] as const;
