import { account } from "@/lib/auth/session";
import { isAdmin, requireMember } from "@/lib/auth/access";
import Browse from "@/features/places/Browse";
import { categoryList, search } from "@/features/places/query";
export const dynamic = "force-dynamic";
export const metadata = { title: "Travista · Explore places | WanderTrek" };
export default async function Places() {
  await requireMember();
  const user = (await account())?.user;
  const privacy = user?.privacyPreferences || {},
    travel = user?.travelPreferences || {};
  const filters: Record<string, string> = {};
  if (privacy.Personalizedrecommendations) {
    for (const [key, value] of Object.entries({
      category: privacy.Travelinterests ? travel.categories?.[0] : undefined,
      budget: travel.maximum,
      currency: travel.currency || user?.appearancePreferences?.currency,
      season: travel.season,
      duration: travel.duration,
      difficulty: travel.difficulty,
      q:
        privacy.Searchrecommendations && privacy.Storehistory
          ? user.searchHistory?.[0]
          : privacy.Locationrecommendations
            ? privacy.startingCity || travel.home
            : undefined,
    })) {
      if (typeof value === "string" && value) filters[key] = value;
    }
  }
  const [initial, categories] = await Promise.all([search(new URLSearchParams({ limit: "5" })), categoryList()]);
  return (
    <main>
      <Browse
        filters={filters}
        track={!!privacy.Storehistory}
        admin={await isAdmin()}
        initial={initial}
        categories={categories}
      />
    </main>
  );
}
