import { notFound, redirect } from "next/navigation";

import { getOutcome } from "@/lib/outcomes";

export default async function GapRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!getOutcome(id)) notFound();
  redirect(`/outcomes/${id}/discovery?tab=gap`);
}
