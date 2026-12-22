// Table-space centerline, in render units. The last stretch runs inside the Moon.
export function tunnelPoint(f){
  const u=Math.min(1,f/.76)
  const bend=Math.sin(Math.PI*u)
  return [
    7.04+.83*bend*bend-.52*u*u*(3-2*u),
    .52+.915*u*u*(3-2*u),
    7.9-5*f
  ]
}
