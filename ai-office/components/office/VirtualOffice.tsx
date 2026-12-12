'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { DEPARTMENTS, AGENT_REGISTRY } from '@/agents/registry';
import type { AgentStatusEntry } from '@/app/api/agent-status/route';

// ═══════════════════════════════════════════════════════════════════════════════
// RESTI AI OFFICE
// Best-of: samwang0723 (status protocol) + pixel-agents-hq (indicators) +
//          harishkotra (OCEAN personality)
// ═══════════════════════════════════════════════════════════════════════════════

const VW = 640, VH = 460, SCALE = 2;

// ─── Room layout ──────────────────────────────────────────────────────────────
const EXEC_ROOM = { x:2, y:2, w:636, h:72 };
const GRID_Y0 = 78, GRID_ROW_H = 94, GRID_COLS = 3;
const GRID_COL_W = Math.floor(636 / GRID_COLS);
const DEPT_ORDER_GRID = ['cto','coo','cmo','cco','cao','cmi','cpo','cqa','rnd'];
const MOB_ROOM = { x:2, y: GRID_Y0 + 3*GRID_ROW_H + 4, w:636, h:72 };

function roomRect(deptId: string) {
  const idx = DEPT_ORDER_GRID.indexOf(deptId);
  if (idx === -1) return null;
  return {
    x: 2 + (idx % GRID_COLS) * GRID_COL_W,
    y: GRID_Y0 + Math.floor(idx / GRID_COLS) * GRID_ROW_H,
    w: GRID_COL_W - 2,
    h: GRID_ROW_H - 4,
  };
}

const MX = 490, MY = GRID_Y0, MW = 148, MH = GRID_ROW_H - 4;

// ─── Colour palette ───────────────────────────────────────────────────────────
const P = {
  woodA:'#C49A5C', woodB:'#B88E50',
  tileA:'#A8A098', tileB:'#9C948C',
  carpetA:'#4A3870', carpetB:'#3E2E60',
  techA:'#1A3050',  techB:'#152840',
  corridorA:'#1E1A14', corridorB:'#181410',
  wallDark:'#2A2010', wallMid:'#3A2E18',
  deskOak:'#C8924A', deskOakD:'#9A6830', deskOakH:'#E0A860',
  deskDark:'#3A2E1A', deskDarkH:'#5A4828',
  sofaDark:'#2C3448', sofaMid:'#3C4860', sofaLight:'#4A5878',
  serverFr:'#1A2228', serverGr:'#00FFCC', serverRd:'#FF4444',
  cabinetG:'#5A6068', cabinetD:'#404850',
  wbBg:'#F0EEE8',
  monFr:'#141828', monGr:'#00FF99', monBl:'#0088FF', monRd:'#FF4444', monYl:'#FF8800',
  plantG1:'#2E8822', plantG2:'#3AAF28', plantG3:'#4ACC34', plantPot:'#885520',
  skinTones:['#FFCC99','#F0A070','#C97040','#8D5524','#FFDDB0'],
  hairCols:['#1C1008','#8B4513','#F4C430','#1C1C1C','#CC5555','#4477BB','#BBAA88'],
  // Status dot colors (from pixel-agents-hq concept)
  statusWorking:'#00FF88', statusThinking:'#FFD700', statusIdle:'#448888',
  statusBlocked:'#FF4444', statusReviewing:'#88AAFF',
};

// ─── OCEAN personality traits (from harishkotra/agent-office) ─────────────────
// E=extraversion→wander, C=conscientiousness→desk time, N=neuroticism→block chance
interface Ocean { O:number; C:number; E:number; A:number; N:number; }
const OCEAN_BY_DEPT: Record<string,Ocean> = {
  executive: { O:.6, C:.9, E:.7, A:.8, N:.2 },
  cto:       { O:.9, C:.8, E:.5, A:.7, N:.3 },
  coo:       { O:.5, C:.9, E:.6, A:.8, N:.2 },
  cmo:       { O:.8, C:.6, E:.9, A:.8, N:.4 },
  cco:       { O:.6, C:.7, E:.9, A:.9, N:.3 },
  cao:       { O:.7, C:.9, E:.4, A:.6, N:.3 },
  cmi:       { O:.8, C:.8, E:.5, A:.6, N:.4 },
  cpo:       { O:.8, C:.7, E:.7, A:.8, N:.3 },
  cqa:       { O:.5, C:.9, E:.4, A:.7, N:.5 },
  rnd:       { O:.9, C:.7, E:.6, A:.7, N:.3 },
  mob:       { O:.8, C:.6, E:.8, A:.8, N:.3 },
};

// ─── Status types (from samwang0723/agent-office protocol) ────────────────────
type AgentStatusValue = 'working'|'thinking'|'idle'|'blocked'|'reviewing';
type Dir4 = 'L'|'R'|'U'|'D';
type AState = 'sit'|'stand'|'walk'|'meet'|'talk'|'think';

interface CanvasAgent {
  id: string; name: string; role: string; emoji: string;
  shirt: string; hair: number; skin: number;
  x: number; y: number; tx: number; ty: number;
  homeX: number; homeY: number;
  dir: Dir4; walkF: number; tick: number;
  dept: string; isDir: boolean;
  state: AState; task: string; timer: number;
  // OCEAN personality
  ocean: Ocean;
  // Live status from API (samwang0723 protocol)
  liveStatus?: AgentStatusValue;
  liveTask?: string;
  liveProgress?: number;
  liveTokens?: number;
}

function buildAgents(): CanvasAgent[] {
  const agents: CanvasAgent[] = [];
  let skinIdx = 0, hairIdx = 0;

  const cos = AGENT_REGISTRY.find(a => a.slug === 'chief-of-staff');
  if (cos) {
    const hx = EXEC_ROOM.x + 60, hy = EXEC_ROOM.y + EXEC_ROOM.h - 18;
    agents.push({
      id:cos.slug, name:cos.name.split(' ').pop()!, role:cos.role,
      emoji:cos.emoji, shirt:cos.color,
      hair:(hairIdx++)%P.hairCols.length, skin:(skinIdx++)%P.skinTones.length,
      x:hx,y:hy,tx:hx,ty:hy,homeX:hx,homeY:hy,
      dir:'D',walkF:0,tick:Math.floor(Math.random()*180),
      dept:'executive',isDir:true,state:'sit',
      task:'Маршрутизация задач CEO...',
      timer:180+Math.floor(Math.random()*360),
      ocean:OCEAN_BY_DEPT.executive,
    });
  }

  for (const dept of DEPARTMENTS) {
    const r = dept.id==='mob' ? MOB_ROOM : roomRect(dept.id);
    if (!r) continue;
    const ocean = OCEAN_BY_DEPT[dept.id] ?? { O:.6,C:.7,E:.6,A:.7,N:.3 };

    const director = AGENT_REGISTRY.find(a => a.slug === dept.director);
    if (director) {
      const hx=r.x+32, hy=r.y+r.h-20;
      agents.push({
        id:director.slug,name:director.name,role:director.role,
        emoji:director.emoji,shirt:director.color,
        hair:(hairIdx++)%P.hairCols.length,skin:(skinIdx++)%P.skinTones.length,
        x:hx,y:hy,tx:hx,ty:hy,homeX:hx,homeY:hy,
        dir:'D',walkF:0,tick:Math.floor(Math.random()*200),
        dept:dept.id,isDir:true,state:'sit',
        task:director.capabilities[0]||dept.description,
        timer:200+Math.floor(Math.random()*400),
        ocean,
      });
    }

    dept.employees.slice(0,2).forEach((slug,wi) => {
      const hx=r.x+80+wi*60, hy=r.y+r.h-20;
      agents.push({
        id:slug,name:slug.replace(/-/g,' ').split(' ')[0],
        role:slug.replace(/-/g,' '),emoji:dept.emoji,
        shirt:dept.color+'CC',
        hair:(hairIdx++)%P.hairCols.length,skin:(skinIdx++)%P.skinTones.length,
        x:hx,y:hy,tx:hx,ty:hy,homeX:hx,homeY:hy,
        dir:'D',walkF:0,tick:Math.floor(Math.random()*200),
        dept:dept.id,isDir:false,state:'sit',
        task:dept.description,
        timer:220+Math.floor(Math.random()*400),
        ocean,
      });
    });
  }
  return agents;
}

// ═══════════════════════════════════════════════════════════════════════════════
// DRAWING HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

function drawFloor(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,
                  style:'wood'|'tile'|'carpet'|'tech'|'dark') {
  if(style==='wood') {
    for(let r=0;r<h;r++){ctx.fillStyle=r%4<2?P.woodA:P.woodB;ctx.fillRect(x,y+r,w,1);}
  } else if(style==='tile') {
    for(let ty2=y;ty2<y+h;ty2+=8) for(let tx2=x;tx2<x+w;tx2+=8) {
      ctx.fillStyle=((tx2-x)/8+(ty2-y)/8)%2?P.tileA:P.tileB;ctx.fillRect(tx2,ty2,8,8);
    }
  } else if(style==='carpet') {
    for(let ty2=y;ty2<y+h;ty2+=5) for(let tx2=x;tx2<x+w;tx2+=5) {
      ctx.fillStyle=((tx2-x)/5+(ty2-y)/5)%2?P.carpetA:P.carpetB;ctx.fillRect(tx2,ty2,5,5);
    }
  } else if(style==='tech') {
    for(let ty2=y;ty2<y+h;ty2+=6) for(let tx2=x;tx2<x+w;tx2+=6) {
      ctx.fillStyle=((tx2-x)/6+(ty2-y)/6)%2?P.techA:P.techB;ctx.fillRect(tx2,ty2,6,6);
    }
  } else {
    for(let r=0;r<h;r++){ctx.fillStyle=r%2?P.corridorA:P.corridorB;ctx.fillRect(x,y+r,w,1);}
  }
}

function drawWall(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,accent:string) {
  ctx.fillStyle=P.wallDark;ctx.fillRect(x,y,w,h);
  ctx.fillStyle=P.wallMid;ctx.fillRect(x+1,y+1,w-2,h-2);
  ctx.fillStyle=accent+'88';ctx.fillRect(x+2,y,w-4,2);
  ctx.fillStyle=accent+'22';ctx.fillRect(x+2,y+2,w-4,2);
}

function drawDesk(ctx:CanvasRenderingContext2D,cx:number,cy:number,dark=false) {
  const top=dark?P.deskDarkH:P.deskOakH,body=dark?P.deskDark:P.deskOakD,surf=dark?P.deskDark:P.deskOak;
  ctx.fillStyle='rgba(0,0,0,0.25)';ctx.fillRect(cx-16,cy+10,34,4);
  ctx.fillStyle=body;ctx.fillRect(cx-14,cy+8,4,6);ctx.fillRect(cx+10,cy+8,4,6);
  ctx.fillRect(cx-16,cy,34,10);
  ctx.fillStyle=surf;ctx.fillRect(cx-16,cy,34,5);
  ctx.fillStyle=top;ctx.fillRect(cx-16,cy,34,2);
}

function drawMon(ctx:CanvasRenderingContext2D,x:number,y:number,sc=P.monGr) {
  ctx.fillStyle='rgba(0,0,0,0.3)';ctx.fillRect(x-1,y+10,14,2);
  ctx.fillStyle=P.monFr;ctx.fillRect(x,y,12,10);
  ctx.fillStyle=sc;ctx.fillRect(x+1,y+1,10,7);
  ctx.fillStyle='rgba(0,0,0,0.3)';for(let i=0;i<3;i++)ctx.fillRect(x+2,y+2+i*2,6,1);
  ctx.fillStyle=P.monFr;ctx.fillRect(x+5,y+10,2,3);ctx.fillRect(x+3,y+13,6,2);
}

function drawServerRack(ctx:CanvasRenderingContext2D,x:number,y:number) {
  ctx.fillStyle=P.serverFr;ctx.fillRect(x,y,18,38);
  ctx.fillStyle='#2A3238';ctx.fillRect(x+1,y+1,16,36);
  for(let i=0;i<8;i++){
    ctx.fillStyle=i%3===0?P.serverGr:i%7===0?P.serverRd:'#1A5544';
    ctx.fillRect(x+2,y+3+i*4,8,2);
    ctx.fillStyle='#334';ctx.fillRect(x+12,y+3+i*4,4,2);
  }
}

function drawBookshelf(ctx:CanvasRenderingContext2D,x:number,y:number,w=26,h=28) {
  const bk=['#E74C3C','#3498DB','#2ECC71','#9B59B6','#E67E22','#1ABC9C','#F39C12'];
  ctx.fillStyle='#5C3D1E';ctx.fillRect(x,y,w,h);
  ctx.fillStyle='#3A2510';ctx.fillRect(x,y,w,2);
  for(let s=0;s<3;s++){
    const sy=y+4+s*7;
    ctx.fillStyle='#4A3018';ctx.fillRect(x,sy+5,w,2);
    for(let bx2=0;bx2<w-2;bx2+=3){
      const bh=4+((x+bx2+s*7)%3);
      ctx.fillStyle=bk[(x+bx2+s*3)%bk.length];
      ctx.fillRect(x+1+bx2,sy+5-bh,2,bh);
    }
  }
}

function drawSofa(ctx:CanvasRenderingContext2D,x:number,y:number,w=38) {
  ctx.fillStyle='rgba(0,0,0,0.25)';ctx.fillRect(x,y+14,w+2,4);
  ctx.fillStyle=P.sofaDark;ctx.fillRect(x,y,w,6);
  ctx.fillRect(x,y,4,14);ctx.fillRect(x+w-4,y,4,14);
  ctx.fillStyle=P.sofaMid;ctx.fillRect(x+4,y+6,w-8,8);
  ctx.fillStyle=P.sofaLight;
  const hw=Math.floor((w-10)/2);
  ctx.fillRect(x+5,y+7,hw-1,6);ctx.fillRect(x+5+hw+1,y+7,hw-1,6);
}

function drawWhiteboard(ctx:CanvasRenderingContext2D,x:number,y:number,w=46,h=24) {
  ctx.fillStyle='#8B7760';ctx.fillRect(x,y,w,h);
  ctx.fillStyle=P.wbBg;ctx.fillRect(x+2,y+2,w-4,h-4);
  const cols=['#E74C3C','#3498DB','#2ECC71','#F39C12'];
  for(let i=0;i<4;i++){const bh=4+i*2;ctx.fillStyle=cols[i];ctx.fillRect(x+3+i*7,y+h-5-bh,5,bh);}
}

function drawPlant(ctx:CanvasRenderingContext2D,px:number,py:number,big=false) {
  const s=big?12:8;
  ctx.fillStyle=P.plantPot;ctx.fillRect(px+1,py+s,s-2,Math.floor(s/2));
  ctx.fillStyle='#6A3A10';ctx.fillRect(px+2,py+s-2,s-4,3);
  ctx.fillStyle=P.plantG1;ctx.fillRect(px,py+Math.floor(s/2),s,Math.floor(s/2));
  ctx.fillRect(px+1,py+2,s-2,Math.floor(s/2));
  ctx.fillStyle=P.plantG2;ctx.fillRect(px+2,py,s-4,Math.floor(s/2));
  ctx.fillStyle=P.plantG3;ctx.fillRect(px+3,py+1,s-6,3);
}

function drawWaterCooler(ctx:CanvasRenderingContext2D,x:number,y:number) {
  ctx.fillStyle='#A0D8F0';ctx.fillRect(x+2,y,8,8);
  ctx.fillStyle='#CCEEFC';ctx.fillRect(x+3,y+1,3,4);
  ctx.fillStyle='#E0E8F0';ctx.fillRect(x,y+8,12,14);
  ctx.fillStyle='#2888CC';ctx.fillRect(x+2,y+14,4,2);
  ctx.fillStyle='#CC4444';ctx.fillRect(x+6,y+14,4,2);
}

function drawCabinet(ctx:CanvasRenderingContext2D,x:number,y:number) {
  ctx.fillStyle=P.cabinetD;ctx.fillRect(x,y,14,20);
  ctx.fillStyle=P.cabinetG;ctx.fillRect(x+1,y+1,12,18);
  for(let d=0;d<3;d++){
    ctx.fillStyle='#C0C8D0';ctx.fillRect(x+2,y+2+d*6,10,5);
    ctx.fillStyle='#808898';ctx.fillRect(x+5,y+4+d*6,4,1);
  }
}

function drawCoffee(ctx:CanvasRenderingContext2D,x:number,y:number) {
  ctx.fillStyle='#2A2A2A';ctx.fillRect(x,y,12,16);
  ctx.fillStyle='#404040';ctx.fillRect(x+1,y+1,10,14);
  ctx.fillStyle='#CC2200';ctx.fillRect(x+2,y+2,8,6);
  ctx.fillStyle='#8B6040';ctx.fillRect(x+3,y+10,6,6);
}

function drawMeetTable(ctx:CanvasRenderingContext2D,cx:number,cy:number,r=20) {
  ctx.fillStyle='rgba(0,0,0,0.2)';ctx.beginPath();ctx.ellipse(cx+2,cy+2,r,r*.55,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#5A4030';ctx.beginPath();ctx.ellipse(cx,cy,r,r*.55,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#7A604A';ctx.beginPath();ctx.ellipse(cx,cy-2,r-3,r*.45,0,0,Math.PI*2);ctx.fill();
  [[cx-r-3,cy-2],[cx+r+1,cy-2],[cx-10,cy-r*.55-5],[cx+8,cy-r*.55-5],[cx-10,cy+r*.4+3],[cx+8,cy+r*.4+3]].forEach(([cx2,cy2])=>{
    ctx.fillStyle='#303840';ctx.fillRect(cx2-4,cy2-3,8,7);
    ctx.fillStyle='#404850';ctx.fillRect(cx2-3,cy2-2,6,5);
  });
}

function drawPainting(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,cols=['#FF6B9D','#5B9BFF','#50C878']) {
  ctx.fillStyle='#8B7760';ctx.fillRect(x,y,w,h);
  const grd=ctx.createLinearGradient(x+2,y+2,x+w-2,y+h-2);
  grd.addColorStop(0,cols[0]);grd.addColorStop(.5,cols[1]);grd.addColorStop(1,cols[2]);
  ctx.fillStyle=grd;ctx.fillRect(x+2,y+2,w-4,h-4);
  ctx.fillStyle='rgba(255,200,80,.5)';ctx.beginPath();ctx.ellipse(x+w/2,y+h/2,w/5,h/3,0,0,Math.PI*2);ctx.fill();
}

function drawNeonStrip(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,color:string) {
  ctx.fillStyle=color+'40';ctx.fillRect(x,y,w,3);
  ctx.fillStyle=color+'FF';ctx.fillRect(x,y+1,w,1);
}

function drawRoomLabel(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,color:string) {
  const w=text.length*5+8;
  ctx.fillStyle='rgba(0,0,0,0.78)';ctx.fillRect(x,y,w,10);
  ctx.fillStyle=color;ctx.font='bold 6px monospace';ctx.textAlign='left';
  ctx.fillText(text,x+4,y+8);
}

// ─── NEW: Progress bar (pixel-agents-hq inspired) ─────────────────────────────
function drawProgressBar(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,progress:number,color:string) {
  ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillRect(x,y,w,3);
  if(progress>0){
    ctx.fillStyle=color;ctx.fillRect(x,y,Math.floor(w*progress/100),3);
  }
}

// ─── NEW: Status dot (from samwang0723 status protocol) ───────────────────────
function dotColor(status:AgentStatusValue|undefined):string {
  switch(status){
    case 'working':   return P.statusWorking;
    case 'thinking':  return P.statusThinking;
    case 'reviewing': return P.statusReviewing;
    case 'blocked':   return P.statusBlocked;
    default:          return P.statusIdle;
  }
}

function drawStatusDot(ctx:CanvasRenderingContext2D,x:number,y:number,status:AgentStatusValue|undefined,frame:number) {
  const color=dotColor(status);
  // Pulse for active states
  const pulse=(status==='working'||status==='blocked')&&Math.sin(frame*.15)>.5;
  ctx.fillStyle=pulse?color+'FF':color+'BB';
  ctx.fillRect(x,y,3,3);
  if(status==='blocked'){
    ctx.fillStyle='rgba(255,60,60,.5)';ctx.fillRect(x-1,y-1,5,5);
  }
}

// ─── NEW: Mini task label near desk ───────────────────────────────────────────
function drawTaskMini(ctx:CanvasRenderingContext2D,x:number,y:number,text:string,color:string) {
  const short=text.length>18?text.slice(0,16)+'…':text;
  const tw=short.length*4+6;
  ctx.fillStyle='rgba(0,0,0,0.75)';ctx.fillRect(x-tw/2,y,tw,8);
  ctx.fillStyle=color;ctx.font='4px monospace';ctx.textAlign='center';
  ctx.fillText(short,x,y+6);
}

const FLOOR_STYLE: Record<string,'wood'|'tile'|'carpet'|'tech'> = {
  executive:'carpet',cto:'tech',coo:'wood',cmo:'carpet',
  cco:'wood',cao:'tile',cmi:'tech',cpo:'wood',cqa:'tile',rnd:'tech',mob:'carpet',
};

function drawDeptFurniture(ctx:CanvasRenderingContext2D,deptId:string,r:{x:number;y:number;w:number;h:number},color:string) {
  const deskX1=r.x+32,deskX2=r.x+100;
  const deskY=r.y+Math.floor(r.h*.55),monY=deskY-14;
  const dark=['cto','cmi','rnd','mob'].includes(deptId);
  drawDesk(ctx,deskX1,deskY,dark);
  drawMon(ctx,deskX1-10,monY,deptId==='cto'?P.monGr:deptId==='cao'?P.monBl:deptId==='cqa'?P.monRd:deptId==='mob'?'#FF6FD8':P.monGr);
  if(r.w>150){drawDesk(ctx,deskX2,deskY,dark);drawMon(ctx,deskX2-10,monY,deptId==='cmo'?P.monBl:dark?P.monGr:P.monBl);}
  switch(deptId){
    case 'cto':drawServerRack(ctx,r.x+r.w-20,r.y+6);break;
    case 'coo':drawWhiteboard(ctx,r.x+4,r.y+6,44,22);drawCabinet(ctx,r.x+r.w-18,r.y+6);break;
    case 'cmo':drawPainting(ctx,r.x+4,r.y+6,28,20);drawCoffee(ctx,r.x+r.w-16,r.y+6);break;
    case 'cco':drawWaterCooler(ctx,r.x+r.w-16,r.y+6);drawWhiteboard(ctx,r.x+4,r.y+6,44,22);break;
    case 'cao':drawMon(ctx,deskX1+16,monY,P.monYl);drawWhiteboard(ctx,r.x+4,r.y+6,44,22);break;
    case 'cmi':{
      ctx.fillStyle='#1A2A1A';ctx.fillRect(r.x+4,r.y+6,44,20);
      ctx.fillStyle='#2A5A2A';ctx.fillRect(r.x+6,r.y+8,40,16);
      ctx.fillStyle='#3A8A3A';ctx.fillRect(r.x+8,r.y+12,12,8);ctx.fillRect(r.x+22,r.y+10,16,10);
      break;
    }
    case 'cpo':{
      const pCols=['#FFD700','#FF9999','#99FF99','#9999FF'];
      for(let i=0;i<4;i++){ctx.fillStyle=pCols[i];ctx.fillRect(r.x+4+i*9,r.y+8,7,7);}
      break;
    }
    case 'cqa':{
      ctx.fillStyle='#2A1A1A';ctx.fillRect(r.x+4,r.y+6,44,22);
      ctx.fillStyle='#3A2A2A';ctx.fillRect(r.x+6,r.y+8,40,18);
      for(let i=0;i<5;i++){ctx.fillStyle=i<2?P.monRd:i<4?P.monYl:'#44FF44';ctx.fillRect(r.x+8+i*8,r.y+14,6,8);}
      break;
    }
    case 'rnd':drawServerRack(ctx,r.x+4,r.y+6);ctx.fillStyle='#44CCEE';ctx.fillRect(r.x+28,r.y+8,10,14);break;
    case 'mob':{
      ctx.fillStyle='#1A1A1A';ctx.fillRect(r.x+r.w-50,r.y+8,20,16);
      ctx.fillStyle='#FF6FD8';ctx.fillRect(r.x+r.w-50,r.y+8,20,3);
      ctx.fillStyle='#FFD700';ctx.fillRect(r.x+r.w-26,r.y+6,6,20);
      drawPainting(ctx,r.x+4,r.y+6,28,20,['#FF6FD8','#FFD700','#FF6B6B']);
      break;
    }
    case 'executive':
      drawBookshelf(ctx,r.x+4,r.y+4);drawSofa(ctx,r.x+r.w-50,r.y+14);
      drawPainting(ctx,r.x+50,r.y+4,32,18);drawPlant(ctx,r.x+r.w-10,r.y+4,true);
      break;
  }
  if(deptId!=='executive')drawPlant(ctx,r.x+r.w-14,r.y+r.h-22,false);
  void color;
}

function buildBackground(canvas:HTMLCanvasElement) {
  const ctx=canvas.getContext('2d')!;
  canvas.width=VW;canvas.height=VH;
  drawFloor(ctx,0,0,VW,VH,'dark');
  ctx.fillStyle='#252015';
  for(let x=0;x<VW;x+=16)ctx.fillRect(x,0,1,VH);
  for(let y=0;y<VH;y+=16)ctx.fillRect(0,y,VW,1);

  const ex=EXEC_ROOM;
  drawFloor(ctx,ex.x+2,ex.y+2,ex.w-4,ex.h-4,'carpet');
  drawWall(ctx,ex.x,ex.y,ex.w,ex.h,'#C5F23A');
  drawDeptFurniture(ctx,'executive',ex,'#C5F23A');
  drawNeonStrip(ctx,ex.x+2,ex.y+2,ex.w-4,'#C5F23A');
  drawRoomLabel(ctx,'🎯 CEO Suite · Chief of Staff',ex.x+4,ex.y+4,'#C5F23A');

  for(const dept of DEPARTMENTS){
    if(dept.id==='mob')continue;
    const r=roomRect(dept.id);if(!r)continue;
    drawFloor(ctx,r.x+2,r.y+2,r.w-4,r.h-4,FLOOR_STYLE[dept.id]||'wood');
    drawWall(ctx,r.x,r.y,r.w,r.h,dept.color);
    drawDeptFurniture(ctx,dept.id,r,dept.color);
    drawNeonStrip(ctx,r.x+2,r.y+2,r.w-4,dept.color);
    drawRoomLabel(ctx,`${dept.emoji} ${dept.name}`,r.x+4,r.y+4,dept.color);
  }

  const mob=DEPARTMENTS.find(d=>d.id==='mob')!;
  const mr=MOB_ROOM;
  drawFloor(ctx,mr.x+2,mr.y+2,mr.w-4,mr.h-4,'carpet');
  drawWall(ctx,mr.x,mr.y,mr.w,mr.h,mob.color);
  drawDeptFurniture(ctx,'mob',mr,mob.color);
  drawNeonStrip(ctx,mr.x+2,mr.y+2,mr.w-4,mob.color);
  drawRoomLabel(ctx,`${mob.emoji} ${mob.name}`,mr.x+4,mr.y+4,mob.color);

  drawFloor(ctx,MX,MY,MW,MH,'carpet');
  ctx.fillStyle=P.wallDark;ctx.fillRect(MX,MY,2,MH);ctx.fillRect(MX+MW-2,MY,2,MH);
  drawMeetTable(ctx,MX+MW/2,MY+MH/2+4,Math.floor(MH*.4));
  ctx.fillStyle='#1A1A1A';ctx.fillRect(MX+10,MY+4,MW-20,14);
  ctx.fillStyle='#002233';ctx.fillRect(MX+12,MY+6,MW-24,10);
  ctx.fillStyle='#00FF99';ctx.font='5px monospace';ctx.textAlign='center';
  ctx.fillText('MEETING',MX+MW/2,MY+13);
  drawPlant(ctx,MX+2,MY+MH-18);drawPlant(ctx,MX+MW-14,MY+MH-18);
  drawNeonStrip(ctx,MX+2,MY,MW-4,'#FFFFFF');
  drawRoomLabel(ctx,'👥 Переговорная',MX+4,MY+4,'#FFFFFF');

  DEPARTMENTS.forEach(d=>{
    const r=d.id==='mob'?MOB_ROOM:roomRect(d.id);
    if(r){ctx.fillStyle=d.color+'18';ctx.fillRect(r.x,r.y-2,r.w,4);}
  });
}

// ─── Character sprite ─────────────────────────────────────────────────────────
function drawSprite(ctx:CanvasRenderingContext2D,a:CanvasAgent,selected:boolean,frame:number) {
  const {x,y,shirt,hair,skin:sk,walkF,state,dir,isDir} = a;
  const skin=P.skinTones[sk%P.skinTones.length];
  const hairC=P.hairCols[hair%P.hairCols.length];

  if(selected){
    ctx.fillStyle=shirt.substring(0,7)+'50';
    ctx.beginPath();ctx.ellipse(x+6,y+18,10,4,0,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='rgba(0,0,0,0.3)';ctx.fillRect(x,y+17,12,3);

  if(state==='sit'){
    ctx.fillStyle=hairC;ctx.fillRect(x+3,y-1,6,3);
    ctx.fillStyle=skin;ctx.fillRect(x+3,y+1,6,5);
    if(dir!=='U'){ctx.fillStyle='#333';ctx.fillRect(x+4,y+3,1,1);ctx.fillRect(x+7,y+3,1,1);}
    ctx.fillStyle=shirt;ctx.fillRect(x+2,y+6,8,6);
    ctx.fillStyle=skin;ctx.fillRect(x,y+7,2,4);ctx.fillRect(x+10,y+7,2,4);
  } else {
    ctx.fillStyle=hairC;ctx.fillRect(x+3,y,6,3);
    ctx.fillStyle=skin;ctx.fillRect(x+3,y+2,6,5);
    if(dir!=='U'){ctx.fillStyle='#333';ctx.fillRect(x+4,y+4,1,1);ctx.fillRect(x+7,y+4,1,1);}
    ctx.fillStyle=shirt;ctx.fillRect(x+2,y+7,8,6);
    ctx.fillStyle=skin;
    if(state==='talk'){ctx.fillRect(x,y+7,2,2);ctx.fillRect(x+10,y+8,2,4);}
    else{ctx.fillRect(x,y+8,2,4);ctx.fillRect(x+10,y+8,2,4);}
    ctx.fillStyle='#2A2838';
    if(state==='walk'){
      walkF===0?(ctx.fillRect(x+3,y+13,3,4),ctx.fillRect(x+6,y+14,3,3))
               :(ctx.fillRect(x+3,y+14,3,3),ctx.fillRect(x+6,y+13,3,4));
    } else{ctx.fillRect(x+3,y+13,3,3);ctx.fillRect(x+6,y+13,3,3);}
    ctx.fillStyle='#111';ctx.fillRect(x+2,y+16,4,1);ctx.fillRect(x+6,y+16,4,1);
  }

  if(isDir){ctx.fillStyle='#FFD700';ctx.fillRect(x+9,y-1,3,3);}

  // Status dot above head (from samwang0723 protocol)
  drawStatusDot(ctx,x+13,y-2,a.liveStatus,frame);

  // Progress bar when working (from pixel-agents-hq concept)
  if(a.liveStatus==='working'&&(a.liveProgress??0)>0){
    drawProgressBar(ctx,x-2,y-5,16,a.liveProgress!,dotColor('working'));
  }

  // Blocked speech bubble
  if(a.liveStatus==='blocked'){
    ctx.fillStyle='rgba(255,40,40,.85)';ctx.fillRect(x+12,y-8,20,9);
    ctx.fillStyle='#FFF';ctx.font='5px monospace';ctx.textAlign='left';
    ctx.fillText('🔴 blocked',x+13,y-2);
  }

  // Thinking bubble
  if(state==='think'){
    ctx.fillStyle='rgba(0,0,0,0.65)';ctx.fillRect(x+12,y-7,20,9);
    ctx.fillStyle='#EEE';ctx.font='5px monospace';ctx.textAlign='left';
    ctx.fillText('💭...',x+13,y-1);
  }

  if(selected){
    const tw=a.name.length*5+6;
    ctx.fillStyle='rgba(0,0,0,0.9)';ctx.fillRect(x+6-tw/2,y-12,tw,9);
    ctx.fillStyle='#FFF';ctx.font='5px monospace';ctx.textAlign='center';
    ctx.fillText(a.name,x+6,y-5);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
export function VirtualOffice() {
  const displayRef = useRef<HTMLCanvasElement>(null);
  const bgRef      = useRef<HTMLCanvasElement|null>(null);
  const agentsRef  = useRef<CanvasAgent[]>(buildAgents());
  const rafRef     = useRef<number>(0);
  const [sel, setSel] = useState<CanvasAgent|null>(null);
  const [ticker, setTicker] = useState<string[]>([]);
  const tickerRef  = useRef<string[]>([]);
  // Live statuses from API
  const [liveStatuses, setLiveStatuses] = useState<Record<string,AgentStatusEntry>>({});

  useEffect(() => {
    const bg=document.createElement('canvas');
    buildBackground(bg);
    bgRef.current=bg;
  },[]);

  // ─── Poll /api/agent-status every 4s (samwang0723 protocol) ────────────────
  const pollStatuses = useCallback(async () => {
    try {
      const r=await fetch('/api/agent-status');
      if(!r.ok) return;
      const data=await r.json() as {statuses:Record<string,AgentStatusEntry>};
      setLiveStatuses(data.statuses??{});
      // Apply to agents
      const agents=agentsRef.current;
      for(const a of agents){
        const live=data.statuses?.[a.id];
        if(live){
          a.liveStatus=live.status as AgentStatusValue;
          a.liveTask=live.task;
          a.liveProgress=live.progress;
          a.liveTokens=live.tokensUsed;
        }
      }
    } catch { /* network error — keep showing simulation */ }
  },[]);

  useEffect(()=>{
    pollStatuses();
    const id=setInterval(pollStatuses,4000);
    return()=>clearInterval(id);
  },[pollStatuses]);

  // ─── Live ticker ────────────────────────────────────────────────────────────
  useEffect(()=>{
    const tasks=['Анализ завершён','КП отправлено','Встреча запланирована',
                 'Код прошёл тесты','Задача роутирована','MRR обновлён',
                 'Клиент подтверждён','Pipeline обновлён','Видео рендеринг',
                 'Аудит завершён','Исследование готово'];
    const id=setInterval(()=>{
      const agents=agentsRef.current;
      const a=agents[Math.floor(Math.random()*agents.length)];
      // Prefer live task if available
      const t=a.liveTask||tasks[Math.floor(Math.random()*tasks.length)];
      const e=`${a.isDir?'⭐':'·'} ${a.name}: ${t}`;
      tickerRef.current=[e,...tickerRef.current.slice(0,4)];
      setTicker([...tickerRef.current]);
    },3500);
    return()=>clearInterval(id);
  },[]);

  function handleClick(e:React.MouseEvent<HTMLCanvasElement>){
    const cv=displayRef.current;if(!cv)return;
    const rect=cv.getBoundingClientRect();
    const vx=(e.clientX-rect.left)/SCALE,vy=(e.clientY-rect.top)/SCALE;
    const hit=agentsRef.current.find(a=>{const dx=vx-(a.x+6),dy=vy-(a.y+8);return dx*dx+dy*dy<120;});
    setSel(hit?{...hit}:null);
  }

  useEffect(()=>{
    const cv=displayRef.current;if(!cv)return;
    cv.width=VW;cv.height=VH;
    const ctx=cv.getContext('2d')!;
    ctx.imageSmoothingEnabled=false;
    let frame=0;

    function pickTarget(a:CanvasAgent):[number,number,AState]{
      // If blocked by API — stay at desk
      if(a.liveStatus==='blocked') return [a.homeX,a.homeY,'sit'];

      const r=a.dept==='mob'?MOB_ROOM:a.dept==='executive'?EXEC_ROOM:roomRect(a.dept);
      if(!r) return [a.homeX,a.homeY,'sit'];

      // OCEAN personality influences movement
      const {E,C} = a.ocean;
      const deskProb  = 0.35 + C*0.3;              // conscientiousness → desk
      const wanderProb= 0.15 + E*0.2;              // extraversion → wander
      const meetProb  = a.isDir ? 0.08+E*0.1 : 0.03;

      const rnd=Math.random();
      if(rnd<deskProb)   return [a.homeX,a.homeY,'sit'];
      if(rnd<deskProb+wanderProb) return [r.x+12+Math.random()*(r.w-24),r.y+22+Math.random()*(r.h-32),'stand'];
      if(rnd<deskProb+wanderProb+meetProb) return [MX+10+Math.random()*(MW-20),MY+20+Math.random()*(MH-30),'meet'];
      return [a.homeX,a.homeY,'sit'];
    }

    function loop(){
      frame++;
      const agents=agentsRef.current;

      agents.forEach(a=>{
        a.timer--;
        if(a.timer<=0){
          const [ntx,nty,ns]=pickTarget(a);
          a.tx=ntx;a.ty=nty;a.state=ns;
          a.timer=200+Math.floor(Math.random()*500);
        }
        const d2=(a.x-a.tx)**2+(a.y-a.ty)**2;
        if(d2>4){
          a.state='walk';
          const sp=a.isDir?1.1:0.85;
          const dx=a.tx-a.x,dy=a.ty-a.y,d=Math.sqrt(d2);
          a.x+=dx/d*sp;a.y+=dy/d*sp;
          a.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'R':'L'):(dy>0?'D':'U');
          a.walkF=Math.floor(frame/5)%2;
        } else {
          a.x=a.tx;a.y=a.ty;
          if(a.state==='walk')
            a.state=(Math.abs(a.x-a.homeX)<3&&Math.abs(a.y-a.homeY)<3)?'sit':'stand';
          a.walkF=0;
        }
        a.tick=(a.tick+1)%300;
        if(a.state==='stand'&&a.tick===80) a.state='think';
        else if(a.state==='think'&&a.tick>120) a.state='stand';
        if(a.state==='stand'&&a.tick===180) a.state='talk';
        else if(a.state==='talk'&&a.tick>210) a.state='stand';
      });

      ctx.clearRect(0,0,VW,VH);
      if(bgRef.current)ctx.drawImage(bgRef.current,0,0);

      // Screen flicker
      if(frame%90<4){
        agents.filter(a=>a.state==='sit').forEach(a=>{
          ctx.fillStyle='rgba(0,255,153,0.07)';ctx.fillRect(a.homeX-5,a.homeY-26,14,8);
        });
      }

      // Draw mini task labels for agents actively working via API
      agents.filter(a=>a.liveStatus==='working'&&a.liveTask&&a.state==='sit').forEach(a=>{
        drawTaskMini(ctx,a.homeX+6,a.homeY-30,a.liveTask!,a.shirt.substring(0,7));
      });

      // Depth sort + draw
      [...agents].sort((a,b)=>a.y-b.y).forEach(a=>drawSprite(ctx,a,sel?.id===a.id,frame));

      rafRef.current=requestAnimationFrame(loop);
    }
    rafRef.current=requestAnimationFrame(loop);
    return()=>cancelAnimationFrame(rafRef.current);
  },[sel]);

  const agents=agentsRef.current;
  const liveCount=Object.keys(liveStatuses).length;
  const workCnt=agents.filter(a=>a.state==='sit').length;
  const walkCnt=agents.filter(a=>a.state==='walk').length;
  const meetCnt=agents.filter(a=>a.state==='meet').length;
  const blockedCnt=agents.filter(a=>a.liveStatus==='blocked').length;

  // Status color in info panel
  const statusLabel=(s:AgentStatusValue|undefined)=>{
    switch(s){
      case 'working':   return '🟢 Работает';
      case 'thinking':  return '🟡 Думает';
      case 'reviewing': return '🔵 Проверяет';
      case 'blocked':   return '🔴 Блокирован';
      default:          return '⚪ Ожидает';
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#09090B]">
      <div className="flex-1 flex items-center justify-center overflow-auto p-2">
        <canvas
          ref={displayRef}
          onClick={handleClick}
          style={{width:VW*SCALE,height:VH*SCALE,
                  imageRendering:'pixelated',cursor:'pointer',
                  borderRadius:8,border:'2px solid #27272A',
                  maxWidth:'100%',objectFit:'contain'}}
        />
      </div>

      {sel && (
        <div className="absolute bottom-14 right-4 w-72 rounded-xl border border-zinc-700 bg-zinc-900/95 backdrop-blur-sm p-4 z-30"
             style={{borderLeftColor:sel.shirt.substring(0,7),borderLeftWidth:3}}>
          <div className="flex justify-between items-start mb-2">
            <div>
              <div className="text-sm font-bold text-white">{sel.emoji} {sel.name}</div>
              <div className="text-xs text-zinc-400">{sel.role}</div>
            </div>
            <button onClick={()=>setSel(null)} className="text-zinc-600 hover:text-white text-xs">✕</button>
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Отдел</span>
              <span className="text-zinc-200 uppercase font-mono text-[10px]">{sel.dept}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Анимация</span>
              <span className="text-zinc-300">
                {sel.state==='sit'?'🖥 За столом':sel.state==='walk'?'🚶 Идёт':
                 sel.state==='meet'?'👥 Встреча':sel.state==='think'?'💭 Думает':'💬 Общается'}
              </span>
            </div>
            {/* Live status from API */}
            <div className="flex justify-between">
              <span className="text-zinc-500">Live статус</span>
              <span className="text-zinc-300">{statusLabel(sel.liveStatus)}</span>
            </div>
            {sel.isDir&&<div className="flex justify-between"><span className="text-zinc-500">Позиция</span><span className="text-yellow-400">⭐ Директор</span></div>}
            {/* OCEAN personality */}
            <div className="flex justify-between">
              <span className="text-zinc-500">OCEAN</span>
              <span className="text-zinc-500 text-[10px]">
                E:{(sel.ocean.E*10).toFixed(0)} C:{(sel.ocean.C*10).toFixed(0)} O:{(sel.ocean.O*10).toFixed(0)}
              </span>
            </div>
            {sel.liveProgress!==undefined&&sel.liveProgress>0&&(
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-zinc-500">Прогресс</span>
                  <span className="text-zinc-300">{sel.liveProgress}%</span>
                </div>
                <div className="h-1 bg-zinc-700 rounded">
                  <div className="h-1 rounded" style={{width:`${sel.liveProgress}%`,background:sel.shirt.substring(0,7)}}/>
                </div>
              </div>
            )}
            {sel.liveTokens&&(
              <div className="flex justify-between">
                <span className="text-zinc-500">Токены</span>
                <span className="text-zinc-400">{sel.liveTokens.toLocaleString()}</span>
              </div>
            )}
            <div className="mt-2 rounded px-2 py-1 text-zinc-300 text-[11px]"
                 style={{background:sel.shirt.substring(0,7)+'25'}}>
              {sel.liveTask||sel.task}
            </div>
          </div>
        </div>
      )}

      <div className="shrink-0 border-t border-zinc-800/60 bg-[#0C0C0F] px-4 py-2 flex items-center gap-3">
        <div className="flex items-center gap-1 shrink-0">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-lime-400 opacity-60"/>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-lime-500"/>
          </span>
          <span className="text-[10px] font-semibold text-lime-400 uppercase tracking-widest">LIVE</span>
          {liveCount>0&&<span className="text-[10px] text-lime-600 ml-1">API:{liveCount}</span>}
        </div>
        <div className="flex-1 overflow-hidden h-4 relative">
          {ticker.map((m,i)=>(
            <div key={i} className="absolute text-[11px] text-zinc-500 whitespace-nowrap transition-all"
                 style={{top:`${i*20}px`,opacity:1-i*.25}}>{m}</div>
          ))}
        </div>
        <div className="flex gap-3 shrink-0 text-[10px] text-zinc-600">
          <span>{DEPARTMENTS.length} отделов</span>
          <span>🖥 {workCnt}</span>
          <span>🚶 {walkCnt}</span>
          {meetCnt>0&&<span>👥 {meetCnt}</span>}
          {blockedCnt>0&&<span className="text-red-500">🔴 {blockedCnt}</span>}
        </div>
      </div>
    </div>
  );
}
