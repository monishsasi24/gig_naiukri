import { redirect } from "next/navigation";

/** Employer home lives at `/employer`; keep this path as an alias. */
export default function EmployerDashboardAlias() {
  redirect("/employer");
}
