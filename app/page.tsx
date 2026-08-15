import { hasSession } from "@/lib/auth";
import Dashboard from "@/components/Dashboard";
import Landing from "@/components/Landing";

export default async function Home() {
  if (await hasSession()) {
    return <Dashboard />;
  }
  return <Landing />;
}
