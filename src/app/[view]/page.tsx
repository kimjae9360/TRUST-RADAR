import { notFound } from "next/navigation";
import { RadarApp } from "@/components/radar-app";
import { navigation } from "@/lib/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ view: string }>;
}) {
  const { view } = await params;
  if (!navigation.some((n) => n.id === view)) notFound();
  return <RadarApp view={view} />;
}
