import { vegetable } from './Vegetables'
import { norm, type Product } from './model.ts'
import { Fish, Leaf, Apple } from 'lucide-react'
const fruits = [
  /golden|sari elma/,
  /portakal/,
  /mandalin|satsuma/,
  /limon/,
  /armut/,
  /muz/,
  /\bnar\b/,
  /elma/,
  /cilek/,
  /uzum/,
  /karpuz/,
  /kiraz|visne/,
  /seftali|nektarin/,
  /kayisi/,
  /kivi/,
  /kavun/,
]
export function Produce({ p }: { p: Product }) {
  const n = norm(p.name)
  const i = fruits.findIndex((rx) => rx.test(n))
  if (i >= 0)
    return (
      <span
        role="img"
        aria-label={p.name}
        className="produce fruit-photo"
        style={{
          backgroundPosition:
            ((i % 4) * 100) / 3 + '% ' + (Math.floor(i / 4) * 100) / 3 + '%',
        }}
      />
    )
  const shape = n.includes('domates') ? (
    <>
      <path
        fill="#d93721"
        d="M5 18C2 7 12 5 17 7c13-5 17 10 9 18C20 32 7 29 5 18"
      />
      <ellipse fill="#ff6040" cx="15" cy="16" rx="10" ry="9" />
      <path
        fill="#238849"
        d="M16 8L9 4l4 5-5 3 7-1 3 4 1-5 7 1-6-4 2-4-5 3-2-5z"
      />
      <path
        d="M8 17l2-3"
        stroke="#ffc7a2"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ) : n.includes('salatalik') ? (
    <g transform="rotate(40 16 16)">
      <rect width="11" height="31" x="10" y=".5" rx="6" fill="#267c3d" />
      <path
        d="M13 6v20"
        stroke="#8ec641"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path stroke="#54a636" strokeWidth="2" d="M17 4v5m0 2v8m0 2v6" />
    </g>
  ) : n.includes('patates') ? (
    <>
      <path fill="#d29448" d="M5 14Q1 8 9 5C26-2 30 10 24 16L10 22z" />
      <path
        fill="#eeb867"
        d="M3 17C6 9 14 14 20 11 34 8 33 26 19 28 9 30-1 25 3 17"
      />
      <path
        stroke="#ab702e"
        strokeWidth="2"
        strokeLinecap="round"
        d="M8 18h1m7 5h1m7-7h1M13 8h1"
      />
    </>
  ) : n.includes('sogan') ? (
    <>
      <path
        fill="#d88c3a"
        d="M13 8L11 2l5 4 4-4-2 6C44 26 8 36 4 21 2 15 8 12 13 8"
      />
      <path fill="#ffc97c" d="M15 8C8 24 18 29 18 29S-5 25 15 8" />
      <path fill="#ffdd95" d="M17 8Q30 21 18 28Q24 19 17 8" />
    </>
  ) : n.includes('biber') ? (
    <path fill="#55a638" d="M1 28Q17 20 17 10q2-6 8-3l5-6 1 3-4 5Q31 25 1 28" />
  ) : n.includes('havuc') ? (
    <>
      <path fill="#fc8520" d="M1 31L15 7Q27 5 25 16Z" />
      <path fill="#4d943b" d="M21 9L20 1l4 5 6-5-2 7 4 1-7 4z" />
    </>
  ) : (
    vegetable(n)
  )
  return (
    <span
      className="produce"
      style={{
        background:
          p.group === 'Balık'
            ? '#e2f4fa'
            : /domates|elma|nar/.test(n)
              ? '#fff0ea'
              : /patates|sogan|havuc|limon|muz|portakal/.test(n)
                ? '#fff5df'
                : '#eaf6eb',
      }}
    >
      {shape ? (
        <svg width="26" height="26" viewBox="0 0 32 32">
          {shape}
        </svg>
      ) : p.group === 'Balık' ? (
        <Fish color="#005DA8" />
      ) : p.group === 'Meyve' ? (
        <Apple color="#bf482d" />
      ) : (
        <Leaf color="#147D59" />
      )}
    </span>
  )
}
