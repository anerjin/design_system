import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLANK,
  NO_AUTH,
  NO_BODY,
  environmentProblem,
  findAll,
  insertVariable,
  jsonProblem,
  minifyJson,
  nodeFamily,
  prepare,
  prettyJson,
  queryPairs,
  requestTitle,
  resolve,
  restoreNodes,
  sameRequest,
  searchNodes,
  setParams,
  setUrl,
  shellQuote,
  toCurl,
  toFetch,
  variableAt,
  variablesOf,
  wireHeaders,
} from './api-client-model.ts';
import { DATABASE, LOGIN, SERVERS, serve } from './api-client-server.ts';

let count = 0;
const id = () => `f${(count += 1)}`;
const field = (key, value = '', on = true) => ({ id: id(), key, value, on });
const request = (over = {}) => ({ ...BLANK, ...over });
const vars = (values, secrets = []) =>
  variablesOf({ id: 'e', name: 'e', variables: Object.entries(values).map(([name, value]) => ({ id: name, name, value, secret: secrets.includes(name) })) });
const NONE = vars({});

/** 작은따옴표 · 역슬래시만 아는 작은 셸 — 명령을 낱말로 나눈다 */
function shellWords(command) {
  const words = [];
  let word = null;
  for (let i = 0; i < command.length; i += 1) {
    const char = command[i];
    if (char === "'") {
      const end = command.indexOf("'", i + 1);
      assert.notEqual(end, -1, '닫히지 않은 따옴표');
      word = (word ?? '') + command.slice(i + 1, end);
      i = end;
    } else if (char === '\\') {
      i += 1;
      if (command[i] !== '\n') word = (word ?? '') + command[i];
    } else if (/\s/.test(char)) {
      if (word !== null) words.push(word);
      word = null;
    } else {
      assert.match(char, /[\w.:/=-]/, `따옴표 밖의 ${char}`);
      word = (word ?? '') + char;
    }
  }
  return word === null ? words : [...words, word];
}

/** 만든 fetch 코드를 실제로 돌려 넘긴 인자를 본다 */
async function runFetch(code) {
  let call;
  const fake = async (...args) => {
    call = args;
    return { ok: true, json: async () => ({}) };
  };
  await new Function('fetch', `return (async () => { ${code} })()`)(fake);
  return { url: call[0], init: call[1] ?? {} };
}

const NASTY = `it's "끝" $(whoami) \`id\` \\ $HOME !! @file\n다음 줄 %20 'x'`;

test('변수: 값 안의 변수까지 바꾸고, 없는 이름과 서로 가리키는 이름을 모은다', () => {
  const values = vars({ host: 'api.example.com', baseUrl: 'https://{{host}}/v1', a: '{{b}}', b: '{{a}}' });
  const missing = new Set();
  assert.equal(resolve('{{ baseUrl }}/users/{{userId}}', values, { missing }), 'https://api.example.com/v1/users/{{userId}}');
  assert.deepEqual([...missing], ['userId']);
  resolve('{{a}}', values, { missing });
  assert.ok(missing.has('a'));
  assert.equal(resolve('{{token}}', vars({ token: 'x' }, ['token']), { keepSecrets: true }), '{{token}}');
});

test('주소를 고치면 표가 따라오고, 꺼 둔 줄과 줄의 id는 남는다', () => {
  const off = field('debug', '1', false);
  const start = setUrl(request({ params: [field('page', '1'), off] }), '{{baseUrl}}/users?page=2&q=%ED%95%9C+%EC%A7%80', id);
  assert.deepEqual(
    start.params.map(({ key, value, on }) => [key, value, on]),
    [['page', '2', true], ['debug', '1', false], ['q', '한 지', true]],
  );
  assert.equal(start.params[1], off);
  assert.equal(setUrl(start, '{{baseUrl}}/users', id).params.length, 1);
  assert.deepEqual(queryPairs('/x?a=1=2&&flag&bad=%E0%A4%A#q=3'), [['a', '1=2'], ['flag', ''], ['bad', '%E0%A4%A']]);
});

test('표를 고치면 주소의 ? 뒤만 바뀌고, 다시 읽으면 같은 값이다', () => {
  const params = [field('q', '한 글&=?#'), field('page', '{{page}}'), field('off', '1', false), field('', '빈 이름')];
  const next = setParams(request({ url: 'https://api.example.com/a?old=1#top' }), params);
  assert.equal(next.url, 'https://api.example.com/a?q=%ED%95%9C%20%EA%B8%80%26%3D%3F%23&page={{page}}#top');
  assert.deepEqual(queryPairs(next.url), [['q', '한 글&=?#'], ['page', '{{page}}']]);
  assert.equal(setParams(next, []).url, 'https://api.example.com/a#top');
});

test('보낼 모양: 변수 값은 자리에 맞게 바꿔 넣는다 — 주소는 %, JSON 문자열은 \\', () => {
  const values = vars({ word: 'a&b 한', name: '큰"따옴표\n줄', age: '20' });
  const made = prepare(
    request({ method: 'POST', url: 'api.example.com/find?q={{word}}', body: { ...NO_BODY, type: 'json', json: '{"name":"{{name}}","age":{{age}}}' } }),
    values,
  );
  assert.equal(made.error, '');
  assert.equal(made.url, 'https://api.example.com/find?q=a%26b%20%ED%95%9C');
  assert.deepEqual(JSON.parse(made.body), { name: '큰"따옴표\n줄', age: 20 });
  assert.deepEqual(made.headers, [['Content-Type', 'application/json']]);
});

test('보낼 모양: 인증 · 본문 헤더는 손으로 적은 헤더에 지고, GET은 본문을 보내지 않는다', () => {
  const auth = { ...NO_AUTH, type: 'bearer', token: 'abc' };
  const body = { ...NO_BODY, type: 'json', json: '{}' };
  const own = prepare(request({ method: 'POST', url: 'https://api.example.com', auth, body, headers: [field('authorization', 'mine'), field('content-type', 'text/x')] }), NONE);
  assert.deepEqual(own.headers, [['authorization', 'mine'], ['content-type', 'text/x']]);
  assert.equal(prepare(request({ url: 'https://api.example.com', body }), NONE).body, null);
  const basic = prepare(request({ url: 'https://api.example.com', auth: { ...NO_AUTH, type: 'basic', user: '지우', password: 'p' } }), NONE);
  assert.deepEqual(wireHeaders(basic), [['Authorization', `Basic ${Buffer.from('지우:p').toString('base64')}`]]);
  const key = prepare(request({ url: 'https://api.example.com/a?b=1', auth: { ...NO_AUTH, type: 'key', name: 'key', value: 'x y', place: 'query' } }), NONE);
  assert.equal(key.url, 'https://api.example.com/a?b=1&key=x%20y');
});

test('보낼 수 없는 까닭을 알려 준다', () => {
  const why = (over) => prepare(request(over), NONE).error;
  assert.match(why({}), /주소를 입력/);
  assert.match(why({ url: '{{baseUrl}}/a' }), /baseUrl/);
  assert.match(why({ url: 'ftp://example.com' }), /http/);
  assert.match(why({ url: 'https://' }), /모양/);
  assert.match(why({ url: 'https://api.example.com', headers: [field('a b', '1')] }), /헤더 이름/);
  assert.match(why({ url: 'https://api.example.com', headers: [field('X-Name', '한글')] }), /한글/);
});

test('curl: 무엇을 넣어도 셸이 같은 글로 읽는다', () => {
  assert.equal(shellQuote("it's"), `'it'\\''s'`);
  assert.deepEqual(shellWords(shellQuote(NASTY)), [NASTY]);
  const command = toCurl(
    prepare(
      request({
        method: 'POST',
        url: "https://api.example.com/o'neil?ids[]=1",
        headers: [field('X-Note', `a'b "c" $x`), field('X-Empty')],
        auth: { ...NO_AUTH, type: 'basic', user: 'me', password: "p'w" },
        body: { ...NO_BODY, type: 'text', text: `@${NASTY}` },
      }),
      NONE,
    ),
  );
  assert.deepEqual(shellWords(command), [
    'curl',
    '--globoff',
    '--request',
    'POST',
    "https://api.example.com/o'neil?ids[]=1",
    '--header',
    'Content-Type: text/plain; charset=utf-8',
    '--header',
    `X-Note: a'b "c" $x`,
    '--header',
    'X-Empty;',
    '--user',
    "me:p'w",
    '--data-raw',
    `@${NASTY}`,
  ]);
  assert.equal(toCurl(prepare(request({ url: 'https://api.example.com/v1/status' }), NONE)), "curl 'https://api.example.com/v1/status'");
});

test('curl: 비밀 변수는 이름으로 남긴다', () => {
  const values = vars({ baseUrl: 'https://api.example.com', token: 'secret-value' }, ['token']);
  const command = toCurl(prepare(request({ url: '{{baseUrl}}/me', auth: { ...NO_AUTH, type: 'bearer', token: '{{token}}' } }), values, { keepSecrets: true }));
  assert.ok(command.includes('https://api.example.com/me') && command.includes('Bearer {{token}}') && !command.includes('secret-value'));
});

test('fetch: 만든 코드를 돌리면 같은 요청이 나간다', async () => {
  const send = async (over) => {
    const made = prepare(request({ method: 'POST', url: "https://api.example.com/a?b='1'", ...over }), NONE);
    return { made, ...(await runFetch(toFetch(made))) };
  };
  const text = await send({ headers: [field('X-A', `'"\\`)], body: { ...NO_BODY, type: 'text', text: NASTY } });
  assert.equal(text.url, text.made.url);
  assert.equal(text.init.method, 'POST');
  assert.equal(text.init.headers['X-A'], `'"\\`);
  assert.equal(text.init.body, NASTY);
  // JSON은 객체로 읽기 좋게, 객체를 거치면 달라지는 큰 수는 글 그대로
  for (const json of ['{"a":[1,{"b":"\'"}],"c":null}', '{"id":12345678901234567890,"n":1.0}', '{"__proto__":{"x":1}}']) {
    const sent = await send({ body: { ...NO_BODY, type: 'json', json } });
    assert.equal(sent.init.body, json);
  }
  const twice = await send({ headers: [field('X-A', '1'), field('x-a', '2')] });
  assert.deepEqual(twice.init.headers, [['X-A', '1'], ['x-a', '2']]);
  const basic = await send({ auth: { ...NO_AUTH, type: 'basic', user: 'me', password: "p'w" } });
  assert.deepEqual(Object.entries(basic.init.headers), wireHeaders(basic.made));
});

test('JSON: 틀린 첫 자리를 찾고, JSON.parse와 같은 답을 낸다', () => {
  const samples = ['{}', '[]', '""', '-0.5e+3', '{"a":[1,2,{"b":null}],"c":"\\u00e9\\n"}', ' [ true , false ] ', '', '{', '[1,]', '{"a":1,}', '{a:1}', "{'a':1}", '01', '1.', '+1', '"a\nb"', '"\\x"', '[1 2]', '{"a" 1}', '{"a":}', '1 2', 'nul', 'truex', ']', '{"a":1]', '"abc'];
  for (const text of samples) {
    let valid = true;
    try {
      JSON.parse(text);
    } catch {
      valid = false;
    }
    assert.equal(jsonProblem(text) === null, valid, text);
  }
  const problem = jsonProblem('{\n  "a": 1\n  "b": 2\n}');
  assert.deepEqual([problem.line, problem.column], [3, 3]);
  assert.equal(jsonProblem('{"id": {{userId}}, "name": "{{name}}"}'), null);
});

test('JSON 줄 맞춤은 빈칸만 바꾼다', () => {
  const text = '{"a":[],"b":{},"id":12345678901234567890,"v":{{n}},"s":"a, {b}: [c]","l":[1,{"x":1.0}]}';
  const pretty = prettyJson(text);
  assert.equal(minifyJson(pretty), text);
  assert.equal(prettyJson(pretty), pretty);
  const plain = { a: [], b: {}, l: [1, { x: 'y' }], n: null };
  assert.equal(prettyJson(JSON.stringify(plain)), JSON.stringify(plain, null, 2));
});

test('저장한 것과 비교할 때 줄의 id와 빈 줄은 보지 않는다', () => {
  const saved = request({ url: 'a', headers: [field('A', '1')] });
  assert.ok(sameRequest(saved, { ...saved, headers: [field('A', '1'), field('')] }));
  assert.ok(!sameRequest(saved, { ...saved, headers: [field('A', '1', false)] }));
  assert.ok(!sameRequest(saved, { ...saved, auth: { ...saved.auth, type: 'bearer' } }));
});

test('요청 모음: 찾은 요청은 위 폴더와 함께, 지울 때는 안에 든 것까지', () => {
  const nodes = [
    { id: 'f', name: '회원', parent: '' },
    { id: 'g', name: '관리', parent: 'f' },
    { id: 'r', name: '목록', parent: 'f', request: request({ url: '{{baseUrl}}/users' }) },
    { id: 's', name: '지우기', parent: 'g', request: request({ method: 'DELETE', url: '{{baseUrl}}/users/1' }) },
    { id: 't', name: '상태', parent: '', request: request({ url: '/status' }) },
  ];
  const ids = (list) => list.map((node) => node.id).join('');
  assert.equal(ids(searchNodes(nodes, 'delete users')), 'fgs');
  assert.equal(ids(searchNodes(nodes, '회원')), 'fgrs');
  assert.equal(ids(searchNodes(nodes, ' ')), 'fgrst');
  assert.equal(ids(nodeFamily(nodes, 'f')), 'fgrs');
  assert.equal(requestTitle(nodes[3].request), '/users/1');
  assert.equal(requestTitle(BLANK), '새 요청');
});

test('가짜 서버: 성공 · 401 · 404 · 405 · 409 · 415 · 422 · 400, 모르는 주소', () => {
  const host = 'https://staging.example.com';
  const bearer = ['Authorization', `Bearer ${SERVERS['staging.example.com']}`];
  const json = ['Content-Type', 'application/json'];
  const call = (method, path, { headers = [], body = null, database = DATABASE } = {}) => serve(database, { method, url: host + path, headers, body }, 0);
  const status = (...args) => call(...args).status;

  const page = JSON.parse(call('GET', '/v1/users?page=2&limit=3').body);
  assert.deepEqual([page.data.map((item) => item.id), page.total], [[4, 5, 6], 8]);
  assert.equal(status('GET', '/v1/users?limit=0'), 422);
  assert.equal(status('GET', '/v1/users/99'), 404);
  assert.equal(status('GET', '/v1/orders'), 401);
  assert.equal(status('GET', '/v1/orders', { headers: [bearer] }), 200);
  assert.equal(status('GET', '/v1/orders', { headers: [['Authorization', `Bearer ${SERVERS['api.example.com']}`]] }), 401);
  assert.equal(call('PUT', '/v1/users').headers.find(([name]) => name === 'Allow')[1], 'GET, POST');

  const post = (body, headers = [bearer, json]) => call('POST', '/v1/users', { headers, body });
  const made = post('{"name":"새 회원","email":"new@example.com"}');
  assert.equal(made.status, 201);
  assert.equal(JSON.parse(made.body).role, 'member');
  assert.equal(made.database.users.length, DATABASE.users.length + 1);
  assert.equal(post('{"name":"","email":"x"}').status, 422);
  assert.equal(post('{"name":"a","email":"jiwoo@example.com"}').status, 409);
  assert.equal(post('{').status, 400);
  assert.equal(post('{}', [bearer]).status, 415);
  const patched = call('PATCH', '/v1/users/2', { headers: [bearer, json], body: '{"role":"admin"}' });
  assert.deepEqual([JSON.parse(patched.body).name, JSON.parse(patched.body).role], ['이서준', 'admin']);
  assert.equal(status('PUT', '/v1/users/2', { headers: [bearer, json], body: '{"role":"admin"}' }), 422);
  const removed = call('DELETE', '/v1/users/9', { headers: [bearer], database: made.database });
  assert.deepEqual([removed.status, removed.body], [204, '']);

  const form = [['Content-Type', 'application/x-www-form-urlencoded']];
  assert.equal(status('POST', '/v1/sessions', { headers: form, body: new URLSearchParams(LOGIN).toString() }), 201);
  assert.equal(serve(DATABASE, { method: 'GET', url: 'https://other.example.com/', headers: [], body: null }, 0), null);
  assert.equal(serve(DATABASE, { method: 'GET', url: 'https://constructor/', headers: [], body: null }, 0), null);
});

test('지운 폴더를 되살리면 제자리로 오고, 그사이 바꾼 것은 남는다', () => {
  const node = (id, parent = '', name = id) => ({ id, name, parent });
  const before = [node('a'), node('f'), node('g', 'f'), node('b')];
  const removed = nodeFamily(before, 'f');
  const back = restoreNodes([node('a', '', '바꾼 이름'), node('c')], before, removed);
  assert.deepEqual(back.map((item) => [item.id, item.name]), [['a', '바꾼 이름'], ['f', 'f'], ['g', 'g'], ['c', 'c']]);
  // 위 폴더가 그사이 사라졌으면 맨 위로
  assert.equal(restoreNodes([node('a')], before, [node('g', 'f')]).find((item) => item.id === 'g').parent, '');
});

test('적는 동안: 커서 앞의 {{이름을 찾고, 고르면 남은 글까지 바꾼다', () => {
  assert.deepEqual(variableAt('{{base', 6), { from: 0, word: 'base' });
  assert.equal(variableAt('{{base}}/', 9), null);
  assert.deepEqual(insertVariable('{{ba/users', 4, 'baseUrl'), { text: '{{baseUrl}}/users', caret: 11 });
  assert.deepEqual(insertVariable('a{{ba}}b', 5, 'baseUrl'), { text: 'a{{baseUrl}}b', caret: 12 });
  assert.deepEqual(insertVariable('{{a{{b}}', 3, 'x'), { text: '{{x}}{{b}}', caret: 5 });
});

test('본문에서 찾기: 대소문자를 가리지 않고 기호도 글자 그대로', () => {
  assert.deepEqual(findAll('Aa[a].a', 'a'), [0, 1, 3, 6]);
  assert.deepEqual(findAll('a[a].a', '[a].'), [1]);
  assert.deepEqual(findAll('aaaa', 'aa'), [0, 2]);
  assert.deepEqual(findAll('abc', ''), []);
});

test('환경: 빈 이름 · 쓸 수 없는 글자 · 겹친 이름을 막는다', () => {
  const env = (names, name = '개발') => [{ id: 'e', name, variables: names.map((item, index) => ({ id: `v${index}`, name: item, value: '1', secret: false })) }];
  assert.equal(environmentProblem(env(['a', 'b'])), null);
  assert.equal(environmentProblem(env([], ' ')).variable, null);
  assert.equal(environmentProblem(env(['a', ' a '])).variable, 'v1');
  assert.equal(environmentProblem(env(['a b'])).variable, 'v0');
  assert.equal(environmentProblem(env([''])).variable, 'v0');
});
