import { createFileRoute } from "@tanstack/react-router";
import { ChanceBench } from "@/components/chance-bench";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <ChanceBench />;
}
