import ServiceUnavailable from "@/components/ServiceUnavailable";
import { isDatabaseUnavailable } from "@/lib/database-errors";
import TravelLandingPage from "@/components/landing/TravelLandingPage";
import TravelPlanningGuide from "./_components/TravelPlanningGuide";
import { requireMember } from "@/lib/auth/access";

export default async function DashboardPage() {
  const user = await requireMember().catch((error: unknown) => {
    if (isDatabaseUnavailable(error)) return null;
    throw error;
  });
  if (!user) return <ServiceUnavailable dashboard />;

  return (
    <TravelLandingPage userName={user.name}>
      <TravelPlanningGuide />
    </TravelLandingPage>
  );
}
