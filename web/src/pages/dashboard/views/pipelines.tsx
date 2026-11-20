import { useT } from "@/lib/i18n"
import { hm } from "../content"
import { Heatmap, Panel } from "./overview"

/* Pipelines (vue « heatmaps ») : port de HeatmapsView, mêmes 4 matrices (données de démo). */

const MAPS = [
  {
    sub: hm.p1Sub,
    title: hm.p1Title,
    values: [[0.82, 0.6, 0.35, 0.28, 0.46, 0.2], [0.55, 0.71, 0.42, 0.34, 0.33, 0.22], [0.38, 0.48, 0.6, 0.5, 0.26, 0.24]],
  },
  {
    sub: hm.p2Sub,
    title: hm.p2Title,
    values: [[0.34, 0.5, 0.3, 0.22, 0.18, 0.1], [0.4, 0.78, 0.44, 0.36, 0.2, 0.12], [0.28, 0.42, 0.62, 0.3, 0.24, 0.14]],
  },
  {
    sub: hm.p3Sub,
    title: hm.p3Title,
    values: [[0.42, 0.36, 0.4, 0.2, 0.28, 0.17], [0.3, 0.36, 0.39, 0.22, 0.26, 0.16], [0.38, 0.34, 0.55, 0.3, 0.3, 0.2]],
  },
  {
    sub: hm.p4Sub,
    title: hm.p4Title,
    values: [[0.66, 0.4, 0.3, 0.24, 0.34, 0.18], [0.44, 0.5, 0.32, 0.28, 0.26, 0.16], [0.3, 0.38, 0.46, 0.34, 0.28, 0.2]],
  },
]

export function PipelinesView() {
  const t = useT()
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {MAPS.map((m) => (
        <Panel key={m.title.EN} title={t(m.title)} sub={t(m.sub)}>
          <Heatmap values={m.values} />
        </Panel>
      ))}
    </div>
  )
}
