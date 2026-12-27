import { flowIcons, logoBox, logoPath, type FlowIconName } from './flowIconPaths'

export type { FlowIconName } from './flowIconPaths'

export function FlowIcon({ name, size }: { name: FlowIconName; size?: number }) {
  const [box, path] = flowIcons[name]
  return <svg width={size ?? box} height={size ?? box} viewBox={`0 0 ${box} ${box}`} fill="currentColor" aria-hidden="true"><path d={path}/></svg>
}

export function FlentaLogo({ width = 117 }: { width?: number }) {
  return <svg width={width} height={width * logoBox[1] / logoBox[0]} viewBox={`0 0 ${logoBox[0]} ${logoBox[1]}`} fill="var(--brand)" aria-hidden="true"><path d={logoPath}/></svg>
}
