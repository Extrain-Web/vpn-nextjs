import { redirect } from "next/navigation";

// The wallet lives in the customer dashboard now.
export default function WalletRedirectPage() {
  redirect("/dashboard/wallet");
}
