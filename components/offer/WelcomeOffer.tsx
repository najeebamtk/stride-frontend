import { isSignedIn } from "@/lib/customer";
import WelcomeOfferPopup from "./WelcomeOfferPopup";

/**
 * Decides on the server whether to include the welcome popup at all:
 * signed-in customers never get it. Reads cookies, so the layout wraps it in <Suspense>.
 */
export default async function WelcomeOffer() {
  if (await isSignedIn()) return null;
  return <WelcomeOfferPopup />;
}
