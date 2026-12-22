import TravelLandingPage from "@/components/landing/TravelLandingPage";
import TravelPlanningGuide from "./_components/TravelPlanningGuide";
import { requireMember } from "@/lib/auth/access";

export default async function DashboardPage() {
  const user = await requireMember();

  return (
    <TravelLandingPage userName={user.name}>
      <TravelPlanningGuide />
    </TravelLandingPage>
  );
}
