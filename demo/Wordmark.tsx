export function Wordmark() {
  return (
    <a href="/" className="m-logo" aria-label="Motion 27 home">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#171719" />
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            d={`M${6 + i * 6} 22 L${13 + i * 6} 10`}
            stroke="white"
            strokeWidth="3.1"
            strokeLinecap="round"
          />
        ))}
      </svg>
      Motion 27
    </a>
  )
}
