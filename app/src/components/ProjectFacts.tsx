import type { ReactNode } from "react";
import type { Project } from "../data/content";
import { repoLabel } from "../data/content";

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-4 gap-y-0.5 py-2.5 @min-[22rem]:grid-cols-[6.5rem_minmax(0,1fr)]">
      <dt className="pt-0.5 text-sm font-semibold text-quiet">{term}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

export default function ProjectFacts({ project }: { project: Project }) {
  if (!project.stack && !project.repo) return null;
  return (
    <dl className="@container divide-y divide-line border-y border-line text-base">
      {project.stack && <Row term="Stack">{project.stack}</Row>}
      {project.repo && (
        <Row term="Repository">
          <a href={project.repo} className="kvx-link">
            {repoLabel(project.repo)}
          </a>
        </Row>
      )}
    </dl>
  );
}
