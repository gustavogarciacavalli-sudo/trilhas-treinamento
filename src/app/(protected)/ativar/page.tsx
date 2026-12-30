import type { Metadata } from "next";
import { ActivateCodeCard } from "@/components/kits/activate-code-card";
import { MotionFade } from "@/components/shared/motion-fade";

export const metadata: Metadata = {
  title: "Ativar código",
};

export default async function ActivatePage({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string; code?: string }>;
}) {
  const params = await searchParams;
  const initialCode = params.codigo || params.code || "";

  return (
    <MotionFade className="py-6 sm:py-10">
      <ActivateCodeCard initialCode={initialCode} />
    </MotionFade>
  );
}
