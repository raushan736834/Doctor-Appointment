// The illustration scales with the banner and has no external image requests.
export default function ClinicView() {
  return (
    <svg aria-hidden="true" className="dw-clinic" viewBox="0 0 600 168" fill="none">
      <defs>
        <linearGradient id="clinicGlass" x2=".8" y2="1">
          <stop stopColor="#acf1e3" />
          <stop offset="1" stopColor="#349c98" />
        </linearGradient>
        <linearGradient id="clinicFade">
          <stop stopColor="#def7f0" />
          <stop offset="1" stopColor="#def7f0" stopOpacity="0" />
        </linearGradient>
        <g id="clinicTree">
          <path d="M0 0C-26 0-15-60-2-67Q7-71 14-29Q20 0 0 0" fill="currentColor" />
          <path d="M0 18V-54M0-19L-9-32M0-34L6-42" stroke="#226f6d" strokeWidth="1.5" strokeLinecap="round" />
        </g>
        <g id="clinicPine">
          <path d="M0 15V-33" stroke="#418b7d" strokeWidth="2" />
          <path d="M0-63L-15 0H16Z" fill="currentColor" />
        </g>
        <pattern id="clinicWindows" width="22" height="24" patternUnits="userSpaceOnUse">
          <rect x="1" y="2" width="17" height="17" rx="1" fill="url(#clinicGlass)" />
          <path d="M2 19L18 3H13L2 14Z" fill="white" opacity=".26" />
        </pattern>
      </defs>
      <circle cx="452" cy="48" r="34" fill="#fff5c6" />
      <g fill="white" opacity=".86">
        <path d="M124 51q5-8 16-7 8-16 24-7 7-5 15 5 17-2 21 9zM473 31q7-8 14-7 15-23 29-1 13-2 21 8zM235 24q8-6 14-5 9-14 19 0 11-1 15 5z" />
      </g>
      <path fill="#b9e7df" d="M0 126Q88 127 155 81T296 96L384 106Q488 36 532 64T600 78V168H0Z" />
      <g fill="#a2dcd2">
        <path d="M82 159v-44h22V98h24v35h11V89h19v30h17V73h25v86M474 158V90h22V72h24v52h16V57h23v56h15V92h26v66Z" />
      </g>
      <path fill="#87cfc1" d="M0 148Q81 96 172 118T380 130Q495 142 600 81V168H0Z" />
      <g stroke="#41887d" strokeWidth="1.7" strokeLinecap="round">
        <path d="M199 41q6 0 9 5 2-5 9-6M222 33q4 0 6 4 2-4 6-4M110 75q5-1 8 4 3-5 8-5" />
      </g>
      <g color="#419e90">
        <use href="#clinicPine" transform="translate(200 141) scale(1.4)" />
        <use href="#clinicTree" transform="translate(477 137) scale(1.12)" />
      </g>
      <path fill="#80bfb4" d="M218 86l34-13 74 4v79H218zM367 58l79 18v80h-79z" />
      <path fill="#e8faf8" d="M216 84h96v68h-96zM362 75h84v77h-84z" />
      <path fill="url(#clinicWindows)" d="M220 93h82v50h-82zM369 87h71v55h-71z" />
      <path fill="#4aa59b" d="M211 82h102v6H211zM373 73h78v6h-78z" />
      <path fill="#87c8c4" d="M293 39h92l17 13v100H293z" />
      <path fill="#f9fffd" d="M286 39h96v112h-96z" />
      <path fill="#c6eeea" d="M298 39h72v112h-72z" />
      <path fill="#349487" d="M282 34h104v7H282z" />
      <path fill="#079582" d="M328 50h12v10h10v12h-10v10h-12V72h-10V60h10z" />
      <path fill="url(#clinicGlass)" d="M303 89h62v22h-62zM308 119h52v32h-52z" />
      <path stroke="#effffc" strokeWidth="3" d="M334 120v32M319 89v22M334 89v22M349 89v22" />
      <path fill="#2f877e" d="M278 111h113v8H278zM286 147h97v5h-97zM280 152h109v5H280z" />
      <path fill="#b1dbbd" d="M0 154q114-18 269-6l11 6h105l6-6q120-13 209-3v23H0Z" />
      <path fill="#f3f4df" d="M281 154h105l40 14H245z" />
      {[
        [133, 145, 0.72, "#69b99f"],
        [159, 138, 1.24, "#389e88"],
        [213, 144, 0.78, "#61bda0"],
        [435, 144, 0.7, "#50aa88"],
        [505, 140, 1.36, "#2a9787"],
        [542, 146, 0.92, "#86c87d"],
        [583, 145, 1.54, "#3b9982"],
      ].map(([x, y, k, c]) => (
        <use key={x} href="#clinicTree" transform={`translate(${x} ${y}) scale(${k})`} color={c} />
      ))}
      <path
        fill="#228777"
        d="M10 168q50-27 90-15 15-26 37-7 17-8 26 7 19-29 44-6 22-12 37 5 21-2 24 16zM408 168q4-19 26-16 15-20 39-6 11-15 30-6 19-22 42-6 19-21 55-13v47Z"
      />
      <path
        fill="#106c65"
        d="M110 168q12-21 40-9 14-21 45-3 25-9 34 12M467 168q20-24 49-10 20-27 40-9 16-13 44-13v32Z"
      />
      <path fill="url(#clinicFade)" d="M0 0h170v168H0z" />
    </svg>
  );
}
