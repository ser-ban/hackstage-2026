// The camera drift baked into a saved talking clip with ffmpeg, after it is generated.
/**
 * The light camera drift of a saved talking clip: a frame that never moves reads as generated.
 * The clip is scaled up by 2.5% and cropped back to its own size, and the crop window wanders: a
 * slow sway, and now and then a short tremor that comes and goes. The lead approved this look on
 * 12 Dec; a stronger, constant shake was rejected ("too much and too deterministic").
 */
export function driftFilter(width: number, height: number): string {
  const sway = (size: string, own: number, slow: string, burst: string, tremor: string) =>
    `(${size}-${own})/2+(${size}-${own})/2*(0.5*sin(${slow})+0.5*pow(max(0\\,sin(${burst}))\\,6)*sin(${tremor}))`;
  const x = sway("iw", width, "2*PI*0.07*t+0.4", "2*PI*0.19*t+1.1", "2*PI*1.3*t");
  const y = sway("ih", height, "2*PI*0.05*t+2.0", "2*PI*0.13*t+3.0", "2*PI*1.1*t+0.7");
  return `scale=iw*1.025:ih*1.025,crop=${width}:${height}:x='${x}':y='${y}'`;
}
