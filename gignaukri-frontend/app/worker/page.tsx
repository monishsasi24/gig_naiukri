import { redirect } from "next/navigation";

/** The real worker profile builder lives at /worker/profile. */
export default function WorkerPage() {
  redirect("/worker/profile");
}
