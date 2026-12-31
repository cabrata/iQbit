import React, { FC } from "react";

type Ring = {
  value: number;
  color: string;
};

type Props = {
  size?: number;
  strokeWidth?: number;
  rings: Ring[];
};

export const ActivityRing: FC<Props> = ({
  size = 120,
  strokeWidth = 14,
  rings,
}) => {
  const center = size / 2;
  const radius = Math.max(4, (size - strokeWidth) / 2);
  const calcCircumference = (r: number) => 2 * Math.PI * r;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      {rings.map((ring, index) => {
        const ringRadius = Math.max(4, radius - index * (strokeWidth + 4));
        const circumference = calcCircumference(ringRadius);
        const progress = Math.max(0, ring.value / 100);
        const totalTurns = Math.min(progress, 1);

        return (
          <g key={index} transform={`rotate(-90 ${center} ${center})`}>
            <circle
              cx={center}
              cy={center}
              r={ringRadius}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              opacity={0.14}
            />
            <circle
              cx={center}
              cy={center}
              r={ringRadius}
              fill="none"
              stroke={ring.color}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - totalTurns)}
              strokeLinecap="round"
              style={{ transition: "stroke-dashoffset 0.4s ease" }}
            />
          </g>
        );
      })}
    </svg>
  );
};

export default ActivityRing;
