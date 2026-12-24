import {shift,active} from "./DoctorUI";

export const modes=["Day","Week","Month","Agenda"];
export const colors={
  Completed:"green",Booked:"blue",Rescheduled:"purple",Waiting:"yellow",
  Cancelled:"red",Unavailable:"grey","No-show":"orange",
};
export function status(v){
  if(v.status==="COMPLETED")return "Completed";
  if(["CANCEL_PENDING","CANCELLED"].includes(v.status))return "Cancelled";
  if(v.phase==="NO_SHOW")return "No-show";
  if(!active(v))return "Unavailable";
  if(["WAITING","CHECKED_IN","CALLED","SKIPPED"].includes(v.phase))return "Waiting";
  return v.status==="RESCHEDULED"?"Rescheduled":"Booked";
}
export function label(v){
  if(v.status==="CANCEL_PENDING")return "Cancellation pending";
  if(v.pending)return "Under review";
  if(!active(v))return v.status==="EXPIRED"?"Expired":status(v);
  return {IN_CONSULTATION:"In consultation",CALLED:"Called",SKIPPED:"Skipped",CHECKED_IN:"Checked in"}[v.phase]||status(v);
}
export function period(date,mode){
  const base=mode==="Month"?date.slice(0,7)+"-01":date;
  const offset=(new Date(base+"T12:00:00Z").getUTCDay()+6)%7;
  const start=["Week","Month"].includes(mode)?shift(base,-offset):base;
  const days={Day:1,Week:7,Month:42,Agenda:14}[mode];
  return {start,days,dates:Array.from({length:days},(_,i)=>shift(start,i))};
}
export function advance(date,mode,n){
  if(mode!=="Month")return shift(date,n*period(date,mode).days);
  const d=new Date(date.slice(0,7)+"-01T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth()+n);
  return d.toISOString().slice(0,10);
}
export function movable(v,board){
  return active(v)&&!v.pending&&!v.started&&
    (v.date>board.today||(v.date===board.today&&v.time>board.now));
}
