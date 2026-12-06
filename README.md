# 공장백서 (factorypaper)

공장을 찾는 기업·제조 창업자를 위한 **공장 찾기 의뢰 · 계약 전 검증 · 전국 공장 데이터** 서비스입니다.
운영: 주식회사 블랭크 · 중개(매물 표시·광고)는 제휴 개업공인중개사(오르비스 부동산중개법인)

- 정적 페이지 3,778개 (`public/`) + 서버 기능(`functions/`) + 데이터베이스(Cloudflare D1)
- 공장 상세 약 22만 쪽은 `functions/factory/` 가 `public/data/f/` 조각 파일을 읽어 그때그때 그립니다.

## 구성

| 경로 | 내용 |
|---|---|
| `public/` | 배포되는 사이트 전체 (빌드 결과물을 그대로 커밋) |
| `public/assets/` | 디자인(site.css)과 화면 스크립트 |
| `public/img/` | 사진·일러스트 (WebP, 큰 것·작은 것 두 벌) |
| `public/data/` | 공장 상세 조각(f), 시군구 검색 색인(fi), 사이트 검색 색인 |
| `functions/api/` | 회원·커뮤니티·의뢰·랭킹·퀴즈·방문 통계·관리자 API |
| `lib/` | 공통 모듈 (DB 스키마, 로그인, 포인트·등급·배지 규칙) |
| `tools/` | 데이터 준비(prep.py)와 사이트 생성(build.py), 원고(content.py) |

## 2026-12-06 고도화에서 더한 것

- **길잡이** `/start/` : 질문 3개로 상황(첫 공장·이전·봐 둔 공장·공실·알아보는 중)에 맞는 진행 순서 안내
- **검색** : 상단 검색창에서 지역·업종·산업단지·지식산업센터·가이드와 함께 **전국 회사명**(약 18만 곳, `public/data/n/`)까지 검색, 최근 검색어·추천 검색어
- **입지 탐색기** `/explore/` : 제조업 분류별 공장 밀집 시군구 순위, 특화도(전국 평균 대비 배수), 임대 비율, 면적
- **지역 비교** `/compare/` : 시군구 4곳까지 나란히 비교, 주소로 공유
- **관심 목록·최근 본 페이지** `/saved/` : 기기 브라우저에 저장(회원가입 불필요)
- **간편 상담** : 화면 오른쪽 아래 버튼, 이름·연락처만으로 접수(의뢰 관리에 "간편 상담"으로 표시)
- 모바일 하단 메뉴, 글자 크게, 맨 위로, 데이터 페이지 안 바로가기, 표 정렬, 산업단지·지식산업센터 목록 필터(미분양·임대 표기), FAQ·용어사전 안에서 찾기
- 공장·지식산업센터·산업단지 페이지에 네이버 지도·카카오맵·토지이음 연결, 공유·인쇄
- 의뢰 양식 임시 저장과 조건 자동 채움(탐색기·길잡이에서 넘어올 때)
- 검증 리포트 예시 `/verify/sample/`, 가이드 7편 추가(총 23편), 관리자 → 유입·페이지에 "편의 기능 사용" 통계
- 보조 데이터는 `python3 tools/build.py` 가 `tools/prep_plus.py` 를 함께 돌려 만듭니다.

## Cloudflare 설정 (최초 1회)

1. **Workers & Pages → Pages 프로젝트 `factorypaper`** (GitHub `naadaa87/factorypaper` 연결)
   - 프로덕션 브랜치 `main`, 빌드 명령 없음, 출력 디렉터리 `public`
2. **D1 데이터베이스 `factorypaper-db`** 를 만들고 Pages 프로젝트 → 설정 → 바인딩에 `DB` 이름으로 연결
   - 표는 첫 요청 때 자동으로 만들어집니다.
3. **환경 변수(비밀)** — Pages 프로젝트 → 설정 → 변수 및 비밀
   - `ADMIN_KEY` : 관리자 화면(/admin/) 비밀번호. 길고 추측하기 어렵게.
   - (선택) `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` : 구글 로그인
   - (선택) `KAKAO_REST_API_KEY`, `KAKAO_CLIENT_SECRET` : 카카오 로그인
   - 값을 바꾼 뒤에는 **다시 배포**해야 적용됩니다.

### 구글 로그인 키 만들기
Google Cloud Console → API 및 서비스 → 사용자 인증 정보 → OAuth 클라이언트 ID(웹 애플리케이션)
- 승인된 리디렉션 URI: `https://factorypaper.pages.dev/api/auth/google/callback` (도메인을 붙이면 그 주소도 추가)

### 카카오 로그인 키 만들기
Kakao Developers → 내 애플리케이션 → 앱 키의 **REST API 키**
- 카카오 로그인 활성화, Redirect URI: `https://factorypaper.pages.dev/api/auth/kakao/callback`
- 동의항목: 닉네임(필수), 카카오계정 이메일(선택)
- 보안 → Client Secret을 켰다면 `KAKAO_CLIENT_SECRET` 도 넣어 주세요.

키가 없으면 해당 간편 로그인 버튼은 자동으로 숨겨집니다.

## 관리자

- 주소: `/admin/` → 관리자 키 입력, 또는 관리자 권한 회원으로 로그인
- 회원을 관리자로 지정: 관리자 → 회원 → 관리 → 권한 "관리자"
- **KPI 대시보드**: 방문자(UV)·세션·페이지뷰·신규 방문자·체류·이탈률, 의뢰(공장 찾기·검증·외국어) 수와 전환율, 의뢰 폼 단계별 퍼널, 회원가입(이메일·카카오·구글), 활동 회원, 게시글·댓글, 공실 제보·정정 요청, 공장 데이터·공장 상세·가이드 조회, 일별 추이, 요일·시간대 히트맵, 처리 대기 건수
- **유입·페이지**: 유입 경로(검색엔진·AI·SNS 등), 유입 사이트, 키워드, 랜딩 페이지, 많이 본 페이지, 기기·언어, 버튼 클릭, 사이트 내 검색어, 전화·메일 클릭
- 의뢰 관리(상태 변경·고객 메시지·내부 메모), 공실 제보, 정정 요청, 게시물(숨김·고정·공지), 신고, 회원(권한·정지·포인트 조정), 설정(검증 리포트 정찰가), CSV 내보내기

## 포인트·등급·배지

`lib/rules.js` 하나에 적립 점수·하루 한도·등급 기준·배지·게시판이 모여 있습니다. 숫자를 바꾸고 `python3 tools/build.py` 로 다시 만들면 안내 페이지와 실제 적립이 같이 바뀝니다.

## 데이터 갱신 (팩토리온 새 명부가 나오면)

```bash
# 1) 엑셀에서 중간 파일 추출 (tools/README 참고) → /path/registry.jsonl 등
FP_RAW=/path/to/raw python3 tools/prep.py   # 집계 + 공장 조각 파일
python3 tools/build.py                       # 페이지·사이트맵·llms.txt 생성
git add -A && git commit -m "데이터 갱신" && git push   # 자동 배포
```

## 검색 노출(SEO·GEO·AEO)에서 해 둔 것

- 모든 페이지 고유 title·description·canonical, Open Graph, 구조화 데이터(Organization, WebSite+검색, Service, FAQPage, HowTo, Article, Dataset, Place, LocalBusiness, BreadcrumbList, DefinedTermSet, ItemList)
- 사이트맵 색인 `/sitemap.xml` (페이지·지역·업종·산업단지·지식산업센터·외국어·공장 상세 4개 파일)
- `/robots.txt` (AI 검색 봇 허용), `/llms.txt`·`/llms-full.txt`, `/rss.xml`
- 한국어·영어·중국어·일본어 hreflang, 질문형 FAQ와 "핵심 답변" 블록
- 개인 이름으로 보이는 상호의 공장 상세는 noindex

### 등록할 곳 (운영자가 직접)
- 네이버 서치어드바이저: 사이트 등록 → 소유 확인 메타 값을 `tools/fpsite.py` 의 `naver-site-verification` 에 넣고 빌드 → 사이트맵 `https://factorypaper.pages.dev/sitemap.xml` 제출, RSS 제출
- 구글 서치콘솔: 같은 방식(`google-site-verification`) → 사이트맵 제출
- Bing 웹마스터 도구: 구글 서치콘솔에서 가져오기
- IndexNow 키 파일: `/740785da2af7e2bbfb93747338316686.txt`

## 로컬에서 돌려 보기

```bash
cp wrangler.example.toml wrangler.toml
echo "ADMIN_KEY=local-test" > .dev.vars
npx wrangler pages dev public
```
