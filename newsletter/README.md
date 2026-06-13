# 싱스웰(ThingsWell) 뉴스레터 시스템

Kiro에서 뉴스레터를 제작하고, GitHub에 자산으로 관리하며, Stibee에서 최종 발송하는 반자동 운영 체계입니다.

---

## 운영 구조

```
┌─────────────────────────────────────────────────────────────────┐
│                        뉴스레터 운영 흐름                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   [Kiro AI]           [GitHub]              [Stibee]            │
│                                                                 │
│   원고 작성    →    버전 관리     →     HTML 등록               │
│   (Markdown)       (Push/PR)          (수동 복사)              │
│                                                                 │
│   HTML 빌드    →    이력 보존     →     테스트 발송             │
│   (자동 변환)      (커밋 이력)         (미리보기)               │
│                                                                 │
│   검증         →    협업/리뷰    →     최종 발송               │
│   (validate)       (PR 리뷰)          (사람 확인 후)           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

**핵심 원칙**: 완전 자동 발송은 하지 않습니다. 사람이 반드시 최종 확인 후 발송합니다.

---

## 폴더 구조

```
newsletter/
├── README.md                    ← 이 문서
├── .gitignore
│
├── templates/                   ← HTML 이메일 템플릿
│   └── base-template.html       ← Stibee용 반응형 기본 템플릿
│
├── issues/                      ← 뉴스레터 이슈 (회차별)
│   └── 2024-001/
│       ├── content.md           ← Markdown 원고 (Frontmatter 포함)
│       ├── newsletter.html      ← 최종 HTML (Stibee에 붙여넣기)
│       └── metadata.json        ← 빌드 메타데이터
│
├── scripts/                     ← 빌드·검증 도구
│   ├── package.json
│   ├── build.js                 ← Markdown → HTML 변환
│   └── validate.js              ← Stibee 호환성 검증
│
├── docs/                        ← 운영 문서
│   ├── operation-manual.md      ← Stibee 수동 등록 매뉴얼
│   └── stibee-api-automation.md ← 향후 API 자동화 설계
│
└── assets/                      ← 이미지 등 정적 자산
```

---

## 빠른 시작

### 1. 새 뉴스레터 작성

`newsletter/issues/` 아래에 새 폴더를 만들고 `content.md`를 작성합니다.

```bash
mkdir newsletter/issues/2024-002
```

Markdown 원고에는 Frontmatter 메타데이터를 포함합니다:

```yaml
---
issue: "2024-002"
title: "뉴스레터 제목"
subtitle: "보조 문구"
date: "2024-02-01"
status: "draft"
cta_text: "CTA 버튼 문구"
cta_url: "https://thingswell.co.kr/contact"
---

본문 내용을 Markdown으로 작성합니다.
```

### 2. HTML 빌드

```bash
cd newsletter/scripts
npm install          # 최초 1회
node build.js 2024-002
```

### 3. HTML 검증

```bash
node validate.js 2024-002
```

### 4. Stibee 등록

1. `issues/2024-002/newsletter.html` 파일 내용을 복사
2. Stibee → 새 이메일 → HTML 에디터에 붙여넣기
3. 미리보기 확인 → 테스트 발송 → 최종 발송

자세한 절차는 [운영 매뉴얼](docs/operation-manual.md)을 참고하세요.

---

## 주요 기능

### Markdown 원고 관리

- Frontmatter로 메타데이터 관리 (제목, 대상, CTA, 상태 등)
- 본문은 표준 Markdown으로 작성
- GitHub에서 버전 관리 및 협업 리뷰 가능

### HTML 템플릿

- Stibee HTML 에디터 호환
- 모바일 반응형 (600px 이하 대응)
- Outlook/Gmail/Apple Mail 크로스 클라이언트 호환
- CSS 인라인 처리 자동화

### 빌드 도구

- Markdown → HTML 자동 변환
- CSS 인라인 처리 (이메일 클라이언트 호환)
- Stibee 호환성 자동 검증
- 메타데이터 자동 생성

### 향후 확장 (API 자동화)

- Stibee API 연동 이메일 초안 자동 등록
- 테스트 발송 자동화
- 발송 통계 자동 수집
- GitHub Actions CI/CD 파이프라인

자세한 내용은 [API 자동화 설계 문서](docs/stibee-api-automation.md)를 참고하세요.

---

## 기술 스택

| 구분 | 기술 |
|------|------|
| 원고 작성 | Markdown + YAML Frontmatter |
| 변환 도구 | Node.js, marked, gray-matter, juice |
| 템플릿 | HTML + Inline CSS (이메일 호환) |
| 버전 관리 | GitHub |
| 발송 플랫폼 | Stibee |
| AI 어시스턴트 | Kiro |

---

## 문서 목록

| 문서 | 설명 |
|------|------|
| [운영 매뉴얼](docs/operation-manual.md) | Stibee 수동 등록 및 발송 절차 |
| [API 자동화 설계](docs/stibee-api-automation.md) | 향후 Stibee API 연동 설계 |

---

## 명명 규칙

- 이슈 폴더: `YYYY-NNN` (예: `2024-001`)
- 원고 파일: `content.md`
- 빌드 결과: `newsletter.html`
- 메타데이터: `metadata.json`
- 발송 통계: `stats.yml`

---

## 발송 상태 관리

| 상태 | 설명 |
|------|------|
| `draft` | 원고 작성 중 |
| `review` | 리뷰 대기 |
| `ready` | 빌드 완료, Stibee 등록 가능 |
| `sent` | 발송 완료 |

---

## 라이선스

내부 운영 자산으로 비공개 관리합니다.

---

## 문의

- 마케팅팀: marketing@thingswell.co.kr
- 기술 문의: dev@thingswell.co.kr
