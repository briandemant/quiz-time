import { SoundScreen } from "@/components/sound-screen";
import { getStoredGameState, isSharedStorageEnabled } from "@/lib/game-storage";

export const dynamic = "force-dynamic";

export default async function SoundPage() {
  const state = await getStoredGameState();
  return <SoundScreen initialState={state} streamUpdates={isSharedStorageEnabled} />;
}
