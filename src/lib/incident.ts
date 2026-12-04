import type { Intelligence } from "./domain";
export function isIncident(r: Intelligence) {
  return (
    r.topic === "security-incident-report" ||
    r.sourceIds?.some((id) => id.startsWith("incident-")) ||
    /breach|ransomware|stolen credential|account takeover|해킹|정보.?유출|랜섬웨어|계정.?탈취/i.test(
      r.title,
    )
  );
}
export function incidentControls(text: string) {
  const rules = [
    {
      pattern:
        /credential|phish|account takeover|계정.{0,8}탈취|피싱|비밀번호/i,
      control: "신원·인증 검증",
      en: "Identity & authentication",
      reason: "피싱 저항 인증과 세션별 신원 검증을 검토합니다.",
    },
    {
      pattern: /privileg|permission|권한|관리자 계정/i,
      control: "최소 권한",
      en: "Least privilege",
      reason: "업무·자원별 접근 권한과 관리 권한 분리를 검토합니다.",
    },
    {
      pattern: /lateral|ransomware|내부.{0,8}확산|랜섬웨어/i,
      control: "내부 확산 제한",
      en: "Lateral movement controls",
      reason: "자원별 접근 통제와 네트워크·워크로드 분리를 검토합니다.",
    },
    {
      pattern: /device|endpoint|unmanaged|단말|기기|엔드포인트/i,
      control: "단말 신뢰 확인",
      en: "Device trust",
      reason: "접속 단말의 등록·상태·보안 요건 검증을 검토합니다.",
    },
    {
      pattern: /VPN|remote access|원격.?접속/i,
      control: "자원 단위 접근",
      en: "Resource-level access",
      reason:
        "원격 사용자의 광범위한 망 접근과 개별 자원 접근 정책을 검토합니다.",
    },
  ];
  return rules.flatMap((rule) => {
    const found = text.match(rule.pattern);
    return found ? [{ ...rule, evidence: found[0] }] : [];
  });
}
