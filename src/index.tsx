import { Hono } from 'hono'

const app = new Hono()

app.get('/', (c) => {
  return c.html(`<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Policy AI-Assistant | 정책 개발 자동화 시스템</title>
  <link rel="icon" type="image/svg+xml" href="/static/favicon.svg">
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            primary: { 50:'#eff6ff',100:'#dbeafe',200:'#bfdbfe',300:'#93c5fd',400:'#60a5fa',500:'#3b82f6',600:'#2563eb',700:'#1d4ed8',800:'#1e40af',900:'#1e3a8a' },
            slate: { 750:'#293548' }
          }
        }
      }
    }
  </script>
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.0/css/all.min.css" rel="stylesheet">
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/file-saver@2.0.5/dist/FileSaver.min.js"></script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;600;700&display=swap');
    * { font-family: 'Noto Sans KR', sans-serif; }
    .sidebar-scroll::-webkit-scrollbar { width: 4px; }
    .sidebar-scroll::-webkit-scrollbar-thumb { background: #475569; border-radius: 4px; }
    .prose h1 { font-size:1.5rem; font-weight:700; margin:1rem 0 0.5rem; color:#1e3a8a; }
    .prose h2 { font-size:1.25rem; font-weight:600; margin:1rem 0 0.5rem; color:#1e40af; }
    .prose h3 { font-size:1.1rem; font-weight:600; margin:0.75rem 0 0.3rem; color:#2563eb; }
    .prose p { margin:0.4rem 0; line-height:1.8; }
    .prose ul, .prose ol { margin:0.4rem 0 0.4rem 1.5rem; }
    .prose li { margin:0.2rem 0; line-height:1.7; }
    .prose table { width:100%; border-collapse:collapse; margin:0.75rem 0; font-size:0.9rem; }
    .prose th { background:#eff6ff; padding:0.5rem; border:1px solid #bfdbfe; font-weight:600; text-align:left; }
    .prose td { padding:0.5rem; border:1px solid #e2e8f0; }
    .prose a { color:#2563eb; text-decoration:underline; }
    .prose blockquote { border-left:4px solid #3b82f6; padding:0.5rem 1rem; margin:0.5rem 0; background:#f8fafc; }
    .prose code { background:#f1f5f9; padding:0.1rem 0.3rem; border-radius:3px; font-size:0.85em; }
    .prose pre { background:#1e293b; color:#e2e8f0; padding:1rem; border-radius:8px; overflow-x:auto; }
    .prose pre code { background:none; color:inherit; }
    .step-card { transition: all 0.3s ease; }
    .step-card.active { box-shadow: 0 0 0 2px #3b82f6, 0 4px 12px rgba(59,130,246,0.2); }
    .step-card.completed { border-color: #22c55e; }
    .pulse-dot { animation: pulse 1.5s infinite; }
    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
    .fade-in { animation: fadeIn 0.4s ease-in; }
    @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
    .sidebar-overlay { display:none; }
    @media(max-width:1023px) {
      .sidebar-overlay.open { display:block; position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:40; }
    }
    .chart-container { position:relative; height:280px; width:100%; }
    .toast { animation: slideIn 0.3s ease, fadeOut 0.3s ease 2.7s; }
    @keyframes slideIn { from{transform:translateX(100%);opacity:0} to{transform:translateX(0);opacity:1} }
    @keyframes fadeOut { from{opacity:1} to{opacity:0} }
  </style>
</head>
<body class="bg-gray-50 min-h-screen">
  <!-- Toast Container -->
  <div id="toastContainer" class="fixed top-4 right-4 z-50 flex flex-col gap-2"></div>

  <!-- Mobile Header -->
  <div class="lg:hidden fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-30 px-4 py-3 flex items-center justify-between">
    <button id="menuToggle" class="text-gray-600 hover:text-primary-600">
      <i class="fas fa-bars text-xl"></i>
    </button>
    <h1 class="text-sm font-bold text-primary-700"><i class="fas fa-landmark mr-1"></i> Policy AI-Assistant</h1>
    <div class="w-8"></div>
  </div>

  <!-- Sidebar Overlay -->
  <div id="sidebarOverlay" class="sidebar-overlay z-40"></div>

  <div class="flex min-h-screen">
    <!-- Sidebar -->
    <aside id="sidebar" class="fixed lg:sticky top-0 left-0 h-screen w-80 bg-slate-800 text-white z-50 transform -translate-x-full lg:translate-x-0 transition-transform duration-300 flex flex-col">
      <div class="p-5 border-b border-slate-700">
        <h1 class="text-lg font-bold flex items-center gap-2">
          <i class="fas fa-landmark text-primary-400"></i>
          <span>Policy AI-Assistant</span>
        </h1>
        <p class="text-xs text-slate-400 mt-1">정책 개발 자동화 시스템 v1.0</p>
      </div>
      <div class="flex-1 overflow-y-auto sidebar-scroll p-4 space-y-5">
        <!-- API Key -->
        <div>
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <i class="fas fa-key text-yellow-400"></i> API 키
          </label>
          <div class="mt-2 relative">
            <input id="apiKeyInput" type="password" placeholder="Google AI Studio API Key" 
              class="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 pr-10">
            <button onclick="toggleApiKeyVisibility()" class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
              <i id="apiKeyEyeIcon" class="fas fa-eye text-sm"></i>
            </button>
          </div>
          <div id="apiKeyStatus" class="mt-1 text-xs text-slate-500"></div>
        </div>

        <!-- Model Selection -->
        <div>
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <i class="fas fa-microchip text-cyan-400"></i> 모델 선택
          </label>
          <select id="modelSelect" class="mt-2 w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-primary-500">
            <option value="gemini-2.5-flash" selected>Gemini 2.5 Flash (기본 - 빠른 분석)</option>
            <option value="gemini-2.5-pro">Gemini 2.5 Pro (심층 분석)</option>
          </select>
        </div>

        <!-- Whitelist -->
        <div>
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <i class="fas fa-shield-halved text-green-400"></i> 신뢰 사이트
          </label>
          <div id="whitelistContainer" class="mt-2 space-y-1 max-h-40 overflow-y-auto sidebar-scroll"></div>
          <div class="mt-2 flex gap-1">
            <input id="newSiteInput" type="text" placeholder="도메인 추가 (예: kdi.re.kr)" 
              class="flex-1 bg-slate-700 border border-slate-600 rounded-lg px-2 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-primary-500">
            <button onclick="addWhitelistSite()" class="bg-primary-600 hover:bg-primary-700 text-white px-2 py-1.5 rounded-lg text-xs"><i class="fas fa-plus"></i></button>
          </div>
        </div>

        <!-- Prompt Templates -->
        <div>
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <i class="fas fa-wand-magic-sparkles text-purple-400"></i> 분석 템플릿
          </label>
          <div class="mt-2 space-y-1" id="templateContainer"></div>
        </div>

        <!-- Keyword Alerts -->
        <div>
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <i class="fas fa-bell text-orange-400"></i> 키워드 알림
          </label>
          <div id="alertKeywordsContainer" class="mt-2 flex flex-wrap gap-1"></div>
          <div class="mt-2 flex gap-1">
            <input id="newAlertKeyword" type="text" placeholder="관심 키워드 등록" 
              class="flex-1 bg-slate-700 border border-slate-600 rounded-lg px-2 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-primary-500">
            <button onclick="addAlertKeyword()" class="bg-orange-600 hover:bg-orange-700 text-white px-2 py-1.5 rounded-lg text-xs"><i class="fas fa-plus"></i></button>
          </div>
        </div>

        <!-- History -->
        <div>
          <label class="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <i class="fas fa-clock-rotate-left text-blue-400"></i> 분석 히스토리
          </label>
          <div id="historyContainer" class="mt-2 space-y-1 max-h-48 overflow-y-auto sidebar-scroll"></div>
          <button onclick="clearHistory()" class="mt-2 text-xs text-red-400 hover:text-red-300"><i class="fas fa-trash mr-1"></i>전체 삭제</button>
        </div>
      </div>
      <!-- Sidebar Footer -->
      <div class="p-4 border-t border-slate-700 text-xs text-slate-500 text-center">
        Powered by Gemini AI & Google Search
      </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 lg:ml-0 mt-14 lg:mt-0">
      <div class="max-w-6xl mx-auto p-4 lg:p-6 space-y-5">
        <!-- Header -->
        <div class="bg-gradient-to-r from-primary-700 to-primary-900 rounded-2xl p-6 text-white shadow-lg">
          <h2 class="text-xl lg:text-2xl font-bold flex items-center gap-2">
            <i class="fas fa-robot"></i> 정책 분석 시작하기
          </h2>
          <p class="text-primary-200 text-sm mt-1">키워드를 입력하면 AI가 수집 → 검증 → 분석 → 리포트 초안까지 자동으로 완성합니다</p>
        </div>

        <!-- Analysis Mode Toggle -->
        <div class="flex items-center gap-3 bg-white rounded-xl p-3 shadow-sm border border-gray-100">
          <button id="btnSingleMode" onclick="setAnalysisMode('single')" class="flex-1 py-2 rounded-lg text-sm font-semibold bg-primary-600 text-white transition-all">
            <i class="fas fa-search mr-1"></i> 단일 분석
          </button>
          <button id="btnCompareMode" onclick="setAnalysisMode('compare')" class="flex-1 py-2 rounded-lg text-sm font-semibold bg-gray-100 text-gray-600 hover:bg-gray-200 transition-all">
            <i class="fas fa-code-compare mr-1"></i> 비교 분석
          </button>
        </div>

        <!-- Input Area (Single) -->
        <div id="singleInputArea" class="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <label class="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <i class="fas fa-magnifying-glass text-primary-500"></i> 분석할 정책 키워드 또는 질문
          </label>
          <textarea id="queryInput" rows="3" placeholder="예: 2026년 청년 주거 지원 정책의 현황과 문제점을 분석하고 개선안을 제안해줘"
            class="mt-2 w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 resize-none"></textarea>
          <div class="mt-3 flex flex-wrap gap-2 items-center">
            <button onclick="startAnalysis()" id="btnStartAnalysis"
              class="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all flex items-center gap-2">
              <i class="fas fa-play"></i> 분석 시작
            </button>
            <button onclick="stopAnalysis()" id="btnStopAnalysis" class="hidden bg-red-500 hover:bg-red-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2">
              <i class="fas fa-stop"></i> 중지
            </button>
          </div>
        </div>

        <!-- Input Area (Compare) -->
        <div id="compareInputArea" class="hidden bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="text-sm font-semibold text-blue-600 flex items-center gap-1"><i class="fas fa-a"></i> 정책 A</label>
              <textarea id="compareInputA" rows="2" placeholder="첫 번째 정책 키워드" class="mt-1 w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 resize-none"></textarea>
            </div>
            <div>
              <label class="text-sm font-semibold text-orange-600 flex items-center gap-1"><i class="fas fa-b"></i> 정책 B</label>
              <textarea id="compareInputB" rows="2" placeholder="두 번째 정책 키워드" class="mt-1 w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-orange-500 resize-none"></textarea>
            </div>
          </div>
          <button onclick="startCompareAnalysis()" id="btnStartCompare"
            class="mt-3 bg-gradient-to-r from-blue-600 to-orange-500 hover:from-blue-700 hover:to-orange-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold shadow-md flex items-center gap-2">
            <i class="fas fa-code-compare"></i> 비교 분석 시작
          </button>
        </div>

        <!-- 4-Step Pipeline Status -->
        <div id="pipelineSection" class="hidden">
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div id="step1Card" class="step-card bg-white rounded-xl p-4 border-2 border-gray-100 text-center cursor-pointer hover:border-primary-300 transition-all" onclick="rerunStep(1)">
              <div id="step1Icon" class="w-10 h-10 mx-auto rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-2">
                <i class="fas fa-search"></i>
              </div>
              <div class="text-xs font-semibold text-gray-500">1단계</div>
              <div class="text-sm font-bold text-gray-700">수집</div>
              <div id="step1Status" class="text-xs text-gray-400 mt-1">대기</div>
            </div>
            <div id="step2Card" class="step-card bg-white rounded-xl p-4 border-2 border-gray-100 text-center cursor-pointer hover:border-primary-300 transition-all" onclick="rerunStep(2)">
              <div id="step2Icon" class="w-10 h-10 mx-auto rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-2">
                <i class="fas fa-check-double"></i>
              </div>
              <div class="text-xs font-semibold text-gray-500">2단계</div>
              <div class="text-sm font-bold text-gray-700">검증</div>
              <div id="step2Status" class="text-xs text-gray-400 mt-1">대기</div>
            </div>
            <div id="step3Card" class="step-card bg-white rounded-xl p-4 border-2 border-gray-100 text-center cursor-pointer hover:border-primary-300 transition-all" onclick="rerunStep(3)">
              <div id="step3Icon" class="w-10 h-10 mx-auto rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-2">
                <i class="fas fa-lightbulb"></i>
              </div>
              <div class="text-xs font-semibold text-gray-500">3단계</div>
              <div class="text-sm font-bold text-gray-700">분석</div>
              <div id="step3Status" class="text-xs text-gray-400 mt-1">대기</div>
            </div>
            <div id="step4Card" class="step-card bg-white rounded-xl p-4 border-2 border-gray-100 text-center cursor-pointer hover:border-primary-300 transition-all" onclick="rerunStep(4)">
              <div id="step4Icon" class="w-10 h-10 mx-auto rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-2">
                <i class="fas fa-file-lines"></i>
              </div>
              <div class="text-xs font-semibold text-gray-500">4단계</div>
              <div class="text-sm font-bold text-gray-700">초안</div>
              <div id="step4Status" class="text-xs text-gray-400 mt-1">대기</div>
            </div>
          </div>
        </div>

        <!-- Step Results Tabs -->
        <div id="resultsSection" class="hidden">
          <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div class="flex border-b border-gray-100 overflow-x-auto">
              <button onclick="showResultTab('collect')" id="tabCollect" class="flex-1 min-w-[100px] px-4 py-3 text-sm font-semibold text-primary-600 bg-primary-50 border-b-2 border-primary-500 whitespace-nowrap">
                <i class="fas fa-search mr-1"></i> 수집
              </button>
              <button onclick="showResultTab('verify')" id="tabVerify" class="flex-1 min-w-[100px] px-4 py-3 text-sm font-semibold text-gray-500 hover:bg-gray-50 whitespace-nowrap">
                <i class="fas fa-check-double mr-1"></i> 검증
              </button>
              <button onclick="showResultTab('insight')" id="tabInsight" class="flex-1 min-w-[100px] px-4 py-3 text-sm font-semibold text-gray-500 hover:bg-gray-50 whitespace-nowrap">
                <i class="fas fa-lightbulb mr-1"></i> 분석
              </button>
              <button onclick="showResultTab('report')" id="tabReport" class="flex-1 min-w-[100px] px-4 py-3 text-sm font-semibold text-gray-500 hover:bg-gray-50 whitespace-nowrap">
                <i class="fas fa-file-lines mr-1"></i> 리포트
              </button>
              <button onclick="showResultTab('chart')" id="tabChart" class="flex-1 min-w-[100px] px-4 py-3 text-sm font-semibold text-gray-500 hover:bg-gray-50 whitespace-nowrap">
                <i class="fas fa-chart-bar mr-1"></i> 차트
              </button>
            </div>

            <!-- Tab Contents -->
            <div class="p-5">
              <div id="resultCollect" class="prose max-w-none"><p class="text-gray-400 text-sm">분석을 시작하면 결과가 여기에 표시됩니다.</p></div>
              <div id="resultVerify" class="prose max-w-none hidden"></div>
              <div id="resultInsight" class="prose max-w-none hidden"></div>
              <div id="resultReport" class="prose max-w-none hidden"></div>
              <div id="resultChart" class="hidden">
                <div class="chart-container"><canvas id="policyChart"></canvas></div>
                <div id="chartPlaceholder" class="text-center text-gray-400 text-sm py-10">
                  <i class="fas fa-chart-pie text-4xl mb-3 block"></i>
                  분석 완료 후 차트가 생성됩니다
                </div>
              </div>
            </div>

            <!-- Action Buttons -->
            <div id="actionButtons" class="hidden border-t border-gray-100 p-4 flex flex-wrap gap-2">
              <button onclick="copyToClipboard()" class="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all">
                <i class="fas fa-copy"></i> 클립보드 복사
              </button>
              <button onclick="downloadWord()" class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all">
                <i class="fas fa-file-word"></i> Word 다운로드
              </button>
              <button onclick="saveToHistory()" class="bg-slate-600 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all">
                <i class="fas fa-floppy-disk"></i> 히스토리 저장
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>

  <script src="/static/app.js"></script>
</body>
</html>`)
})

export default app
