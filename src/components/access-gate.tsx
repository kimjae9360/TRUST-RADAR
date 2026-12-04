"use client";
import { Button } from "./ui/button";
export function AccessGate({
  message,
  onSuccess,
}: {
  message: string;
  onSuccess: () => void;
}) {
  return (
    <main className="login-page">
      <section>
        <div className="login-brand">
          TRUST RADAR <span>SYINNOVATION</span>
        </div>
        <h1>초대 링크로 접속해 주세요</h1>
        <p>
          초대 링크를 처음 열면 관리자 권한이 연결됩니다. 이후 이 브라우저에서
          바로 이용할 수 있습니다.
        </p>
        <p className="muted">{message}</p>
        <Button onClick={onSuccess}>연결 다시 확인</Button>
      </section>
    </main>
  );
}
