# Dependency decisions

Official docs checked 2026-11-30; installed releases pinned in package.json/package-lock.json and Python requirements.lock.txt.

- Next.js 16.4.6, React 19.3.1, Tailwind 4.3.5. Next docs bundled with this release were read for Route Handlers and async cookies. [Next support policy](https://nextjs.org/support-policy).
- TanStack Table 9.3.1 uses `useTable` and explicit sorting/pagination features, per its installed, versioned official docs. The old v8 `useReactTable` API is not used. Query 5.108.4 supplies polling and mutations.
- Supabase SSR 0.12.7 / JS 2.119.2. Server cookies and verified `getUser`, then approved membership. [SSR docs](https://supabase.com/docs/guides/auth/server-side/nextjs).
- Undici 8.14.0 permits a pinned DNS lookup while retaining TLS hostname verification. This app targets Node 24 LTS, tested on 24.22.1.
- ESLint 10 is the latest major available, but Next's bundled import/react/a11y plugins do not declare compatible peer ranges. The compatible 9.39.5 release is pinned; upstream marks it deprecated. Do not silently force unsupported peers.
- Windows Turbopack production CSS subprocesses failed to connect in this environment, including an elevated run. The documented Webpack build path succeeded; `npm run build` uses `next build --webpack`. Development still uses Turbopack.
- Fonts are locally bundled Inter and Pretendard from their official repositories with SIL OFL licenses under `public/fonts`.
- The small Button primitive follows shadcn's manual component approach using Radix Slot/CVA; there is no claim that a nonexistent UI package or site-benchmark skill was used.
- Python HTTPX / pypdf / BeautifulSoup / Playwright / psutil installed in `.venv`, exact versions recorded. PDF and ZIP/XML extraction run without executing document macros or sending text to AI. psutil monitors a 512MB threshold; this is not an OS hard memory ceiling.

- 2026-12-01: fonttools 4.69.1 추가(공식 PyPI 릴리스 확인). pypdf의 CFF 글꼴 처리에 사용하며 OCR 엔진이 아닙니다. Python lock 파일에 고정했습니다.
