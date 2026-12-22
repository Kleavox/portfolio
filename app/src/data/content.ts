import content from "./content.json";
import { BOARD_MODELS, type BoardModelId } from "./models.generated";

export type Project = {
  slug: string;
  name: string;
  summary?: string;
  description?: string;
  status?: string;
  stack?: string;
  repo?: string;
  model?: string;
};

export const profile = content.profile;
export const about = content.about;
export const contact = content.contact;
export const projects: readonly Project[] = content.projects;

export function projectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

function pick(slugs: readonly string[]): Project[] {
  return slugs.map((slug) => {
    const project = projectBySlug(slug);
    if (!project) throw new Error(`content.json names an unknown project: ${slug}`);
    return project;
  });
}

export const selected = pick(content.selected);

export const groups = content.groups.map((group) => ({
  title: group.title,
  projects: pick(group.projects),
}));

export function modelOf(project: Project): BoardModelId | null {
  return project.model && project.model in BOARD_MODELS ? (project.model as BoardModelId) : null;
}

export function repoLabel(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}
