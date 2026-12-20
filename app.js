/* ════════════════════════════════════════════════════════════════
   AI Crew Hub — 4인 AI 역할 분담 작업방
   Vanilla JS · localStorage · URL-hash sharing · PWA
   ════════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  /* ───────────── small helpers ───────────── */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s = '') => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (prefix = 'id') => prefix + '_' + (crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)) + Date.now().toString(36).slice(-4);
  const debounce = (fn, ms = 220) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const clampStr = (s, n) => String(s ?? '').slice(0, n);
  const pad2 = n => String(n).padStart(2, '0');
  const formatDate = ts => { try { return new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(ts)); } catch { return ''; } };
  const formatDateTime = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

  function hexToRgb(hex) {
    let h = String(hex || '#22c55e').replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) h = '22c55e';
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }
  const aiVars = color => { const { r, g, b } = hexToRgb(color); return `--ai:${/^#[0-9a-fA-F]{3,8}$/.test(color || '') ? color : '#22c55e'};--ai-soft:rgba(${r},${g},${b},.16);--ai-line:rgba(${r},${g},${b},.45)`; };
  function safeColor(c) { return /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : '#22c55e'; }
  function safeUrl(u) {
    try { const url = new URL(String(u || '').trim()); if (url.protocol === 'http:' || url.protocol === 'https:') return url.href; } catch {}
    return '';
  }
  function normalizeUrlInput(v) {
    let s = String(v || '').trim();
    if (!s) return '';
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s)) s = 'https://' + s;
    return safeUrl(s);
  }

  /* ───────────── inline SVG icon set ───────────── */
  const ICON_PATHS = {
    clover: `<g fill="currentColor" stroke="none">
      <path d="M12 11.4C10.9 8.4 7.3 8.4 7.3 5.7 7.3 3.9 9 3 10.5 3.8 11.4 4.3 12 5.7 12 11.4Z"/>
      <path d="M12 11.4C10.9 8.4 7.3 8.4 7.3 5.7 7.3 3.9 9 3 10.5 3.8 11.4 4.3 12 5.7 12 11.4Z" transform="rotate(90 12 12)"/>
      <path d="M12 11.4C10.9 8.4 7.3 8.4 7.3 5.7 7.3 3.9 9 3 10.5 3.8 11.4 4.3 12 5.7 12 11.4Z" transform="rotate(180 12 12)"/>
      <path d="M12 11.4C10.9 8.4 7.3 8.4 7.3 5.7 7.3 3.9 9 3 10.5 3.8 11.4 4.3 12 5.7 12 11.4Z" transform="rotate(270 12 12)"/>
      </g><path d="M12 12.2c.5 3.4 1.4 6 3.3 8.3" stroke-width="2"/>`,
    chatgpt: `<path d="M4.5 6.8A2.6 2.6 0 0 1 7.1 4.2h9.8a2.6 2.6 0 0 1 2.6 2.6v5.8a2.6 2.6 0 0 1-2.6 2.6h-4.8L8 18.4v-3.2H7.1a2.6 2.6 0 0 1-2.6-2.6Z"/><path d="M8.4 8.3h7.2M8.4 11.2h4.6"/>`,
    claude: `<path d="M12 3.2v17.6M3.2 12h17.6M5.8 5.8l12.4 12.4M18.2 5.8 5.8 18.2"/><circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none"/>`,
    codex: `<path d="M8.6 7.6 4.2 12l4.4 4.4M15.4 7.6 19.8 12l-4.4 4.4M13.4 5.4l-2.8 13.2"/>`,
    gemini: `<path d="M12 3.2c.7 4.8 3.9 8 8.7 8.8-4.8.7-8 3.9-8.7 8.8-.7-4.8-3.9-8-8.7-8.8 4.8-.7 8-3.9 8.7-8.8Z"/>`,
    search: `<circle cx="10.8" cy="10.8" r="6.2"/><path d="M15.4 15.4 20 20"/>`,
    bot: `<rect x="4.5" y="8" width="15" height="11" rx="3"/><path d="M12 8V5.4"/><circle cx="12" cy="4.5" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="13" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="13" r="1.1" fill="currentColor" stroke="none"/><path d="M9.5 16.2h5"/>`,
    bolt: `<path d="M13.2 3 5 13.4h5.4L9.8 21 18 10.6h-5.4Z"/>`,
    star: `<path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8Z"/>`,
    pen: `<path d="M4.5 19.5l1-4.4L15.8 4.8a2.1 2.1 0 0 1 3 0l.4.4a2.1 2.1 0 0 1 0 3L8.9 18.5Z"/><path d="M13.8 6.8l3.4 3.4M5.5 15.1l3.4 3.4"/>`,
    rocket: `<path d="M12 3.2c3 1.7 4.8 4.8 4.8 8.6L14.4 15H9.6L7.2 11.8C7.2 8 9 4.9 12 3.2Z"/><circle cx="12" cy="9.6" r="1.6"/><path d="M9.6 15l-2.4 3.4M14.4 15l2.4 3.4M12 15v4.2"/>`,
    chip: `<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9.5 3.8V7M14.5 3.8V7M9.5 17v3.2M14.5 17v3.2M3.8 9.5H7M3.8 14.5H7M17 9.5h3.2M17 14.5h3.2"/>`,
    chat: `<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v6a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.2V15h-.5A2.5 2.5 0 0 1 4 12.5Z"/>`,
    globe: `<circle cx="12" cy="12" r="8.2"/><path d="M3.8 12h16.4M12 3.8c2.3 2.2 3.5 5 3.5 8.2s-1.2 6-3.5 8.2c-2.3-2.2-3.5-5-3.5-8.2s1.2-6 3.5-8.2Z"/>`,
    layers: `<path d="m12 3.8 8.2 4.4L12 12.6 3.8 8.2Z"/><path d="m4.4 12 7.6 4 7.6-4M4.4 15.6l7.6 4 7.6-4"/>`,
    target: `<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>`,
    /* UI icons */
    plus: `<path d="M12 5v14M5 12h14"/>`,
    copy: `<rect x="8.5" y="8.5" width="11" height="11" rx="2.4"/><path d="M15.5 8.5V6.9A2.4 2.4 0 0 0 13.1 4.5H6.9A2.4 2.4 0 0 0 4.5 6.9v6.2a2.4 2.4 0 0 0 2.4 2.4h1.6"/>`,
    external: `<path d="M14 4.5h5.5V10M19.2 4.8 11 13M10 5.5H6.8A2.3 2.3 0 0 0 4.5 7.8v9.4a2.3 2.3 0 0 0 2.3 2.3h9.4a2.3 2.3 0 0 0 2.3-2.3V14"/>`,
    play: `<path d="M7.5 5.4v13.2L18.6 12Z" fill="currentColor" stroke="none"/>`,
    check: `<path d="m5 12.6 4.4 4.4L19 6.8"/>`,
    undo: `<path d="M8.5 5.5 4.5 9.5l4 4"/><path d="M4.8 9.5h9.4a5.2 5.2 0 0 1 0 10.4H10"/>`,
    trash: `<path d="M4.8 7.2h14.4M9.5 7.2V5.4A1.4 1.4 0 0 1 10.9 4h2.2a1.4 1.4 0 0 1 1.4 1.4v1.8M6.8 7.2l.8 11.2a2 2 0 0 0 2 1.8h4.8a2 2 0 0 0 2-1.8l.8-11.2M10.2 11v5.2M13.8 11v5.2"/>`,
    edit: `<path d="M4.5 19.5l1-4.4L15.8 4.8a2.1 2.1 0 0 1 3 0l.4.4a2.1 2.1 0 0 1 0 3L8.9 18.5Z"/><path d="M13.8 6.8l3.4 3.4"/>`,
    link: `<path d="M10.2 13.8a4.2 4.2 0 0 0 6 0l2.6-2.6a4.2 4.2 0 0 0-6-6l-1.5 1.5"/><path d="M13.8 10.2a4.2 4.2 0 0 0-6 0l-2.6 2.6a4.2 4.2 0 0 0 6 6l1.5-1.5"/>`,
    download: `<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14"/>`,
    upload: `<path d="M12 15.5v-11M7.5 9 12 4.5 16.5 9M5 19.5h14"/>`,
    sun: `<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6"/>`,
    moon: `<path d="M20.2 13.4A8.2 8.2 0 0 1 10.6 3.8a8.2 8.2 0 1 0 9.6 9.6Z"/>`,
    menu: `<path d="M4 7h16M4 12h16M4 17h16"/>`,
    close: `<path d="M6 6l12 12M18 6 6 18"/>`,
    install: `<rect x="6.5" y="3.5" width="11" height="17" rx="3"/><path d="M12 8v6M9.5 11.5 12 14l2.5-2.5"/>`,
    share: `<circle cx="17.5" cy="5.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="m8.8 10.8 6.4-4M8.8 13.2l6.4 4"/>`,
    clipboard: `<rect x="5.5" y="4.5" width="13" height="16" rx="2.4"/><path d="M9 4.5h6v2.6H9zM8.5 11h7M8.5 14.5h7"/>`,
    refresh: `<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5V9H15"/>`,
    users: `<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.2c.6-3.1 2.8-4.7 5.5-4.7s4.9 1.6 5.5 4.7"/><path d="M15.5 5.8a3.1 3.1 0 0 1 0 5.6M17.4 14.8c1.7.5 2.9 1.9 3.3 4.2"/>`,
    board: `<rect x="4" y="4.5" width="4.8" height="15" rx="1.4"/><rect x="9.6" y="4.5" width="4.8" height="10" rx="1.4"/><rect x="15.2" y="4.5" width="4.8" height="12.5" rx="1.4"/>`,
    report: `<path d="M6.5 4.5h7.2l4.3 4.3v10.7H6.5Z"/><path d="M13.7 4.5V8.8H18M9.5 12.5h5.5M9.5 15.8h5.5"/>`,
    spark: `<path d="M12 3.5c.6 4.4 3.6 7.4 8 8-4.4.6-7.4 3.6-8 8-.6-4.4-3.6-7.4-8-8 4.4-.6 7.4-3.6 8-8Z"/>`,
    info: `<circle cx="12" cy="12" r="8.4"/><path d="M12 11v5.2"/><circle cx="12" cy="8" r="1" fill="currentColor" stroke="none"/>`,
    warning: `<path d="M12 4.2 20.4 19H3.6Z"/><path d="M12 10v4.2"/><circle cx="12" cy="16.6" r="1" fill="currentColor" stroke="none"/>`,
  };
  const svgIcon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ICON_PATHS.spark}</svg>`;

  /* ───────────── constants ───────────── */
  const STORAGE_KEY = 'ai-crew-hub:v1';
  const APP_VERSION = 1;

  const DEFAULT_AIS = [
    { key: 'clover', name: '클로버', role: '총괄 · 조사 · 결과 취합 · 배포 검증', color: '#22c55e', icon: 'clover', url: '' },
    { key: 'chatgpt', name: 'ChatGPT', role: '아이디어 · 기획 · 스토리 · 브레인스토밍', color: '#10a37f', icon: 'chatgpt', url: 'https://chatgpt.com' },
    { key: 'claude', name: 'Claude', role: '구조 설계 · 문서 다듬기 · 코드 리뷰', color: '#d97757', icon: 'claude', url: 'https://claude.ai' },
    { key: 'codex', name: 'Codex', role: '코드 구현 · 기능 추가 · 버그 수정', color: '#3b82f6', icon: 'codex', url: 'https://chatgpt.com/codex' },
  ];

  const QUICK_AIS = [
    { key: 'gemini', name: 'Gemini', role: '리서치 · 이미지 · 문서 요약', color: '#4285f4', icon: 'gemini', url: 'https://gemini.google.com' },
    { key: 'perplexity', name: 'Perplexity', role: '실시간 검색 · 출처 조사', color: '#20b8cd', icon: 'search', url: 'https://www.perplexity.ai' },
    { key: 'grok', name: 'Grok', role: '실시간 반응 · 요약 · 유머', color: '#94a3b8', icon: 'bolt', url: 'https://grok.com' },
    { key: 'copilot', name: 'Copilot', role: '마이크로소프트 AI 비서', color: '#0ea5e9', icon: 'bot', url: 'https://copilot.microsoft.com' },
    { key: 'pickle', name: '친구 피클', role: '친구에게 전달 · 함께 작업', color: '#f59e0b', icon: 'chat', url: '' },
  ];

  const COLOR_PALETTE = ['#22c55e', '#10a37f', '#d97757', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#ef4444', '#06b6d4', '#84cc16', '#a855f7', '#64748b'];
  const ICON_CHOICES = ['clover', 'chatgpt', 'claude', 'codex', 'gemini', 'search', 'bot', 'bolt', 'star', 'pen', 'rocket', 'chip', 'chat', 'globe', 'layers', 'target'];

  const STATUS_LABEL = { todo: '대기', doing: '진행중', done: '완료' };
  const PRIORITY_LABEL = { high: '높음', normal: '보통', low: '낮음' };

  const PRESETS = {
    feature: { example: 'Card_RPG에 새 보스와 스테이지를 추가하고 밸런스를 맞춰 배포하기' },
    redesign: { example: '게임 허브 첫 화면을 플래그십 SaaS 느낌으로 리디자인하기' },
    docs: { example: '피쉬 신규 이벤트 공략을 초보자도 읽기 쉽게 정리하기' },
    bug: { example: '모바일에서 전투 화면이 넘치고 버튼이 안 눌리는 버그를 고치기' },
  };

  /* ───────────── task templates ───────────── */
  const firstRole = ai => ((ai.role || '').split('·')[0] || '').trim() || '전문';

  const TASK_TEMPLATES = {
    feature: {
      clover: {
        title: '요구사항 정리 · 범위 확정 · 검증 계획',
        desc: '목표를 구현 가능한 작업 단위로 쪼개고, 기존 구조에서 건드릴 부분과 완료 기준(테스트 체크리스트)을 먼저 정리합니다.',
        bullets: [
          '목표를 "필수 / 있으면 좋음 / 이번엔 제외" 3단계로 나눠 범위 확정',
          '기존 게임·앱 구조에서 영향을 받는 화면 · 데이터 · 저장 키 조사',
          '완료 판정 기준과 회귀 테스트 체크리스트 작성',
          '팀원에게 일을 넘기는 순서와 결과 취합 방법 제안',
        ],
      },
      chatgpt: {
        title: '기능 아이디어 · 게임성 · 네이밍',
        desc: '새 기능으로 얻을 수 있는 재미와 몰입 포인트를 브레인스토밍하고, 이름 · 연출 · 첫 경험을 제안합니다.',
        bullets: [
          '기능 아이디어 5가지와 각각의 차별점·재미 요소',
          '기능 이름 · 등장 연출 · 사운드/이펙트 방향 3안',
          '유저가 처음 만났을 때의 감정 흐름(발견 → 보상) 설계',
          '빠지기 쉬운 함정과 재미없어질 수 있는 지점 지적',
        ],
      },
      claude: {
        title: '구조 설계 · 엣지 케이스 · 리스크',
        desc: '기능이 오래 버티도록 데이터 구조와 상태 흐름을 설계하고, 경계 조건과 부작용을 미리 점검합니다.',
        bullets: [
          '필요한 데이터 구조 · 상태 · 저장 방식 설계 (기존 키와 호환 고려)',
          'UI 배치와 화면 흐름 초안',
          '엣지 케이스(중복 실행 · 새로고침 · 모바일 화면 · 구버전 세이브) 점검',
          '구현 담당이 헷갈리지 않게 함수 단위 인터페이스 정리',
        ],
      },
      codex: {
        title: '핵심 구현 · 코드 · 테스트',
        desc: '설계를 실제 코드로 옮기고, 붙여넣으면 바로 돌아가는 형태로 구현 방법과 테스트 절차를 제시합니다.',
        bullets: [
          '변경 · 추가할 코드를 파일/함수 단위로 나눠 작성',
          '기존 코드와 충돌하지 않게 통합 지점(호출 위치) 명시',
          '콘솔 에러 0건을 확인할 수 있는 테스트 시나리오',
          '배포 · 캐시 갱신 시 주의할 점과 롤백 방법',
        ],
      },
      custom: ai => ({
        title: `${firstRole(ai)} 관점 보강`,
        desc: `${ai.name}의 강점(${ai.role || '전문 영역'})으로 이번 기능에서 놓치기 쉬운 부분을 점검하고 아이디어를 보탭니다.`,
        bullets: [
          `이번 기능에서 ${ai.name}이(가) 가장 잘 살릴 수 있는 부분 정의`,
          '기능에 보탤 아이디어 · 자료 · 검토 포인트 3~5가지',
          '기획 · 설계 · 구현 담당에게 넘겨줄 연결 포인트',
          '놓치기 쉬운 위험과 "확인 필요" 사항',
        ],
      }),
    },
    redesign: {
      clover: {
        title: '현재 화면 진단 · 벤치마킹 · 우선순위',
        desc: '지금 화면의 문제를 사용자 눈높이에서 찾아내고, 참고할 레퍼런스와 개선 우선순위를 정리합니다.',
        bullets: [
          '현재 화면의 문제점 5가지를 심각도 순으로 정리',
          '닮고 싶은 플래그십 서비스 3곳의 공통점 분석',
          '"첫인상 → 핵심 행동 → 마무리" 흐름에서 효과가 가장 큰 개선 3가지',
          '리디자인 후 확인할 검증 체크리스트',
        ],
      },
      chatgpt: {
        title: '컨셉 · 카피 · 분위기 아이디어',
        desc: '리디자인의 방향성과 첫 화면의 인상을 결정할 컨셉 · 색감 · 문구를 제안합니다.',
        bullets: [
          '디자인 컨셉 3가지와 각각의 무드 설명',
          '첫 화면 헤드라인 · 버튼 카피 5안',
          '색 · 타이포 · 라운드 · 그림자 등 디자인 토큰 방향',
          '사용자가 느꼈으면 하는 감정 키워드 3개',
        ],
      },
      claude: {
        title: '레이아웃 · 컴포넌트 · 접근성 설계',
        desc: '컨셉을 구현 가능한 레이아웃과 컴포넌트 구조로 바꾸고, 모바일과 접근성까지 설계합니다.',
        bullets: [
          '페이지 와이어프레임 (데스크톱 + 모바일 390px)',
          '컴포넌트 계층과 CSS 변수 토큰 구조',
          '반응형 브레이크포인트와 겹침 방지 규칙',
          '접근성(대비 · 포커스 · aria)과 마이크로 인터랙션 목록',
        ],
      },
      codex: {
        title: '리디자인 구현 · CSS · 마이크로 인터랙션',
        desc: '리디자인을 실제 HTML · CSS · JS 코드로 구현하고, 에러 없이 바로 적용되도록 정리합니다.',
        bullets: [
          '완성된 CSS (변수 · 레이아웃 · 컴포넌트 · 미디어쿼리)',
          'HTML 구조 변경점과 최소한의 JS 인터랙션',
          '다크 · 라이트 테마 토큰 값',
          '적용 후 확인할 화면 목록 (1920 / 1180 / 390px)',
        ],
      },
      custom: ai => ({
        title: `${firstRole(ai)} 리디자인 보강`,
        desc: `${ai.name}의 강점(${ai.role || '전문 영역'})으로 리디자인 방향과 디테일을 보강합니다.`,
        bullets: [
          `이 리디자인에서 ${ai.name}이(가) 가장 잘할 수 있는 부분 정의`,
          '컨셉 · 카피 · 시각 요소에 보탤 아이디어 3~5가지',
          '디자인 · 구현 담당에게 넘겨줄 연결 포인트',
          '"확인 필요" 사항과 놓치기 쉬운 위험',
        ],
      }),
    },
    docs: {
      clover: {
        title: '자료 수집 · 교차 검증 · 핵심 요약',
        desc: '흩어진 자료를 모아 출처를 대조하고, 가장 중요한 핵심부터 읽히도록 정리합니다.',
        bullets: [
          '자료를 출처별로 모으고 서로 다른 정보는 "확인 필요"로 표시',
          '목표 독자에게 꼭 필요한 핵심 7가지 추출',
          '초보자 → 심화 순서의 목차 구성',
          '최종 문서의 정확성 · 누락 체크리스트',
        ],
      },
      chatgpt: {
        title: '쉬운 설명 · 비유 · Q&A',
        desc: '어려운 내용을 처음 보는 사람도 바로 이해하도록 비유와 예시, 자주 묻는 질문으로 풀어냅니다.',
        bullets: [
          '핵심 개념을 일상 비유로 설명',
          '초보자가 자주 헷갈리는 Q&A 5개',
          '단계별 추천 루트 (소요 시간 · 난이도 표시)',
          '읽고 나서 바로 해볼 수 있는 요약 카드',
        ],
      },
      claude: {
        title: '문서 구조 · 표 · 문장 다듬기',
        desc: '정리된 내용이 한눈에 들어오도록 항목 · 표 · 우선순위를 다듬고 모순과 빠진 부분을 점검합니다.',
        bullets: [
          '문서 전체 목차와 각 절의 역할 정리',
          '비교 · 수치 정보를 표로 재구성',
          '중복 · 모순 · 애매한 표현 수정',
          '마지막에 한 장 치트시트(핵심 요약) 만들기',
        ],
      },
      codex: {
        title: '체크리스트 · 표 · 배포용 변환',
        desc: '정리한 자료를 바로 쓰고 공유할 수 있도록 체크리스트 · 표 · JSON/HTML 같은 실행 가능한 결과물로 바꿉니다.',
        bullets: [
          '전체 내용을 JSON 또는 마크다운 표 데이터로 구조화',
          '진행 체크리스트 HTML/CSS 코드',
          '검색 · 복사가 편한 웹 문서 형태 제안',
          '오타 · 링크를 검증하는 스크립트',
        ],
      },
      custom: ai => ({
        title: `${firstRole(ai)} 자료 보강`,
        desc: `${ai.name}의 강점(${ai.role || '전문 영역'})으로 자료의 빈 부분과 검증 포인트를 채웁니다.`,
        bullets: [
          `이 자료에서 ${ai.name}이(가) 가장 잘할 수 있는 부분 정의`,
          '자료에 보탤 사실 · 예시 · 출처 3~5가지',
          '정리 담당에게 넘겨줄 연결 포인트',
          '서로 다른 정보와 "확인 필요" 사항',
        ],
      }),
    },
    bug: {
      clover: {
        title: '증상 정리 · 재현 조건 · 회귀 테스트',
        desc: '버그를 다시 현상부터 정리하고, 같은 문제가 재발하지 않을 테스트 체크리스트를 만듭니다.',
        bullets: [
          '증상 · 재현 조건 · 기대 동작을 각각 한 문단씩 정리',
          '발생 환경(기기 · 브라우저 · 데이터 상태) 정리',
          '다른 기능까지 침범하는지 영향 범위 조사',
          '수정 후 확인할 회귀 테스트 체크리스트',
        ],
      },
      chatgpt: {
        title: '원인 가설 · 사용자 시나리오',
        desc: '다양한 원인 가설을 빠짐없이 나열하고, 사용자가 실제로 겪는 불편을 기준으로 우선순위를 매깁니다.',
        bullets: [
          '가능한 원인 가설 5가지 (각각 확인 방법 포함)',
          '사용자 입장에서 가장 불편한 지점과 발생 빈도 추정',
          '임시 응급 조치와 정식 수정 방향 구분',
          '비슷한 버그가 숨어 있을 만한 곳 지적',
        ],
      },
      claude: {
        title: '원인 분석 · 수정 설계 · 부작용 검토',
        desc: '코드 흐름을 따라가 근본 원인을 찾고, 가장 안전한 수정 방법과 부작용을 검토합니다.',
        bullets: [
          '문제가 생기는 코드 흐름을 단계별로 추적',
          '근본 원인과 곁가지 원인 구분',
          '최소 변경으로 고치는 설계 2안 비교',
          '수정이 다른 기능에 미칠 영향 검토',
        ],
      },
      codex: {
        title: '패치 코드 · 재현 테스트',
        desc: '원인 분석을 바탕으로 실제 패치 코드와, 고쳐졌는지 확인할 테스트를 작성합니다.',
        bullets: [
          '수정할 코드를 전후 비교 형태로 작성',
          '빠진 예외 처리 (빈 값 · 중복 클릭 · 모바일) 보완',
          '재현 테스트 절차와 예상 결과',
          '배포 후 캐시 · 세이브 데이터 확인 방법',
        ],
      },
      custom: ai => ({
        title: `${firstRole(ai)} 관점 버그 점검`,
        desc: `${ai.name}의 강점(${ai.role || '전문 영역'})으로 버그의 원인 후보와 확인 방법을 보강합니다.`,
        bullets: [
          `이 버그에서 ${ai.name}이(가) 가장 잘 찾을 수 있는 단서 정의`,
          '원인 후보 또는 확인 방법 3~5가지',
          '분석 · 구현 담당에게 넘겨줄 연결 포인트',
          '"확인 필요" 사항과 놓치기 쉬운 위험',
        ],
      }),
    },
    general: {
      clover: {
        title: '목표 분석 · 작업 분해 · 최종 취합',
        desc: '목표를 한눈에 이해되게 정리하고, 해야 할 일을 순서대로 쪼갠 뒤 최종 결과를 취합하는 기준을 세웁니다.',
        bullets: [
          '목표를 "필수 / 있으면 좋음 / 이번엔 제외"로 나눠 정리',
          '완료 판정 기준과 검증 체크리스트 작성',
          '팀원에게 일을 넘기는 순서와 결과 취합 방법 제안',
        ],
      },
      chatgpt: {
        title: '아이디어 발산 · 차별화 포인트',
        desc: '목표를 이루는 다양한 접근법을 브레인스토밍하고, 가장 매력적인 방향과 차별화 포인트를 제안합니다.',
        bullets: [
          '접근법 아이디어 5가지와 각각의 장단점',
          '이 목표에서 가장 반짝이는 차별화 포인트 3가지',
          '빠지기 쉬운 함정과 재미없어질 수 있는 지점',
        ],
      },
      claude: {
        title: '구조화 · 단계 설계 · 리스크 점검',
        desc: '목표를 실행 가능한 단계와 구조로 정리하고, 빈틈과 리스크를 미리 점검합니다.',
        bullets: [
          '전체 구조와 단계별 실행 순서 설계',
          '엣지 케이스 · 리스크 · 부작용 점검',
          '구현 담당이 헷갈리지 않게 인터페이스와 기준 정리',
        ],
      },
      codex: {
        title: '실행 산출물 · 자동화 · 검증',
        desc: '목표를 실제로 굴러가게 만드는 코드 · 명령 · 템플릿 같은 실행 산출물을 만들고 검증 방법을 제시합니다.',
        bullets: [
          '바로 실행할 수 있는 코드 · 명령 · 템플릿 작성',
          '기존 환경과 충돌하지 않게 통합 지점 명시',
          '테스트 시나리오와 롤백 방법',
        ],
      },
      custom: ai => ({
        title: `${firstRole(ai)} 관점 작업`,
        desc: `${ai.name}의 강점(${ai.role || '전문 영역'})으로 이 목표에 필요한 조사 · 아이디어 · 실행안을 담당합니다.`,
        bullets: [
          `이 목표에서 ${ai.name}이(가) 가장 잘할 수 있는 부분 정의`,
          '그 영역의 핵심 조사 · 제안 3~5가지',
          '다른 팀원에게 넘겨줄 연결 포인트와 "확인 필요" 사항',
        ],
      }),
    },
  };

  function detectPresetType(goal) {
    const g = String(goal || '').toLowerCase();
    if (/리디자인|디자인|ui|ux|레이아웃|개편|꾸미|스타일|화면/.test(g)) return 'redesign';
    if (/버그|오류|에러|안 됨|안됨|고치|고쳐|fix|해결|터짐|튕|먹통/.test(g)) return 'bug';
    if (/공략|자료|정리|문서|가이드|요약|조사|노트|위키|번역/.test(g)) return 'docs';
    if (/기능|추가|업데이트|보스|스테이지|구현|만들|밸런스|패치|배포/.test(g)) return 'feature';
    return 'general';
  }

  function roleKeyOf(ai) {
    return ['clover', 'chatgpt', 'claude', 'codex'].includes(ai.key) ? ai.key : 'custom';
  }

  function resolveTemplate(presetType, ai) {
    const tpls = TASK_TEMPLATES[presetType] || TASK_TEMPLATES.general;
    const rk = roleKeyOf(ai);
    const raw = tpls[rk] || tpls.custom;
    const t = typeof raw === 'function' ? raw(ai) : raw;
    return { key: rk, title: t.title, desc: t.desc, bullets: t.bullets || [] };
  }

  function buildPrompt(room, ai, tpl) {
    const goal = (room.goal || '').trim() || '(목표가 아직 적히지 않았어요 — 작업 내용을 보고 의도를 추론해 주세요)';
    const ctx = (room.context || '').trim();
    const fmt = (room.outputFormat || '').trim();
    const teamLine = room.ais.map(a => `${a.name}(${firstRole(a)})`).join(' · ');
    const lines = [];
    lines.push(`당신은 AI 협업 팀 "AI Crew Hub"의 ${ai.name} (${ai.role || '전문 파트너'}) 역할입니다.`);
    lines.push('');
    lines.push('## 🎯 프로젝트 목표');
    lines.push(goal);
    lines.push('');
    if (ctx) { lines.push('## 🧭 맥락'); lines.push(ctx); lines.push(''); }
    lines.push('## 📌 이번에 맡은 작업');
    lines.push(`**${tpl.title}**`);
    if (tpl.desc) lines.push(tpl.desc);
    if (tpl.bullets && tpl.bullets.length) { lines.push(''); lines.push(...tpl.bullets.map(b => `- ${b}`)); }
    lines.push('');
    lines.push('## 📤 출력 형식');
    lines.push(fmt || '핵심부터 먼저, 불릿과 표로 간결하게 정리한 마크다운');
    lines.push('');
    lines.push('## 🤝 협업 규칙');
    lines.push(`- 팀 구성: ${teamLine}`);
    lines.push('- 내 담당 범위에 집중하되, 다른 팀원의 결과와 바로 이어 붙일 수 있게 작성해 주세요.');
    lines.push('- 추측과 사실을 구분하고, 확인이 필요한 부분은 "확인 필요"로 표시해 주세요.');
    lines.push('- 마지막에 "핵심 요약 3줄"과 "다음 단계 제안"을 붙여 주세요.');
    return lines.join('\n');
  }

  function buildCardsForRoom(room, presetType) {
    const now = Date.now();
    return room.ais.map((ai, i) => {
      const tpl = resolveTemplate(presetType, ai);
      return {
        id: uid('card'),
        aiId: ai.id,
        title: tpl.title,
        description: tpl.desc,
        prompt: buildPrompt(room, ai, tpl),
        priority: 'normal',
        status: 'todo',
        result: '',
        tplKey: `${presetType}:${tpl.key}`,
        createdAt: now + i,
        updatedAt: now + i,
      };
    });
  }

  /* ───────────── state & seed ───────────── */
  let state = null;
  let editingCardId = null;
  let editingAiId = null;
  let aiFormColor = '#8b5cf6';
  let aiFormIcon = 'gemini';
  let lastRenderedRoomId = null;
  let inputModalResolve = null;
  let pendingShare = null;
  let deferredInstallPrompt = null;
  let dragCardId = null;

  function seedDefaultAis() {
    return DEFAULT_AIS.map(a => ({ id: uid('ai'), key: a.key, name: a.name, role: a.role, color: a.color, icon: a.icon, url: a.url }));
  }

  function createRoom({ title = '새 프로젝트', goal = '', context = '', outputFormat = '', isExample = false } = {}) {
    const ts = Date.now();
    return { id: uid('room'), title, goal, context, outputFormat, isExample: !!isExample, ais: seedDefaultAis(), cards: [], celebrated: false, createdAt: ts, updatedAt: ts };
  }

  function createExampleRoom() {
    const room = createRoom({
      title: 'Card_RPG 새 보스 & 밸런스 업데이트',
      goal: "Card_RPG에 새 보스 '심연의 군주'와 5층 보상 개편, 밸런스 조정을 넣고 배포까지 마치기",
      context: '무한의 군주 카드 RPG · 정적 HTML/JS 웹 게임(GitHub Pages) · v5 세이브(infiniteLordSave_v1) 호환 유지 · 전술 연계 · COUNTER 패링 · 유물 12종 · 무한의 탑 5층 보스가 이미 있음',
      outputFormat: '마크다운 정리 + 바로 붙여넣을 수 있는 코드 블록',
      isExample: true,
    });
    room.cards = buildCardsForRoom(room, 'feature');
    const byKey = Object.fromEntries(room.ais.map(a => [a.key, a]));
    const clover = room.ais.find(a => a.key === 'clover');
    const gpt = room.ais.find(a => a.key === 'chatgpt');
    const claude = room.ais.find(a => a.key === 'claude');
    const codex = room.ais.find(a => a.key === 'codex');
    const now = Date.now();
    room.cards.forEach((c, i) => {
      if (c.aiId === clover.id) {
        c.priority = 'high'; c.status = 'done'; c.updatedAt = now + 30;
        c.result = [
          '## 조사 · 범위 확정 결과',
          '',
          '**이번 업데이트 범위**',
          '1. **필수** — 새 보스 \'심연의 군주\' (무한의 탑 5층 최종 보스, 3페이즈) 추가',
          '2. **필수** — 5층 클리어 보상에 \'심연 파편\' 3종 추가, 기존 유물 3종 하향 조정',
          '3. **있으면 좋음** — 보스 전용 BGM · 등장 연출',
          '4. **이번엔 제외** — 신규 카드 각성 단계 확장',
          '',
          '**완료 판정 체크리스트**',
          '- [ ] 기존 v5 세이브 로드 시 카드 · 유물 · 덱 데이터 그대로 유지',
          '- [ ] 보스 3페이즈 전환 때 콘솔 에러 0건',
          '- [ ] 모바일 390px 전투 화면 가로 넘침 없음',
          '- [ ] 5층 보상 지급 후 새로고침해도 중복 지급 없음',
          '',
          '**진행 순서**: ChatGPT(컨셉) → Claude(패턴 설계) → Codex(구현) → 클로버(배포 검증)',
        ].join('\n');
      } else if (c.aiId === gpt.id) {
        c.status = 'done'; c.updatedAt = now + 40;
        c.result = [
          "## '심연의 군주' 보스 컨셉 3안",
          '',
          '| 안 | 한 줄 컨셉 | 핵심 재미 |',
          '|---|---|---|',
          '| **A. 심연의 군주 (추천)** | 무너진 왕좌에서 깨어난 그림자 군주 | 페이즈마다 무대가 어두워지고 카드가 봉인됨 |',
          '| B. 파도 왕 | 격류를 부르는 바다의 지배자 | 매 턴 보드가 밀려나 위치를 다시 잡아야 함 |',
          '| C. 시계탑의 파수꾼 | 시간을 되감는 기계 보스 | 내가 낸 카드 순서를 되돌려 버림 |',
          '',
          "**추천 네이밍**: '심연의 군주 · 아비소스' — 1페이즈 '왕좌의 그림자', 2페이즈 '봉인의 균열', 3페이즈 '심연 개방'",
          '',
          '**첫 등장 연출**: 화면이 검게 가라앉고 왕좌의 촛불이 하나씩 꺼진 뒤, 붉은 눈이 떠오르며 이름이 타이핑되듯 나타나요.',
          '',
          '> 컨셉 A 기준으로 진행하는 걸 추천해요!',
        ].join('\n');
      } else if (c.aiId === claude.id) {
        c.status = 'doing'; c.priority = 'high'; c.updatedAt = now + 20;
      } else if (c.aiId === codex.id) {
        c.status = 'todo';
      }
    });
    room.updatedAt = now + 50;
    return room;
  }

  function normalizeRoom(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const ts = Date.now();
    const r = {
      id: typeof raw.id === 'string' && raw.id ? raw.id : uid('room'),
      title: clampStr(raw.title || '이름 없는 작업방', 120) || '이름 없는 작업방',
      goal: clampStr(raw.goal || '', 400),
      context: clampStr(raw.context || '', 800),
      outputFormat: clampStr(raw.outputFormat || '', 600),
      isExample: !!raw.isExample,
      celebrated: !!raw.celebrated,
      createdAt: Number(raw.createdAt) || ts,
      updatedAt: Number(raw.updatedAt) || ts,
      ais: [],
      cards: [],
    };
    const ais = Array.isArray(raw.ais) ? raw.ais : [];
    ais.forEach(a => {
      if (!a || typeof a !== 'object' || !a.id || !a.name) return;
      r.ais.push({
        id: String(a.id),
        key: typeof a.key === 'string' ? a.key : 'custom',
        name: clampStr(a.name, 40) || 'AI',
        role: clampStr(a.role || '', 120),
        color: safeColor(a.color),
        icon: ICON_PATHS[a.icon] && ICON_CHOICES.includes(a.icon) ? a.icon : 'spark',
        url: safeUrl(a.url),
      });
    });
    if (!r.ais.length) r.ais = seedDefaultAis();
    const aiIds = new Set(r.ais.map(a => a.id));
    const cards = Array.isArray(raw.cards) ? raw.cards : [];
    cards.forEach(c => {
      if (!c || typeof c !== 'object') return;
      r.cards.push({
        id: typeof c.id === 'string' && c.id ? c.id : uid('card'),
        aiId: aiIds.has(c.aiId) ? c.aiId : r.ais[0].id,
        title: clampStr(c.title ?? '', 160),
        description: clampStr(c.description ?? '', 900),
        prompt: clampStr(c.prompt ?? '', 12000),
        priority: ['high', 'normal', 'low'].includes(c.priority) ? c.priority : 'normal',
        status: ['todo', 'doing', 'done'].includes(c.status) ? c.status : 'todo',
        result: clampStr(c.result ?? '', 60000),
        tplKey: typeof c.tplKey === 'string' ? c.tplKey : '',
        createdAt: Number(c.createdAt) || ts,
        updatedAt: Number(c.updatedAt) || ts,
      });
    });
    return r;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.rooms) && parsed.rooms.length) {
          const rooms = parsed.rooms.map(normalizeRoom).filter(Boolean);
          if (rooms.length) {
            return {
              version: APP_VERSION,
              activeRoomId: rooms.some(r => r.id === parsed.activeRoomId) ? parsed.activeRoomId : rooms[0].id,
              theme: parsed.theme === 'light' ? 'light' : 'dark',
              view: ['kanban', 'byai', 'report'].includes(parsed.view) ? parsed.view : 'kanban',
              rooms,
            };
          }
        }
      }
    } catch (e) { console.warn('[AI Crew Hub] load failed', e); }
    const example = createExampleRoom();
    return { version: APP_VERSION, activeRoomId: example.id, theme: 'dark', view: 'kanban', rooms: [example] };
  }

  function saveNow() {
    clearTimeout(saveNow._t);
    return saveNow._flush();
  }
  saveNow._flush = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; }
    catch (e) { console.warn('save failed', e); toast('브라우저 저장 공간이 부족해 저장하지 못했어요', 'error'); return false; }
  };
  function saveSoon() {
    clearTimeout(saveNow._t);
    saveNow._t = setTimeout(() => saveNow._flush(), 240);
  }

  const activeRoom = () => state.rooms.find(r => r.id === state.activeRoomId) || state.rooms[0];
  const getAi = (room, id) => room.ais.find(a => a.id === id) || null;
  const aiOfCard = (room, card) => getAi(room, card.aiId) || room.ais[0];
  function bumpRoom(room) { room.updatedAt = Date.now(); }

  /* ───────────── toast / clipboard / confetti ───────────── */
  function toast(msg, type = 'info') {
    const stack = $('#toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `${svgIcon(type === 'success' ? 'check' : type === 'error' ? 'warning' : 'info')}<span>${esc(msg)}</span>`;
    stack.appendChild(el);
    while (stack.children.length > 3) stack.firstElementChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 280); }, 2600);
  }

  async function copyText(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* fall back */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function fireConfetti() {
    const layer = $('#confettiLayer');
    if (!layer) return;
    const colors = ['#22c55e', '#10a37f', '#3b82f6', '#d97757', '#fbbf24', '#f472b6', '#60a5fa', '#a78bfa'];
    for (let i = 0; i < 90; i++) {
      const p = document.createElement('i');
      p.className = 'confetti-piece';
      const size = 6 + Math.random() * 7;
      const round = Math.random() < 0.3;
      p.style.left = (Math.random() * 100) + 'vw';
      p.style.width = size + 'px';
      p.style.height = (round ? size : size * 1.5) + 'px';
      p.style.background = colors[(Math.random() * colors.length) | 0];
      p.style.borderRadius = round ? '50%' : '2px';
      p.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      p.style.setProperty('--rot', (Math.random() * 900 - 450) + 'deg');
      const dur = 2.2 + Math.random() * 1.6;
      p.style.animationDuration = dur + 's';
      p.style.animationDelay = (Math.random() * 0.3) + 's';
      p.style.opacity = String(0.75 + Math.random() * 0.25);
      layer.appendChild(p);
      setTimeout(() => p.remove(), (dur + 0.7) * 1000);
    }
  }

  /* ───────────── markdown-lite renderer (safe) ───────────── */
  function renderMarkdownLite(src) {
    let work = String(src || '').replace(/\r\n?/g, '\n');
    const codeBlocks = [];
    work = work.replace(/```([\w+-]*)\n?([\s\S]*?)```/g, (m, lang, code) => {
      codeBlocks.push(`<pre><code>${esc(code.replace(/\n$/, ''))}</code></pre>`);
      return `\n%%CODEBLOCK_${codeBlocks.length - 1}%%\n`;
    });
    work = esc(work);
    const lines = work.split('\n');
    const out = [];
    let list = null; // 'ul' | 'ol'
    const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
    const inline = s => s
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      const line = raw.trim();
      if (!line) { closeList(); continue; }

      const cb = line.match(/^%%CODEBLOCK_(\d+)%%$/);
      if (cb) { closeList(); out.push(codeBlocks[Number(cb[1])] || ''); continue; }

      // table
      if (line.includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i + 1])) {
        closeList();
        const splitRow = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
        const head = splitRow(line);
        i++; // skip separator
        const rows = [];
        while (i + 1 < lines.length && lines[i + 1].trim() && lines[i + 1].includes('|')) {
          i++;
          rows.push(splitRow(lines[i]));
        }
        out.push(`<div class="md-table-wrap"><table class="md-table"><thead><tr>${head.map(h => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${head.map((_, idx) => `<td>${inline(r[idx] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
        continue;
      }

      const h = line.match(/^(#{1,4})\s+(.*)$/);
      if (h) { closeList(); const lv = h[1].length; out.push(`<h${lv}>${inline(h[2])}</h${lv}>`); continue; }

      if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) { closeList(); out.push('<hr>'); continue; }

      const bq = line.match(/^&gt;\s?(.*)$/);
      if (bq) { closeList(); out.push(`<blockquote>${inline(bq[1])}</blockquote>`); continue; }

      const task = line.match(/^[-*+]\s+\[( |x|X)\]\s+(.*)$/);
      if (task) {
        if (list !== 'ul') { closeList(); out.push('<ul>'); list = 'ul'; }
        const checked = task[1].toLowerCase() === 'x';
        out.push(`<li class="task"><span class="box">${checked ? '✓' : ''}</span>${inline(task[2])}</li>`);
        continue;
      }

      const ul = line.match(/^[-*+]\s+(.*)$/);
      if (ul) {
        if (list !== 'ul') { closeList(); out.push('<ul>'); list = 'ul'; }
        out.push(`<li>${inline(ul[1])}</li>`);
        continue;
      }

      const ol = line.match(/^\d+[.)]\s+(.*)$/);
      if (ol) {
        if (list !== 'ol') { closeList(); out.push('<ol>'); list = 'ol'; }
        out.push(`<li>${inline(ol[1])}</li>`);
        continue;
      }

      closeList();
      out.push(`<p>${inline(line)}</p>`);
    }
    closeList();
    return out.join('');
  }

  /* ───────────── markdown export ───────────── */
  function buildRoomMarkdown(room) {
    const lines = [];
    lines.push(`# ${room.title}`);
    if (room.goal) lines.push(`\n> 🎯 목표: ${room.goal}`);
    const total = room.cards.length;
    const done = room.cards.filter(c => c.status === 'done').length;
    lines.push('');
    lines.push(`- 진행률: ${total ? Math.round(done / total * 100) : 0}% (완료 ${done} / 전체 ${total})`);
    if (room.context) lines.push(`- 맥락: ${room.context}`);
    if (room.outputFormat) lines.push(`- 출력 형식: ${room.outputFormat}`);
    lines.push(`- 정리 시각: ${formatDateTime(new Date())}`);
    room.ais.forEach((ai, idx) => {
      const cards = room.cards.filter(c => aiOfCard(room, c).id === ai.id);
      if (!cards.length) return;
      lines.push('', '---', '', `## ${idx + 1}. ${ai.name}${ai.role ? ` — ${ai.role}` : ''}`);
      cards.forEach(c => {
        const icon = c.status === 'done' ? '✅' : c.status === 'doing' ? '🔵' : '⬜';
        lines.push('', `### ${icon} ${c.title || '제목 없는 작업'}`);
        lines.push(`**상태:** ${STATUS_LABEL[c.status]} · **우선순위:** ${PRIORITY_LABEL[c.priority]}`);
        if (c.description) lines.push('', `_작업 설명:_ ${c.description}`);
        lines.push('');
        lines.push(c.result && c.result.trim() ? c.result.trim() : '_아직 결과가 없어요._');
      });
    });
    return lines.join('\n');
  }

  /* ───────────── share encode/decode ───────────── */
  const b64urlEncode = bytes => {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const b64urlDecode = str => {
    const pad = str.length % 4 ? '='.repeat(4 - (str.length % 4)) : '';
    const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  };
  async function encodeSharePayload(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream === 'function') {
      try {
        const cs = new CompressionStream('deflate-raw');
        const ab = await new Response(new Blob([bytes]).stream().pipeThrough(cs)).arrayBuffer();
        return 'z1.' + b64urlEncode(new Uint8Array(ab));
      } catch (e) { /* fallback to raw */ }
    }
    return 'j1.' + b64urlEncode(bytes);
  }
  async function decodeSharePayload(code) {
    if (code.startsWith('z1.')) {
      const bytes = b64urlDecode(code.slice(3));
      if (typeof DecompressionStream !== 'function') throw new Error('이 브라우저는 압축 초대 링크를 지원하지 않아요');
      const ds = new DecompressionStream('deflate-raw');
      const ab = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
      return JSON.parse(new TextDecoder().decode(new Uint8Array(ab)));
    }
    if (code.startsWith('j1.')) return JSON.parse(new TextDecoder().decode(b64urlDecode(code.slice(3))));
    throw new Error('알 수 없는 초대 링크 형식');
  }
  function roomToShare(room) {
    const aiIdx = new Map(room.ais.map((a, i) => [a.id, i]));
    return {
      v: 1, id: room.id, u: room.updatedAt, e: room.isExample ? 1 : 0,
      t: room.title, g: room.goal, c: room.context || '', o: room.outputFormat || '',
      a: room.ais.map(a => [a.name, a.role || '', a.color || '#22c55e', a.icon || 'spark', a.url || '', a.key || 'custom']),
      k: room.cards.map(c => ({
        a: aiIdx.has(c.aiId) ? aiIdx.get(c.aiId) : 0,
        t: c.title || '', d: c.description || '', p: c.prompt || '',
        x: c.priority || 'normal', s: c.status || 'todo', r: c.result || '',
      })),
    };
  }
  function shareToRoom(p) {
    if (!p || p.v !== 1 || !Array.isArray(p.a) || !Array.isArray(p.k)) throw new Error('잘못된 초대 데이터');
    const ts = Date.now();
    const ais = p.a.slice(0, 30).map(arr => {
      const a = Array.isArray(arr) ? arr : [arr];
      return {
        id: uid('ai'),
        key: typeof a[5] === 'string' && a[5] ? a[5] : 'custom',
        name: clampStr(a[0] || 'AI', 40) || 'AI',
        role: clampStr(a[1] || '', 120),
        color: safeColor(a[2]),
        icon: ICON_CHOICES.includes(a[3]) ? a[3] : 'spark',
        url: safeUrl(a[4]),
      };
    });
    if (!ais.length) throw new Error('참여 AI가 없는 초대 링크');
    const cards = p.k.slice(0, 300).map(c => ({
      id: uid('card'),
      aiId: (ais[Number(c && c.a)] || ais[0]).id,
      title: clampStr(c && c.t || '', 160),
      description: clampStr(c && c.d || '', 900),
      prompt: clampStr(c && c.p || '', 12000),
      priority: ['high', 'normal', 'low'].includes(c && c.x) ? c.x : 'normal',
      status: ['todo', 'doing', 'done'].includes(c && c.s) ? c.s : 'todo',
      result: clampStr(c && c.r || '', 60000),
      tplKey: '',
      createdAt: ts,
      updatedAt: ts,
    }));
    return {
      id: typeof p.id === 'string' && /^[\w-]{4,48}$/.test(p.id) ? p.id : uid('room'),
      title: clampStr(p.t || '공유받은 작업방', 120) || '공유받은 작업방',
      goal: clampStr(p.g || '', 400),
      context: clampStr(p.c || '', 800),
      outputFormat: clampStr(p.o || '', 600),
      isExample: !!p.e,
      celebrated: false,
      ais, cards,
      createdAt: ts, updatedAt: ts,
      _sharedUpdatedAt: Number(p.u) || 0,
    };
  }

  /* ───────────── modals ───────────── */
  function openModal(sel) {
    const el = typeof sel === 'string' ? $(sel) : sel;
    if (!el) return;
    el.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeModal(sel) {
    const el = typeof sel === 'string' ? $(sel) : sel;
    if (!el || el.hidden) return;
    el.hidden = true;
    if (el.id === 'inputModal' && inputModalResolve) { const r = inputModalResolve; inputModalResolve = null; r(null); }
    if (el.id === 'shareImportModal') { pendingShare = null; clearHash(); }
    if (el.id === 'cardModal') { editingCardId = null; renderAll(); }
    document.body.style.overflow = $$('.modal-backdrop').some(m => !m.hidden) ? 'hidden' : '';
  }
  function closeTopModal() {
    const open = $$('.modal-backdrop').filter(m => !m.hidden);
    if (!open.length) return false;
    closeModal(open[open.length - 1]);
    return true;
  }

  function openInputDialog({ title, message = '', label = '', value = '', placeholder = '', confirmText = '확인', maxLength = 80 }) {
    return new Promise(resolve => {
      inputModalResolve = resolve;
      $('#inputModalHeading').textContent = title;
      const msg = $('#inputModalMessage');
      msg.textContent = message;
      msg.style.display = message ? '' : 'none';
      $('#inputModalLabel').textContent = label;
      const field = $('#inputModalField');
      field.value = value; field.placeholder = placeholder; field.maxLength = maxLength;
      field.classList.remove('shake');
      $('#inputModalConfirm').textContent = confirmText;
      openModal('#inputModal');
      setTimeout(() => { field.focus(); field.select(); }, 70);
    });
  }
  function confirmInputDialog() {
    const field = $('#inputModalField');
    const v = field.value.trim();
    if (!v) { field.focus(); field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake'); return; }
    if (inputModalResolve) { const r = inputModalResolve; inputModalResolve = null; closeModal('#inputModal'); r(v); }
  }

  function openChoice({ title, message = '', actions = [] }) {
    $('#choiceModalHeading').textContent = title;
    $('#choiceModalMessage').textContent = message;
    const wrap = $('#choiceModalActions');
    wrap.innerHTML = '';
    actions.forEach(a => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn ${a.kind === 'danger' ? 'btn-danger' : a.kind === 'primary' ? 'btn-primary' : 'btn-ghost'}`;
      btn.textContent = a.label;
      btn.addEventListener('click', () => { closeModal('#choiceModal'); if (a.onClick) a.onClick(); });
      wrap.appendChild(btn);
    });
    openModal('#choiceModal');
  }

  /* ───────────── static UI hydration ───────────── */
  function hydrateStaticUI() {
    $('#brandMark').innerHTML = svgIcon('clover');
    $('#menuBtn').innerHTML = svgIcon('menu');
    $('#installBtn').innerHTML = `${svgIcon('install')}<span>앱 설치</span>`;
    $('#inviteBtn').innerHTML = `${svgIcon('link')}<span>초대 링크</span>`;
    $('#newRoomBtn').innerHTML = `${svgIcon('plus')}새 방`;
    $('#exportBtn').innerHTML = `${svgIcon('download')}JSON 내보내기`;
    $('#importBtn').innerHTML = `${svgIcon('upload')}JSON 가져오기`;
    $('#renameRoomBtn').innerHTML = `${svgIcon('edit')}이름 변경`;
    $('#deleteRoomBtn').innerHTML = `${svgIcon('trash')}삭제`;
    $('#manageAisBtn').innerHTML = `${svgIcon('plus')}AI 추가 초대`;
    $$('.view-tab').forEach(b => {
      const v = b.dataset.view;
      b.innerHTML = v === 'kanban' ? `${svgIcon('board')}칸반 보드` : v === 'byai' ? `${svgIcon('users')}AI별 카드` : `${svgIcon('report')}전체 결과`;
    });
    $('#addCardBtn').innerHTML = `${svgIcon('plus')}작업 카드`;
    $('#copyAllBtn').innerHTML = `${svgIcon('copy')}결과 Markdown 복사`;
    $('#cmRebuildPrompt').innerHTML = `${svgIcon('refresh')}프롬프트 다시 생성`;
    $('#cmCopyPrompt').innerHTML = `${svgIcon('copy')}프롬프트 복사`;
    $('#cmPasteClip').innerHTML = `${svgIcon('clipboard')}클립보드에서 붙여넣기`;
    $('#cmSaveDone').innerHTML = `${svgIcon('check')}저장하고 완료 처리`;
    $('#cmDelete').innerHTML = `${svgIcon('trash')}카드 삭제`;
    $('#inviteCopyBtn').innerHTML = `${svgIcon('copy')}초대 링크 복사`;
    $('#inviteShareBtn').innerHTML = `${svgIcon('share')}공유…`;
    $('#installBannerIcon').innerHTML = svgIcon('install');
    $$('.modal [data-close-modal]').forEach(b => { if (!b.textContent.trim()) b.innerHTML = svgIcon('close'); });
  }

  /* ───────────── theme ───────────── */
  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
    const btn = $('#themeToggle');
    btn.innerHTML = svgIcon(state.theme === 'dark' ? 'sun' : 'moon');
    btn.title = state.theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
    btn.setAttribute('aria-label', btn.title);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#060a13' : '#f2f5fb');
  }

  /* ───────────── rendering: sidebar ───────────── */
  function renderSidebar() {
    const list = $('#roomList');
    list.innerHTML = state.rooms.map(r => {
      const total = r.cards.length;
      const done = r.cards.filter(c => c.status === 'done').length;
      const pct = total ? Math.round(done / total * 100) : 0;
      const active = r.id === state.activeRoomId;
      return `<button type="button" class="room-item ${active ? 'active' : ''}" data-room-id="${esc(r.id)}" aria-current="${active ? 'true' : 'false'}">
        <span class="room-item-title">${esc(r.title)}${r.isExample ? '<span class="badge-example">예시</span>' : ''}</span>
        <span class="room-item-meta"><span>카드 ${total}장</span><span class="dot"></span><span class="done-count">완료 ${done}</span><span class="dot"></span><span>${pct}%</span></span>
      </button>`;
    }).join('');
  }

  /* ───────────── rendering: hero & progress ───────────── */
  function renderHero(room) {
    const eyebrow = $('#heroEyebrow');
    eyebrow.textContent = room.isExample ? 'EXAMPLE ROOM · 예시 프로젝트' : 'PROJECT ROOM';
    $('#heroHeading').textContent = room.title;

    const goalEl = $('#heroGoal');
    if (room.goal) goalEl.textContent = room.goal;
    else goalEl.innerHTML = '한 줄 목표를 적고 <b>4명한테 자동 분담</b>을 누르면 역할별 작업 카드가 바로 만들어져요.';

    const assignBtn = $('#autoAssignBtn');
    const n = room.ais.length;
    assignBtn.innerHTML = `${svgIcon('spark')}${n === 4 ? '4명한테 자동 분담' : `${n}명한테 자동 분담`}`;

    // Prefill builder inputs when the active room changes
    if (lastRenderedRoomId !== room.id) {
      lastRenderedRoomId = room.id;
      $('#goalInput').value = room.goal || '';
      $('#contextInput').value = room.context || '';
      $('#formatInput').value = room.outputFormat || '';
      highlightPresetChip();
    }
    renderProgress(room);
  }

  function highlightPresetChip() {
    const val = $('#goalInput').value.trim();
    $$('#presetRow .chip').forEach(ch => ch.classList.toggle('active', PRESETS[ch.dataset.preset] && PRESETS[ch.dataset.preset].example === val));
  }

  function renderProgress(room) {
    const total = room.cards.length;
    const done = room.cards.filter(c => c.status === 'done').length;
    const doing = room.cards.filter(c => c.status === 'doing').length;
    const todo = total - done - doing;
    const pct = total ? Math.round(done / total * 100) : 0;

    $('#progressNum').textContent = pct + '%';
    const fill = $('#progressFill');
    fill.style.width = pct + '%';
    fill.classList.toggle('complete', total > 0 && done === total);
    const track = $('#progressTrack');
    track.setAttribute('aria-valuenow', String(pct));

    $('#progressStats').innerHTML = `
      <span class="stat-pill todo"><span class="dot"></span>대기 ${todo}</span>
      <span class="stat-pill doing"><span class="dot"></span>진행중 ${doing}</span>
      <span class="stat-pill done"><span class="dot"></span>완료 ${done}</span>
      <span class="stat-pill">전체 ${total}장</span>`;

    const meta = $('#progressMeta');
    if (!total) {
      meta.innerHTML = `<span>아직 작업 카드가 없어요 — 목표를 적고 <strong>자동 분담</strong>을 눌러 보세요.</span>`;
    } else if (done === total) {
      meta.innerHTML = `<span><strong>🎉 모든 작업 완료!</strong> 전체 결과 탭에서 한 번에 복사해 정리해 보세요.</span><span>완료 ${done}/${total}</span>`;
    } else {
      const next = room.cards.find(c => c.status === 'doing') || room.cards.find(c => c.status === 'todo');
      const nextAi = next ? aiOfCard(room, next) : null;
      meta.innerHTML = `<span>다음 차례: <strong>${esc(next ? next.title : '')}</strong>${nextAi ? ` · ${esc(nextAi.name)}` : ''}</span><span>완료 ${done}/${total}</span>`;
    }

    // celebration transition
    const complete = total > 0 && done === total;
    if (complete && !room.celebrated) {
      room.celebrated = true;
      saveSoon();
      fireConfetti();
      toast('🎉 모든 작업 완료! 전체 결과를 통합해서 정리해 보세요', 'success');
    } else if (!complete && room.celebrated) {
      room.celebrated = false;
      saveSoon();
    }
  }

  /* ───────────── rendering: crew strip ───────────── */
  function renderCrew(room) {
    $('#crewCount').textContent = String(room.ais.length);
    $('#crewStrip').innerHTML = room.ais.map(ai => {
      const count = room.cards.filter(c => aiOfCard(room, c).id === ai.id).length;
      return `<div class="crew-card" style="${aiVars(ai.color)}" title="${esc(ai.name)} — ${esc(ai.role)}">
        <span class="ai-avatar">${svgIcon(ai.icon)}</span>
        <div class="crew-info">
          <div class="crew-name">${esc(ai.name)}</div>
          <div class="crew-role">${esc(ai.role || '역할 미정')}</div>
        </div>
        <span class="crew-count">${count}장</span>
      </div>`;
    }).join('');
  }

  /* ───────────── rendering: view tabs ───────────── */
  function renderTabs() {
    $$('.view-tab').forEach(b => b.setAttribute('aria-selected', b.dataset.view === state.view ? 'true' : 'false'));
    $('#viewKanban').hidden = state.view !== 'kanban';
    $('#viewByAi').hidden = state.view !== 'byai';
    $('#viewReport').hidden = state.view !== 'report';
  }

  /* ───────────── rendering: kanban & cards ───────────── */
  function cardHtml(room, card) {
    const ai = aiOfCard(room, card);
    const pLabel = PRIORITY_LABEL[card.priority] || '보통';
    let statusBtn = '';
    if (card.status === 'todo') statusBtn = `<button class="tc-btn primary" type="button" data-action="status" data-card-id="${esc(card.id)}" data-to="doing" title="진행중으로 이동">${svgIcon('play')}시작</button>`;
    else if (card.status === 'doing') statusBtn = `<button class="tc-btn primary blue" type="button" data-action="status" data-card-id="${esc(card.id)}" data-to="done" title="완료로 이동">${svgIcon('check')}완료</button>`;
    else statusBtn = `<button class="tc-btn primary green-ok" type="button" data-action="status" data-card-id="${esc(card.id)}" data-to="doing" title="진행중으로 되돌리기">${svgIcon('undo')}되돌리기</button>`;
    const hasResult = !!(card.result && card.result.trim());
    return `<article class="task-card is-${card.status}" data-card-id="${esc(card.id)}" draggable="true" tabindex="0" role="button" aria-label="${esc(card.title || '제목 없는 작업')} — ${esc(ai.name)} 작업 카드 열기">
      <div class="tc-top">
        <span class="tc-ai" style="${aiVars(ai.color)}"><span class="ai-avatar">${svgIcon(ai.icon)}</span><span class="name">${esc(ai.name)}</span></span>
        <span class="spacer"></span>
        <span class="priority-pill ${esc(card.priority)}">${pLabel}</span>
      </div>
      <h4 class="tc-title">${esc(card.title || '제목 없는 작업')}</h4>
      <p class="tc-desc">${esc(card.description || '')}</p>
      ${hasResult ? `<span class="tc-result-flag">${svgIcon('check')}결과 저장됨</span>` : ''}
      <div class="tc-foot">
        <button class="tc-btn" type="button" data-action="copy-prompt" data-card-id="${esc(card.id)}" title="프롬프트 복사">${svgIcon('copy')}프롬프트</button>
        ${ai.url ? `<button class="tc-btn" type="button" data-action="open-ai" data-card-id="${esc(card.id)}" title="${esc(ai.name)} 바로 열기">${svgIcon('external')}AI 열기</button>` : ''}
        ${statusBtn}
      </div>
    </article>`;
  }

  function renderKanban() {
    const room = activeRoom();
    const host = $('#viewKanban');
    if (!room.cards.length) {
      host.innerHTML = `<div class="empty-board">
        <div class="big">🗂️</div>
        <h3>아직 작업 카드가 없어요</h3>
        <p>위에서 목표를 한 줄 적고 <b>4명한테 자동 분담</b>을 누르면, ${esc(room.ais.map(a => a.name).join(' · '))}에게 역할별 카드 4장이 바로 만들어져요.</p>
      </div>`;
      return;
    }
    const cols = [
      { key: 'todo', label: '대기', empty: '아직 할 일 카드가 없어요' },
      { key: 'doing', label: '진행중', empty: '진행중인 작업이 없어요' },
      { key: 'done', label: '완료', empty: '완료된 작업이 아직 없어요' },
    ];
    host.innerHTML = `<div class="kanban-grid">${cols.map(col => {
      const cards = room.cards.filter(c => c.status === col.key);
      return `<div class="kanban-col col-${col.key}" data-col="${col.key}">
        <div class="col-head">
          <span class="col-dot"></span><span class="col-title">${col.label}</span><span class="col-count">${cards.length}</span>
          <span class="spacer"></span>
          <button class="icon-btn col-add" type="button" data-add-card="${col.key}" aria-label="${col.label}에 카드 추가" title="${col.label}에 카드 추가">${svgIcon('plus')}</button>
        </div>
        <div class="col-body" data-drop="${col.key}">
          ${cards.length ? cards.map(c => cardHtml(room, c)).join('') : `<div class="col-empty">${col.empty}</div>`}
        </div>
      </div>`;
    }).join('')}</div>`;
  }

  /* ───────────── rendering: by-AI view ───────────── */
  function renderByAi() {
    const room = activeRoom();
    const host = $('#viewByAi');
    host.innerHTML = `<div class="byai-list">${room.ais.map(ai => {
      const cards = room.cards.filter(c => aiOfCard(room, c).id === ai.id);
      const done = cards.filter(c => c.status === 'done').length;
      const pct = cards.length ? Math.round(done / cards.length * 100) : 0;
      return `<section class="ai-group" style="${aiVars(ai.color)}">
        <header class="ai-group-head">
          <span class="ai-avatar lg">${svgIcon(ai.icon)}</span>
          <div class="ai-group-info">
            <div class="ai-group-name">${esc(ai.name)}</div>
            <div class="ai-group-role">${esc(ai.role || '역할 미정')}</div>
          </div>
          <div class="ai-group-stats">
            <span class="ai-group-count">${done}/${cards.length} 완료</span>
            <span class="mini-progress" aria-hidden="true"><i style="width:${pct}%"></i></span>
            <button class="btn btn-soft btn-small" type="button" data-add-card-ai="${esc(ai.id)}">${svgIcon('plus')}카드 추가</button>
          </div>
        </header>
        <div class="ai-group-body">
          ${cards.length ? cards.map(c => cardHtml(room, c)).join('') : `<div class="ai-group-empty">${esc(ai.name)}에게 아직 맡긴 작업이 없어요 — [카드 추가]를 눌러 보세요.</div>`}
        </div>
      </section>`;
    }).join('')}</div>`;
  }

  /* ───────────── rendering: integrated report view ───────────── */
  function renderReport() {
    const room = activeRoom();
    const host = $('#viewReport');
    const total = room.cards.length;
    const done = room.cards.filter(c => c.status === 'done').length;
    const doing = room.cards.filter(c => c.status === 'doing').length;
    const pct = total ? Math.round(done / total * 100) : 0;

    const sections = room.ais.map(ai => {
      const cards = room.cards.filter(c => aiOfCard(room, c).id === ai.id);
      if (!cards.length) return '';
      return `<section class="report-ai-section" style="${aiVars(ai.color)}">
        <div class="report-ai-head">
          <span class="ai-avatar">${svgIcon(ai.icon)}</span>
          <h3>${esc(ai.name)}${ai.role ? ` <span class="role">${esc(ai.role)}</span>` : ''}</h3>
        </div>
        ${cards.map(c => `<article class="report-card" data-report-card="${esc(c.id)}">
          <div class="report-card-head">
            <span class="status-pill ${c.status}">${STATUS_LABEL[c.status]}</span>
            <h4>${esc(c.title || '제목 없는 작업')}</h4>
            <button class="tc-btn" type="button" data-report-copy-card="${esc(c.id)}" title="이 결과만 복사">${svgIcon('copy')}복사</button>
          </div>
          ${c.result && c.result.trim()
            ? `<div class="md-body">${renderMarkdownLite(c.result)}</div>`
            : `<div class="report-empty-result"><b>아직 결과가 없어요.</b> 카드를 열어 AI가 답한 내용을 붙여넣으면 여기에 바로 나타나요.</div>`}
        </article>`).join('')}
      </section>`;
    }).join('');

    host.innerHTML = `<div class="report-panel">
      <div class="report-head">
        <div>
          <span class="eyebrow">INTEGRATED REPORT</span>
          <h2>${esc(room.title)}</h2>
          <p class="report-goal">${room.goal ? esc(room.goal) : '목표가 아직 없어요 — 히어로 영역에서 목표를 적고 자동 분담을 눌러 보세요.'}</p>
          <div class="report-summary">
            <span class="stat-pill"><span class="dot" style="background:var(--accent)"></span>진행률 ${pct}%</span>
            <span class="stat-pill done"><span class="dot"></span>완료 ${done}</span>
            <span class="stat-pill doing"><span class="dot"></span>진행중 ${doing}</span>
            <span class="stat-pill">${room.ais.length}명 · 카드 ${total}장</span>
          </div>
        </div>
        <div class="report-actions">
          <button class="btn btn-primary btn-small" type="button" id="reportCopyBtn">${svgIcon('copy')}전체 결과 Markdown 복사</button>
        </div>
      </div>
      <div class="report-body">
        ${total ? (sections || `<div class="empty-board"><div class="big">📄</div><h3>결과를 모을 카드가 없어요</h3><p>작업 카드를 만들면 AI별 결과가 이곳에 모여요.</p></div>`) : `<div class="empty-board"><div class="big">📄</div><h3>아직 결과를 모을 작업 카드가 없어요</h3><p>위에서 목표를 적고 <b>4명한테 자동 분담</b>을 눌러 시작해 보세요.</p></div>`}
      </div>
    </div>`;
  }

  function renderActiveView() {
    const room = activeRoom();
    if (state.view === 'kanban') renderKanban();
    else if (state.view === 'byai') renderByAi();
    else renderReport();
    void room;
  }

  function renderAll() {
    if (!state) return;
    const room = activeRoom();
    renderSidebar();
    renderHero(room);
    renderCrew(room);
    renderTabs();
    renderActiveView();
    $('#roomUpdatedLabel').textContent = room ? `마지막 수정 ${formatDate(room.updatedAt)}` : '';
  }

  function setView(view) {
    if (!['kanban', 'byai', 'report'].includes(view)) return;
    state.view = view;
    saveSoon();
    renderTabs();
    renderActiveView();
  }

  /* ───────────── card actions ───────────── */
  function setCardStatus(cardId, to) {
    const room = activeRoom();
    const card = room.cards.find(c => c.id === cardId);
    if (!card || card.status === to) return;
    card.status = to;
    card.updatedAt = Date.now();
    bumpRoom(room);
    saveNow();
    renderAll();
    if (editingCardId === cardId) syncCardModalStatus(card);
    if (to === 'doing') toast(`"${card.title || '작업'}" 진행 시작!`, 'info');
    else if (to === 'done') toast(`"${card.title || '작업'}" 완료!`, 'success');
    else toast('진행중으로 되돌렸어요', 'info');
  }

  async function copyCardPrompt(card) {
    if (!card.prompt || !card.prompt.trim()) { toast('이 카드에는 아직 프롬프트가 없어요 — 카드를 열어 [프롬프트 다시 생성]을 눌러 보세요', 'info'); return; }
    const ok = await copyText(card.prompt);
    if (ok) toast('프롬프트를 복사했어요 — AI를 열어 붙여넣으세요', 'success');
    else toast('복사하지 못했어요 — 카드를 열어 프롬프트를 직접 복사해 주세요', 'error');
  }

  function openAiForCard(card) {
    const ai = aiOfCard(activeRoom(), card);
    if (ai && ai.url) window.open(ai.url, '_blank', 'noopener,noreferrer');
    else toast(`${ai ? ai.name : '이 AI'}는 바로가기 URL이 없어요 — [참여 AI 관리]에서 넣을 수 있어요`, 'info');
  }

  function addCard({ status = 'todo', aiId = null } = {}) {
    const room = activeRoom();
    const ai = (aiId && getAi(room, aiId)) || room.ais[0];
    const presetType = detectPresetType(room.goal || '');
    const tpl = resolveTemplate(presetType, ai);
    const now = Date.now();
    const card = {
      id: uid('card'), aiId: ai.id, title: tpl.title, description: tpl.desc,
      prompt: buildPrompt(room, ai, { ...tpl, title: tpl.title }), priority: 'normal', status,
      result: '', tplKey: `${presetType}:${tpl.key}`, createdAt: now, updatedAt: now,
    };
    room.cards.push(card);
    bumpRoom(room);
    saveNow();
    renderAll();
    openCardModal(card.id, { focusTitle: true });
  }

  let cardSaveTimer = null;
  function markCardSaved() {
    clearTimeout(cardSaveTimer);
    cardSaveTimer = setTimeout(() => {
      saveSoon();
      const hint = $('#cmSavedHint');
      if (hint && editingCardId) { hint.textContent = '✓ 자동 저장됨'; hint.classList.add('ok'); }
    }, 180);
    const hint = $('#cmSavedHint');
    if (hint) { hint.textContent = '저장 중…'; hint.classList.remove('ok'); }
  }

  function syncCardModalStatus(card) {
    $$('#cmStatus button').forEach(b => b.classList.toggle('active', b.dataset.status === card.status));
  }

  function openCardModal(cardId, { focusTitle = false } = {}) {
    const room = activeRoom();
    const card = room.cards.find(c => c.id === cardId);
    if (!card) return;
    editingCardId = cardId;
    const ai = aiOfCard(room, card);

    $('#cmAi').innerHTML = room.ais.map(a => `<option value="${esc(a.id)}" ${a.id === ai.id ? 'selected' : ''}>${esc(a.name)} — ${esc(a.role || '역할 미정')}</option>`).join('');
    $('#cmTitle').value = card.title || '';
    $('#cmDesc').value = card.description || '';
    $('#cmPrompt').value = card.prompt || '';
    $('#cmResult').value = card.result || '';
    $('#cmPriority').value = card.priority || 'normal';
    syncCardModalStatus(card);
    updateCardModalAiButton(ai);
    const hint = $('#cmSavedHint');
    hint.textContent = '입력하면 자동 저장돼요'; hint.classList.remove('ok');
    openModal('#cardModal');
    if (focusTitle) setTimeout(() => { const t = $('#cmTitle'); t.focus(); t.select(); }, 80);
  }

  function updateCardModalAiButton(ai) {
    const btn = $('#cmOpenAi');
    if (ai && ai.url) {
      btn.hidden = false;
      btn.innerHTML = `${svgIcon('external')}${esc(ai.name)} 바로 열기`;
    } else {
      btn.hidden = true;
    }
  }

  function rebuildPromptForCard() {
    const room = activeRoom();
    const card = room.cards.find(c => c.id === editingCardId);
    if (!card) return;
    const ai = aiOfCard(room, card);
    let presetType = 'general';
    if (card.tplKey && card.tplKey.includes(':')) presetType = card.tplKey.split(':')[0] || 'general';
    else presetType = detectPresetType(room.goal || '');
    const tpl = resolveTemplate(presetType, ai);
    card.prompt = buildPrompt(room, ai, { title: card.title || tpl.title, desc: card.description || tpl.desc, bullets: tpl.bullets });
    card.updatedAt = Date.now();
    bumpRoom(room);
    $('#cmPrompt').value = card.prompt;
    markCardSaved();
    toast('프롬프트를 새로 만들었어요', 'success');
  }

  function bindCardModal() {
    const getCard = () => { const room = activeRoom(); return room.cards.find(c => c.id === editingCardId) || null; };

    $('#cmTitle').addEventListener('input', e => { const c = getCard(); if (!c) return; c.title = e.target.value; c.updatedAt = Date.now(); bumpRoom(activeRoom()); markCardSaved(); });
    $('#cmDesc').addEventListener('input', e => { const c = getCard(); if (!c) return; c.description = e.target.value; c.updatedAt = Date.now(); bumpRoom(activeRoom()); markCardSaved(); });
    $('#cmPrompt').addEventListener('input', e => { const c = getCard(); if (!c) return; c.prompt = e.target.value; c.updatedAt = Date.now(); bumpRoom(activeRoom()); markCardSaved(); });
    $('#cmResult').addEventListener('input', e => { const c = getCard(); if (!c) return; c.result = e.target.value; c.updatedAt = Date.now(); bumpRoom(activeRoom()); markCardSaved(); });
    $('#cmPriority').addEventListener('change', e => { const c = getCard(); if (!c) return; c.priority = e.target.value; c.updatedAt = Date.now(); bumpRoom(activeRoom()); markCardSaved(); });
    $('#cmAi').addEventListener('change', e => {
      const c = getCard(); if (!c) return;
      const room = activeRoom();
      if (!getAi(room, e.target.value)) return;
      c.aiId = e.target.value; c.updatedAt = Date.now(); bumpRoom(room); markCardSaved();
      updateCardModalAiButton(aiOfCard(room, c));
    });
    $('#cmStatus').addEventListener('click', e => {
      const btn = e.target.closest('button[data-status]');
      const c = getCard(); if (!btn || !c) return;
      const room = activeRoom();
      if (c.status === btn.dataset.status) return;
      c.status = btn.dataset.status; c.updatedAt = Date.now(); bumpRoom(room);
      syncCardModalStatus(c);
      markCardSaved();
      // reflect progress & celebration live behind modal
      renderProgress(room);
      renderSidebar();
    });
    $('#cmRebuildPrompt').addEventListener('click', rebuildPromptForCard);
    $('#cmCopyPrompt').addEventListener('click', async () => {
      const c = getCard(); if (!c) return;
      if (!c.prompt || !c.prompt.trim()) { toast('프롬프트가 비어 있어요', 'info'); return; }
      const ok = await copyText(c.prompt);
      if (ok) toast('프롬프트를 복사했어요', 'success');
      else toast('복사하지 못했어요 — 프롬프트 상자를 길게 눌러 직접 복사해 주세요', 'error');
    });
    $('#cmOpenAi').addEventListener('click', () => { const c = getCard(); if (c) openAiForCard(c); });
    $('#cmPasteClip').addEventListener('click', async () => {
      const c = getCard(); if (!c) return;
      try {
        if (!navigator.clipboard || !navigator.clipboard.readText) throw new Error('unsupported');
        const text = await navigator.clipboard.readText();
        if (!text) { toast('클립보드가 비어 있어요', 'info'); return; }
        c.result = text; c.updatedAt = Date.now(); bumpRoom(activeRoom());
        $('#cmResult').value = text;
        markCardSaved();
        toast('클립보드 내용을 결과에 붙여넣었어요', 'success');
      } catch (err) {
        toast('클립보드 읽기 권한이 없어요 — 결과 상자를 길게 눌러 직접 붙여넣어 주세요', 'info');
      }
    });
    $('#cmSaveDone').addEventListener('click', () => {
      const c = getCard(); if (!c) return;
      const room = activeRoom();
      c.result = $('#cmResult').value;
      c.status = 'done'; c.updatedAt = Date.now(); bumpRoom(room);
      saveNow();
      closeModal('#cardModal');
      toast(c.result.trim() ? '결과를 저장하고 완료로 표시했어요' : '완료로 표시했어요 — 결과는 나중에 붙여넣어도 돼요', 'success');
    });
    $('#cmSaveClose').addEventListener('click', () => { saveNow(); closeModal('#cardModal'); });
    $('#cmDelete').addEventListener('click', () => {
      const c = getCard(); if (!c) return;
      openChoice({
        title: '작업 카드 삭제',
        message: `"${c.title || '제목 없는 작업'}" 카드를 삭제할까요? 되돌릴 수 없어요.`,
        actions: [
          {
            label: '삭제', kind: 'danger', onClick: () => {
              const room = activeRoom();
              room.cards = room.cards.filter(x => x.id !== c.id);
              bumpRoom(room); saveNow();
              closeModal('#cardModal');
              toast('카드를 삭제했어요', 'info');
            },
          },
          { label: '취소', kind: 'ghost' },
        ],
      });
    });
  }

  /* ───────────── AI management modal ───────────── */
  function renderAiManage() {
    const room = activeRoom();
    const list = $('#aiManageList');
    list.innerHTML = room.ais.map(ai => {
      const isBuiltin = ['clover', 'chatgpt', 'claude', 'codex'].includes(ai.key) && DEFAULT_AIS.some(d => d.key === ai.key);
      return `<div class="ai-manage-row" style="${aiVars(ai.color)}">
        <span class="ai-avatar">${svgIcon(ai.icon)}</span>
        <div class="ai-manage-info">
          <div class="ai-manage-name">${esc(ai.name)}${isBuiltin ? '<span class="builtin-tag">기본</span>' : ''}</div>
          <div class="ai-manage-role">${esc(ai.role || '역할 미정')}</div>
          <div class="ai-manage-url">${ai.url ? esc(ai.url) : '바로가기 URL 없음'}</div>
        </div>
        <div class="ai-manage-actions">
          <button class="icon-btn" type="button" data-ai-edit="${esc(ai.id)}" aria-label="${esc(ai.name)} 수정" title="수정">${svgIcon('edit')}</button>
          <button class="icon-btn" type="button" data-ai-delete="${esc(ai.id)}" aria-label="${esc(ai.name)} 삭제" title="삭제">${svgIcon('trash')}</button>
        </div>
      </div>`;
    }).join('');

    const quickWrap = $('#aiQuickChips');
    quickWrap.innerHTML = QUICK_AIS.map(q => {
      const exists = room.ais.some(a => a.name.toLowerCase() === q.name.toLowerCase());
      return `<button class="quick-chip" type="button" data-quick-ai="${q.key}" ${exists ? 'disabled' : ''} title="${exists ? '이미 참여 중이에요' : q.role}"><span class="dot" style="background:${q.color}"></span>${esc(q.name)}${exists ? ' ✓' : ' +'}</button>`;
    }).join('');

    renderAiFormControls();
  }

  function renderAiFormControls() {
    const sw = $('#aiSwatches');
    sw.innerHTML = COLOR_PALETTE.map(c => `<button class="swatch ${c.toLowerCase() === aiFormColor.toLowerCase() ? 'selected' : ''}" type="button" data-swatch="${c}" style="background:${c}" aria-label="색상 ${c}"></button>`).join('');
    $('#aiColor').value = /^#[0-9a-fA-F]{6}$/.test(aiFormColor) ? aiFormColor : '#8b5cf6';
    const picker = $('#aiIconPicker');
    picker.innerHTML = ICON_CHOICES.map(ic => `<button class="icon-opt ${ic === aiFormIcon ? 'selected' : ''}" type="button" data-icon-opt="${ic}" aria-label="아이콘 ${ic}" title="${ic}">${svgIcon(ic)}</button>`).join('');
  }

  function resetAiForm() {
    editingAiId = null;
    aiFormColor = '#8b5cf6'; aiFormIcon = 'gemini';
    $('#aiName').value = ''; $('#aiRole').value = ''; $('#aiUrl').value = '';
    $('#aiFormHeading').textContent = '새 AI 추가 초대';
    $('#aiSaveBtn').textContent = 'AI 초대하기';
    $('#aiFormReset').hidden = true;
    $('#aiFormHint').textContent = ''; $('#aiFormHint').classList.remove('err');
    renderAiFormControls();
  }

  function startEditAi(aiId) {
    const room = activeRoom();
    const ai = getAi(room, aiId); if (!ai) return;
    editingAiId = ai.id;
    aiFormColor = ai.color || '#8b5cf6';
    aiFormIcon = ICON_CHOICES.includes(ai.icon) ? ai.icon : 'spark';
    $('#aiName').value = ai.name;
    $('#aiRole').value = ai.role || '';
    $('#aiUrl').value = ai.url || '';
    $('#aiFormHeading').textContent = `${ai.name} 정보 수정`;
    $('#aiSaveBtn').textContent = '수정 저장';
    $('#aiFormReset').hidden = false;
    $('#aiFormHint').textContent = ''; $('#aiFormHint').classList.remove('err');
    renderAiFormControls();
    $('#aiForm').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    setTimeout(() => $('#aiName').focus(), 120);
  }

  function saveAiForm(e) {
    if (e) e.preventDefault();
    const room = activeRoom();
    const name = $('#aiName').value.trim();
    const role = $('#aiRole').value.trim();
    const urlRaw = $('#aiUrl').value.trim();
    const hint = $('#aiFormHint');
    const fail = msg => { hint.textContent = msg; hint.classList.add('err'); };
    if (!name) { fail('이름을 입력해 주세요.'); $('#aiName').focus(); return; }
    let url = '';
    if (urlRaw) {
      url = normalizeUrlInput(urlRaw);
      if (!url) { fail('URL 형식이 올바르지 않아요. 예: https://gemini.google.com'); $('#aiUrl').focus(); return; }
    }
    hint.classList.remove('err');
    if (editingAiId) {
      const ai = getAi(room, editingAiId);
      if (!ai) { resetAiForm(); return; }
      ai.name = clampStr(name, 28) || 'AI';
      ai.role = clampStr(role, 60);
      ai.url = url;
      ai.color = safeColor(aiFormColor);
      ai.icon = aiFormIcon;
      bumpRoom(room); saveNow(); renderAll(); renderAiManage();
      toast(`${ai.name} 정보를 수정했어요`, 'success');
      resetAiForm();
    } else {
      if (room.ais.length >= 30) { fail('AI는 최대 30명까지 초대할 수 있어요.'); return; }
      const ai = { id: uid('ai'), key: 'custom', name: clampStr(name, 28) || 'AI', role: clampStr(role, 60), color: safeColor(aiFormColor), icon: aiFormIcon, url };
      room.ais.push(ai);
      bumpRoom(room); saveNow(); renderAll(); renderAiManage();
      toast(`${ai.name}을(를) 초대했어요!`, 'success');
      resetAiForm();
      $('#aiName').focus();
    }
  }

  function addQuickAi(key) {
    const q = QUICK_AIS.find(x => x.key === key);
    if (!q) return;
    const room = activeRoom();
    if (room.ais.some(a => a.name.toLowerCase() === q.name.toLowerCase())) { toast('이미 참여 중인 AI예요', 'info'); return; }
    room.ais.push({ id: uid('ai'), key: q.key, name: q.name, role: q.role, color: q.color, icon: q.icon, url: q.url });
    bumpRoom(room); saveNow(); renderAll(); renderAiManage();
    toast(`${q.name}을(를) 초대했어요!`, 'success');
  }

  function deleteAi(aiId) {
    const room = activeRoom();
    const ai = getAi(room, aiId); if (!ai) return;
    if (room.ais.length <= 1) { toast('AI는 최소 1명은 있어야 해요', 'info'); return; }
    const cards = room.cards.filter(c => c.aiId === ai.id);
    const target = room.ais.find(a => a.id !== ai.id && a.key === 'clover') || room.ais.find(a => a.id !== ai.id);
    const doDelete = () => {
      room.ais = room.ais.filter(a => a.id !== ai.id);
      cards.forEach(c => { c.aiId = target.id; c.updatedAt = Date.now(); });
      if (editingAiId === ai.id) resetAiForm();
      bumpRoom(room); saveNow(); renderAll(); renderAiManage();
      toast(`${ai.name}을(를) 작업방에서 내보냈어요${cards.length ? ` — 카드 ${cards.length}장은 ${target.name}에게 옮겼어요` : ''}`, 'info');
    };
    if (!cards.length) {
      openChoice({ title: `${ai.name} 내보내기`, message: `"${ai.name}"을(를) 이 작업방에서 삭제할까요? 기본 AI도 다시 [AI 추가 초대]로 넣을 수 있어요.`, actions: [{ label: '삭제', kind: 'danger', onClick: doDelete }, { label: '취소', kind: 'ghost' }] });
    } else {
      openChoice({
        title: `${ai.name} 내보내기`,
        message: `${ai.name}에게 맡긴 작업 카드 ${cards.length}장이 있어요. 카드는 ${target.name}에게 옮겨지고, ${ai.name}은(는) 작업방에서 빠져요.`,
        actions: [{ label: `${target.name}에게 옮기고 삭제`, kind: 'danger', onClick: doDelete }, { label: '취소', kind: 'ghost' }],
      });
    }
  }

  /* ───────────── room actions ───────────── */
  function switchRoom(roomId) {
    if (roomId === state.activeRoomId) { closeSidebar(); return; }
    if (!state.rooms.some(r => r.id === roomId)) return;
    state.activeRoomId = roomId;
    saveNow();
    closeSidebar();
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function newRoom() {
    closeSidebar();
    const title = await openInputDialog({
      title: '새 프로젝트 방',
      message: '어떤 작업을 위한 방인가요? 방 이름은 나중에 언제든 바꿀 수 있어요.',
      label: '방 이름', placeholder: '예: 유튜브 쇼츠 기획 · 겨울 여행 준비',
      confirmText: '방 만들기', maxLength: 80,
    });
    if (!title) return;
    const room = createRoom({ title });
    state.rooms.push(room);
    state.activeRoomId = room.id;
    state.view = 'kanban';
    saveNow();
    renderAll();
    toast('새 작업방을 만들었어요 — 목표를 적고 자동 분담을 눌러 보세요', 'success');
    $('#goalInput').focus();
  }

  async function renameRoom() {
    const room = activeRoom();
    const title = await openInputDialog({
      title: '작업방 이름 변경', label: '방 이름', value: room.title, placeholder: '예: Card_RPG 업데이트', confirmText: '저장', maxLength: 80,
    });
    if (!title) return;
    room.title = clampStr(title, 80);
    bumpRoom(room);
    saveNow(); renderAll();
    toast('이름을 바꿨어요', 'success');
  }

  function deleteRoom() {
    const room = activeRoom();
    openChoice({
      title: '작업방 삭제',
      message: `"${room.title}" 방과 작업 카드 ${room.cards.length}장을 삭제할까요? 되돌릴 수 없어요.`,
      actions: [
        {
          label: '작업방 삭제', kind: 'danger', onClick: () => {
            state.rooms = state.rooms.filter(r => r.id !== room.id);
            if (!state.rooms.length) state.rooms.push(createRoom({ title: '새 프로젝트' }));
            state.activeRoomId = state.rooms[Math.min(state.rooms.length - 1, 0)]?.id || state.rooms[0].id;
            if (!state.rooms.some(r => r.id === state.activeRoomId)) state.activeRoomId = state.rooms[0].id;
            lastRenderedRoomId = null;
            saveNow(); renderAll();
            toast('작업방을 삭제했어요', 'info');
          },
        },
        { label: '취소', kind: 'ghost' },
      ],
    });
  }

  /* ───────────── auto-assign ───────────── */
  function currentPresetType(goal) {
    const v = String(goal || '').trim();
    for (const key of Object.keys(PRESETS)) if (PRESETS[key].example === v) return key;
    return detectPresetType(v);
  }

  function handleAutoAssign() {
    const goalInput = $('#goalInput');
    const goal = goalInput.value.trim();
    if (!goal) {
      const field = goalInput.closest('.goal-field');
      field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake');
      goalInput.focus();
      toast('목표를 한 줄로 먼저 적어 주세요', 'info');
      return;
    }
    const room = activeRoom();
    const context = $('#contextInput').value.trim();
    const fmt = $('#formatInput').value.trim();

    const apply = mode => {
      room.goal = goal; room.context = context; room.outputFormat = fmt;
      if (room.isExample) room.isExample = false;
      const presetType = currentPresetType(goal);
      const newCards = buildCardsForRoom(room, presetType);
      if (mode === 'replace') room.cards = newCards;
      else room.cards.push(...newCards);
      room.celebrated = false;
      bumpRoom(room);
      state.view = 'kanban';
      saveNow();
      renderAll();
      toast(`${room.ais.length}명에게 작업 카드 ${newCards.length}장을 나눠 줬어요`, 'success');
      setTimeout(() => document.querySelector('.workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    };

    if (room.cards.length) {
      openChoice({
        title: '기존 작업 카드가 있어요',
        message: `이 방에는 이미 카드 ${room.cards.length}장이 있어요. 새로 만든 분담 카드를 기존 카드에 추가할까요, 아니면 교체할까요? (교체하면 기존 카드와 결과물이 지워져요)`,
        actions: [
          { label: '추가로 만들기', kind: 'primary', onClick: () => apply('append') },
          { label: '기존 카드 교체하기', kind: 'danger', onClick: () => apply('replace') },
          { label: '취소', kind: 'ghost' },
        ],
      });
    } else apply('replace');
  }

  /* ───────────── invite / share ───────────── */
  async function buildInviteLink(room) {
    const encoded = await encodeSharePayload(roomToShare(room));
    return `${location.origin}${location.pathname}#room=${encoded}`;
  }

  async function openInviteModal() {
    const room = activeRoom();
    let link = '';
    try { link = await buildInviteLink(room); }
    catch (e) { console.warn(e); toast('초대 링크를 만들지 못했어요', 'error'); return; }
    const ta = $('#inviteLink');
    ta.value = link;
    $('#inviteMeta').innerHTML = `<span>길이 ${link.length.toLocaleString()}자</span><span>AI ${room.ais.length}명</span><span>카드 ${room.cards.length}장</span><span>결과 ${room.cards.filter(c => c.result && c.result.trim()).length}건</span>`;
    $('#inviteShareBtn').hidden = typeof navigator.share !== 'function';
    const copyBtn = $('#inviteCopyBtn');
    copyBtn.innerHTML = `${svgIcon('copy')}초대 링크 복사`;
    openModal('#inviteModal');
  }

  function clearHash() {
    if (location.hash.startsWith('#room=')) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = ''; }
    }
  }

  function renderSharePreview(room) {
    const total = room.cards.length;
    const done = room.cards.filter(c => c.status === 'done').length;
    const pct = total ? Math.round(done / total * 100) : 0;
    $('#sharePreview').innerHTML = `
      <h4>${esc(room.title)}</h4>
      ${room.goal ? `<p class="goal">🎯 ${esc(room.goal)}</p>` : ''}
      <div class="chips">${room.ais.map(a => `<span class="share-ai-chip" style="${aiVars(a.color)}"><span class="ai-avatar sm">${svgIcon(a.icon)}</span>${esc(a.name)}</span>`).join('')}</div>
      <div class="stats"><span>작업 카드 <b>${total}장</b></span><span>완료 <b>${done}장</b></span><span>진행률 <b>${pct}%</b></span><span>결과물 <b>${room.cards.filter(c => c.result && c.result.trim()).length}건</b></span></div>`;
  }

  async function handleIncomingShare() {
    const m = location.hash.match(/^#room=(.+)$/);
    if (!m) return;
    try {
      let code = m[1];
      try { code = decodeURIComponent(code); } catch { /* keep raw */ }
      const payload = await decodeSharePayload(code);
      const preview = shareToRoom(payload);
      pendingShare = payload;
      // 다른 모달(카드 편집 · 초대 링크 등)이 열려 있었다면 닫고 공유 작업방 모달만 띄웁니다
      $$('.modal-backdrop').forEach(m => { if (m.id !== 'shareImportModal' && !m.hidden) closeModal('#' + m.id); });
      renderSharePreview(preview);
      openModal('#shareImportModal');
    } catch (e) {
      console.warn('[AI Crew Hub] share decode failed', e);
      toast('초대 링크를 읽을 수 없어요 — 링크가 잘리지 않았는지 확인해 주세요', 'error');
      clearHash();
    }
  }

  function importPendingShare() {
    if (!pendingShare) { closeModal('#shareImportModal'); return; }
    let incoming;
    try { incoming = shareToRoom(pendingShare); }
    catch (e) { toast('초대 데이터를 가져올 수 없어요', 'error'); closeModal('#shareImportModal'); return; }
    const sharedUpdatedAt = incoming._sharedUpdatedAt;
    delete incoming._sharedUpdatedAt;
    const existing = state.rooms.find(r => r.id === incoming.id);
    if (existing) {
      if (existing.updatedAt === sharedUpdatedAt) {
        pendingShare = null;
        state.activeRoomId = existing.id;
        closeModal('#shareImportModal');
        saveNow(); renderAll();
        toast('이미 이 작업방이 있어요 — 그대로 열었어요', 'success');
        return;
      }
      incoming.id = uid('room');
      incoming.title = clampStr(incoming.title + ' (공유본)', 120);
    }
    state.rooms.push(incoming);
    state.activeRoomId = incoming.id;
    state.view = 'kanban';
    pendingShare = null;
    closeModal('#shareImportModal');
    saveNow(); renderAll();
    toast('공유받은 작업방을 열었어요!', 'success');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ───────────── JSON export / import ───────────── */
  function exportJson() {
    const data = { app: 'ai-crew-hub', version: APP_VERSION, exportedAt: new Date().toISOString(), activeRoomId: state.activeRoomId, rooms: state.rooms };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const d = new Date();
    const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ai-crew-hub-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    toast('작업방 전체를 JSON 파일로 내보냈어요', 'success');
  }

  function importJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        let incoming = [];
        if (parsed && Array.isArray(parsed.rooms)) incoming = parsed.rooms.map(normalizeRoom).filter(Boolean);
        else if (parsed && typeof parsed === 'object') { const r = normalizeRoom(parsed); if (r) incoming = [r]; }
        if (!incoming.length) { toast('가져올 수 있는 작업방이 없어요 — AI Crew Hub에서 내보낸 JSON인지 확인해 주세요', 'error'); return; }
        let added = 0;
        incoming.forEach(r => {
          if (state.rooms.some(x => x.id === r.id)) { r.id = uid('room'); }
          r.isExample = false;
          state.rooms.push(r); added++;
        });
        state.activeRoomId = incoming[0].id;
        state.view = 'kanban';
        lastRenderedRoomId = null;
        saveNow(); renderAll();
        toast(`작업방 ${added}개를 가져왔어요`, 'success');
      } catch (e) {
        console.warn(e);
        toast('JSON 파일을 읽지 못했어요 — 파일이 손상되지 않았는지 확인해 주세요', 'error');
      }
    };
    reader.onerror = () => toast('파일을 읽지 못했어요', 'error');
    reader.readAsText(file);
  }

  /* ───────────── sidebar (mobile drawer) ───────────── */
  function openSidebar() {
    $('#sidebar').classList.add('open');
    $('#sidebarOverlay').hidden = false;
    $('#menuBtn').setAttribute('aria-expanded', 'true');
  }
  function closeSidebar() {
    $('#sidebar').classList.remove('open');
    $('#sidebarOverlay').hidden = true;
    $('#menuBtn').setAttribute('aria-expanded', 'false');
  }

  /* ───────────── PWA install ───────────── */
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = () => /android/i.test(navigator.userAgent);

  function refreshInstallButton() {
    const btn = $('#installBtn');
    if (isStandalone()) { btn.hidden = true; $('#installBanner').hidden = true; return; }
    btn.hidden = false;
  }
  function initInstall() {
    refreshInstallButton();
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferredInstallPrompt = e;
      refreshInstallButton();
      if (!isStandalone() && !sessionStorage.getItem('ai-crew-hub:banner-dismissed')) $('#installBanner').hidden = false;
    });
    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      $('#installBanner').hidden = true;
      $('#installBtn').hidden = true;
      toast('앱이 설치됐어요! 홈 화면이나 앱 목록에서 열 수 있어요', 'success');
    });
  }
  async function triggerInstall() {
    if (deferredInstallPrompt) {
      const promptEvt = deferredInstallPrompt;
      deferredInstallPrompt = null;
      $('#installBanner').hidden = true;
      promptEvt.prompt();
      try { await promptEvt.userChoice; } catch (e) { /* ignore */ }
      return;
    }
    openInstallGuide();
  }
  function openInstallGuide() {
    const body = $('#installModalBody');
    const current = isIOS() ? 'ios' : isAndroid() ? 'android' : 'desktop';
    const badge = key => current === key ? ' <span class="builtin-tag" style="color:var(--accent);border-color:var(--accent)">지금 이 기기</span>' : '';
    body.innerHTML = `
      <p class="modal-lead">AI Crew Hub는 <b>크롬 앱(PWA)</b>이라 주소창 없이 전체 화면으로 열리고, 한 번 설치하면 <b>오프라인에서도</b> 동작해요. 작업방 데이터는 그대로 이 브라우저에 남아요.</p>
      <div class="install-os-title">🤖 Android · Chrome${badge('android')}</div>
      <ol class="install-steps">
        <li><span class="num">1</span><span>오른쪽 위 <b>⋮</b> 메뉴를 눌러요.</span></li>
        <li><span class="num">2</span><span><b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 골라요.</span></li>
        <li><span class="num">3</span><span><b>설치</b>를 누르면 홈 화면·앱 목록에 아이콘이 생겨요.</span></li>
      </ol>
      <div class="install-os-title">💻 PC · Chrome · Edge${badge('desktop')}</div>
      <ol class="install-steps">
        <li><span class="num">1</span><span>주소창 오른쪽의 <b>설치 아이콘</b>(모니터 + 아래 화살표)을 눌러요.</span></li>
        <li><span class="num">2</span><span>또는 <b>⋮</b> 메뉴 → <b>저장 및 공유</b> → <b>앱으로 설치</b>를 골라요.</span></li>
        <li><span class="num">3</span><span><b>설치</b>를 누르면 독립된 앱 창으로 열려요.</span></li>
      </ol>
      <div class="install-os-title">🍎 iPhone · iPad · Safari${badge('ios')}</div>
      <ol class="install-steps">
        <li><span class="num">1</span><span>Safari 하단(또는 상단)의 <b>공유</b> 버튼(□↑)을 눌러요.</span></li>
        <li><span class="num">2</span><span>목록에서 <b>홈 화면에 추가</b>를 골라요.</span></li>
        <li><span class="num">3</span><span>오른쪽 위 <b>추가</b>를 누르면 홈 화면에 앱 아이콘이 생겨요.</span></li>
      </ol>`;
    openModal('#installModal');
  }

  /* ───────────── event wiring ───────────── */
  function bindEvents() {
    // topbar
    $('#menuBtn').addEventListener('click', () => { $('#sidebar').classList.contains('open') ? closeSidebar() : openSidebar(); });
    $('#sidebarOverlay').addEventListener('click', closeSidebar);
    $('#themeToggle').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(); saveSoon();
    });
    $('#installBtn').addEventListener('click', triggerInstall);
    $('#installBannerBtn').addEventListener('click', triggerInstall);
    $('#installBannerLater').addEventListener('click', () => {
      $('#installBanner').hidden = true;
      try { sessionStorage.setItem('ai-crew-hub:banner-dismissed', '1'); } catch (e) {}
    });
    $('#inviteBtn').addEventListener('click', openInviteModal);
    $('#inviteCopyBtn').addEventListener('click', async () => {
      const link = $('#inviteLink').value;
      const ok = await copyText(link);
      if (ok) {
        toast('초대 링크를 복사했어요 — 어디든 붙여넣어 공유해요', 'success');
        const btn = $('#inviteCopyBtn');
        btn.innerHTML = `${svgIcon('check')}복사됨!`;
        setTimeout(() => { btn.innerHTML = `${svgIcon('copy')}초대 링크 복사`; }, 1800);
        $('#inviteLink').focus(); $('#inviteLink').select();
      } else {
        $('#inviteLink').focus(); $('#inviteLink').select();
        toast('자동 복사가 안 됐어요 — 링크가 선택됐으니 직접 복사해 주세요', 'info');
      }
    });
    $('#inviteShareBtn').addEventListener('click', async () => {
      const link = $('#inviteLink').value;
      try { await navigator.share({ title: `AI Crew Hub — ${activeRoom().title}`, text: '공유받은 AI 작업방을 열어 보세요', url: link }); }
      catch (e) { /* user cancelled */ }
    });

    // sidebar
    $('#roomList').addEventListener('click', e => {
      const btn = e.target.closest('.room-item[data-room-id]');
      if (btn) switchRoom(btn.dataset.roomId);
    });
    $('#newRoomBtn').addEventListener('click', newRoom);
    $('#exportBtn').addEventListener('click', exportJson);
    $('#importBtn').addEventListener('click', () => $('#importInput').click());
    $('#importInput').addEventListener('change', e => { importJsonFile(e.target.files && e.target.files[0]); e.target.value = ''; });

    // hero
    $('#renameRoomBtn').addEventListener('click', renameRoom);
    $('#deleteRoomBtn').addEventListener('click', deleteRoom);
    $('#autoAssignBtn').addEventListener('click', handleAutoAssign);
    $('#goalInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); handleAutoAssign(); } });
    $('#goalInput').addEventListener('input', highlightPresetChip);
    $('#presetRow').addEventListener('click', e => {
      const chip = e.target.closest('.chip[data-preset]');
      if (!chip) return;
      const preset = PRESETS[chip.dataset.preset];
      if (!preset) return;
      const input = $('#goalInput');
      input.value = preset.example;
      highlightPresetChip();
      input.focus();
      const field = input.closest('.goal-field');
      field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake');
    });

    // crew & views
    $('#manageAisBtn').addEventListener('click', () => {
      resetAiForm();
      renderAiManage();
      openModal('#aiModal');
    });
    $$('.view-tab').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
    $('#addCardBtn').addEventListener('click', () => addCard({ status: 'todo' }));
    $('#copyAllBtn').addEventListener('click', async () => {
      const md = buildRoomMarkdown(activeRoom());
      const ok = await copyText(md);
      if (ok) toast('전체 결과를 Markdown으로 복사했어요 — 클로버 등에 붙여넣어 최종 정리를 맡기세요', 'success');
      else toast('복사하지 못했어요 — 전체 결과 탭에서 다시 시도해 주세요', 'error');
    });

    // views (delegated)
    const viewClick = e => {
      const addColBtn = e.target.closest('[data-add-card]');
      if (addColBtn) { addCard({ status: addColBtn.dataset.addCard }); return; }
      const addAiBtn = e.target.closest('[data-add-card-ai]');
      if (addAiBtn) { addCard({ status: 'todo', aiId: addAiBtn.dataset.addCardAi }); return; }
      const reportCopyCard = e.target.closest('[data-report-copy-card]');
      if (reportCopyCard) {
        const card = activeRoom().cards.find(c => c.id === reportCopyCard.dataset.reportCopyCard);
        if (card) { copyText(card.result || '').then(ok => toast(ok ? '이 결과를 복사했어요' : '복사하지 못했어요', ok ? 'success' : 'error')); }
        return;
      }
      if (e.target.closest('#reportCopyBtn')) {
        copyText(buildRoomMarkdown(activeRoom())).then(ok => toast(ok ? '전체 결과를 Markdown으로 복사했어요' : '복사하지 못했어요', ok ? 'success' : 'error'));
        return;
      }
      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        e.stopPropagation();
        const card = activeRoom().cards.find(c => c.id === actionBtn.dataset.cardId);
        if (!card) return;
        const act = actionBtn.dataset.action;
        if (act === 'copy-prompt') copyCardPrompt(card);
        else if (act === 'open-ai') openAiForCard(card);
        else if (act === 'status') setCardStatus(card.id, actionBtn.dataset.to);
        return;
      }
      const cardEl = e.target.closest('.task-card[data-card-id]');
      if (cardEl) openCardModal(cardEl.dataset.cardId);
    };
    $('#viewKanban').addEventListener('click', viewClick);
    $('#viewByAi').addEventListener('click', viewClick);
    $('#viewReport').addEventListener('click', viewClick);
    const keyOpen = e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.target.closest('button, a, input, textarea, select')) return;
      const cardEl = e.target.closest('.task-card[data-card-id]');
      if (cardEl) { e.preventDefault(); openCardModal(cardEl.dataset.cardId); }
    };
    $('#viewKanban').addEventListener('keydown', keyOpen);
    $('#viewByAi').addEventListener('keydown', keyOpen);

    // drag & drop (kanban)
    const kanban = $('#viewKanban');
    kanban.addEventListener('dragstart', e => {
      const cardEl = e.target.closest('.task-card'); if (!cardEl) return;
      dragCardId = cardEl.dataset.cardId;
      e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', dragCardId); } catch (err) {}
      requestAnimationFrame(() => cardEl.classList.add('dragging'));
    });
    kanban.addEventListener('dragend', e => {
      const c = e.target.closest('.task-card'); if (c) c.classList.remove('dragging');
      $$('.kanban-col.drop-target', kanban).forEach(col => col.classList.remove('drop-target'));
      dragCardId = null;
    });
    kanban.addEventListener('dragover', e => {
      const col = e.target.closest('.kanban-col'); if (!col) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (!col.classList.contains('drop-target')) {
        $$('.kanban-col.drop-target', kanban).forEach(c => c.classList.remove('drop-target'));
        col.classList.add('drop-target');
      }
    });
    kanban.addEventListener('dragleave', e => {
      const col = e.target.closest('.kanban-col'); if (!col) return;
      if (!col.contains(e.relatedTarget)) col.classList.remove('drop-target');
    });
    kanban.addEventListener('drop', e => {
      const col = e.target.closest('.kanban-col'); if (!col) return;
      e.preventDefault();
      let id = dragCardId;
      try { if (!id) id = e.dataTransfer.getData('text/plain'); } catch (err) {}
      col.classList.remove('drop-target');
      if (id) setCardStatus(id, col.dataset.col);
    });

    // card modal
    bindCardModal();

    // AI modal
    $('#aiManageList').addEventListener('click', e => {
      const editBtn = e.target.closest('[data-ai-edit]');
      if (editBtn) { startEditAi(editBtn.dataset.aiEdit); return; }
      const delBtn = e.target.closest('[data-ai-delete]');
      if (delBtn) deleteAi(delBtn.dataset.aiDelete);
    });
    $('#aiQuickChips').addEventListener('click', e => {
      const chip = e.target.closest('[data-quick-ai]');
      if (chip && !chip.disabled) addQuickAi(chip.dataset.quickAi);
    });
    $('#aiSwatches').addEventListener('click', e => {
      const sw = e.target.closest('[data-swatch]'); if (!sw) return;
      aiFormColor = sw.dataset.swatch; renderAiFormControls();
    });
    $('#aiColor').addEventListener('input', e => { aiFormColor = e.target.value; renderAiFormControls(); });
    $('#aiIconPicker').addEventListener('click', e => {
      const opt = e.target.closest('[data-icon-opt]'); if (!opt) return;
      aiFormIcon = opt.dataset.iconOpt; renderAiFormControls();
    });
    $('#aiForm').addEventListener('submit', saveAiForm);
    $('#aiFormReset').addEventListener('click', resetAiForm);

    // share import
    $('#shareImportBtn').addEventListener('click', importPendingShare);

    // modals generic close
    document.addEventListener('click', e => {
      const closer = e.target.closest('[data-close-modal]');
      if (closer) {
        const backdrop = closer.closest('.modal-backdrop');
        if (backdrop) closeModal('#' + backdrop.id);
      }
    });
    $$('.modal-backdrop').forEach(bd => {
      bd.addEventListener('mousedown', e => { if (e.target === bd) closeModal('#' + bd.id); });
    });
    $('#inputModalConfirm').addEventListener('click', confirmInputDialog);
    $('#inputModalField').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); confirmInputDialog(); } });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (closeTopModal()) return;
        if ($('#sidebar').classList.contains('open')) closeSidebar();
      }
    });

    // hash share links
    window.addEventListener('hashchange', handleIncomingShare);

    // flush saves when leaving
    window.addEventListener('pagehide', () => { clearTimeout(saveNow._t); try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow._flush(); });
  }

  /* ───────────── service worker ───────────── */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then(reg => {
        reg.addEventListener('updatefound', () => { /* silent background update */ });
      }).catch(err => console.warn('[AI Crew Hub] SW register failed', err));
    });
  }

  /* ───────────── boot ───────────── */
  window.__crewHubErrors = [];
  window.addEventListener('error', e => { try { window.__crewHubErrors.push(String(e.message || e.error || e)); } catch (err) {} });
  window.addEventListener('unhandledrejection', e => { try { window.__crewHubErrors.push('unhandledrejection: ' + String(e.reason)); } catch (err) {} });

  state = loadState();
  hydrateStaticUI();
  bindEvents();
  applyTheme();
  renderAll();
  registerSW();
  initInstall();
  handleIncomingShare();

  // small public hook for debugging / verification
  window.__crewHub = {
    version: '1.0.0',
    getState: () => state,
    storageKey: STORAGE_KEY,
    buildRoomMarkdown: () => buildRoomMarkdown(activeRoom()),
    buildInviteLink: () => buildInviteLink(activeRoom()),
  };
})();
