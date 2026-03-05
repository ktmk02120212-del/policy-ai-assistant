// ===== Policy AI-Assistant : Core Application =====
// 정책 개발 자동화 시스템 v1.0

// ==========================================
// 1. STATE & CONFIG
// ==========================================
const STATE = {
  apiKey: localStorage.getItem('policyAI_apiKey') || '',
  model: localStorage.getItem('policyAI_model') || 'gemini-2.5-flash',
  analysisMode: 'single',
  isRunning: false,
  abortController: null,
  currentQuery: '',
  stepResults: { collect: '', verify: '', insight: '', report: '' },
  chartData: null,
  whitelist: JSON.parse(localStorage.getItem('policyAI_whitelist') || 'null') || [
    { domain: 'kdi.re.kr', name: '한국개발연구원 (KDI)', active: true },
    { domain: 'nars.go.kr', name: '국회입법조사처', active: true },
    { domain: 'oecd.org', name: 'OECD', active: true },
    { domain: 'moef.go.kr', name: '기획재정부', active: true },
    { domain: 'bok.or.kr', name: '한국은행', active: true },
    { domain: 'kostat.go.kr', name: '통계청', active: true },
    { domain: 'nabo.go.kr', name: '국회예산정책처', active: true },
    { domain: 'kipf.re.kr', name: '한국조세재정연구원', active: true },
    { domain: 'korea.kr', name: '대한민국 정책브리핑', active: true },
    { domain: 'moleg.go.kr', name: '법제처', active: true }
  ],
  templates: [
    { name: 'PEST 분석', icon: 'fa-diagram-project', prompt: '다음 정책에 대해 P.E.S.T(정치·경제·사회·기술) 분석을 수행해줘: ' },
    { name: '수혜자/피해자 분석', icon: 'fa-people-arrows', prompt: '다음 정책의 수혜자와 피해자 분석을 해줘. 예상 갈등 요소도 포함해서: ' },
    { name: '해외 벤치마킹', icon: 'fa-globe', prompt: '다음 정책과 유사한 해외(OECD 국가) 사례를 비교 분석해줘: ' },
    { name: '예산 영향 분석', icon: 'fa-coins', prompt: '다음 정책의 예산 소요 및 재정 영향을 분석해줘: ' },
    { name: '법적 검토', icon: 'fa-scale-balanced', prompt: '다음 정책의 법적 근거와 규제 영향을 검토해줘: ' },
    { name: '종합 보고서', icon: 'fa-file-contract', prompt: '다음 정책에 대해 종합 보고서를 작성해줘 (개요, 현황, 문제점, 사례, 제언 포함): ' }
  ],
  alertKeywords: JSON.parse(localStorage.getItem('policyAI_alerts') || '[]'),
  history: JSON.parse(localStorage.getItem('policyAI_history') || '[]')
};

// ==========================================
// 2. INITIALIZATION
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  // Restore saved state
  const apiInput = document.getElementById('apiKeyInput');
  apiInput.value = STATE.apiKey;
  apiInput.addEventListener('input', (e) => {
    STATE.apiKey = e.target.value;
    localStorage.setItem('policyAI_apiKey', STATE.apiKey);
    updateApiKeyStatus();
  });

  const modelSelect = document.getElementById('modelSelect');
  modelSelect.value = STATE.model;
  modelSelect.addEventListener('change', (e) => {
    STATE.model = e.target.value;
    localStorage.setItem('policyAI_model', STATE.model);
  });

  // Setup mobile menu
  document.getElementById('menuToggle').addEventListener('click', toggleSidebar);
  document.getElementById('sidebarOverlay').addEventListener('click', toggleSidebar);

  // Enter key for inputs
  document.getElementById('queryInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) startAnalysis();
  });
  document.getElementById('newSiteInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addWhitelistSite();
  });
  document.getElementById('newAlertKeyword').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addAlertKeyword();
  });

  // Render initial UI
  renderWhitelist();
  renderTemplates();
  renderAlertKeywords();
  renderHistory();
  updateApiKeyStatus();

  // Configure marked
  marked.setOptions({ breaks: true, gfm: true });
});

function updateApiKeyStatus() {
  const el = document.getElementById('apiKeyStatus');
  if (STATE.apiKey) {
    el.innerHTML = '<span class="text-green-400"><i class="fas fa-check-circle mr-1"></i>키가 설정되었습니다</span>';
  } else {
    el.innerHTML = '<span class="text-yellow-400"><i class="fas fa-exclamation-triangle mr-1"></i>API 키를 입력해주세요</span>';
  }
}

// ==========================================
// 3. SIDEBAR UI FUNCTIONS
// ==========================================
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  sidebar.classList.toggle('-translate-x-full');
  overlay.classList.toggle('open');
}

function toggleApiKeyVisibility() {
  const input = document.getElementById('apiKeyInput');
  const icon = document.getElementById('apiKeyEyeIcon');
  if (input.type === 'password') {
    input.type = 'text';
    icon.className = 'fas fa-eye-slash text-sm';
  } else {
    input.type = 'password';
    icon.className = 'fas fa-eye text-sm';
  }
}

// Whitelist
function renderWhitelist() {
  const container = document.getElementById('whitelistContainer');
  container.innerHTML = STATE.whitelist.map((site, i) => `
    <div class="flex items-center gap-2 text-xs py-1 px-2 rounded ${site.active ? 'bg-slate-700' : 'bg-slate-900 opacity-50'}">
      <input type="checkbox" ${site.active ? 'checked' : ''} onchange="toggleWhitelistSite(${i})" class="rounded accent-green-500">
      <span class="flex-1 truncate" title="${site.name}">${site.domain}</span>
      <button onclick="removeWhitelistSite(${i})" class="text-red-400 hover:text-red-300"><i class="fas fa-xmark"></i></button>
    </div>
  `).join('');
  localStorage.setItem('policyAI_whitelist', JSON.stringify(STATE.whitelist));
}

function toggleWhitelistSite(index) {
  STATE.whitelist[index].active = !STATE.whitelist[index].active;
  renderWhitelist();
}

function removeWhitelistSite(index) {
  STATE.whitelist.splice(index, 1);
  renderWhitelist();
}

function addWhitelistSite() {
  const input = document.getElementById('newSiteInput');
  const domain = input.value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!domain) return;
  if (STATE.whitelist.some(s => s.domain === domain)) {
    showToast('이미 등록된 사이트입니다', 'warning');
    return;
  }
  STATE.whitelist.push({ domain, name: domain, active: true });
  input.value = '';
  renderWhitelist();
  showToast(`${domain} 추가됨`, 'success');
}

// Templates
function renderTemplates() {
  const container = document.getElementById('templateContainer');
  container.innerHTML = STATE.templates.map((t, i) => `
    <button onclick="applyTemplate(${i})" class="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 transition-colors text-xs">
      <i class="fas ${t.icon} text-purple-400 w-4 text-center"></i>
      <span>${t.name}</span>
    </button>
  `).join('');
}

function applyTemplate(index) {
  const t = STATE.templates[index];
  const queryInput = document.getElementById('queryInput');
  queryInput.value = t.prompt;
  queryInput.focus();
  showToast(`"${t.name}" 템플릿 적용됨`, 'info');
  // Close sidebar on mobile
  if (window.innerWidth < 1024) toggleSidebar();
}

// Alert Keywords
function renderAlertKeywords() {
  const container = document.getElementById('alertKeywordsContainer');
  if (STATE.alertKeywords.length === 0) {
    container.innerHTML = '<span class="text-xs text-slate-500">등록된 키워드 없음</span>';
    return;
  }
  container.innerHTML = STATE.alertKeywords.map((kw, i) => `
    <span class="inline-flex items-center gap-1 bg-orange-900/40 text-orange-300 text-xs px-2 py-1 rounded-full">
      ${kw}
      <button onclick="removeAlertKeyword(${i})" class="hover:text-white"><i class="fas fa-xmark text-[10px]"></i></button>
    </span>
  `).join('');
}

function addAlertKeyword() {
  const input = document.getElementById('newAlertKeyword');
  const kw = input.value.trim();
  if (!kw) return;
  if (STATE.alertKeywords.includes(kw)) { showToast('이미 등록된 키워드', 'warning'); return; }
  STATE.alertKeywords.push(kw);
  input.value = '';
  localStorage.setItem('policyAI_alerts', JSON.stringify(STATE.alertKeywords));
  renderAlertKeywords();
  showToast(`"${kw}" 키워드 등록됨`, 'success');
}

function removeAlertKeyword(index) {
  STATE.alertKeywords.splice(index, 1);
  localStorage.setItem('policyAI_alerts', JSON.stringify(STATE.alertKeywords));
  renderAlertKeywords();
}

// History
function renderHistory() {
  const container = document.getElementById('historyContainer');
  if (STATE.history.length === 0) {
    container.innerHTML = '<span class="text-xs text-slate-500">저장된 분석 없음</span>';
    return;
  }
  container.innerHTML = STATE.history.slice().reverse().map((h, i) => `
    <button onclick="loadHistory(${STATE.history.length - 1 - i})" class="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 transition-colors text-xs group">
      <i class="fas fa-file-alt text-blue-400 w-4 text-center"></i>
      <div class="flex-1 min-w-0">
        <div class="truncate font-medium">${escapeHtml(h.query)}</div>
        <div class="text-slate-500 text-[10px]">${h.date}</div>
      </div>
      <button onclick="event.stopPropagation();removeHistory(${STATE.history.length - 1 - i})" class="text-red-400 hover:text-red-300 opacity-0 group-hover:opacity-100">
        <i class="fas fa-trash text-[10px]"></i>
      </button>
    </button>
  `).join('');
}

function saveToHistory() {
  if (!STATE.stepResults.report) { showToast('저장할 리포트가 없습니다', 'warning'); return; }
  const entry = {
    query: STATE.currentQuery,
    date: new Date().toLocaleString('ko-KR'),
    results: { ...STATE.stepResults },
    chartData: STATE.chartData
  };
  STATE.history.push(entry);
  // Keep max 50
  if (STATE.history.length > 50) STATE.history = STATE.history.slice(-50);
  localStorage.setItem('policyAI_history', JSON.stringify(STATE.history));
  renderHistory();
  showToast('히스토리에 저장됨', 'success');
}

function loadHistory(index) {
  const h = STATE.history[index];
  if (!h) return;
  STATE.currentQuery = h.query;
  STATE.stepResults = { ...h.results };
  STATE.chartData = h.chartData;
  document.getElementById('queryInput').value = h.query;
  showResults();
  showToast('히스토리 불러오기 완료', 'info');
  if (window.innerWidth < 1024) toggleSidebar();
}

function removeHistory(index) {
  STATE.history.splice(index, 1);
  localStorage.setItem('policyAI_history', JSON.stringify(STATE.history));
  renderHistory();
}

function clearHistory() {
  if (!confirm('모든 분석 히스토리를 삭제하시겠습니까?')) return;
  STATE.history = [];
  localStorage.setItem('policyAI_history', JSON.stringify(STATE.history));
  renderHistory();
  showToast('히스토리 삭제 완료', 'info');
}

// ==========================================
// 4. ANALYSIS MODE
// ==========================================
function setAnalysisMode(mode) {
  STATE.analysisMode = mode;
  const btnSingle = document.getElementById('btnSingleMode');
  const btnCompare = document.getElementById('btnCompareMode');
  const singleArea = document.getElementById('singleInputArea');
  const compareArea = document.getElementById('compareInputArea');

  if (mode === 'single') {
    btnSingle.className = 'flex-1 py-2 rounded-lg text-sm font-semibold bg-primary-600 text-white transition-all';
    btnCompare.className = 'flex-1 py-2 rounded-lg text-sm font-semibold bg-gray-100 text-gray-600 hover:bg-gray-200 transition-all';
    singleArea.classList.remove('hidden');
    compareArea.classList.add('hidden');
  } else {
    btnCompare.className = 'flex-1 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-orange-500 text-white transition-all';
    btnSingle.className = 'flex-1 py-2 rounded-lg text-sm font-semibold bg-gray-100 text-gray-600 hover:bg-gray-200 transition-all';
    compareArea.classList.remove('hidden');
    singleArea.classList.add('hidden');
  }
}

// ==========================================
// 5. GEMINI API COMMUNICATION
// ==========================================
function getActiveSites() {
  return STATE.whitelist.filter(s => s.active).map(s => s.domain);
}

function buildSystemPrompt() {
  const sites = getActiveSites();
  const siteList = sites.map(s => `- ${s}`).join('\n');
  const siteOperators = sites.map(s => `site:${s}`).join(' OR ');

  return `당신은 대한민국 최고의 국가 정책 분석 전문가입니다.

## 핵심 규칙
1. 반드시 Google Search를 통해 최신 정보를 수집하되, 아래 신뢰 사이트의 데이터를 우선 인용하세요.
2. 모든 주장과 데이터 뒤에 반드시 출처 URL을 [출처](URL) 형태로 표기하세요.
3. 확실하지 않은 정보는 "확인 필요"라고 명시하세요.
4. 공공기관의 격식 있는 문체(~함, ~임)를 사용하세요.
5. 영문 자료는 한글로 번역하여 설명하되, 핵심 용어는 원문을 병기하세요. 예: "재정 건전성(Fiscal Soundness)"
6. 통계 수치를 인용할 때는 연도와 출처를 반드시 명시하세요.

## 신뢰 사이트 목록 (우선 참조)
${siteList}

## 검색 시 권장 연산자
${siteOperators}

## 신뢰 등급 체계
- A등급 (최우선): 정부 기관, 국책연구원 (.go.kr, .re.kr)
- B등급 (참고): 공식 언론사, 국제기구 (oecd.org 등)
- C등급 (제외): 일반 블로그, 커뮤니티 → 인용하지 마세요`;
}

async function callGeminiAPI(userPrompt, systemPrompt) {
  if (!STATE.apiKey) throw new Error('API 키가 설정되지 않았습니다. 사이드바에서 API 키를 입력해주세요.');

  // 안정(stable) 버전 모델 ID 사용 — preview 날짜 붙이지 않음
  const modelId = STATE.model === 'gemini-2.5-pro' ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${STATE.apiKey}`;

  STATE.abortController = new AbortController();

  const body = {
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    systemInstruction: { parts: [{ text: systemPrompt }] },
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 16384,
      topP: 0.95
    },
    tools: [{ google_search: {} }]
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: STATE.abortController.signal
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const errMsg = err.error?.message || `API 오류 (${response.status})`;
    const errDetail = `[${response.status}] ${errMsg}\n\n모델: ${modelId}\nURL: ${url.split('?')[0]}`;
    appendErrorLog(errDetail);
    throw new Error(errMsg);
  }

  const data = await response.json();
  const candidate = data.candidates?.[0];

  // 응답이 없거나 차단된 경우 처리
  if (!candidate) {
    const blockReason = data.promptFeedback?.blockReason || '알 수 없음';
    const errMsg = `응답이 비어있습니다. (차단 사유: ${blockReason})`;
    appendErrorLog(errMsg);
    throw new Error(errMsg);
  }

  // finishReason 확인 (SAFETY 등으로 중단된 경우)
  if (candidate.finishReason && candidate.finishReason !== 'STOP' && candidate.finishReason !== 'MAX_TOKENS') {
    const errMsg = `응답이 완료되지 않았습니다. (사유: ${candidate.finishReason})`;
    appendErrorLog(errMsg);
    // 부분 응답이라도 사용 시도
  }

  let text = '';
  if (candidate.content?.parts) {
    // thinking model은 thought 파트와 text 파트가 분리될 수 있음
    text = candidate.content.parts
      .filter(p => p.text !== undefined)
      .map(p => p.text)
      .join('');
  }

  if (!text && candidate.content?.parts) {
    // thought만 있고 text가 없는 경우 thought 사용
    text = candidate.content.parts
      .filter(p => p.thought !== undefined)
      .map(p => p.thought)
      .join('');
  }

  if (!text) {
    appendErrorLog('API 응답에 텍스트 내용이 없습니다. 응답 구조: ' + JSON.stringify(data).substring(0, 500));
    throw new Error('API 응답에 텍스트 내용이 없습니다.');
  }

  // Extract grounding metadata for source links
  let groundingChunks = [];
  if (candidate.groundingMetadata?.groundingChunks) {
    groundingChunks = candidate.groundingMetadata.groundingChunks
      .filter(c => c.web)
      .map(c => ({ title: c.web.title, url: c.web.uri }));
  }

  return { text, groundingChunks };
}

// ==========================================
// 6. 4-STEP HYBRID PIPELINE
// ==========================================
async function startAnalysis() {
  const query = document.getElementById('queryInput').value.trim();
  if (!query) { showToast('분석할 내용을 입력해주세요', 'warning'); return; }
  if (!STATE.apiKey) { showToast('API 키를 먼저 입력해주세요', 'warning'); return; }
  if (STATE.isRunning) return;

  STATE.currentQuery = query;
  STATE.isRunning = true;
  STATE.stepResults = { collect: '', verify: '', insight: '', report: '' };
  STATE.chartData = null;

  toggleAnalysisButtons(true);
  showPipeline();
  resetStepCards();

  const sysPrompt = buildSystemPrompt();
  const sites = getActiveSites();
  const siteQuery = sites.map(s => `site:${s}`).join(' OR ');

  try {
    // STEP 1: Collection
    await runStep(1, '수집 중...', async () => {
      const prompt = `## 1단계: 정책 자료 수집

다음 주제에 대해 Google Search를 사용하여 최신 정책 자료를 수집해주세요.

**분석 주제:** ${query}

**검색 범위:** 다음 신뢰 사이트를 우선 검색하세요: ${siteQuery}

**수집 요구사항:**
1. 최신 정책 보고서, 보도자료, 통계 데이터를 우선 수집
2. 각 자료의 제목, 핵심 내용 요약, 출처 URL을 정리
3. 최소 5개 이상의 관련 자료를 수집
4. 자료별 신뢰도 등급(A/B) 표기
5. 수집 자료를 표 형태로 정리

**출력 형식:**
### 📋 수집 자료 목록
| # | 자료명 | 기관 | 등급 | 핵심내용 | 출처 |
각 자료에 대한 상세 요약도 함께 작성해주세요.`;

      const result = await callGeminiAPI(prompt, sysPrompt);
      STATE.stepResults.collect = formatResultWithSources(result);
      return result;
    });

    if (!STATE.isRunning) return;

    // STEP 2: Verification
    await runStep(2, '검증 중...', async () => {
      const prompt = `## 2단계: 팩트체크 및 검증

아래는 1단계에서 수집한 정책 자료입니다:

${STATE.stepResults.collect}

---

**검증 요구사항:**
1. **Cross-Check:** 수집된 자료 간 상충되는 정보가 있는지 확인
2. **Source Tagging:** 모든 핵심 주장에 근거 원문 출처를 매칭
3. **신뢰 등급:** 
   - A등급 (정부기관/국책연구원): 높은 신뢰
   - B등급 (공식 언론/국제기구): 중간 신뢰
   - C등급 (블로그/커뮤니티): 제외 대상 → 제외 사유 명시
4. **시점 검증:** 데이터의 최신성 확인 (최근 2년 이내 우선)
5. **수치 검증:** 주요 통계 수치가 다른 출처와 일치하는지 확인

**출력 형식:**
### ✅ 검증 결과 요약
### ⚠️ 상충 정보 발견 사항
### 📊 핵심 수치 검증표
### 🚫 제외된 자료 및 사유`;

      const result = await callGeminiAPI(prompt, sysPrompt);
      STATE.stepResults.verify = formatResultWithSources(result);
      return result;
    });

    if (!STATE.isRunning) return;

    // STEP 3: Insight Extraction
    await runStep(3, '분석 중...', async () => {
      const prompt = `## 3단계: 인사이트 추출 및 분석

아래는 1~2단계에서 수집·검증된 정책 자료입니다:

**수집 결과:**
${STATE.stepResults.collect}

**검증 결과:**
${STATE.stepResults.verify}

---

**분석 프레임워크 (모두 수행):**

### 1) P.E.S.T 분석
- **P(정치적):** 정치적 배경, 여야 입장, 입법 동향
- **E(경제적):** 예산 규모, 경제 파급효과, 비용편익
- **S(사회적):** 수혜 대상, 사회적 영향, 여론
- **T(기술적):** 관련 기술 동향, 디지털 전환 요소

### 2) 수혜자/피해자 분석
- 직접 수혜 집단과 규모
- 잠재적 피해 집단과 갈등 요소
- 형평성 분석

### 3) 해외 벤치마킹
- OECD 주요국의 유사 정책 사례 (최소 3개국)
- 성공/실패 요인 비교
- 한국 적용 가능성 평가
- 영문 자료는 한글 번역 + 원문 핵심 용어 병기

### 4) 데이터 시각화용 수치 추출
아래 JSON 형태로 차트에 쓸 수 있는 핵심 수치 데이터를 추출해주세요:
\`\`\`json
{
  "chartTitle": "차트 제목",
  "chartType": "bar 또는 line 또는 pie 또는 doughnut",
  "labels": ["항목1", "항목2", ...],
  "datasets": [
    { "label": "데이터셋 이름", "data": [수치1, 수치2, ...] }
  ]
}
\`\`\`

각 분석 항목의 결과를 상세하게 작성해주세요.`;

      const result = await callGeminiAPI(prompt, sysPrompt);
      STATE.stepResults.insight = formatResultWithSources(result);
      // Try to extract chart data
      extractChartData(result.text);
      return result;
    });

    if (!STATE.isRunning) return;

    // STEP 4: Draft Report
    await runStep(4, '초안 작성 중...', async () => {
      const prompt = `## 4단계: 정책 리포트 초안 작성

아래는 1~3단계의 전체 분석 결과입니다:

**수집:**
${STATE.stepResults.collect}

**검증:**
${STATE.stepResults.verify}

**분석:**
${STATE.stepResults.insight}

---

**리포트 작성 요구사항:**

다음 공공기관 표준 보고서 양식에 맞춰 완성도 높은 정책 보고서 초안을 작성하세요.

### 보고서 구조:
1. **개요** - 배경 및 목적, 분석 범위
2. **현황 및 문제점** - 팩트체크 기반의 현재 상황과 핵심 문제
3. **국내외 사례 분석** - 인사이트 기반의 비교 분석 (표 형태 포함)
4. **정책적 함의 및 제언** - PEST 분석 기반의 종합 결론과 구체적 정책 제안
5. **참고 문헌** - 인용된 모든 자료의 출처 목록

**문체 규칙:**
- 공공기관 공식 문서 문체 사용 (~함, ~임)
- 약어 사용 시 최초 사용 시 풀네임 병기
- 영문 용어는 한글 번역 + 원문 병기
- 모든 수치에 연도와 출처 표기

보고서 제목: "${query}" 정책 분석 보고서`;

      const result = await callGeminiAPI(prompt, sysPrompt);
      STATE.stepResults.report = formatResultWithSources(result);
      return result;
    });

    // All steps complete
    showResults();
    showToast('🎉 4단계 분석이 모두 완료되었습니다!', 'success');
    checkAlertKeywords(query);

  } catch (error) {
    if (error.name === 'AbortError') {
      showToast('분석이 중지되었습니다', 'info');
    } else {
      showToast(`오류: ${error.message}`, 'error');
      appendErrorLog(`분석 중 오류: ${error.message}`);
    }
  } finally {
    STATE.isRunning = false;
    toggleAnalysisButtons(false);
  }
}

// Compare Analysis
async function startCompareAnalysis() {
  const queryA = document.getElementById('compareInputA').value.trim();
  const queryB = document.getElementById('compareInputB').value.trim();
  if (!queryA || !queryB) { showToast('두 정책 모두 입력해주세요', 'warning'); return; }
  if (!STATE.apiKey) { showToast('API 키를 먼저 입력해주세요', 'warning'); return; }
  if (STATE.isRunning) return;

  STATE.currentQuery = `[비교분석] ${queryA} vs ${queryB}`;
  STATE.isRunning = true;
  STATE.stepResults = { collect: '', verify: '', insight: '', report: '' };
  STATE.chartData = null;

  toggleAnalysisButtons(true);
  showPipeline();
  resetStepCards();

  const sysPrompt = buildSystemPrompt();
  const sites = getActiveSites();
  const siteQuery = sites.map(s => `site:${s}`).join(' OR ');

  try {
    // Step 1: Collect both
    await runStep(1, '양측 정책 수집 중...', async () => {
      const prompt = `## 비교 분석 1단계: 두 정책의 자료 수집

Google Search를 사용하여 아래 두 정책에 대한 최신 자료를 각각 수집해주세요.

**정책 A:** ${queryA}
**정책 B:** ${queryB}

검색 우선 대상: ${siteQuery}

각 정책별로 최소 3개 이상의 자료를 수집하고, 자료명/기관/등급/핵심내용/출처를 표 형태로 정리해주세요.`;
      const result = await callGeminiAPI(prompt, sysPrompt);
      STATE.stepResults.collect = formatResultWithSources(result);
      return result;
    });
    if (!STATE.isRunning) return;

    // Step 2: Verify
    await runStep(2, '양측 정책 검증 중...', async () => {
      const prompt = `## 비교 분석 2단계: 팩트체크

수집 결과:\n${STATE.stepResults.collect}\n\n두 정책 모두에 대해 팩트체크를 수행하세요. 상충 정보, 수치 검증, 신뢰도 등급을 확인하세요.`;
      const result = await callGeminiAPI(prompt, sysPrompt);
      STATE.stepResults.verify = formatResultWithSources(result);
      return result;
    });
    if (!STATE.isRunning) return;

    // Step 3: Comparative Insight
    await runStep(3, '비교 분석 중...', async () => {
      const prompt = `## 비교 분석 3단계: 비교 인사이트 추출

수집 결과:\n${STATE.stepResults.collect}\n검증 결과:\n${STATE.stepResults.verify}

---

다음 항목별로 두 정책을 비교 분석해주세요:

1. **비교표** (표 형태): 목적, 대상, 예산, 기대효과, 한계점
2. **P.E.S.T 비교**: 각 정책의 정치/경제/사회/기술적 차이
3. **수혜자 비교**: 각 정책의 수혜 집단 차이
4. **해외 유사 사례 비교**
5. **시너지 가능성**: 두 정책을 결합하면 어떤 효과가 있는지

차트용 비교 데이터를 JSON으로도 추출해주세요:
\`\`\`json
{
  "chartTitle": "정책 A vs B 비교",
  "chartType": "bar",
  "labels": ["항목1", "항목2", ...],
  "datasets": [
    { "label": "${queryA}", "data": [...] },
    { "label": "${queryB}", "data": [...] }
  ]
}
\`\`\``;
      const result = await callGeminiAPI(prompt, sysPrompt);
      STATE.stepResults.insight = formatResultWithSources(result);
      extractChartData(result.text);
      return result;
    });
    if (!STATE.isRunning) return;

    // Step 4: Comparative Report
    await runStep(4, '비교 보고서 작성 중...', async () => {
      const prompt = `## 비교 분석 4단계: 비교 정책 보고서 초안

전체 분석:\n${STATE.stepResults.collect}\n${STATE.stepResults.verify}\n${STATE.stepResults.insight}

---

"${queryA} vs ${queryB}" 비교 정책 보고서를 공공기관 표준 양식으로 작성하세요:

1. 개요 (비교 배경 및 목적)
2. 각 정책 현황 및 문제점
3. 정책 비교 분석표 (핵심 차이점)
4. 국내외 사례 비교
5. 종합 제언 (어떤 정책이 더 효과적인지, 결합 가능성)
6. 참고 문헌

문체: 공공기관 공식 문서 (~함, ~임)
영문 용어는 한글 번역 + 원문 병기`;
      const result = await callGeminiAPI(prompt, sysPrompt);
      STATE.stepResults.report = formatResultWithSources(result);
      return result;
    });

    showResults();
    showToast('🎉 비교 분석이 완료되었습니다!', 'success');

  } catch (error) {
    if (error.name === 'AbortError') {
      showToast('분석이 중지되었습니다', 'info');
    } else {
      showToast(`오류: ${error.message}`, 'error');
      appendErrorLog(`비교 분석 중 오류: ${error.message}`);
    }
  } finally {
    STATE.isRunning = false;
    toggleAnalysisButtons(false);
  }
}

function stopAnalysis() {
  STATE.isRunning = false;
  if (STATE.abortController) STATE.abortController.abort();
}

// Rerun individual step
async function rerunStep(stepNum) {
  if (STATE.isRunning) return;
  if (!STATE.currentQuery) { showToast('먼저 분석을 실행해주세요', 'warning'); return; }

  const stepNames = { 1: '수집', 2: '검증', 3: '분석', 4: '초안' };
  if (!confirm(`${stepNames[stepNum]} 단계를 다시 실행하시겠습니까?`)) return;

  STATE.isRunning = true;
  toggleAnalysisButtons(true);

  const sysPrompt = buildSystemPrompt();
  const sites = getActiveSites();
  const siteQuery = sites.map(s => `site:${s}`).join(' OR ');

  try {
    const stepPrompts = {
      1: `주제 "${STATE.currentQuery}"에 대해 1단계(수집)를 다시 수행해주세요. 신뢰 사이트(${siteQuery})에서 최신 정책 자료를 수집해주세요.`,
      2: `수집 결과:\n${STATE.stepResults.collect}\n\n이 자료에 대해 2단계(팩트체크/검증)를 수행해주세요.`,
      3: `수집:\n${STATE.stepResults.collect}\n검증:\n${STATE.stepResults.verify}\n\n3단계(PEST분석, 수혜자분석, 벤치마킹)를 수행해주세요. 차트 JSON 포함.`,
      4: `전체 분석:\n${STATE.stepResults.collect}\n${STATE.stepResults.verify}\n${STATE.stepResults.insight}\n\n4단계 공공기관 표준 보고서를 작성해주세요.`
    };

    await runStep(stepNum, `${stepNames[stepNum]} 재실행 중...`, async () => {
      const result = await callGeminiAPI(stepPrompts[stepNum], sysPrompt);
      const key = ['collect', 'verify', 'insight', 'report'][stepNum - 1];
      STATE.stepResults[key] = formatResultWithSources(result);
      if (stepNum === 3) extractChartData(result.text);
      return result;
    });

    showResults();
    showToast(`${stepNames[stepNum]} 단계 재실행 완료`, 'success');
  } catch (error) {
    showToast(`오류: ${error.message}`, 'error');
  } finally {
    STATE.isRunning = false;
    toggleAnalysisButtons(false);
  }
}

// ==========================================
// 7. STEP EXECUTION HELPER
// ==========================================
async function runStep(stepNum, statusText, fn) {
  updateStepCard(stepNum, 'active', statusText);
  try {
    const result = await fn();
    updateStepCard(stepNum, 'completed', '완료');
    // Show intermediate result
    const keys = ['collect', 'verify', 'insight', 'report'];
    const tabKey = keys[stepNum - 1];
    renderStepResult(tabKey, STATE.stepResults[tabKey]);
    showResultTab(tabKey);
    document.getElementById('resultsSection').classList.remove('hidden');
    return result;
  } catch (error) {
    updateStepCard(stepNum, 'error', '오류');
    throw error;
  }
}

function updateStepCard(stepNum, status, text) {
  const card = document.getElementById(`step${stepNum}Card`);
  const icon = document.getElementById(`step${stepNum}Icon`);
  const statusEl = document.getElementById(`step${stepNum}Status`);

  card.className = 'step-card bg-white rounded-xl p-4 border-2 text-center cursor-pointer hover:border-primary-300 transition-all';

  if (status === 'active') {
    card.classList.add('active');
    icon.className = 'w-10 h-10 mx-auto rounded-full bg-primary-100 flex items-center justify-center text-primary-600 mb-2';
    statusEl.innerHTML = `<span class="text-primary-500 pulse-dot">${text}</span>`;
  } else if (status === 'completed') {
    card.classList.add('completed');
    card.style.borderColor = '#22c55e';
    icon.className = 'w-10 h-10 mx-auto rounded-full bg-green-100 flex items-center justify-center text-green-600 mb-2';
    statusEl.innerHTML = '<span class="text-green-500"><i class="fas fa-check mr-1"></i>완료</span>';
  } else if (status === 'error') {
    card.style.borderColor = '#ef4444';
    icon.className = 'w-10 h-10 mx-auto rounded-full bg-red-100 flex items-center justify-center text-red-600 mb-2';
    statusEl.innerHTML = '<span class="text-red-500"><i class="fas fa-xmark mr-1"></i>오류</span>';
  }
}

function resetStepCards() {
  for (let i = 1; i <= 4; i++) {
    const card = document.getElementById(`step${i}Card`);
    const icon = document.getElementById(`step${i}Icon`);
    const status = document.getElementById(`step${i}Status`);
    card.className = 'step-card bg-white rounded-xl p-4 border-2 border-gray-100 text-center cursor-pointer hover:border-primary-300 transition-all';
    card.style.borderColor = '';
    icon.className = 'w-10 h-10 mx-auto rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-2';
    status.innerHTML = '<span class="text-gray-400">대기</span>';
  }
}

// ==========================================
// 8. RESULTS RENDERING
// ==========================================
function formatResultWithSources(result) {
  let text = result.text;
  if (result.groundingChunks && result.groundingChunks.length > 0) {
    text += '\n\n---\n### 📎 참고 출처 (Google Search Grounding)\n';
    result.groundingChunks.forEach((c, i) => {
      text += `${i + 1}. [${c.title || '출처'}](${c.url})\n`;
    });
  }
  return text;
}

function renderStepResult(key, markdown) {
  const el = document.getElementById(`result${key.charAt(0).toUpperCase() + key.slice(1)}`);
  if (!el) return;
  el.innerHTML = marked.parse(markdown || '*결과 없음*');
  el.classList.add('fade-in');
}

function showResults() {
  document.getElementById('pipelineSection').classList.remove('hidden');
  document.getElementById('resultsSection').classList.remove('hidden');
  document.getElementById('actionButtons').classList.remove('hidden');

  renderStepResult('collect', STATE.stepResults.collect);
  renderStepResult('verify', STATE.stepResults.verify);
  renderStepResult('insight', STATE.stepResults.insight);
  renderStepResult('report', STATE.stepResults.report);
  showResultTab('report');

  // Render chart if available
  if (STATE.chartData) renderChart(STATE.chartData);
}

function showResultTab(tabName) {
  const tabs = ['collect', 'verify', 'insight', 'report', 'chart'];
  const tabIds = { collect: 'tabCollect', verify: 'tabVerify', insight: 'tabInsight', report: 'tabReport', chart: 'tabChart' };
  const resultIds = { collect: 'resultCollect', verify: 'resultVerify', insight: 'resultInsight', report: 'resultReport', chart: 'resultChart' };

  tabs.forEach(t => {
    const tab = document.getElementById(tabIds[t]);
    const result = document.getElementById(resultIds[t]);
    if (t === tabName) {
      tab.className = 'flex-1 min-w-[100px] px-4 py-3 text-sm font-semibold text-primary-600 bg-primary-50 border-b-2 border-primary-500 whitespace-nowrap';
      result.classList.remove('hidden');
    } else {
      tab.className = 'flex-1 min-w-[100px] px-4 py-3 text-sm font-semibold text-gray-500 hover:bg-gray-50 whitespace-nowrap';
      result.classList.add('hidden');
    }
  });
}

function showPipeline() {
  document.getElementById('pipelineSection').classList.remove('hidden');
}

function toggleAnalysisButtons(running) {
  const startBtn = document.getElementById('btnStartAnalysis');
  const stopBtn = document.getElementById('btnStopAnalysis');
  if (running) {
    startBtn.style.display = 'none';
    stopBtn.style.display = 'inline-flex';
  } else {
    startBtn.style.display = 'inline-flex';
    stopBtn.style.display = 'none';
  }
  const compareBtn = document.getElementById('btnStartCompare');
  if (compareBtn) compareBtn.disabled = running;
}

// ==========================================
// 9. CHART GENERATION
// ==========================================
function extractChartData(text) {
  try {
    const jsonMatch = text.match(/```json\s*([\s\S]*?)```/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[1]);
      if (parsed.labels && parsed.datasets) {
        STATE.chartData = parsed;
      }
    }
  } catch (e) {
    console.log('Chart data extraction failed:', e);
  }
}

let chartInstance = null;

function renderChart(data) {
  const canvas = document.getElementById('policyChart');
  const placeholder = document.getElementById('chartPlaceholder');
  if (!canvas || !data) return;

  placeholder.classList.add('hidden');
  canvas.style.display = 'block';

  if (chartInstance) chartInstance.destroy();

  const colors = [
    'rgba(59,130,246,0.7)', 'rgba(249,115,22,0.7)', 'rgba(34,197,94,0.7)',
    'rgba(168,85,247,0.7)', 'rgba(236,72,153,0.7)', 'rgba(20,184,166,0.7)',
    'rgba(245,158,11,0.7)', 'rgba(99,102,241,0.7)'
  ];
  const borderColors = colors.map(c => c.replace('0.7', '1'));

  const datasets = data.datasets.map((ds, i) => ({
    ...ds,
    backgroundColor: data.chartType === 'pie' || data.chartType === 'doughnut' ? colors : colors[i % colors.length],
    borderColor: data.chartType === 'pie' || data.chartType === 'doughnut' ? borderColors : borderColors[i % borderColors.length],
    borderWidth: 2,
    borderRadius: data.chartType === 'bar' ? 6 : 0,
    tension: 0.3
  }));

  chartInstance = new Chart(canvas, {
    type: data.chartType || 'bar',
    data: { labels: data.labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: { display: true, text: data.chartTitle || '정책 분석 차트', font: { size: 14, family: 'Noto Sans KR' } },
        legend: { position: 'bottom', labels: { font: { family: 'Noto Sans KR' } } }
      },
      scales: data.chartType === 'pie' || data.chartType === 'doughnut' ? {} : {
        y: { beginAtZero: true, ticks: { font: { family: 'Noto Sans KR' } } },
        x: { ticks: { font: { family: 'Noto Sans KR' } } }
      }
    }
  });
}

// ==========================================
// 10. EXPORT FUNCTIONS
// ==========================================
function copyToClipboard() {
  const report = STATE.stepResults.report;
  if (!report) { showToast('복사할 리포트가 없습니다', 'warning'); return; }
  navigator.clipboard.writeText(report).then(() => {
    showToast('리포트가 클립보드에 복사되었습니다', 'success');
  }).catch(() => {
    // Fallback
    const textarea = document.createElement('textarea');
    textarea.value = report;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast('리포트가 클립보드에 복사되었습니다', 'success');
  });
}

async function downloadWord() {
  const report = STATE.stepResults.report;
  if (!report) { showToast('다운로드할 리포트가 없습니다', 'warning'); return; }

  try {
    const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle } = docx;

    const lines = report.split('\n');
    const children = [];

    // Title
    children.push(new Paragraph({
      children: [new TextRun({ text: STATE.currentQuery + ' 정책 분석 보고서', bold: true, size: 32, font: 'Malgun Gothic' })],
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 }
    }));

    // Date
    children.push(new Paragraph({
      children: [new TextRun({ text: `작성일: ${new Date().toLocaleDateString('ko-KR')}`, size: 20, color: '888888', font: 'Malgun Gothic' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 }
    }));

    // Separator
    children.push(new Paragraph({
      border: { bottom: { color: '3b82f6', space: 1, style: BorderStyle.SINGLE, size: 6 } },
      spacing: { after: 300 }
    }));

    // Parse markdown lines into paragraphs
    for (const line of lines) {
      if (line.startsWith('### ')) {
        children.push(new Paragraph({
          children: [new TextRun({ text: line.replace(/^###\s*/, '').replace(/\*\*/g, ''), bold: true, size: 24, font: 'Malgun Gothic', color: '1e40af' })],
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 200, after: 100 }
        }));
      } else if (line.startsWith('## ')) {
        children.push(new Paragraph({
          children: [new TextRun({ text: line.replace(/^##\s*/, '').replace(/\*\*/g, ''), bold: true, size: 28, font: 'Malgun Gothic', color: '1e3a8a' })],
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 300, after: 150 }
        }));
      } else if (line.startsWith('# ')) {
        children.push(new Paragraph({
          children: [new TextRun({ text: line.replace(/^#\s*/, '').replace(/\*\*/g, ''), bold: true, size: 32, font: 'Malgun Gothic', color: '1e3a8a' })],
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 400, after: 200 }
        }));
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        children.push(new Paragraph({
          children: [new TextRun({ text: line.replace(/^[-*]\s*/, '').replace(/\*\*/g, ''), size: 22, font: 'Malgun Gothic' })],
          bullet: { level: 0 },
          spacing: { after: 50 }
        }));
      } else if (line.match(/^\d+\.\s/)) {
        children.push(new Paragraph({
          children: [new TextRun({ text: line.replace(/\*\*/g, ''), size: 22, font: 'Malgun Gothic' })],
          spacing: { after: 50 }
        }));
      } else if (line.startsWith('|')) {
        // Table rows → plain text for simplicity
        const cleaned = line.replace(/\|/g, ' | ').replace(/\*\*/g, '').trim();
        children.push(new Paragraph({
          children: [new TextRun({ text: cleaned, size: 20, font: 'Malgun Gothic' })],
          spacing: { after: 30 }
        }));
      } else if (line.startsWith('---')) {
        children.push(new Paragraph({
          border: { bottom: { color: 'cccccc', space: 1, style: BorderStyle.SINGLE, size: 2 } },
          spacing: { after: 200 }
        }));
      } else if (line.trim()) {
        // Regular paragraph - handle bold markers
        const parts = line.split(/\*\*(.*?)\*\*/);
        const runs = [];
        parts.forEach((part, idx) => {
          if (idx % 2 === 1) {
            runs.push(new TextRun({ text: part, bold: true, size: 22, font: 'Malgun Gothic' }));
          } else if (part) {
            runs.push(new TextRun({ text: part, size: 22, font: 'Malgun Gothic' }));
          }
        });
        if (runs.length > 0) {
          children.push(new Paragraph({ children: runs, spacing: { after: 80 }, indent: { firstLine: 0 } }));
        }
      }
    }

    const doc = new Document({
      sections: [{ properties: { page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } }, children }]
    });

    const blob = await Packer.toBlob(doc);
    const fileName = `${STATE.currentQuery.replace(/[^가-힣a-zA-Z0-9\s]/g, '').substring(0, 30)}_정책보고서_${new Date().toISOString().slice(0, 10)}.docx`;
    saveAs(blob, fileName);
    showToast('Word 파일이 다운로드되었습니다', 'success');
  } catch (error) {
    console.error('Word 다운로드 오류:', error);
    showToast('Word 다운로드 실패. 클립보드 복사를 이용해주세요.', 'error');
  }
}

// ==========================================
// 11. ALERT KEYWORDS CHECK
// ==========================================
function checkAlertKeywords(query) {
  const matched = STATE.alertKeywords.filter(kw => query.includes(kw) || STATE.stepResults.report.includes(kw));
  if (matched.length > 0) {
    showToast(`🔔 등록된 키워드 매칭: ${matched.join(', ')}`, 'info');
  }
}

// ==========================================
// 12. UTILITY FUNCTIONS
// ==========================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const colors = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    warning: 'bg-yellow-500',
    info: 'bg-primary-500'
  };
  const icons = {
    success: 'fa-check-circle',
    error: 'fa-exclamation-circle',
    warning: 'fa-exclamation-triangle',
    info: 'fa-info-circle'
  };

  const toast = document.createElement('div');
  toast.className = `toast ${colors[type]} text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 text-sm max-w-sm`;
  toast.innerHTML = `<i class="fas ${icons[type]}"></i><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    if (toast.parentNode) toast.parentNode.removeChild(toast);
  }, 3000);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ==========================================
// 13. ERROR LOG PANEL
// ==========================================
function appendErrorLog(message) {
  const timestamp = new Date().toLocaleTimeString('ko-KR');
  const logEntry = `[${timestamp}] ${message}`;
  
  // Console에도 출력
  console.error('[Policy AI Error]', message);
  
  // 에러 로그 패널이 없으면 생성
  let panel = document.getElementById('errorLogPanel');
  if (!panel) {
    const container = document.querySelector('.max-w-6xl');
    if (!container) return;
    
    panel = document.createElement('div');
    panel.id = 'errorLogPanel';
    panel.className = 'bg-red-50 border-2 border-red-200 rounded-2xl p-4 mt-4 fade-in';
    panel.innerHTML = `
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-sm font-bold text-red-700 flex items-center gap-2">
          <i class="fas fa-triangle-exclamation"></i> 오류 로그
        </h3>
        <div class="flex gap-2">
          <button onclick="document.getElementById('errorLogContent').textContent=''" class="text-xs text-red-400 hover:text-red-600"><i class="fas fa-eraser mr-1"></i>지우기</button>
          <button onclick="document.getElementById('errorLogPanel').remove()" class="text-xs text-red-400 hover:text-red-600"><i class="fas fa-xmark mr-1"></i>닫기</button>
        </div>
      </div>
      <pre id="errorLogContent" class="text-xs text-red-600 bg-red-100 rounded-lg p-3 max-h-48 overflow-y-auto whitespace-pre-wrap font-mono"></pre>
      <p class="text-xs text-red-400 mt-2"><i class="fas fa-info-circle mr-1"></i>API 키가 올바른지, Google AI Studio에서 Search 기능이 활성화되어 있는지 확인하세요.</p>
    `;
    container.appendChild(panel);
  }
  
  const content = document.getElementById('errorLogContent');
  if (content) {
    content.textContent += (content.textContent ? '\n\n' : '') + logEntry;
    content.scrollTop = content.scrollHeight;
  }
}
