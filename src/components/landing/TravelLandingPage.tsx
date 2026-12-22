import type { ReactNode } from "react";
import SiteHeader from "./SiteHeader";
import HeroSection from "./HeroSection";
import DestinationsSection from "./DestinationsSection";
import TravelCategories from "./TravelCategories";
import AboutSection from "./AboutSection";
import TravelCallToAction from "./TravelCallToAction";
import SiteFooter from "./SiteFooter";

type TravelLandingPageProps = {
  userName?: string;
  children?: ReactNode;
};

export default function TravelLandingPage({ userName, children }: TravelLandingPageProps) {
  const signedIn = Boolean(userName);

  return (
    <main className="min-h-screen bg-[#081310] text-white">
      <SiteHeader userName={userName} />
      <HeroSection />
      {children}
      <DestinationsSection />
      <TravelCategories />
      <AboutSection signedIn={signedIn} />
      <TravelCallToAction signedIn={signedIn} />
      <SiteFooter signedIn={signedIn} />
    </main>
  );
}
