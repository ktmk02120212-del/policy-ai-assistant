# Policy AI-Assistant (정책 개발 자동화 시스템)

## 프로젝트 개요
- **이름**: Policy AI-Assistant
- **목표**: 정책 자료 수집→검증→분석→리포트 초안 작성을 AI로 자동화하여 업무 생산성을 5배 향상
- **핵심 엔진**: Google Gemini 2.5 Flash + Google Search Grounding

## 주요 기능

### 핵심 4단계 파이프라인 (하이브리드 방식)
1. **수집 (Collection)** — 신뢰 사이트에서 최신 정책 자료 자동 수집
2. **검증 (Verification)** — 팩트체크, 교차검증, 신뢰등급 부여
3. **분석 (Insight)** — PEST 분석, 수혜자/피해자 분석, 해외 벤치마킹
4. **초안 (Drafting)** — 공공기관 표준 보고서 양식 자동 작성

### 보너스 기능
- 📋 **프롬프트 템플릿** — PEST, 수혜자분석, 벤치마킹 등 원클릭 실행
- 🔄 **비교 분석 모드** — 2개 정책 동시 비교표 자동 생성
- 🔔 **키워드 알림** — 관심 키워드 등록 및 매칭 알림
- 📊 **자동 차트 생성** — Chart.js 기반 통계 데이터 시각화

### 출력 기능
- 📋 클립보드 복사 (마크다운)
- 📄 Word(.docx) 다운로드
- 💾 localStorage 히스토리 저장/불러오기

## 신뢰 사이트 화이트리스트 (기본 10개)
| 기관 | 도메인 |
|------|--------|
| 한국개발연구원 (KDI) | kdi.re.kr |
| 국회입법조사처 | nars.go.kr |
| OECD | oecd.org |
| 기획재정부 | moef.go.kr |
| 한국은행 | bok.or.kr |
| 통계청 | kostat.go.kr |
| 국회예산정책처 | nabo.go.kr |
| 한국조세재정연구원 | kipf.re.kr |
| 대한민국 정책브리핑 | korea.kr |
| 법제처 | moleg.go.kr |

## 기술 스택
- **Backend**: Hono (Cloudflare Pages)
- **Frontend**: HTML + Tailwind CSS + Vanilla JS
- **AI**: Google Gemini 2.5 Flash API + Google Search Grounding
- **차트**: Chart.js
- **문서**: docx.js + FileSaver.js
- **마크다운**: marked.js

## 사용 방법
1. 앱 접속
2. 사이드바에서 Google AI Studio API 키 입력
3. 분석할 정책 키워드 입력 후 "분석 시작" 클릭
4. 4단계(수집→검증→분석→초안)가 자동으로 진행
5. 완료된 리포트를 복사/Word 다운로드/히스토리 저장

## 배포
- **플랫폼**: Cloudflare Pages
- **상태**: ✅ 개발 완료
- **최종 업데이트**: 2026-03-05
