export const haloCenter={x:4.44,y:11.765}

// The 32 Halo lamps run clockwise from the right. The two upper arcs
// correspond to the rear aliens, and the lower arc to the front alien.
export function haloAlien(index){
  if(index>=3 && index<=13)return 2
  if(index>=14 && index<=23)return 0
  return 1
}
