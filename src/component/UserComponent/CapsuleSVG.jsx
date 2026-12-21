/**
 * Pure SVG Capsule component with 3D-like appearance
 * Uses gradients and shadows for a glossy pharmaceutical capsule look
 */
export default function CapsuleSVG({ size = 220, style = {} }) {
  return (
    <svg
      width={size}
      height={size * 0.45}
      viewBox="0 0 220 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={style}
    >
      <defs>
        {/* Green half gradient */}
        <linearGradient id="greenHalf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#22c55e" />
          <stop offset="30%" stopColor="#16a34a" />
          <stop offset="70%" stopColor="#0f8c3e" />
          <stop offset="100%" stopColor="#0a6e30" />
        </linearGradient>
        {/* Blue half gradient */}
        <linearGradient id="blueHalf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="30%" stopColor="#3b82f6" />
          <stop offset="70%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
        {/* Glossy highlight */}
        <linearGradient id="glossHighlight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="0.5" />
          <stop offset="40%" stopColor="white" stopOpacity="0.1" />
          <stop offset="60%" stopColor="white" stopOpacity="0" />
          <stop offset="100%" stopColor="black" stopOpacity="0.1" />
        </linearGradient>
        {/* Shadow filter */}
        <filter id="capsuleShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#000" floodOpacity="0.25" />
        </filter>
        {/* Inner glow */}
        <filter id="innerGlow">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        {/* Clip paths for each half */}
        <clipPath id="leftClip">
          <rect x="0" y="0" width="110" height="100" />
        </clipPath>
        <clipPath id="rightClip">
          <rect x="110" y="0" width="110" height="100" />
        </clipPath>
      </defs>

      <g filter="url(#capsuleShadow)">
        {/* Left half (Green) */}
        <g clipPath="url(#leftClip)">
          <rect x="10" y="10" width="200" height="80" rx="40" ry="40" fill="url(#greenHalf)" />
        </g>

        {/* Right half (Blue) */}
        <g clipPath="url(#rightClip)">
          <rect x="10" y="10" width="200" height="80" rx="40" ry="40" fill="url(#blueHalf)" />
        </g>

        {/* Center line / seam */}
        <line x1="110" y1="12" x2="110" y2="88" stroke="rgba(0,0,0,0.15)" strokeWidth="1.5" />
        <line x1="111" y1="12" x2="111" y2="88" stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" />

        {/* Glossy overlay */}
        <rect x="10" y="10" width="200" height="80" rx="40" ry="40" fill="url(#glossHighlight)" />

        {/* Top specular highlight */}
        <ellipse cx="90" cy="24" rx="60" ry="8" fill="white" opacity="0.2" />
        <ellipse cx="90" cy="22" rx="40" ry="4" fill="white" opacity="0.3" />

        {/* Bottom reflection */}
        <ellipse cx="110" cy="82" rx="70" ry="5" fill="white" opacity="0.05" />
      </g>
    </svg>
  );
}
