import { SectionHeader } from "@/components/blocks/section-header";
import { RepoConnector } from "@/components/repos/repo-connector";
import { AICodeSuggestions } from "@/components/repos/ai-code-suggestions";

export default async function ReposPage() {
  return (
    <section className="flex flex-col gap-8">
      <SectionHeader
        badge="GitHub connections"
        title="Connect a repository"
        description="Pick a repo from your GitHub account and set the branch to track."
      />
      <RepoConnector />
      <AICodeSuggestions />
    </section>
  );
}
