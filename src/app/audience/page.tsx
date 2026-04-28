import { AudienceScreen } from "@/components/audience-screen";
import { getStoredGameState } from "@/lib/game-storage";

export const dynamic = "force-dynamic";

export default async function AudiencePage() {
  const state = await getStoredGameState();
  return <AudienceScreen initialState={state} />;
}
