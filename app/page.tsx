import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import Dashboard from "@/components/Dashboard";

export default async function Home() {
  if (!(await hasSession())) redirect("/login");

  return <Dashboard />;
}
