import { redirect } from "next/navigation";

// Orders live in the customer dashboard now.
export default function OrdersRedirectPage() {
  redirect("/dashboard/orders");
}
