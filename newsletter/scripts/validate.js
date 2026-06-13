/**
 * 뉴스레터 HTML 검증 스크립트
 *
 * Stibee 호환성 기준으로 HTML을 검증합니다.
 * 사용법: node scripts/validate.js <issue-number>
 */

const fs = require('fs');
const path = require('path');

const ISSUES_DIR = path.join(__dirname, '..', 'issues');

// ─── 검증 규칙 ──────────────────────────────────────────────────

const validationRules = [
  {
    name: '파일 크기 제한 (200KB 이하)',
    check: (html) => {
      const sizeKB = Buffer.byteLength(html, 'utf-8') / 1024;
      return {
        pass: sizeKB <= 200,
        message: `파일 크기: ${sizeKB.toFixed(1)}KB`,
      };
    },
  },
  {
    name: 'DOCTYPE 선언 확인',
    check: (html) => ({
      pass: html.trim().toLowerCase().startsWith('<!doctype html>'),
      message: 'DOCTYPE html 선언이 필요합니다.',
    }),
  },
  {
    name: 'meta charset UTF-8 확인',
    check: (html) => ({
      pass: html.includes('charset="UTF-8"') || html.includes('charset=UTF-8'),
      message: 'UTF-8 charset 메타태그가 필요합니다.',
    }),
  },
  {
    name: 'viewport 메타태그 확인',
    check: (html) => ({
      pass: html.includes('viewport'),
      message: 'viewport 메타태그가 필요합니다.',
    }),
  },
  {
    name: 'Stibee 수신거부 변수 확인',
    check: (html) => ({
      pass: html.includes('%{unsubscribe_url}%') || html.includes('{{UNSUBSCRIBE_URL}}'),
      message: 'Stibee 수신거부 URL 변수가 필요합니다.',
    }),
  },
  {
    name: 'JavaScript 미포함 확인',
    check: (html) => ({
      pass: !html.includes('<script'),
      message: '이메일에 JavaScript는 사용할 수 없습니다.',
    }),
  },
  {
    name: '외부 CSS 링크 미사용 확인',
    check: (html) => ({
      pass: !html.includes('<link') || !html.includes('stylesheet'),
      message: '외부 CSS 파일 링크는 이메일에서 동작하지 않습니다.',
    }),
  },
  {
    name: 'alt 속성 없는 이미지 확인',
    check: (html) => {
      const imgWithoutAlt = html.match(/<img(?![^>]*alt=)[^>]*>/gi);
      return {
        pass: !imgWithoutAlt || imgWithoutAlt.length === 0,
        message: imgWithoutAlt ? `alt 속성 없는 이미지: ${imgWithoutAlt.length}개` : 'OK',
      };
    },
  },
  {
    name: '최대 너비 600px 확인',
    check: (html) => ({
      pass: html.includes('max-width: 600px') || html.includes('max-width:600px') || html.includes('width="600"'),
      message: '이메일 최대 너비는 600px 이하를 권장합니다.',
    }),
  },
  {
    name: '반응형 미디어쿼리 확인',
    check: (html) => ({
      pass: html.includes('@media'),
      message: '모바일 반응형 미디어쿼리가 포함되어야 합니다.',
    }),
  },
];

// ─── 메인 검증 프로세스 ─────────────────────────────────────────

function validate(issueNumber) {
  console.log(`\n🔍 뉴스레터 HTML 검증: ${issueNumber}`);
  console.log('─'.repeat(50));

  const htmlPath = path.join(ISSUES_DIR, issueNumber, 'newsletter.html');
  if (!fs.existsSync(htmlPath)) {
    console.error(`❌ HTML 파일을 찾을 수 없습니다: ${htmlPath}`);
    console.log('   먼저 build.js를 실행하세요.');
    process.exit(1);
  }

  const html = fs.readFileSync(htmlPath, 'utf-8');
  let passCount = 0;
  let failCount = 0;

  validationRules.forEach((rule) => {
    const result = rule.check(html);
    const icon = result.pass ? '✅' : '❌';
    console.log(`${icon} ${rule.name}`);
    if (!result.pass) {
      console.log(`   → ${result.message}`);
      failCount++;
    } else {
      passCount++;
    }
  });

  console.log('─'.repeat(50));
  console.log(`결과: ${passCount} 통과 / ${failCount} 실패`);

  if (failCount === 0) {
    console.log('🎉 모든 검증을 통과했습니다. Stibee에 등록할 수 있습니다.\n');
  } else {
    console.log('⚠️  실패 항목을 수정한 후 다시 검증하세요.\n');
    process.exit(1);
  }
}

// ─── 실행 ────────────────────────────────────────────────────────

const issueNumber = process.argv[2];
if (!issueNumber) {
  console.log('사용법: node scripts/validate.js <issue-number>');
  process.exit(0);
}

validate(issueNumber);
