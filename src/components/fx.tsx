"use client";
import { useEffect, useRef } from "react";
export function Fx() {
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current;
  const context=canvas?.getContext("2d");
  if(!canvas||!context)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width=0,height=0,raf=0,mx=-999,my=-999;
  type Point=[number,number];
  let traces:{points:Point[];phase:number;speed:number}[]=[];
  const resize=()=>{
   width=canvas.width=window.innerWidth;height=canvas.height=window.innerHeight;
   traces=Array.from({length:Math.min(34,Math.round(width/40))},()=>{
    const x=Math.random()*width,y=Math.random()*height,a=60+Math.random()*160,b=30+Math.random()*90,s=Math.random()<.5?-1:1;
    return {points:[[x,y],[x+a,y],[x+a+b,y+b*s],[x+a+b+a/2,y+b*s]] as Point[],phase:Math.random()*3,speed:.006+Math.random()*.012};
   });
   draw();
  };
  const draw=()=>{
   context.clearRect(0,0,width,height);
   for(const trace of traces){
    const near=Math.max(0,1-Math.hypot(trace.points[1][0]-mx,trace.points[1][1]-my)/240);
    context.strokeStyle=`rgba(139,123,255,${.13+near*.6})`;context.lineWidth=1;
    context.beginPath();trace.points.forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));context.stroke();
    for(const [x,y] of [trace.points[0],trace.points[3]]){context.beginPath();context.arc(x,y,3,0,7);context.stroke();}
    if(!reduced)trace.phase=(trace.phase+trace.speed*(1+near*3))%3;
    const index=Math.floor(trace.phase),fraction=trace.phase-index,[a,b]=[trace.points[index],trace.points[index+1]];
    context.fillStyle="#5ef2d6";context.shadowColor="#5ef2d6";context.shadowBlur=12;
    context.beginPath();context.arc(a[0]+(b[0]-a[0])*fraction,a[1]+(b[1]-a[1])*fraction,2+near*2,0,7);context.fill();context.shadowBlur=0;
   }
  };
  const loop=()=>{draw();raf=requestAnimationFrame(loop);};
  const cards=".portfolio-shell .project-card,.portfolio-shell .lab-card,.portfolio-shell .category-card,.portfolio-shell .proof-card,.portfolio-shell .achievement-item";
  let last:HTMLElement|null=null;
  const move=(event:PointerEvent)=>{
   mx=event.clientX;my=event.clientY;
   const target=event.target instanceof Element?event.target.closest<HTMLElement>(cards):null;
   if(last&&last!==target)last.style.transform="";
   last=target;
   if(!target||reduced||event.pointerType!=="mouse")return;
   const rect=target.getBoundingClientRect(),x=(mx-rect.left)/rect.width,y=(my-rect.top)/rect.height;
   target.style.setProperty("--x",`${x*100}%`);target.style.setProperty("--y",`${y*100}%`);
   target.style.transform=`perspective(900px) rotateX(${(.5-y)*6}deg) rotateY(${(x-.5)*6}deg)`;
  };
  resize();if(!reduced)loop();
  window.addEventListener("resize",resize);window.addEventListener("pointermove",move);
  return ()=>{cancelAnimationFrame(raf);window.removeEventListener("resize",resize);window.removeEventListener("pointermove",move);if(last)last.style.transform="";};
 },[]);
 return <><canvas ref={ref} className="fx-canvas" aria-hidden="true"/><div className="fx-progress" aria-hidden="true"/></>;
}
