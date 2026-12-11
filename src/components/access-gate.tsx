"use client";
import { Button } from "./ui/button";
export function AccessGate({
  message,
  onSuccess,
  pending = false,
}: {
  pending?: boolean;
  message: string;
  onSuccess: () => void;
}) {
  return (
    <main className="login-page">
      <section>
        <div className="login-brand">
          TRUST RADAR <span>SYINNOVATION</span>
        </div>
        <h1>
          {pending ? "초대를 확인하고 있습니다" : "초대 링크로 접속해 주세요"}
        </h1>
        {pending ? (
          <p role="status">
            처음 연결은 10초 넘게 걸릴 수 있습니다. 이 화면을 닫지 말고 기다려
            주세요.
          </p>
        ) : (
          <>
            <p>
              초대 링크를 처음 열면 관리자 권한이 연결됩니다. 이후 이
              브라우저에서 바로 이용할 수 있습니다.
            </p>
            <p className="muted">{message}</p>
            <Button onClick={onSuccess}>연결 다시 확인</Button>
          </>
        )}
      </section>
    </main>
  );
}
