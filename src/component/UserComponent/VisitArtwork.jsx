export default function VisitArtwork(){
  return <svg className="bk-art" viewBox="0 0 300 160" aria-hidden="true">
    <ellipse cx="153" cy="141" rx="128" ry="8" fill="#a7ddcf"/>
    <circle cx="157" cy="92" r="82" fill="#bfece0"/>
    <path fill="#67bfab" d="M86 141Q31 114 28 64Q76 73 86 141M202 137Q223 60 279 54Q264 114 202 137"/>
    <path fill="#188779" d="M96 137Q48 92 62 38Q99 63 96 137M217 142Q243 101 293 104Q259 142 217 142"/>
    <path d="M83 139L40 81M229 140l43-27M221 123l44-52" stroke="#ddfff3" strokeWidth="2"/>
    <g transform="rotate(-7 151 85)">
      <rect x="87" y="31" width="137" height="108" rx="14" fill="#0d5757"/>
      <rect x="80" y="27" width="137" height="108" rx="14" fill="white"/>
      <path d="M80 58V41Q80 27 94 27H203Q217 27 217 41V58Z" fill="#079889"/>
      {[107,148,189].map(x=><path key={x} d={'M'+x+' 20v18'} stroke="#143f4b" strokeWidth="8" strokeLinecap="round"/>)}
      {Array.from({length:15},(_,i)=><rect key={i} x={95+i%5*23} y={70+Math.floor(i/5)*20} width="13" height="11" rx="3" fill={i===6?"#f4af4a":"#d5ece9"}/>)}
    </g>
    <circle cx="209" cy="111" r="31" fill="#006c62" stroke="#e1fbf3" strokeWidth="5"/>
    <path d="M196 111l9 9 17-19" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <path fill="#e8a537" d="M243 13l4 12 12 4-12 4-4 12-4-12-12-4 12-4zM38 24l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/>
  </svg>;
}
