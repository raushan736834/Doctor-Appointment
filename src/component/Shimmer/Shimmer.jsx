import { Skeleton, configureBoneyard } from "boneyard-js/react";
import "./shimmer.css";
import { useNavigationLoading } from "./NavigationLoading";

configureBoneyard({
  animate: "shimmer", speed: "1.65s", color: "#e0ebeb", shimmerColor: "#f6faf9",
  darkColor: "#314456", darkShimmerColor: "#445a6c", boneClass: "hd-bone"
});

// Boneyard compact bones use percentages for x/width and pixels for y/height.
// These shapes never require patient data or a second render of the live page.
const shape = (height, bones) => ({width: 360, viewportWidth: 360, height, bones});
const repeat = (count, row) => Array.from({length:count}, (_, i) => row(i)).flat();
const layouts = {
  header: shape(76, [[2,18,13,40,10],[22,31,6,14,7],[31,31,8,14,7],[42,31,6,14,7],
    [55,17,28,42,21],[86,24,2.5,28,14],[91,18,7,40,12]]),
  compactHeader: shape(66, [[4,15,36,36,10],[76,17,8,32,16],[89,21,7,24,6]]),
  toolbar: shape(72, [[3,24,5,24,6],[11,26,20,20,7],[55,17,29,38,11],[89,17,8,38,16]]),
  sidebar: shape(720, [[9,18,16,36,10],[29,25,46,22,7],[10,89,33,10,5],
    ...repeat(7,i=>[[10,124+i*44,8,18,5],[25,126+i*44,[39,56,32,47,42,38,52][i],14,7]]),
    [10,449,30,10,5],
    ...repeat(5,i=>[[10,484+i*44,8,18,5],[25,486+i*44,[54,43,35,40,51][i],14,7]])]),
  line: shape(42, [[2,13,66,14,7]]),
  text: shape(92, [[2,10,51,15,7],[2,40,94,11,6],[2,63,77,11,6]]),
  title: shape(78, [[2,10,42,24,8],[2,49,65,12,6]]),
  metric: shape(78, [[2,5,59,12,6],[2,33,43,27,7],[79,12,18,43,12]]),
  specialty: shape(134, [[34,18,32,54,15],[13,92,74,14,7]]),
  slots: shape(110, repeat(2,i=>[0,1,2].map(j=>[1+j*33,6+i*50,30,38,9]))),
  doctor: shape(170, [[1,3,18,56,20],[24,4,53,16,6],[24,31,40,12,6],
    [1,79,30,21,9],[36,82,55,13,7],[1,121,80,40,10],[85,121,14,40,10]]),
  booking: shape(188, [[1,3,42,15,6],[69,0,29,24,12],[1,45,16,52,17],[22,48,61,15,7],
    [22,75,43,12,6],[1,116,70,12,6],[1,150,46,34,9],[52,150,46,34,9]]),
  list: shape(198, repeat(3,i=>[[2,12+i*66,12,40,14],[18,13+i*66,51,14,6],[18,38+i*66,34,10,5],[78,20+i*66,20,22,10]])),
  table: shape(284, [[2,9,35,18,7],[79,4,19,30,9],...repeat(4,i=>[
    [2,63+i*56,32,15,6],[41,63+i*56,22,14,6],[75,58+i*56,23,24,10]
  ])]),
  form: shape(316, repeat(3,i=>[[1,8+i*104,35,13,6],[1,35+i*104,98,56,10]])),
  banner: shape(306, [[4,33,30,15,8],[4,72,76,37,11],[4,124,57,37,11],
    [4,188,70,14,7],[4,230,92,54,14]]),
  profile: shape(155, [[1,15,22,84,22],[29,22,58,22,7],[29,61,46,13,7],[29,91,32,12,6],[1,130,79,13,6]]),
};
function Block({type}) {
  return <Skeleton name={"heydoctor-"+type} loading initialBones={layouts[type]}
    className="hd-bones">{null}</Skeleton>;
}
function Grid({type,count}) {
  return <div className={"hd-bone-grid hd-bone-"+type}>
    {Array.from({length:count},(_,i)=><div key={i} className="hd-bone-panel"><Block type={type}/></div>)}
  </div>;
}
function Content({variant}) {
  switch(variant){
    case "header": return <><div className="hd-header-wide"><Block type="header"/></div>
      <div className="hd-header-small"><Block type="compactHeader"/></div></>;
    case "home": return <><div className="hd-bone-hero"><Block type="banner"/></div>
      <Block type="title"/><Grid type="specialty" count={6}/></>;
    case "dashboard": return <><Block type="title"/><Grid type="metric" count={4}/>
      <div className="hd-bone-panel"><Block type="table"/></div></>;
    case "details": return <><div className="hd-bone-panel"><Block type="profile"/></div>
      <div className="hd-bone-split"><div className="hd-bone-panel"><Block type="form"/></div>
      <div className="hd-bone-panel"><Block type="slots"/><Block type="text"/></div></div></>;
    case "page": return <><Block type="title"/><div className="hd-bone-panel"><Block type="list"/></div></>;
    default: return <Block type={variant}/>;
  }
}
export default function Shimmer({variant="list",label="Loading…",panel=false,silent=false}) {
  useNavigationLoading(variant);
  const supported=typeof ResizeObserver!=="undefined" &&
    typeof window!=="undefined" && typeof window.matchMedia?.("(prefers-color-scheme: dark)")?.addEventListener==="function";
  const page=["home","dashboard","details","page"].includes(variant);
  return <div className={["hd-shimmer",panel?"hd-bone-panel":"",page?"hd-bone-page":""].join(" ")}
    role={silent?undefined:"status"} aria-label={silent?undefined:label} aria-hidden={silent||undefined}>
    {supported?<Content variant={variant}/>:<span>{label}</span>}
  </div>;
}
