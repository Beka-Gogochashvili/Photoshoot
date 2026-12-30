import { redirect } from "next/navigation";

// The address of the review page before it became Moderation.
export default function Page() {
  redirect("/admin/moderation");
}
