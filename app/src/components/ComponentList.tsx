import { BOARD_MODELS, type BoardModelId } from "../data/models.generated";
import { BOARD_PARTS, GROUP_STYLE } from "../data/parts";

export default function ComponentList({ modelId }: { modelId: BoardModelId }) {
  const model = BOARD_MODELS[modelId];
  const parts = BOARD_PARTS[modelId];

  return (
    <div>
      <h2 className="text-xl font-bold tracking-tight">Parts</h2>
      <p className="kvx-kicker mt-1">
        {parts.length} named of {model.components.length} placed
      </p>
      <dl className="mt-4 divide-y divide-line border-t border-line">
        {parts.map((part) => (
          <div
            key={part.ref}
            className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[4rem_minmax(0,14rem)_minmax(0,1fr)]"
          >
            <dt className="flex items-center gap-2 text-sm font-semibold tabular-nums text-ink">
              <span aria-hidden="true" className={`kvx-pad ${GROUP_STYLE[part.group].pad}`} />
              {part.ref}
            </dt>
            <dd className="kvx-ui text-sm">{part.part}</dd>
            <dd className="text-base text-muted">
              {part.role}
              <span className={`kvx-ui ml-2 text-sm ${GROUP_STYLE[part.group].text}`}>
                {part.group}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
