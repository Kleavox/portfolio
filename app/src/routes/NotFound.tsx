import { Link } from "react-router";
import Meta from "../components/Meta";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <Meta title="Not found" description="No route to that page." />
      <h1 className="kvx-title">No route to that page.</h1>
      <Link
        to="/"
        className="kvx-ui group mt-8 inline-flex min-h-11 items-center gap-2 text-base text-muted transition-colors hover:text-ink"
      >
        <span aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5">
          ←
        </span>
        Back to the home page
      </Link>
    </section>
  );
}
