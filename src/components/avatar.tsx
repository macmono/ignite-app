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

const INK = "#4a3628";
const eyes = (y = 25, gap = 7, r = 2.6) => (
  <>
    <circle cx={24 - gap} cy={y} r={r} fill={INK} />
    <circle cx={24 + gap} cy={y} r={r} fill={INK} />
    <circle cx={24 - gap + 0.9} cy={y - 0.9} r={0.8} fill="#fff" />
    <circle cx={24 + gap + 0.9} cy={y - 0.9} r={0.8} fill="#fff" />
  </>
);
const cheeks = (y = 30) => (
  <>
    <circle cx={13} cy={y} r={2.6} fill="#f4a3a3" opacity={0.7} />
    <circle cx={35} cy={y} r={2.6} fill="#f4a3a3" opacity={0.7} />
  </>
);
const smile = (y = 32) => <path d={`M21 ${y}q3 2.6 6 0`} stroke={INK} strokeWidth={1.6} fill="none" strokeLinecap="round" />;

// Each drawing sits in a 48 x 48 box on a soft background circle.
const DRAWINGS: Record<AvatarName, { bg: string; art: ReactNode }> = {
  fox: {
    bg: "#ffe1c2",
    art: (
      <>
        <path d="M9 9l9 9-8 4zM39 9l-9 9 8 4z" fill="#e9772e" />
        <path d="M11 12l5 6-4 2zM37 12l-5 6 4 2z" fill="#fff3e6" />
        <path d="M8 22c0-6 7-9 16-9s16 3 16 9c0 9-7 17-16 17S8 31 8 22z" fill="#e9772e" />
        <path d="M13 28c3 0 7 2 11 2s8-2 11-2c-2 6-6 10-11 10s-9-4-11-10z" fill="#fff3e6" />
        {eyes(24, 7)}
        <ellipse cx={24} cy={31} rx={2.4} ry={1.8} fill={INK} />
      </>
    ),
  },
  owl: {
    bg: "#e8dcc8",
    art: (
      <>
        <path d="M10 12l6 5M38 12l-6 5" stroke="#8a5a3b" strokeWidth={4} strokeLinecap="round" />
        <ellipse cx={24} cy={27} rx={15} ry={14} fill="#a0704c" />
        <ellipse cx={24} cy={31} rx={9} ry={9} fill="#e9d4b4" />
        <circle cx={17.5} cy={23} r={6} fill="#fff" />
        <circle cx={30.5} cy={23} r={6} fill="#fff" />
        {eyes(23, 6.5, 3)}
        <path d="M22 27l2 3.5 2-3.5z" fill="#f2a81d" />
      </>
    ),
  },
  bear: {
    bg: "#f3dcc4",
    art: (
      <>
        <circle cx={12} cy={13} r={6} fill="#9b6a43" />
        <circle cx={36} cy={13} r={6} fill="#9b6a43" />
        <circle cx={12} cy={13} r={3} fill="#d9a77d" />
        <circle cx={36} cy={13} r={3} fill="#d9a77d" />
        <circle cx={24} cy={26} r={15} fill="#9b6a43" />
        <ellipse cx={24} cy={31} rx={7} ry={5.5} fill="#e7c3a0" />
        {eyes(23, 6.5)}
        <ellipse cx={24} cy={29.5} rx={2.6} ry={2} fill={INK} />
        {smile(32.5)}
      </>
    ),
  },
  bunny: {
    bg: "#f6e2ee",
    art: (
      <>
        <ellipse cx={17} cy={11} rx={4} ry={10} fill="#f2f2f2" stroke="#d8d0d4" />
        <ellipse cx={31} cy={11} rx={4} ry={10} fill="#f2f2f2" stroke="#d8d0d4" />
        <ellipse cx={17} cy={11} rx={1.8} ry={7} fill="#f6b8c8" />
        <ellipse cx={31} cy={11} rx={1.8} ry={7} fill="#f6b8c8" />
        <circle cx={24} cy={28} r={13} fill="#f7f7f7" stroke="#d8d0d4" />
        {eyes(26, 5.5)}
        {cheeks(31)}
        <path d="M22.5 30h3l-1.5 1.6z" fill="#e88aa2" />
        {smile(32.5)}
      </>
    ),
  },
  cat: {
    bg: "#e2e6ee",
    art: (
      <>
        <path d="M10 8l3 14 8-7zM38 8l-3 14-8-7z" fill="#8f95a3" />
        <path d="M12 12l1.5 7 4-3.5zM36 12l-1.5 7-4-3.5z" fill="#f6b8c8" />
        <circle cx={24} cy={27} r={14} fill="#8f95a3" />
        {eyes(25, 6)}
        <path d="M22.5 29.5h3l-1.5 1.6z" fill="#f6b8c8" />
        <path d="M24 31v1.5M21 32.5q1.5 1.5 3 0q1.5 1.5 3 0" stroke={INK} strokeWidth={1.3} fill="none" strokeLinecap="round" />
        <path d="M8 27l8 1M8 31l8-1M40 27l-8 1M40 31l-8-1" stroke="#fff" strokeWidth={1.1} strokeLinecap="round" />
      </>
    ),
  },
  dog: {
    bg: "#f5e6c8",
    art: (
      <>
        <circle cx={24} cy={26} r={14} fill="#d9a066" />
        <path d="M11 14c-4 2-5 10-2 15 3-1 5-6 5-12zM37 14c4 2 5 10 2 15-3-1-5-6-5-12z" fill="#8a5a3b" />
        <ellipse cx={24} cy={31} rx={7} ry={5.5} fill="#f6e3c6" />
        <circle cx={18} cy={22} r={3.5} fill="#8a5a3b" opacity={0.35} />
        {eyes(23, 6)}
        <ellipse cx={24} cy={29} rx={2.8} ry={2.1} fill={INK} />
        <path d="M24 31v1.5M21 33q3 2.5 6 0" stroke={INK} strokeWidth={1.4} fill="none" strokeLinecap="round" />
        <path d="M23 34.5h2v2.5a1 1 0 0 1-2 0z" fill="#ef7f8f" />
      </>
    ),
  },
  panda: {
    bg: "#e3f0e0",
    art: (
      <>
        <circle cx={12} cy={13} r={5.5} fill="#2f2a28" />
        <circle cx={36} cy={13} r={5.5} fill="#2f2a28" />
        <circle cx={24} cy={26} r={15} fill="#fff" stroke="#d9d4cf" />
        <ellipse cx={17} cy={24} rx={4.2} ry={5} fill="#2f2a28" transform="rotate(-20 17 24)" />
        <ellipse cx={31} cy={24} rx={4.2} ry={5} fill="#2f2a28" transform="rotate(20 31 24)" />
        <circle cx={17.5} cy={24} r={1.7} fill="#fff" />
        <circle cx={30.5} cy={24} r={1.7} fill="#fff" />
        <ellipse cx={24} cy={30} rx={2.6} ry={1.9} fill="#2f2a28" />
        {smile(32.5)}
        {cheeks(31)}
      </>
    ),
  },
  koala: {
    bg: "#dfe8ec",
    art: (
      <>
        <circle cx={10} cy={18} r={7.5} fill="#9aa4ab" />
        <circle cx={38} cy={18} r={7.5} fill="#9aa4ab" />
        <circle cx={10} cy={18} r={4} fill="#eef0f1" />
        <circle cx={38} cy={18} r={4} fill="#eef0f1" />
        <circle cx={24} cy={26} r={13.5} fill="#aab3b9" />
        {eyes(23, 6)}
        <ellipse cx={24} cy={29} rx={3.4} ry={4.4} fill="#3b3433" />
        {cheeks(31)}
      </>
    ),
  },
  penguin: {
    bg: "#dcecf6",
    art: (
      <>
        <ellipse cx={24} cy={26} rx={15} ry={15} fill="#2f3440" />
        <path d="M13 26c0-6 5-8 11-5 6-3 11-1 11 5 0 8-5 13-11 13s-11-5-11-13z" fill="#fff" />
        {eyes(26, 5.5)}
        <path d="M21 30h6l-3 3.5z" fill="#f2a81d" />
        {cheeks(32)}
      </>
    ),
  },
  turtle: {
    bg: "#e2f1d8",
    art: (
      <>
        <path d="M6 38c2-9 9-14 18-14s16 5 18 14z" fill="#5c8f45" />
        <path d="M14 38l4-8h12l4 8M24 24v6" stroke="#3f6b2f" strokeWidth={1.5} fill="none" />
        <circle cx={24} cy={19} r={10} fill="#9ccb72" />
        {eyes(18, 4.5, 2.2)}
        <path d="M21 22.5q3 2.4 6 0" stroke={INK} strokeWidth={1.5} fill="none" strokeLinecap="round" />
        <circle cx={17} cy={21} r={1.8} fill="#f4a3a3" opacity={0.7} />
        <circle cx={31} cy={21} r={1.8} fill="#f4a3a3" opacity={0.7} />
      </>
    ),
  },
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
  const d = DRAWINGS[animal];
  return (
    <svg className="avatar-art" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <circle cx={24} cy={24} r={24} fill={d.bg} />
      {d.art}
    </svg>
  );
}
