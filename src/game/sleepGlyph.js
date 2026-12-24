import * as T from 'three'

export function sleepGlyph(){
  const glyph=new T.Shape()
  glyph.moveTo(-.38,.49)
  glyph.lineTo(.36,.49)
  glyph.quadraticCurveTo(.57,.48,.43,.29)
  glyph.lineTo(-.17,-.26)
  glyph.lineTo(.38,-.26)
  glyph.bezierCurveTo(.53,-.26,.53,-.49,.38,-.49)
  glyph.lineTo(-.36,-.49)
  glyph.quadraticCurveTo(-.57,-.48,-.43,-.29)
  glyph.lineTo(.17,.26)
  glyph.lineTo(-.38,.26)
  glyph.bezierCurveTo(-.53,.26,-.53,.49,-.38,.49)
  return new T.ShapeGeometry(glyph)
}
