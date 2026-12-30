export function PencilRing({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 52" fill="none" aria-hidden="true">
      <path
        d="M47 9C35 1 5 13 4 29C2 47 26 51 44 42C65 31 58 7 37 6C27 5 16 10 11 14"
        stroke="#d7441c" style={{ strokeWidth: 2.9 }} strokeLinecap="round" pathLength="1"
      />
      <path
        d="M17 46C38 53 61 36 56 21C54 12 43 4 32 6C11 8 -2 24 6 38M9 14Q23 2 40 5"
        stroke="#d7441c" style={{ strokeWidth: 1.3 }} opacity=".67" pathLength="1"
      />
    </svg>
  )
}
