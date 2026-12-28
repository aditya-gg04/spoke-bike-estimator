export default function Bike() {
  return (
    <svg
      viewBox="0 0 400 212"
      fill="none"
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="201" cy="193" rx="183" ry="6" fill="#101b18" />
      {[83, 315].map((x) => (
        <g key={x} transform={`translate(${x} 139)`}>
          <circle r="49" stroke="#101b18" strokeWidth="16" />
          <circle r="40" stroke="#b7cbc1" strokeWidth="3" />
          {Array.from({ length: 10 }, (_, i) => (
            <path
              key={i}
              transform={`rotate(${i * 36})`}
              d="M0 0L-13 -38L8 -4"
              stroke="#739487"
              strokeWidth="3"
            />
          ))}
          <circle r="13" fill="#9ab1a7" stroke="#101b18" strokeWidth="4" />
        </g>
      ))}
      <g stroke="#101b18" strokeWidth="6">
        <path
          d="M19 111Q61 42 138 89L122 106Q79 72 19 111M258 107Q298 51 366 99Q315 76 271 116Z"
          fill="#bbea65"
        />
        <path d="M83 139L143 60L195 138L257 67L217 139Z" strokeWidth="11" />
        <path
          d="M83 139L155 137M315 139L257 38L249 16H217"
          stroke="#b7cbc1"
          strokeWidth="8"
        />
        <path d="M281 79L254 27L274 38L265 13L237 5L256 36" fill="#bbea65" />
        <path d="M272 38L288 38L298 60L273 64Z" fill="#fff6d4" />
        <path d="M43 47L132 57L178 65L150 105L111 79L48 66Z" fill="#94bc50" />
        <path
          d="M42 43L110 46L125 54L179 54L180 70L123 70L95 58L39 54Z"
          fill="#182922"
        />
        <path d="M161 70Q175 30 237 37L256 63L214 89L170 84Z" fill="#c4f36a" />
        <path d="M184 66L228 55" strokeWidth="4" />
        <path d="M150 95L221 88L211 145L160 146Z" fill="#557369" />
        <path d="M180 99L213 96M184 109L211 106M185 119L209 116" />
        <circle cx="165" cy="128" r="20" fill="#9db6aa" />
        <path
          d="M223 106Q251 158 203 159L95 151"
          stroke="#a4b9af"
          strokeWidth="8"
        />
        <path d="M45 128L137 144L142 159L50 153Z" fill="#6e8b80" />
      </g>
    </svg>
  );
}
