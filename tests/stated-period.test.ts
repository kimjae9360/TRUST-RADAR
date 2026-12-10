import { describe, expect, it } from "vitest";
import { periodNote, statedDeadline } from "../src/lib/stated-period";

describe("stated application period", () => {
  it("takes only a written closing day", () => {
    expect(statedDeadline("ㅇ 신청기간: 공고일 ~ 9. 23.(수) 17시까지", "2026-09-15")).toBe("2026-09-23");
    expect(statedDeadline("신청기간: `26.08.10.(월)~08.18.(화)", "2026-08-10")).toBe("2026-08-18");
    expect(statedDeadline("신청 기간) 2026. 5. 4.(월) ~ 상시접수", "2026-05-04")).toBeNull();
    expect(statedDeadline("접수기간 ~ 1. 15.", "2026-12-20")).toBe("2027-01-15");
    expect(statedDeadline("사업기간 ~ 12. 31.", "2026-05-04")).toBeNull();
  });
  it("quotes the reason when there is no day", () => {
    expect(periodNote("2026년 ICT 정보보호 지원 예산 소진시까지 과학기술정보통신부")).toBe("예산 소진시까지");
    expect(periodNote("신청기간 모집 완료시까지 사업개요")).toBe("모집 완료시까지");
    expect(periodNote("접수 방법: 이메일")).toBeNull();
  });
});
