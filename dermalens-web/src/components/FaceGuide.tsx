import { Check } from "lucide-react";
import { CIRCLE_RADIUS as R } from "@/lib/analysis/guide";

const GREEN = "#4fbf43";

/**
 * Circle over the camera preview. It fills with green only while the live checks really pass,
 * so the fill is a countdown to the photo, not a scanning effect. Usually it shows no words.
 */
export function FaceGuide({ ready, progress, message, done }: { ready: boolean; progress: number; message: string; done: boolean }) {
  const top = 50 + R - 2 * R * progress;
  return (
    <div className="pointer-events-none absolute inset-0">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <defs>
          <clipPath id="guide-circle">
            <circle cx="50" cy="50" r={R} />
          </clipPath>
        </defs>
        <path
          d={`M-200-200H300V300H-200zM${50 - R} 50a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0z`}
          fillRule="evenodd"
          fill="rgb(20 26 12 / 0.32)"
        />
        <g clipPath="url(#guide-circle)">
          <rect
            x="0"
            y="0"
            width="100"
            height="100"
            fill={GREEN}
            fillOpacity="0.38"
            style={{ transform: `translateY(${top}px)`, transition: "transform 120ms linear" }}
          />
        </g>
        <circle
          cx="50"
          cy="50"
          r={R}
          fill="none"
          stroke={ready ? "#6fd05f" : "#ffffff"}
          strokeWidth="1.2"
          style={{ transition: "stroke 200ms" }}
        />
        <circle
          cx="50"
          cy="50"
          r={R}
          fill="none"
          stroke={GREEN}
          strokeWidth="2.6"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100 100"
          strokeDashoffset={100 - progress * 100}
          opacity={progress > 0.01 ? 1 : 0}
          transform="rotate(-90 50 50)"
          style={{ transition: "stroke-dashoffset 120ms linear" }}
        />
      </svg>
      {done ? (
        <span className="fade-in absolute inset-0 m-auto grid size-20 place-items-center rounded-full bg-[#2f7a27] text-white">
          <Check size={44} strokeWidth={3} aria-hidden />
        </span>
      ) : null}
      <p
        role="status"
        className={
          message
            ? "absolute inset-x-0 bottom-4 mx-auto w-fit rounded-full bg-white px-5 py-2 text-[1rem] leading-snug font-semibold text-[#222b17]"
            : "sr-only"
        }
      >
        {message || (done ? "Photo taken" : ready ? "Hold still" : "")}
      </p>
    </div>
  );
}
