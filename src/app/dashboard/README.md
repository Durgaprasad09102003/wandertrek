# Dashboard

The server page shows the landing page to guests using getCurrentUser and composes the signed-in sections in display order. Add new sections to _components and render them inside TravelLandingPage in page.tsx. Use _lib for dashboard-specific server helpers. Check access independently in any new routes or server actions.

Shared home and dashboard sections live in src/components/landing. NavigationLinks supplies both header and footer links. Keep dashboard anchors in the signedIn branch and match each href to a section id.

Use PascalCase for React components and camelCase for helpers. Keep interactive client components small and pass only the data they need.
