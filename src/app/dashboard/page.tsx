import ServiceUnavailable from "@/components/ServiceUnavailable";
import { isDatabaseUnavailable } from "@/lib/database-errors";
import TravelLandingPage from "@/components/landing/TravelLandingPage";
import TravelPlanningGuide from "./_components/TravelPlanningGuide";
import { getCurrentUser } from "@/lib/auth/access";

export default async function DashboardPage() {
  const user = await getCurrentUser().catch((error: unknown) => {
    if (isDatabaseUnavailable(error)) return undefined;
    throw error;
  });
  if (user === null) return <TravelLandingPage />;
  if (!user) return <ServiceUnavailable dashboard />;

  return (
    <TravelLandingPage userName={user.name}>
      <TravelPlanningGuide />
    </TravelLandingPage>
  );
}
