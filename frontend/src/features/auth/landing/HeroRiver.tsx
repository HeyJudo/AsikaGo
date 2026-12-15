import riverRaw from './art/river.svg?raw'
import { AnimatedSvg } from './LandingArt'

/** The animated Pasig River behind the hero: drifting water lines, bobbing ferry, wake shimmer, gliding birds. */
export function HeroRiver({ className }: { className?: string }) {
  return <AnimatedSvg svg={riverRaw} artClass="hero-river-art" className={className} />
}
