import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { projects } from "@/data/content";
import Case from "@/components/Case";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params, p = projects.find((x) => x.id === id);
  return p ? { title: `${p.name} — Divyansh Duttaroy`, description: p.overview } : {};
}

export default async function Page({ params }: Props) {
  const { id } = await params, p = projects.find((x) => x.id === id);
  if (!p) notFound();
  return <Case p={p} />;
}
