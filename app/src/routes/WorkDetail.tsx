import { lazy, Suspense, type ReactNode } from "react";
import { Link, useParams } from "react-router";
import ComponentList from "../components/ComponentList";
import ErrorBoundary from "../components/ErrorBoundary";
import Meta from "../components/Meta";
import ProjectFacts from "../components/ProjectFacts";
import Status from "../components/Status";
import { modelOf, profile, projectBySlug, projects, type Project } from "../data/content";
import BoardFallback from "../three/BoardFallback";
import { beatsFor, trackHeightVh } from "../three/reveal";
import { useNearViewport } from "../three/useNearViewport";
import { useRenderMode } from "../three/useRenderMode";

const BoardViewer = lazy(() => import("../three/BoardViewer"));

function BackLink() {
  return (
    <Link
      to="/#projects"
      className="kvx-ui group inline-flex min-h-11 items-center gap-2 text-base text-muted transition-colors hover:text-ink"
    >
      <span aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5">
        ←
      </span>
      All projects
    </Link>
  );
}

function MoreProjects({ current }: { current: Project }) {
  const others = projects.filter((project) => project.slug !== current.slug);
  return (
    <section aria-labelledby="more-title" className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
        <h2 id="more-title" className="text-xl font-bold tracking-tight">
          More projects
        </h2>
        <ul className="mt-6 grid gap-x-8 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {others.map((project) => (
            <li key={project.slug} className="border-b border-line">
              <Link
                to={`/work/${project.slug}`}
                className="group -mx-3 block rounded-md px-3 py-4 transition-colors hover:bg-surface"
              >
                <span className="kvx-ui block text-base font-semibold transition-colors group-hover:text-accent">
                  {project.name}
                </span>
                <span className="mt-1 line-clamp-2 block text-base leading-relaxed text-muted">
                  {project.summary ?? project.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function WorkDetail() {
  const { slug } = useParams();
  const project = slug ? projectBySlug(slug) : undefined;
  const mode = useRenderMode();
  const [near, trackRef] = useNearViewport();

  if (!project) {
    return (
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <Meta title={`Not found – ${profile.name}`} description="No project by that name." />
        <h1 className="kvx-title">No project by that name.</h1>
        <div className="mt-8">
          <BackLink />
        </div>
      </section>
    );
  }

  const modelId = modelOf(project);
  const text = project.description ?? project.summary ?? "";
  const withoutCanvas = modelId && (
    <div className="space-y-12">
      <BoardFallback modelId={modelId} />
      <ComponentList modelId={modelId} />
    </div>
  );

  return (
    <>
      <article className="mx-auto max-w-6xl px-5 pb-14 pt-6 sm:px-8 sm:pb-20 sm:pt-10">
        <Meta title={`${project.name} – ${profile.name}`} description={text} />
        <BackLink />
        <div className="mt-8 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0">
            <h1 className="kvx-title">{project.name}</h1>
            {project.status && (
              <div className="mt-4">
                <Status status={project.status} />
              </div>
            )}
            <p className="kvx-measure mt-8 text-xl leading-relaxed">{text}</p>
          </div>
          <div className="lg:pt-3">
            <ProjectFacts project={project} />
          </div>
        </div>
      </article>

      {modelId && (
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="border-t border-line pt-10">
            <h2 className="text-xl font-bold tracking-tight">The board, part by part</h2>
            <p className="kvx-measure mt-2 text-base text-muted">
              {mode === "full"
                ? "Scroll to lift the parts off the board and step through them one at a time."
                : "The 3D view is off on this device, so here is the parts list instead."}
            </p>
          </div>
        </div>
      )}

      {modelId &&
        (mode === "full" ? (
          <div
            ref={trackRef}
            style={{ minHeight: `${trackHeightVh(beatsFor(modelId).length)}vh` }}
          >
            {near && (
              <ErrorBoundary key={project.slug} fallback={<Measured>{withoutCanvas}</Measured>}>
                <Suspense fallback={null}>
                  <BoardViewer modelId={modelId} />
                </Suspense>
              </ErrorBoundary>
            )}
          </div>
        ) : (
          <Measured>{withoutCanvas}</Measured>
        ))}

      <MoreProjects current={project} />
    </>
  );
}

function Measured({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">{children}</div>;
}
