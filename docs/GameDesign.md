# Wake Up the Moon

![Overhead playfield](references/TableBlueprint.png)

[Editable SVG](references/TableBlueprint.svg)

## Shot sequence

1. Launch up the right lane, around the top orbit and into the bumpers. Prevent reverse entry into the shooter lane.
2. A, B and C can be hit in any order. Each first contact lights that alien. Repeat hits score but never count as another alien. At three unique lights the Moon opens its eyes and the glass tube pulses.
3. A right-flipper shot toward the upper-left yellow planet arms a 2× jackpot. This is optional. Repeat hits do not stack.
4. A left-flipper shot enters the pink tube on the right. A lit entry awards one jackpot and resets the lights and multiplier. An unlit entry preserves progress and awards no jackpot.
5. Both entries feed the hidden right return toward the right flipper. Keep the ball clear of the separate vertical launch lane. A miss between the flippers drains the ball.

## Proposed first-playtest defaults

Kevin has not fixed these numbers or controls. Tune them after playing.

| Action | Result |
|---|---|
| Hold and release Space | Charge and launch a served ball |
| A or left arrow, D or right arrow | Raise corresponding flipper while held |
| P | Toggle pause |
| R after game over | Start a fresh game |
| Bumper contact | 100 points once per impact |
| Planet contact | 250 points and arm 2× |
| Lit tube | 5,000 points or 10,000 with 2× |

Start with three balls. On a drain, consume one ball, clear lights and bonus, keep score and serve if any remain. End after the third drain. Pause on focus loss and release held keys. Show score, balls remaining including current ball, alien progress and bonus. Use one short objective at a time.

Test case: A, A, B, C, planet, lit tube yields 10,650 points. On return, all three lights are off and the bonus is 1×. No second award is possible without relighting.

Later ideas include Meteor Shower multiball and additional missions. Prove single-ball play first.
