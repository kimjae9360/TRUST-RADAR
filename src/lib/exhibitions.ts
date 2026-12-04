import type { Intelligence } from "./domain";

export function isDomesticExhibition(
  r: Pick<
    Intelligence,
    "category" | "country" | "title" | "topic" | "exhibition"
  >,
) {
  return (
    r.category === "opportunity" &&
    r.country === "KR" &&
    (Boolean(r.exhibition) ||
      r.topic === "domestic-exhibition" ||
      (/박람회|엑스포|전시회|전시\s*참가|콘퍼런스|컨퍼런스|페어|핀테크\s*위크|SECON|eGISEC|ISEC/i.test(
        r.title,
      ) &&
        /보안|정보보호|핀테크|금융|SECON|eGISEC|ISEC/i.test(r.title)))
  );
}

export function upcomingExhibitions(records: Intelligence[], today: string) {
  return records
    .filter(isDomesticExhibition)
    .filter((r) => r.exhibition && r.exhibition.endDate >= today)
    .sort((a, b) =>
      a.exhibition!.startDate.localeCompare(b.exhibition!.startDate),
    );
}
