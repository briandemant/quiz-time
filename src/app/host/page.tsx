import { HostScreen } from "@/components/host-screen";
import { getStoredGameState } from "@/lib/game-storage";

export const dynamic = "force-dynamic";

export default async function HostPage() {
  const state = await getStoredGameState();
  return <HostScreen initialState={state} />;
}
