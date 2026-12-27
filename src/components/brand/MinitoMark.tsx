import React, { useId } from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import {
  MARK_BOUNDS,
  MARK_PATH,
  MARK_STROKE,
  STAR_GRADIENT,
  STAR_PATH,
  STAR_STROKE,
  STEPS_GRADIENT,
} from './mark';

const { left, top, right, bottom } = MARK_BOUNDS;
const SIDE = Math.max(right - left, bottom - top);
// A square with the mark in its middle.
const VIEW_BOX = `${(left + right - SIDE) / 2} ${(top + bottom - SIDE) / 2} ${SIDE} ${SIDE}`;

type MinitoMarkProps = {
  size?: number;
  /** One flat colour for the whole mark, for monochrome surfaces. */
  color?: string;
};

/** The Minito mark. The drawing, and what it stands for, is in ./mark. */
export function MinitoMark({ size = 64, color }: MinitoMarkProps) {
  // Gradient ids must be unique per instance; useId's colons are not valid in a url() reference.
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradients = [
    { id: `minitoSteps${id}`, ...STEPS_GRADIENT },
    { id: `minitoStar${id}`, ...STAR_GRADIENT },
  ];
  const [steps, star] = gradients.map((gradient) => color ?? `url(#${gradient.id})`);

  return (
    <Svg width={size} height={size} viewBox={VIEW_BOX} accessibilityRole="image">
      {color ? null : (
        <Defs>
          {gradients.map(({ id: gradientId, from, to, stops }) => (
            <LinearGradient
              key={gradientId}
              id={gradientId}
              x1={from[0]}
              y1={from[1]}
              x2={to[0]}
              y2={to[1]}
              gradientUnits="userSpaceOnUse"
            >
              {stops.map(([offset, stopColor]) => (
                <Stop key={offset} offset={offset} stopColor={stopColor} />
              ))}
            </LinearGradient>
          ))}
        </Defs>
      )}
      <Path
        d={MARK_PATH}
        fill="none"
        stroke={steps}
        strokeWidth={MARK_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d={STAR_PATH}
        fill={star}
        stroke={star}
        strokeWidth={STAR_STROKE}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
