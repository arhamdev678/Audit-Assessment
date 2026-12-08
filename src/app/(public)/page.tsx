import { AuditForm } from "@/features/audit/components/audit-form";
import {
  FinalCta,
  HowItWorks,
  LandingHero,
  TransparencySection,
  WhatWeCheck,
} from "@/features/audit/components/landing-sections";

export default function HomePage() {
  return (
    <>
      <LandingHero form={<AuditForm />} />
      <HowItWorks />
      <WhatWeCheck />
      <TransparencySection />
      <FinalCta />
    </>
  );
}
