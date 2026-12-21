export function vegetable(n: string) {
  if (/patlican/.test(n))
    return (
      <>
        <path fill="#283e50" d="M25 8C34 22 12 34 5 27S10 14 15 12L20 6Z" />
        <path stroke="#62859b" strokeWidth="3" strokeLinecap="round" d="M8 22q2-4 8-6" />
        <path fill="#469234" d="M14 10l8-5 4-4 3 1-3 5 3 7-6-3-2 4-1-5Z" />
      </>
    )
  if (/marul|lahana|kivircik|aysberg/.test(n))
    return (
      <>
        <path fill="#419b41" d="M14 30Q0 26 3 16 0 6 9 7 15-3 22 6 33 5 29 16 33 26 14 30" />
        <path fill="#94cf49" d="M14 29Q3 20 9 14 8 6 16 9 26 6 24 16 30 21 17 29" />
        <path fill="none" stroke="#dbec8e" strokeWidth="2" d="M15 29L16 12M16 22l6-6m-6 9-6-7" />
      </>
    )
  if (/kabak|pirasa/.test(n))
    return (
      <g transform="rotate(38 16 16)">
        <path fill="#43813e" d="M14 1h4l1 8h-6Z" />
        <path fill="#79b84d" d="M11 9Q16 4 21 9L23 25Q22 34 10 29Q7 26 11 9" />
        <path fill="none" stroke="#cfe68a" strokeWidth="2.5" d="M14 10L12 24m6-14 1 16" />
      </g>
    )
  if (/brokoli|karnabahar/.test(n))
    return (
      <>
        <path fill="#74b65b" d="M12 30V21L4 13l13 3 10-4-7 12v6Z" />
        {[
          [9, 14],
          [16, 9],
          [24, 14],
          [16, 16],
        ].map(([x, y]) => (
          <circle
            key={x + y}
            fill={n.includes('brokoli') ? '#227b41' : '#f7e9bb'}
            cx={x}
            cy={y}
            r="7"
            stroke="#96bf70"
          />
        ))}
      </>
    )
  if (/turp|pancar|sarimsak/.test(n))
    return (
      <>
        <path fill="#45933b" d="M15 14L6 3q8-1 10 6Q21 0 27 3L18 14" />
        <path
          fill={n.includes('sarimsak') ? '#e6cc9a' : '#e34643'}
          d="M15 31C12 26 4 25 5 17S26 6 27 17 16 24 15 31"
        />
        <path stroke="white" strokeWidth="2" d="M9 18l3-4" />
      </>
    )
  if (/fasulye|bezelye|bamya/.test(n))
    return (
      <>
        <path fill="#4b973c" d="M2 28C9 11 23 12 30 2 27 19 20 29 2 28" />
        {[9, 15, 21].map((x) => (
          <circle key={x} fill="#b1d961" cx={x} cy={32 - x} r="3" />
        ))}
      </>
    )
  if (/ispanak|pazi|roka|maydanoz|dereotu|nane|ot |semizotu/.test(n))
    return (
      <>
        {[-42, 42, 0].map((a, i) => (
          <g key={a} transform={'rotate(' + a + ' 16 24)'}>
            <path
              fill={['#3a9b4d', '#73b944', '#207d44'][i]}
              d="M16 25C8 18 6 9 16 2 26 8 24 17 16 25"
            />
            <path stroke="#9dce6c" strokeWidth="1.7" d="M16 30V9" />
          </g>
        ))}
      </>
    )
  return null
}
