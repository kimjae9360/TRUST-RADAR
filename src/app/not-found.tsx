import Link from "next/link";
export default function NotFound() {
  return (
    <main className="empty-state">
      <h1>페이지를 찾을 수 없습니다</h1>
      <Link href="/">전체 동향으로 돌아가기</Link>
    </main>
  );
}
