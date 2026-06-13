/**
 * 싱스웰 뉴스레터 빌드 스크립트
 *
 * Markdown 원고를 HTML 뉴스레터로 변환합니다.
 * 사용법: node scripts/build.js <issue-number>
 * 예시: node scripts/build.js 2024-001
 *
 * 의존성: marked, gray-matter, juice (CSS inlining)
 */

const fs = require('fs');
const path = require('path');
const { marked } = require('marked');
const matter = require('gray-matter');
const juice = require('juice');

// ─── 설정 ────────────────────────────────────────────────────────
const TEMPLATE_DIR = path.join(__dirname, '..', 'templates');
const ISSUES_DIR = path.join(__dirname, '..', 'issues');

// ─── 유틸리티 함수 ──────────────────────────────────────────────

/**
 * Frontmatter를 파싱하여 메타데이터와 본문을 분리
 */
function parseContent(filePath) {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const { data, content } = matter(raw);
  return { metadata: data, content };
}

/**
 * Markdown을 HTML로 변환 (이메일 호환 설정)
 */
function convertMarkdownToHtml(markdownContent) {
  marked.setOptions({
    gfm: true,
    breaks: true,
    headerIds: false,
  });
  return marked(markdownContent);
}

/**
 * 템플릿에 변수를 치환
 */
function applyTemplate(templateHtml, variables) {
  let result = templateHtml;
  for (const [key, value] of Object.entries(variables)) {
    const placeholder = `{{${key}}}`;
    result = result.split(placeholder).join(value || '');
  }
  return result;
}

/**
 * CSS를 인라인으로 변환 (이메일 클라이언트 호환)
 */
function inlineCss(html) {
  return juice(html, {
    preserveMediaQueries: true,
    preserveFontFaces: true,
    applyStyleTags: true,
    removeStyleTags: false,
  });
}

// ─── 메인 빌드 프로세스 ─────────────────────────────────────────

function build(issueNumber) {
  console.log(`\n📰 뉴스레터 빌드 시작: ${issueNumber}`);
  console.log('─'.repeat(50));

  // 1. 원고 파일 읽기
  const contentPath = path.join(ISSUES_DIR, issueNumber, 'content.md');
  if (!fs.existsSync(contentPath)) {
    console.error(`❌ 원고 파일을 찾을 수 없습니다: ${contentPath}`);
    process.exit(1);
  }
  console.log(`✅ 원고 파일 로드: ${contentPath}`);

  const { metadata, content } = parseContent(contentPath);
  console.log(`   제목: ${metadata.title}`);
  console.log(`   상태: ${metadata.status}`);

  // 2. Markdown → HTML 변환
  const contentHtml = convertMarkdownToHtml(content);
  console.log(`✅ Markdown → HTML 변환 완료`);

  // 3. 템플릿 로드 및 변수 치환
  const templatePath = path.join(TEMPLATE_DIR, 'base-template.html');
  const templateHtml = fs.readFileSync(templatePath, 'utf-8');

  const variables = {
    TITLE: metadata.title,
    SUBTITLE: metadata.subtitle,
    CONTENT: contentHtml,
    CTA_TEXT: metadata.cta_text || '자세히 보기',
    CTA_URL: metadata.cta_url || 'https://thingswell.co.kr',
    CTA_DESCRIPTION: metadata.cta_description || '',
    UNSUBSCRIBE_URL: '%{unsubscribe_url}%', // Stibee 치환 변수
  };

  const assembledHtml = applyTemplate(templateHtml, variables);
  console.log(`✅ 템플릿 적용 완료`);

  // 4. CSS 인라인 처리
  const finalHtml = inlineCss(assembledHtml);
  console.log(`✅ CSS 인라인 처리 완료`);

  // 5. 출력 파일 저장
  const outputPath = path.join(ISSUES_DIR, issueNumber, 'newsletter.html');
  fs.writeFileSync(outputPath, finalHtml, 'utf-8');
  console.log(`✅ HTML 파일 저장: ${outputPath}`);

  // 6. 메타데이터 업데이트
  const metaOutputPath = path.join(ISSUES_DIR, issueNumber, 'metadata.json');
  const buildMetadata = {
    ...metadata,
    build_date: new Date().toISOString(),
    output_file: 'newsletter.html',
    template_used: 'base-template.html',
  };
  fs.writeFileSync(metaOutputPath, JSON.stringify(buildMetadata, null, 2), 'utf-8');
  console.log(`✅ 메타데이터 저장: ${metaOutputPath}`);

  console.log('─'.repeat(50));
  console.log(`🎉 빌드 완료! Stibee에 붙여넣을 HTML: ${outputPath}\n`);
}

// ─── 실행 ────────────────────────────────────────────────────────

const issueNumber = process.argv[2];

if (!issueNumber) {
  console.log(`
사용법: node scripts/build.js <issue-number>
예시:   node scripts/build.js 2024-001

사용 가능한 이슈:`);

  if (fs.existsSync(ISSUES_DIR)) {
    const issues = fs.readdirSync(ISSUES_DIR).filter(f =>
      fs.statSync(path.join(ISSUES_DIR, f)).isDirectory()
    );
    issues.forEach(i => console.log(`  - ${i}`));
  }
  process.exit(0);
}

build(issueNumber);
