# Stibee API 자동화 설계

## 향후 Stibee API 연동을 통한 뉴스레터 운영 자동화 설계 문서

---

## 1. 현재 상태 vs 목표 상태

### 현재 (수동 운영)

```
Kiro → GitHub → 사람이 Stibee에 수동 등록 → 테스트 → 발송
```

### 목표 (반자동화)

```
Kiro → GitHub → API로 이메일 초안 생성 → 사람이 확인 → API로 발송
```

### 최종 (완전 자동화, 선택적)

```
Kiro → GitHub → API로 이메일 생성 → 자동 테스트 → 승인 후 API 발송 → 통계 수집
```

---

## 2. Stibee API 개요

### API 엔드포인트

- Base URL: `https://api.stibee.com/v1`
- 인증: API Key (Authorization: Bearer {API_KEY})
- 형식: JSON

### 필요 권한

| 권한 | 용도 | 우선순위 |
|------|------|----------|
| 이메일 생성 | 초안 작성 | 필수 |
| 이메일 조회 | 상태 확인 | 필수 |
| 이메일 발송 | 테스트/본발송 | 필수 |
| 주소록 조회 | 발송 대상 확인 | 권장 |
| 통계 조회 | 성과 수집 | 권장 |
| 구독자 관리 | 목록 관리 | 선택 |

---

## 3. 자동화 단계별 설계

### Phase 1: 이메일 초안 생성 자동화

**목표**: Kiro에서 빌드한 HTML을 Stibee에 API로 직접 등록

**구현 구조**:

```javascript
// scripts/deploy.js (향후 구현)

const StibeeClient = require('./lib/stibee-client');

async function deployToStibee(issueNumber) {
  const client = new StibeeClient(process.env.STIBEE_API_KEY);

  // 1. 빌드된 HTML 로드
  const html = loadBuiltHtml(issueNumber);
  const metadata = loadMetadata(issueNumber);

  // 2. Stibee 이메일 초안 생성
  const email = await client.createEmail({
    subject: metadata.title,
    senderName: '싱스웰 (ThingsWell)',
    senderEmail: 'newsletter@thingswell.co.kr',
    htmlContent: html,
    addressBookId: process.env.STIBEE_ADDRESS_BOOK_ID,
  });

  // 3. 상태 기록
  saveDeployStatus(issueNumber, {
    stibee_email_id: email.id,
    deployed_at: new Date().toISOString(),
    status: 'draft', // Stibee에서 사람이 확인 후 발송
  });

  console.log(`✅ Stibee 초안 등록 완료: ${email.id}`);
  console.log(`   Stibee에서 확인 후 발송하세요.`);
}
```

### Phase 2: 테스트 발송 자동화

**목표**: API로 테스트 이메일 발송 후 결과 확인

```javascript
async function sendTestEmail(issueNumber, testEmails) {
  const client = new StibeeClient(process.env.STIBEE_API_KEY);
  const status = loadDeployStatus(issueNumber);

  // 테스트 발송
  const result = await client.sendTestEmail({
    emailId: status.stibee_email_id,
    recipients: testEmails,
  });

  console.log(`✅ 테스트 발송 완료: ${testEmails.join(', ')}`);
  return result;
}
```

### Phase 3: 통계 수집 자동화

**목표**: 발송 후 48시간 뒤 자동으로 통계를 수집하여 GitHub에 기록

```javascript
async function collectStats(issueNumber) {
  const client = new StibeeClient(process.env.STIBEE_API_KEY);
  const status = loadDeployStatus(issueNumber);

  // 통계 조회
  const stats = await client.getEmailStats(status.stibee_email_id);

  // stats.yml 저장
  const statsData = {
    sent_date: stats.sentAt,
    total_sent: stats.totalSent,
    delivered: stats.delivered,
    opened: stats.opened,
    open_rate: `${stats.openRate}%`,
    clicked: stats.clicked,
    click_rate: `${stats.clickRate}%`,
    unsubscribed: stats.unsubscribed,
    bounced: stats.bounced,
    top_clicked_links: stats.topLinks,
    collected_at: new Date().toISOString(),
  };

  saveStats(issueNumber, statsData);
  console.log(`✅ 통계 수집 완료`);
  return statsData;
}
```

---

## 4. API 클라이언트 설계

```javascript
// scripts/lib/stibee-client.js (향후 구현)

class StibeeClient {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseUrl = 'https://api.stibee.com/v1';
  }

  async request(method, path, body = null) {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : null,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new StibeeApiError(response.status, error);
    }

    return response.json();
  }

  // 이메일 초안 생성
  async createEmail(params) {
    return this.request('POST', '/emails', params);
  }

  // 이메일 조회
  async getEmail(emailId) {
    return this.request('GET', `/emails/${emailId}`);
  }

  // 테스트 발송
  async sendTestEmail(params) {
    return this.request('POST', `/emails/${params.emailId}/test`, {
      recipients: params.recipients,
    });
  }

  // 발송 예약
  async scheduleEmail(emailId, scheduledAt) {
    return this.request('POST', `/emails/${emailId}/schedule`, {
      scheduled_at: scheduledAt,
    });
  }

  // 즉시 발송
  async sendEmail(emailId) {
    return this.request('POST', `/emails/${emailId}/send`);
  }

  // 통계 조회
  async getEmailStats(emailId) {
    return this.request('GET', `/emails/${emailId}/stats`);
  }

  // 주소록 목록 조회
  async getAddressBooks() {
    return this.request('GET', '/address-books');
  }

  // 구독자 목록 조회
  async getSubscribers(addressBookId, params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request('GET', `/address-books/${addressBookId}/subscribers?${query}`);
  }
}

class StibeeApiError extends Error {
  constructor(status, body) {
    super(`Stibee API Error (${status}): ${JSON.stringify(body)}`);
    this.status = status;
    this.body = body;
  }
}

module.exports = StibeeClient;
```

---

## 5. 환경 설정

### 환경 변수 (.env)

```env
# Stibee API 설정 (향후 API 키 발급 후 설정)
STIBEE_API_KEY=your_api_key_here
STIBEE_ADDRESS_BOOK_ID=your_address_book_id

# 테스트 발송 수신자
STIBEE_TEST_EMAILS=admin@thingswell.co.kr,marketing@thingswell.co.kr

# 발신자 정보
STIBEE_SENDER_NAME=싱스웰 (ThingsWell)
STIBEE_SENDER_EMAIL=newsletter@thingswell.co.kr
```

### GitHub Actions (향후 CI/CD 연동)

```yaml
# .github/workflows/newsletter-deploy.yml (향후 구현)
name: Newsletter Deploy

on:
  push:
    paths:
      - 'newsletter/issues/*/content.md'

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install dependencies
        run: cd newsletter/scripts && npm ci

      - name: Build newsletter
        run: |
          ISSUE=$(git diff --name-only HEAD~1 | grep 'newsletter/issues' | head -1 | cut -d'/' -f3)
          cd newsletter/scripts && node build.js $ISSUE

      - name: Validate HTML
        run: |
          ISSUE=$(git diff --name-only HEAD~1 | grep 'newsletter/issues' | head -1 | cut -d'/' -f3)
          cd newsletter/scripts && node validate.js $ISSUE

      # Phase 1 이후 활성화
      # - name: Deploy to Stibee
      #   env:
      #     STIBEE_API_KEY: ${{ secrets.STIBEE_API_KEY }}
      #   run: |
      #     ISSUE=$(...)
      #     cd newsletter/scripts && node deploy.js $ISSUE
```

---

## 6. 자동화 로드맵

| 단계 | 조건 | 구현 내용 | 예상 시기 |
|------|------|-----------|-----------|
| Phase 0 (현재) | - | 수동 운영 (Kiro→GitHub→Stibee 수동) | 즉시 |
| Phase 1 | API 키 확보 | 초안 자동 등록 + 수동 발송 | API 권한 확인 후 |
| Phase 2 | Phase 1 안정화 | 테스트 발송 자동화 | Phase 1 + 2주 |
| Phase 3 | 발송 실적 축적 | 통계 수집 + 성과 리포트 자동 생성 | Phase 2 + 1개월 |
| Phase 4 | 운영 안정화 | GitHub Actions CI/CD 연동 | Phase 3 + 1개월 |
| Phase 5 | 고도화 필요시 | 구독자 세분화 + A/B 테스트 | 추후 결정 |

---

## 7. 보안 및 운영 고려사항

### API 키 관리

- API 키는 절대 코드에 하드코딩하지 않습니다.
- GitHub Secrets 또는 환경 변수로 관리합니다.
- 로컬 개발 시 `.env` 파일 사용 (`.gitignore`에 등록)

### 발송 안전장치

- 완전 자동 발송은 구현하지 않습니다. (사람 확인 필수)
- 발송 전 반드시 테스트 발송을 거칩니다.
- 발송 대상 주소록 수가 비정상적으로 많으면 경고합니다.
- 발송 이력은 GitHub에 기록하여 추적 가능하게 합니다.

### 오류 처리

- API 호출 실패 시 3회 재시도 (exponential backoff)
- 실패 로그는 `newsletter/logs/` 폴더에 기록
- 치명적 오류 시 Slack 또는 이메일 알림 (향후 구현)

---

## 8. 확인 필요 사항 (API 권한 확보 전)

| 항목 | 상태 | 비고 |
|------|------|------|
| Stibee API 키 발급 | ⬜ 미완료 | 유료 플랜 필요 여부 확인 |
| API 권한 범위 확인 | ⬜ 미완료 | 이메일 생성/발송/통계 권한 |
| 주소록 ID 확인 | ⬜ 미완료 | 발송 대상 주소록 |
| 발신 도메인 인증 | ⬜ 미완료 | SPF/DKIM 설정 |
| API Rate Limit 확인 | ⬜ 미완료 | 호출 빈도 제한 |
| Webhook 지원 여부 | ⬜ 미완료 | 발송 완료 콜백 |
