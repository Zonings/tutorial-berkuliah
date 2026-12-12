import { isMarkdownPreferred, rewritePath } from 'fumadocs-core/negotiation';
import { type NextRequest, NextResponse } from 'next/server';
import { docsContentRoute, docsRoute } from '@/lib/shared';

// With docs at the root, `docsRoute` is `/` and must not be prefixed to the pattern.
const docsPath = docsRoute === '/' ? '' : docsRoute;

const { rewrite: rewriteDocs } = rewritePath(
  `${docsPath}{/*path}`,
  `${docsContentRoute}{/*path}/content.md`,
);
const { rewrite: rewriteSuffix } = rewritePath(
  `${docsPath}{/*path}.md`,
  `${docsContentRoute}{/*path}/content.md`,
);

// `/index.md` targets the home page, whose Markdown path has no `index` segment.
function normalizeMarkdownPath(pathname: string) {
  return pathname.replace(
    new RegExp(`^${docsContentRoute}/index/content\\.md$`),
    `${docsContentRoute}/content.md`,
  );
}

export default function proxy(request: NextRequest) {
  const result = rewriteSuffix(request.nextUrl.pathname);
  if (result) {
    return NextResponse.rewrite(new URL(normalizeMarkdownPath(result), request.nextUrl));
  }

  if (isMarkdownPreferred(request)) {
    const result = rewriteDocs(request.nextUrl.pathname);

    if (result) {
      return NextResponse.rewrite(new URL(normalizeMarkdownPath(result), request.nextUrl), {
        // this URL has two representations, selected by `Accept`
        headers: { Vary: 'Accept' },
      });
    }
  }

  return NextResponse.next();
}

export const config = {
  // Generated Markdown routes and non-page handlers must not be rewritten.
  matcher: ['/((?!_next/|api/|og/|llms\\.mdx/).*)'],
};
