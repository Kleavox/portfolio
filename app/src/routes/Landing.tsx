import type { ReactNode } from "react";
import { Link } from "react-router";
import Meta from "../components/Meta";
import ProjectFacts from "../components/ProjectFacts";
import Status from "../components/Status";
import { about, contact, groups, modelOf, profile, selected, type Project } from "../data/content";

const mailto = `mailto:${profile.email}`;

const social = [
  { label: "GitHub", href: profile.github },
  { label: "LinkedIn", href: profile.linkedin },
];

const button =
  "kvx-ui inline-flex min-h-11 items-center rounded-md px-5 text-base font-semibold transition-colors";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[11rem_minmax(0,1fr)]">
        <div>
          <h2 id={`${id}-title`} className="text-xl font-bold tracking-tight lg:sticky lg:top-24">
            {title}
          </h2>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

function Unbroken({ text }: { text: string }) {
  return text.split(/(\S+-\S+)/).map((part, index) =>
    index % 2 ? (
      <span key={index} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

function Hero() {
  return (
    <header className="mx-auto max-w-6xl px-5 pb-14 pt-12 sm:px-8 sm:pb-20 sm:pt-20">
      <h1 className="kvx-name">{profile.name}</h1>
      <div className="mt-10 grid gap-x-12 sm:mt-14 lg:grid-cols-[11rem_minmax(0,1fr)]">
        <div className="grid gap-x-12 gap-y-10 md:grid-cols-[minmax(0,1fr)_15rem] lg:col-start-2">
          <div className="max-w-xl">
            <p className="kvx-ui text-2xl font-semibold leading-snug tracking-tight sm:text-[1.75rem]">
              <Unbroken text={profile.headline} />
            </p>
            <p className="mt-5 text-muted">{profile.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={mailto} className={`${button} bg-ink text-paper hover:bg-accent`}>
                Email me
              </a>
              {social.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className={`${button} border border-line-control hover:border-ink`}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
          <dl className="grid content-end gap-4 border-t border-line pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            {profile.facts.map((fact) => (
              <div key={fact.label}>
                <dt className="text-sm font-semibold text-quiet">{fact.label}</dt>
                <dd className="text-base">{fact.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </header>
  );
}

function BoardPicture({ slug, name }: { slug: string; name: string }) {
  const alt = `${name}, the main board and the sensor board, with the parts lifted off`;
  return (
    <div className="flex items-center justify-center bg-paper">
      <img
        src={`/work/${slug}-light.webp`}
        alt={alt}
        width={1200}
        height={800}
        loading="lazy"
        decoding="async"
        className="kvx-only-light h-auto w-full"
      />
      <img
        src={`/work/${slug}-dark.webp`}
        alt={alt}
        width={1200}
        height={800}
        loading="lazy"
        decoding="async"
        className="kvx-only-dark h-auto w-full"
      />
    </div>
  );
}

function ProjectTitle({ project, className }: { project: Project; className: string }) {
  return (
    <h3 className={className}>
      <Link to={`/work/${project.slug}`} className="transition-colors hover:text-accent">
        {project.name}
      </Link>
    </h3>
  );
}

function Featured({ project }: { project: Project }) {
  return (
    <article className="overflow-hidden rounded-lg border border-line transition-colors has-[a:hover]:border-line-control has-[a:focus-visible]:border-line-control md:col-span-2 lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <BoardPicture slug={project.slug} name={project.name} />
      <div className="flex flex-col p-6 sm:p-8">
        <ProjectTitle project={project} className="kvx-heading" />
        {project.status && (
          <div className="mt-4">
            <Status status={project.status} />
          </div>
        )}
        <p className="mt-4 leading-relaxed">{project.description}</p>
        <div className="mt-6">
          <ProjectFacts project={project} />
        </div>
        <Link
          to={`/work/${project.slug}`}
          className="kvx-ui kvx-link mt-4 inline-flex min-h-11 items-center self-start text-base"
        >
          Take the board apart
        </Link>
      </div>
    </article>
  );
}

function Card({ project }: { project: Project }) {
  return (
    <article className="flex flex-col rounded-lg border border-line p-6 transition-colors has-[a:hover]:border-line-control has-[a:focus-visible]:border-line-control sm:p-8">
      <ProjectTitle project={project} className="text-2xl font-bold tracking-tight" />
      {project.status && (
        <div className="mt-4">
          <Status status={project.status} />
        </div>
      )}
      <p className="mt-4 text-base leading-relaxed">{project.description}</p>
      <div className="mt-auto pt-6">
        <ProjectFacts project={project} />
      </div>
    </article>
  );
}

function Work() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {selected.map((project) =>
        modelOf(project) ? (
          <Featured key={project.slug} project={project} />
        ) : (
          <Card key={project.slug} project={project} />
        ),
      )}
    </div>
  );
}

function Index() {
  return (
    <div className="grid gap-x-12 gap-y-12 md:grid-cols-2">
      {groups.map((group) => (
        <div key={group.title}>
          <h3 className="kvx-ui border-b border-ink pb-3 text-base font-semibold">{group.title}</h3>
          <ul className="divide-y divide-line">
            {group.projects.map((project) => (
              <li key={project.slug} className="py-5">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <Link
                    to={`/work/${project.slug}`}
                    className="kvx-ui text-lg font-semibold transition-colors hover:text-accent"
                  >
                    {project.name}
                  </Link>
                  {project.status && <Status status={project.status} />}
                </div>
                <p className="mt-1.5 text-base leading-relaxed text-muted">{project.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function About() {
  return (
    <div className="grid gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_17rem]">
      <p className="kvx-measure text-xl leading-relaxed">{about.text}</p>
      <div>
        <h3 className="kvx-ui border-b border-ink pb-3 text-base font-semibold">Timeline</h3>
        <ol className="ml-1 mt-6 border-l border-line">
          {about.timeline.map((entry) => (
            <li key={entry.date} className="relative pb-6 pl-6 last:pb-0">
              <span
                aria-hidden="true"
                className="absolute -left-[5px] top-2 size-2.5 rounded-full bg-accent ring-4 ring-paper"
              />
              <span className="kvx-ui block text-sm font-semibold tabular-nums text-quiet">
                {entry.date}
              </span>
              <span className="block text-base leading-relaxed">{entry.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Contact() {
  return (
    <div>
      <p className="kvx-measure text-xl leading-relaxed">{contact}</p>
      <a
        href={mailto}
        className="kvx-ui mt-6 inline-block break-words text-3xl font-bold tracking-tight text-accent underline decoration-1 underline-offset-[0.18em] transition-[text-decoration-thickness] hover:decoration-2 sm:text-5xl"
      >
        {profile.email}
      </a>
      <ul className="kvx-ui mt-8 flex flex-wrap gap-x-6 gap-y-2 text-base">
        {social.map((link) => (
          <li key={link.label}>
            <a href={link.href} className="kvx-link inline-flex min-h-11 items-center">
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Landing() {
  return (
    <>
      <Meta title={profile.name} description={profile.headline} />
      <Hero />
      <Section id="work" title="Selected work">
        <Work />
      </Section>
      <Section id="projects" title="All projects">
        <Index />
      </Section>
      <Section id="about" title="About">
        <About />
      </Section>
      <Section id="contact" title="Contact">
        <Contact />
      </Section>
    </>
  );
}
