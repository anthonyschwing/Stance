import { SiteHeader } from "./site-header"
import {
  AskSection,
  CtaSection,
  FeaturesSection,
  HeroSection,
  HowSection,
  SiteFooter,
  UseCasesSection,
} from "./sections"

export function Landing() {
  return (
    <>
      <SiteHeader />
      <main id="top">
        <HeroSection />
        <AskSection />
        <HowSection />
        <UseCasesSection />
        <FeaturesSection />
        <CtaSection />
      </main>
      <SiteFooter />
    </>
  )
}
