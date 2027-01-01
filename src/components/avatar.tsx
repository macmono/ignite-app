// Animal avatars: a fixed set of drawings (no photo uploads). The database checks the
// name against the same list (members.avatar, migration 20270101000100).
import type { ReactNode } from "react";

export const AVATARS = ["fox", "owl", "bear", "bunny", "cat", "dog", "panda", "koala", "penguin", "turtle"] as const;
export type AvatarName = (typeof AVATARS)[number];

export const AVATAR_LABELS: Record<AvatarName, string> = {
  fox: "Fox", owl: "Owl", bear: "Bear", bunny: "Bunny", cat: "Cat",
  dog: "Dog", panda: "Panda", koala: "Koala", penguin: "Penguin", turtle: "Turtle",
};

export function isAvatarName(v: unknown): v is AvatarName {
  return typeof v === "string" && (AVATARS as readonly string[]).includes(v);
}

// Style (user testing, 1 Jan): thick brown outline, flat colours, dot eyes, a small "w" mouth.
// No background circle, so the face fills the space on small spots like the prayer notes.
const INK = "#4a3628";
const line = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: "round" as const };
const dots = (y = 25, gap = 6.5, fill = INK) => (
  <>
    <circle cx={24 - gap} cy={y} r={2} fill={fill} />
    <circle cx={24 + gap} cy={y} r={2} fill={fill} />
  </>
);
const mouth = (y = 32, stroke = INK) => (
  <path d={`M21 ${y}q1.5 1.8 3 0q1.5 1.8 3 0`} stroke={stroke} strokeWidth={1.5} fill="none" strokeLinecap="round" />
);
const blush = (y = 32, x = 10) => (
  <>
    <ellipse cx={24 - x} cy={y} rx={2.4} ry={1.5} fill="#f4a3a3" />
    <ellipse cx={24 + x} cy={y} rx={2.4} ry={1.5} fill="#f4a3a3" />
  </>
);

// Each drawing sits in a 48 x 48 box.
const DRAWINGS: Record<AvatarName, ReactNode> = {
  bear: (
    <>
      <g {...line}>
        <circle cx={12} cy={13} r={6} fill="#a0683f" />
        <circle cx={36} cy={13} r={6} fill="#a0683f" />
        <ellipse cx={24} cy={27} rx={17} ry={15} fill="#a0683f" />
      </g>
      <circle cx={12} cy={13} r={2.8} fill="#d9a27a" />
      <circle cx={36} cy={13} r={2.8} fill="#d9a27a" />
      <ellipse cx={24} cy={31.5} rx={7} ry={5.5} fill="#e8c39b" />
      {dots(25)}
      <ellipse cx={24} cy={29.5} rx={2.2} ry={1.6} fill={INK} />
      {mouth(32)}
    </>
  ),
  fox: (
    <>
      <g {...line}>
        <path d="M8 24L11 7l11 7z" fill="#f0872f" />
        <path d="M40 24L37 7l-11 7z" fill="#f0872f" />
      </g>
      <path d="M12.5 12l1-2.6 4.5 4.2-5 3z" fill="#fff3e6" />
      <path d="M35.5 12l-1-2.6-4.5 4.2 5 3z" fill="#fff3e6" />
      <path d="M6 26c0-9 8-13 18-13s18 4 18 13c0 9-8 15-18 15S6 35 6 26z" fill="#f0872f" />
      <path d="M7 28c5-1 10 2 17 2s12-3 17-2c-2 8-9 13-17 13S9 36 7 28z" fill="#fff7ee" />
      <path d="M6 26c0-9 8-13 18-13s18 4 18 13c0 9-8 15-18 15S6 35 6 26z" fill="none" {...line} />
      {dots(25)}
      <ellipse cx={24} cy={29.5} rx={2.2} ry={1.6} fill={INK} />
      {mouth(32)}
    </>
  ),
  cat: (
    <>
      <g {...line}>
        <path d="M9 22c-1-6 0-11 2-14 4 1 7 4 9 6z" fill="#f2a65a" />
        <path d="M39 22c1-6 0-11-2-14-4 1-7 4-9 6z" fill="#f2a65a" />
        <ellipse cx={24} cy={27} rx={17} ry={14.5} fill="#f2a65a" />
      </g>
      <path d="M24 14v4.5M19.5 15l1 3.5M28.5 15l-1 3.5" stroke="#b5652a" strokeWidth={2} strokeLinecap="round" />
      <ellipse cx={24} cy={31.5} rx={6.5} ry={4.8} fill="#fff3e3" />
      {dots(25)}
      <path d="M22.2 28.6h3.6l-1.8 1.9z" fill="#e88aa2" />
      {mouth(31.5)}
      <path d="M4 27h7M4.5 31l6.5-1.5M44 27h-7M43.5 31L37 29.5" stroke={INK} strokeWidth={1.3} strokeLinecap="round" />
    </>
  ),
  dog: (
    <>
      <ellipse cx={24} cy={27} rx={15.5} ry={14.5} fill="#ecd092" {...line} />
      <ellipse cx={24} cy={32} rx={7} ry={5} fill="#fff6e0" />
      <g {...line}>
        <path d="M11 13c-6 1-8 11-4 17 4-1 7-8 8-13z" fill="#a0683f" />
        <path d="M37 13c6 1 8 11 4 17-4-1-7-8-8-13z" fill="#a0683f" />
      </g>
      {dots(25, 6)}
      <ellipse cx={24} cy={29.5} rx={2.4} ry={1.7} fill={INK} />
      {mouth(32)}
    </>
  ),
  bunny: (
    <>
      <g {...line}>
        <ellipse cx={18} cy={12} rx={4.5} ry={10} fill="#fff" />
        <ellipse cx={30} cy={12} rx={4.5} ry={10} fill="#fff" />
      </g>
      <ellipse cx={18} cy={12.5} rx={2} ry={6.5} fill="#f7b6c8" />
      <ellipse cx={30} cy={12.5} rx={2} ry={6.5} fill="#f7b6c8" />
      <ellipse cx={24} cy={30} rx={14.5} ry={12.5} fill="#fff" {...line} />
      {blush(33, 9.5)}
      {dots(28, 5.5)}
      <path d="M22.2 31h3.6l-1.8 1.9z" fill="#e88aa2" />
      {mouth(33.5)}
    </>
  ),
  panda: (
    <>
      <g {...line}>
        <circle cx={12} cy={14} r={5.5} fill="#2f2a28" />
        <circle cx={36} cy={14} r={5.5} fill="#2f2a28" />
        <ellipse cx={24} cy={27} rx={17} ry={15} fill="#fff" />
      </g>
      <ellipse cx={17} cy={26} rx={4.2} ry={5} fill="#2f2a28" transform="rotate(-20 17 26)" />
      <ellipse cx={31} cy={26} rx={4.2} ry={5} fill="#2f2a28" transform="rotate(20 31 26)" />
      <circle cx={17.5} cy={25.5} r={1.4} fill="#fff" />
      <circle cx={30.5} cy={25.5} r={1.4} fill="#fff" />
      <ellipse cx={24} cy={30.5} rx={2.2} ry={1.6} fill="#2f2a28" />
      {mouth(33, "#2f2a28")}
    </>
  ),
  koala: (
    <>
      <g {...line}>
        <circle cx={9} cy={19} r={7.5} fill="#9aa3aa" />
        <circle cx={39} cy={19} r={7.5} fill="#9aa3aa" />
      </g>
      <circle cx={9} cy={19} r={4} fill="#f2eef0" />
      <circle cx={39} cy={19} r={4} fill="#f2eef0" />
      <ellipse cx={24} cy={27} rx={15} ry={14} fill="#aab3b9" {...line} />
      {dots(25)}
      <ellipse cx={24} cy={30} rx={3.6} ry={4.6} fill="#3b3433" />
      {blush(32, 10)}
    </>
  ),
  penguin: (
    <>
      <circle cx={24} cy={26} r={16} fill="#2f3440" />
      <path d="M24 18c-4-4-13-2-13 8 0 9 6 14 13 14s13-5 13-14c0-10-9-12-13-8z" fill="#fff" />
      <circle cx={24} cy={26} r={16} fill="none" {...line} />
      {dots(26, 5.5, "#2f3440")}
      <path d="M21 29.5h6l-3 3.5z" fill="#f2a81d" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      {blush(31, 9.5)}
    </>
  ),
  owl: (
    <>
      <g {...line}>
        <path d="M9 17L11 7l8 6z" fill="#9b6a43" />
        <path d="M39 17L37 7l-8 6z" fill="#9b6a43" />
        <ellipse cx={24} cy={27} rx={16} ry={15} fill="#9b6a43" />
      </g>
      <g stroke={INK} strokeWidth={1.6}>
        <circle cx={17.5} cy={25} r={6.3} fill="#f3e2c4" />
        <circle cx={30.5} cy={25} r={6.3} fill="#f3e2c4" />
      </g>
      <circle cx={17.5} cy={25} r={2.4} fill={INK} />
      <circle cx={30.5} cy={25} r={2.4} fill={INK} />
      <path d="M22 30.5h4L24 34z" fill="#f2a81d" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
    </>
  ),
  turtle: (
    <>
      <ellipse cx={24} cy={28} rx={15} ry={13.5} fill="#9ccb72" {...line} />
      <path d="M10 22c0-9 6-14 14-14s14 5 14 14z" fill="#5c8f45" {...line} />
      <path d="M18 22l2-6h8l2 6M24 10v6" stroke="#3f6b2f" strokeWidth={1.5} fill="none" />
      {dots(28, 6)}
      {blush(33, 10)}
      <path d="M20.5 32q3.5 3 7 0" stroke={INK} strokeWidth={1.5} fill="none" strokeLinecap="round" />
    </>
  ),
};

/**
 * A person's avatar: their animal if they picked one, otherwise the first letter of
 * their name in the usual circle. Decorative (the name is always shown next to it).
 */
export function Avatar({ name, avatar, size = 40 }: { name: string; avatar?: string | null; size?: number }) {
  if (!isAvatarName(avatar)) {
    return (
      <span className="avatar" aria-hidden="true" style={size !== 40 ? { width: size, height: size, fontSize: Math.round(size * 0.4) } : undefined}>
        {name.charAt(0)}
      </span>
    );
  }
  return <AnimalArt animal={avatar} size={size} />;
}

export function AnimalArt({ animal, size = 40 }: { animal: AvatarName; size?: number }) {
  return (
    <svg className="avatar-art" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      {DRAWINGS[animal]}
    </svg>
  );
}
