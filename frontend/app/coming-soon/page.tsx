import Link from "next/link";

const FEATURES: Record<string, { title: string; desc: string }> = {
  teams: { title: "Team Workspaces", desc: "Invite teammates, share collections, and collaborate in real time." },
  mocks: { title: "Mock Servers", desc: "Spin up a mock server from any collection to simulate API responses." },
  docs: { title: "API Documentation", desc: "Auto-generate beautiful, shareable docs from your collections." },
  monitors: { title: "Monitors", desc: "Schedule collection runs and get alerted on failures." },
};

export default function ComingSoon({ searchParams }: { searchParams: { feature?: string } }) {
  const feature = FEATURES[searchParams.feature || ""] || {
    title: "Coming Soon",
    desc: "This feature is on our roadmap.",
  };

  return (
    <div className="min-h-screen bg-pm-bg text-pm-text flex flex-col items-center justify-center px-6 text-center">
      <div className="w-16 h-16 rounded-full bg-pm-panel border border-pm-border flex items-center justify-center text-2xl mb-6">
        🚧
      </div>
      <h1 className="text-2xl font-bold mb-2">{feature.title}</h1>
      <p className="text-pm-textDim max-w-md mb-8">{feature.desc}</p>
      <Link href="/workspace" className="bg-pm-orange hover:bg-pm-orangeDark text-white px-5 py-2.5 rounded font-medium">
        Back to Workspace
      </Link>
    </div>
  );
}
