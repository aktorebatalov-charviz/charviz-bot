'use client';
import { useEffect, useRef, useState } from 'react';

// ═══════════════════════════════════════════════════════════════════════════════
// RESTI AI OFFICE — Rich pixel art canvas office with walking agents
// Virtual 640×420, displayed at 2× for crisp pixel art
// ═══════════════════════════════════════════════════════════════════════════════

const VW = 640, VH = 420, SCALE = 2;

// ─── Colour palette ───────────────────────────────────────────────────────────
const P = {
  // floors
  woodA:'#C49A5C', woodB:'#B88E50', woodC:'#D4AA6C',
  tileA:'#A8A098', tileB:'#9C948C',
  carpetCEO:'#4A3870', carpetCEOb:'#3E2E60',
  carpetTech:'#1A3050', carpetTechb:'#152840',
  corridorA:'#1E1A14', corridorB:'#181410',
  // walls
  wallDark:'#2A2010', wallMid:'#3A2E18', wallLight:'#5A4828',
  // furniture neutrals
  deskOak:'#C8924A', deskOakD:'#9A6830', deskOakH:'#E0A860',
  deskDark:'#3A2E1A', deskDarkH:'#5A4828',
  sofaDark:'#2C3448', sofaMid:'#3C4860', sofaLight:'#4A5878',
  chairGray:'#404850', chairGrayD:'#303840',
  serverFrame:'#1A2228', serverLight:'#00FFCC', serverRed:'#FF4444',
  cabinetGray:'#5A6068', cabinetD:'#404850',
  whiteboardBg:'#F0EEE8', whiteboardFr:'#C0B8A0',
  // plants
  plantG1:'#2E8822', plantG2:'#3AAF28', plantG3:'#4ACC34', plantPot:'#885520',
  // screen
  monFrame:'#141828', monScreen:'#00FF99', monScreen2:'#0088FF', monDim:'#003A25',
  // lamp / light
  lampGold:'#DAA520', lampYellow:'#FFE066', lampGlow:'rgba(255,220,80,0.15)',
  // people
  skinTones:['#FFCC99','#F0A070','#C97040','#8D5524','#FFDDB0'],
  hairCols:['#1C1008','#8B4513','#F4C430','#1C1C1C','#CC5555','#4477BB','#BBAA88'],
};

// ─── Types ────────────────────────────────────────────────────────────────────
type Dir4 = 'L'|'R'|'U'|'D';
type AState = 'sit'|'stand'|'walk'|'meet'|'talk'|'think';

interface Agent {
  id:string; name:string; role:string;
  shirt:string; hair:number; skin:number;
  x:number; y:number; tx:number; ty:number;
  homeX:number; homeY:number;
  dir:Dir4; walkF:number; tick:number;
  dept:string; isDir:boolean;
  state:AState; task:string;
  timer:number;
}

// ─── Room definitions ─────────────────────────────────────────────────────────
interface Room { id:string; label:string; color:string; x:number; y:number; w:number; h:number; }

const ROOMS:Room[] = [
  { id:'exec', label:'CEO Suite',   color:'#C5F23A', x:2,   y:2,   w:636, h:88  },
  { id:'cto',  label:'Engineering', color:'#5BC6F2', x:2,   y:94,  w:208, h:98  },
  { id:'coo',  label:'Operations',  color:'#3FD99A', x:214, y:94,  w:212, h:98  },
  { id:'cmo',  label:'Marketing',   color:'#FF6B7F', x:430, y:94,  w:208, h:98  },
  { id:'cco',  label:'Sales',       color:'#F4C55A', x:2,   y:196, w:208, h:98  },
  { id:'cao',  label:'Analytics',   color:'#B49CFF', x:214, y:196, w:212, h:98  },
  { id:'cmi',  label:'Intelligence',color:'#C5F23A', x:430, y:196, w:208, h:98  },
  { id:'cpo',  label:'Product',     color:'#FF9E5E', x:2,   y:298, w:208, h:98  },
  { id:'cqa',  label:'Quality',     color:'#FF6B6B', x:214, y:298, w:212, h:98  },
  { id:'rnd',  label:'R&D Lab',     color:'#9B59B6', x:430, y:298, w:208, h:98  },
];

// Meeting zone in corridor area
const MX=250, MY=94, MW=96, MH=98;

// ─── Agent roster ─────────────────────────────────────────────────────────────
const SPECS = [
  // CEO suite (3 people)
  {id:'cos', name:'Alex',  role:'Chief of Staff', shirt:'#C5F23A', hair:3, skin:0, dept:'exec', isDir:true,  deskX:120, deskY:62, task:'Маршрутизация задач CEO...'},
  {id:'ea1', name:'Sam',   role:'Exec Assistant', shirt:'#A8CC28', hair:2, skin:1, dept:'exec', isDir:false, deskX:280, deskY:62, task:'Планирование встреч...'},
  {id:'ea2', name:'Jordan',role:'Coordinator',    shirt:'#88AA20', hair:4, skin:4, dept:'exec', isDir:false, deskX:480, deskY:62, task:'Контроль дедлайнов...'},
  // Engineering (2)
  {id:'cto', name:'Max',   role:'CTO',            shirt:'#5BC6F2', hair:3, skin:0, dept:'cto',  isDir:true,  deskX:60,  deskY:150, task:'Ревью архитектуры...'},
  {id:'dev', name:'Dev',   role:'Senior Dev',     shirt:'#3AA0CC', hair:5, skin:1, dept:'cto',  isDir:false, deskX:140, deskY:150, task:'Пишет API...'},
  // Operations (2)
  {id:'coo', name:'Riley', role:'COO',            shirt:'#3FD99A', hair:0, skin:2, dept:'coo',  isDir:true,  deskX:270, deskY:150, task:'Контроль метрик...'},
  {id:'ops', name:'Pat',   role:'Ops Manager',    shirt:'#28AA78', hair:1, skin:0, dept:'coo',  isDir:false, deskX:360, deskY:150, task:'Оптимизация...'},
  // Marketing (2)
  {id:'cmo', name:'Luna',  role:'CMO',            shirt:'#FF6B7F', hair:4, skin:1, dept:'cmo',  isDir:true,  deskX:488, deskY:150, task:'Новая кампания...'},
  {id:'des', name:'Aria',  role:'Designer',       shirt:'#CC3355', hair:2, skin:3, dept:'cmo',  isDir:false, deskX:580, deskY:150, task:'Верстает макет...'},
  // Sales (2)
  {id:'cco', name:'Jake',  role:'CCO',            shirt:'#F4C55A', hair:3, skin:2, dept:'cco',  isDir:true,  deskX:60,  deskY:252, task:'Pipeline обновлён...'},
  {id:'sal', name:'Mia',   role:'Sales Rep',      shirt:'#CC9C30', hair:0, skin:1, dept:'cco',  isDir:false, deskX:140, deskY:252, task:'Звонок клиенту...'},
  // Analytics (2)
  {id:'cao', name:'Quinn', role:'CAO',            shirt:'#B49CFF', hair:5, skin:0, dept:'cao',  isDir:true,  deskX:270, deskY:252, task:'Анализ MRR...'},
  {id:'ana', name:'Ash',   role:'Analyst',        shirt:'#8870DD', hair:3, skin:3, dept:'cao',  isDir:false, deskX:360, deskY:252, task:'Строит дашборд...'},
  // Intelligence (2)
  {id:'cmi', name:'Scout', role:'CMI',            shirt:'#C5F23A', hair:2, skin:1, dept:'cmi',  isDir:true,  deskX:488, deskY:252, task:'Разведка рынка...'},
  {id:'int', name:'Recon', role:'Intel Analyst',  shirt:'#99CC20', hair:4, skin:0, dept:'cmi',  isDir:false, deskX:580, deskY:252, task:'Мониторинг...'},
  // Product (2)
  {id:'cpo', name:'Nova',  role:'CPO',            shirt:'#FF9E5E', hair:1, skin:2, dept:'cpo',  isDir:true,  deskX:60,  deskY:352, task:'Roadmap Q1...'},
  {id:'pm',  name:'Pixel', role:'Product Manager',shirt:'#DD7730', hair:0, skin:0, dept:'cpo',  isDir:false, deskX:140, deskY:352, task:'User stories...'},
  // Quality (2)
  {id:'cqa', name:'Rex',   role:'CQA',            shirt:'#FF6B6B', hair:3, skin:1, dept:'cqa',  isDir:true,  deskX:270, deskY:352, task:'Верификация...'},
  {id:'qa',  name:'Test',  role:'QA Engineer',    shirt:'#CC3333', hair:5, skin:3, dept:'cqa',  isDir:false, deskX:360, deskY:352, task:'Прогон тестов...'},
  // R&D (2)
  {id:'rnd', name:'Sage',  role:'R&D Lead',       shirt:'#9B59B6', hair:4, skin:0, dept:'rnd',  isDir:true,  deskX:488, deskY:352, task:'Тест Claude...'},
  {id:'lab', name:'Lab',   role:'Researcher',     shirt:'#7A3D99', hair:0, skin:2, dept:'rnd',  isDir:false, deskX:580, deskY:352, task:'Эксперимент...'},
];

function buildAgents(): Agent[] {
  return SPECS.map(s => ({
    ...s,
    x:s.deskX-5, y:s.deskY+14,
    tx:s.deskX-5, ty:s.deskY+14,
    homeX:s.deskX-5, homeY:s.deskY+14,
    dir:'D' as Dir4, walkF:0, tick:Math.floor(Math.random()*180),
    state:'sit' as AState,
    timer:120+Math.floor(Math.random()*360),
  }));
}

// ═══════════════════════════════════════════════════════════════════════════════
// DRAWING FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

function fl(ctx:CanvasRenderingContext2D, x:number, y:number, w:number, h:number,
            style:'wood'|'tile'|'ceo'|'tech'|'dark') {
  if (style==='wood') {
    for (let r=0;r<h;r++) {
      ctx.fillStyle=r%4<2?P.woodA:P.woodB; ctx.fillRect(x,y+r,w,1);
    }
  } else if (style==='tile') {
    for (let ty2=y;ty2<y+h;ty2+=8) for (let tx2=x;tx2<x+w;tx2+=8) {
      const c=(Math.floor((tx2-x)/8)+Math.floor((ty2-y)/8))%2;
      ctx.fillStyle=c?P.tileA:P.tileB; ctx.fillRect(tx2,ty2,8,8);
    }
  } else if (style==='ceo') {
    for (let ty2=y;ty2<y+h;ty2+=5) for (let tx2=x;tx2<x+w;tx2+=5) {
      const c=(Math.floor((tx2-x)/5)+Math.floor((ty2-y)/5))%2;
      ctx.fillStyle=c?P.carpetCEO:P.carpetCEOb; ctx.fillRect(tx2,ty2,5,5);
    }
  } else if (style==='tech') {
    for (let ty2=y;ty2<y+h;ty2+=6) for (let tx2=x;tx2<x+w;tx2+=6) {
      const c=(Math.floor((tx2-x)/6)+Math.floor((ty2-y)/6))%2;
      ctx.fillStyle=c?P.carpetTech:P.carpetTechb; ctx.fillRect(tx2,ty2,6,6);
    }
  } else {
    for (let r=0;r<h;r++) { ctx.fillStyle=r%2?P.corridorA:P.corridorB; ctx.fillRect(x,y+r,w,1); }
  }
}

function wall(ctx:CanvasRenderingContext2D, x:number, y:number, w:number, h:number, accent:string) {
  ctx.fillStyle=P.wallDark; ctx.fillRect(x,y,w,h);
  ctx.fillStyle=P.wallMid;  ctx.fillRect(x+1,y+1,w-2,h-2);
  // accent top
  ctx.fillStyle=accent+'AA'; ctx.fillRect(x+2,y,w-4,2);
  // inner glow strip
  ctx.fillStyle=accent+'22'; ctx.fillRect(x+2,y+2,w-4,2);
}

// desk with shadow
function desk(ctx:CanvasRenderingContext2D, cx:number, cy:number, color:string='oak') {
  const top=color==='dark'?P.deskDarkH:P.deskOakH;
  const body=color==='dark'?P.deskDark:P.deskOakD;
  const surface=color==='dark'?P.deskDark:P.deskOak;
  // shadow
  ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.fillRect(cx-16,cy+10,34,4);
  // legs
  ctx.fillStyle=body;
  ctx.fillRect(cx-14,cy+8,4,6); ctx.fillRect(cx+10,cy+8,4,6);
  // body
  ctx.fillRect(cx-16,cy,34,10);
  // top surface
  ctx.fillStyle=surface; ctx.fillRect(cx-16,cy,34,5);
  // highlight edge
  ctx.fillStyle=top; ctx.fillRect(cx-16,cy,34,2);
}

// monitor
function mon(ctx:CanvasRenderingContext2D, x:number, y:number, screenColor:string=P.monScreen) {
  // shadow
  ctx.fillStyle='rgba(0,0,0,0.3)'; ctx.fillRect(x-1,y+10,14,2);
  // frame
  ctx.fillStyle=P.monFrame; ctx.fillRect(x,y,12,10);
  // screen
  ctx.fillStyle=screenColor; ctx.fillRect(x+1,y+1,10,7);
  // screen content lines
  ctx.fillStyle='rgba(0,0,0,0.3)';
  for (let i=0;i<3;i++) ctx.fillRect(x+2,y+2+i*2,6,1);
  // stand
  ctx.fillStyle=P.monFrame; ctx.fillRect(x+5,y+10,2,3);
  ctx.fillRect(x+3,y+13,6,2);
}

// tall server rack
function serverRack(ctx:CanvasRenderingContext2D, x:number, y:number) {
  ctx.fillStyle=P.serverFrame; ctx.fillRect(x,y,18,40);
  ctx.fillStyle='#2A3238'; ctx.fillRect(x+1,y+1,16,38);
  // drives / lights
  for (let i=0;i<8;i++) {
    ctx.fillStyle=(i%3===0)?P.serverLight:(i%7===0)?P.serverRed:'#1A5544';
    ctx.fillRect(x+2,y+3+i*4,8,2);
    ctx.fillStyle='#334';
    ctx.fillRect(x+12,y+3+i*4,4,2);
  }
}

// bookshelf
function bookshelf(ctx:CanvasRenderingContext2D, x:number, y:number, w:number=28, h:number=30) {
  const bk=['#E74C3C','#3498DB','#2ECC71','#9B59B6','#E67E22','#1ABC9C','#F39C12','#E91E63','#00BCD4'];
  ctx.fillStyle='#5C3D1E'; ctx.fillRect(x,y,w,h);
  ctx.fillStyle='#3A2510'; ctx.fillRect(x,y,w,2); // top rail
  // shelves + books
  for (let shelf=0;shelf<3;shelf++) {
    const sy=y+4+shelf*8;
    ctx.fillStyle='#4A3018'; ctx.fillRect(x,sy+6,w,2); // shelf
    for (let bx2=0;bx2<w-2;bx2+=3) {
      const bh=4+((x+bx2+shelf*7)%4);
      ctx.fillStyle=bk[(x+bx2+shelf*3)%bk.length];
      ctx.fillRect(x+1+bx2,sy+6-bh,2,bh);
    }
  }
}

// sofa (horizontal)
function sofa(ctx:CanvasRenderingContext2D, x:number, y:number, w:number=40) {
  // shadow
  ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.fillRect(x,y+16,w+2,4);
  // back
  ctx.fillStyle=P.sofaDark; ctx.fillRect(x,y,w,6);
  // armrests
  ctx.fillRect(x,y,4,16); ctx.fillRect(x+w-4,y,4,16);
  // seat base
  ctx.fillStyle=P.sofaMid; ctx.fillRect(x+4,y+6,w-8,10);
  // cushions
  ctx.fillStyle=P.sofaLight;
  ctx.fillRect(x+5,y+7,Math.floor((w-10)/2)-1,8);
  ctx.fillRect(x+5+Math.floor((w-10)/2)+1,y+7,Math.floor((w-10)/2)-1,8);
  // highlight on cushions
  ctx.fillStyle='rgba(255,255,255,0.1)';
  ctx.fillRect(x+5,y+7,Math.floor((w-10)/2)-1,2);
}

// whiteboard / presentation screen
function whiteboard(ctx:CanvasRenderingContext2D, x:number, y:number, w:number=50, h:number=28) {
  ctx.fillStyle='#8B7760'; ctx.fillRect(x,y,w,h); // frame
  ctx.fillStyle=P.whiteboardBg; ctx.fillRect(x+2,y+2,w-4,h-4);
  // content — coloured lines like graphs
  const cols=['#E74C3C','#3498DB','#2ECC71','#F39C12'];
  for (let i=0;i<4;i++) {
    ctx.fillStyle=cols[i];
    const bh=4+i*3;
    ctx.fillRect(x+4+i*8,y+h-6-bh,6,bh);
  }
  ctx.fillStyle='#AAAAAA88';
  for (let i=0;i<3;i++) ctx.fillRect(x+3,y+4+i*4,w-6,1);
}

// plant (bush style, fancier)
function plant(ctx:CanvasRenderingContext2D, px:number, py:number, big:boolean=false) {
  const size=big?14:9;
  ctx.fillStyle=P.plantPot; ctx.fillRect(px+1,py+size,size-2,size/2|0);
  ctx.fillStyle='#6A3A10'; ctx.fillRect(px+2,py+size-2,size-4,3);
  // bush layers
  ctx.fillStyle=P.plantG1;
  ctx.fillRect(px,py+size/2|0,size,size/2|0);
  ctx.fillRect(px+1,py+2,size-2,size/2|0);
  ctx.fillStyle=P.plantG2;
  ctx.fillRect(px+2,py,size-4,size/2|0);
  ctx.fillRect(px,py+size/3|0,3,size/3|0);
  ctx.fillRect(px+size-3,py+size/3|0,3,size/3|0);
  ctx.fillStyle=P.plantG3;
  ctx.fillRect(px+3,py+1,size-6,4);
}

// water cooler
function watercooler(ctx:CanvasRenderingContext2D, x:number, y:number) {
  ctx.fillStyle='#A0D8F0'; ctx.fillRect(x+2,y,8,8); // bottle
  ctx.fillStyle='#CCEEFC'; ctx.fillRect(x+3,y+1,3,4); // highlight
  ctx.fillStyle='#E0E8F0'; ctx.fillRect(x,y+8,12,16); // dispenser
  ctx.fillStyle='#2888CC'; ctx.fillRect(x+2,y+16,4,2);
  ctx.fillStyle='#CC4444'; ctx.fillRect(x+6,y+16,4,2);
}

// filing cabinet
function cabinet(ctx:CanvasRenderingContext2D, x:number, y:number) {
  ctx.fillStyle=P.cabinetD; ctx.fillRect(x,y,16,24);
  ctx.fillStyle=P.cabinetGray; ctx.fillRect(x+1,y+1,14,22);
  for (let d=0;d<3;d++) {
    ctx.fillStyle='#C0C8D0'; ctx.fillRect(x+2,y+2+d*7,12,6);
    ctx.fillStyle='#808898'; ctx.fillRect(x+6,y+5+d*7,4,1);
  }
}

// coffee machine
function coffee(ctx:CanvasRenderingContext2D, x:number, y:number) {
  ctx.fillStyle='#2A2A2A'; ctx.fillRect(x,y,14,18);
  ctx.fillStyle='#404040'; ctx.fillRect(x+1,y+1,12,16);
  ctx.fillStyle='#CC2200'; ctx.fillRect(x+2,y+2,10,8);
  ctx.fillStyle='#FF4422'; ctx.fillRect(x+3,y+3,4,2);
  ctx.fillStyle='#8B6040'; ctx.fillRect(x+4,y+12,6,6);
  ctx.fillStyle='#6B4020'; ctx.fillRect(x+5,y+13,4,4);
}

// round meeting table
function meetTable(ctx:CanvasRenderingContext2D, cx:number, cy:number, r:number=22) {
  ctx.fillStyle='rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(cx+2,cy+2,r,r*0.6,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#5A4030'; ctx.beginPath(); ctx.ellipse(cx,cy,r,r*0.6,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#6A5040'; ctx.beginPath(); ctx.ellipse(cx,cy-2,r,r*0.6,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#7A604A'; ctx.beginPath(); ctx.ellipse(cx,cy-2,r-3,r*0.5,0,0,Math.PI*2); ctx.fill();
  // chairs around
  const chairs=[[cx-r-4,cy-2],[cx+r+2,cy-2],[cx-12,cy-r*0.6-6],[cx+10,cy-r*0.6-6],[cx-12,cy+r*0.4+4],[cx+10,cy+r*0.4+4]];
  chairs.forEach(([cx2,cy2]) => {
    ctx.fillStyle=P.chairGrayD; ctx.fillRect(cx2-5,cy2-3,10,8);
    ctx.fillStyle=P.chairGray;  ctx.fillRect(cx2-4,cy2-2,8,6);
  });
}

// painting / artwork on wall
function painting(ctx:CanvasRenderingContext2D, x:number, y:number, w:number, h:number) {
  ctx.fillStyle='#8B7760'; ctx.fillRect(x,y,w,h);
  // random gradient art inside
  const grd=ctx.createLinearGradient(x+2,y+2,x+w-2,y+h-2);
  grd.addColorStop(0,'#FF6B9D'); grd.addColorStop(0.5,'#5B9BFF'); grd.addColorStop(1,'#50C878');
  ctx.fillStyle=grd; ctx.fillRect(x+2,y+2,w-4,h-4);
  // sunset / abstract shape
  ctx.fillStyle='rgba(255,200,80,0.6)'; ctx.beginPath(); ctx.ellipse(x+w/2,y+h/2,w/4,h/3,0,0,Math.PI*2); ctx.fill();
}

// neon accent strip
function neonStrip(ctx:CanvasRenderingContext2D, x:number, y:number, w:number, color:string) {
  ctx.fillStyle=color+'40'; ctx.fillRect(x,y,w,3);
  ctx.fillStyle=color+'88'; ctx.fillRect(x,y+1,w,1);
  ctx.fillStyle=color+'FF'; ctx.fillRect(x,y+1,w,1);
}

// ─── Room-specific drawing ────────────────────────────────────────────────────

function drawExec(ctx:CanvasRenderingContext2D, r:Room) {
  fl(ctx,r.x+2,r.y+2,r.w-4,r.h-4,'ceo');
  wall(ctx,r.x,r.y,r.w,r.h,r.color);
  // Large exec desk (CEO)
  desk(ctx,120,r.y+42,'oak'); mon(ctx,108,r.y+28); mon(ctx,122,r.y+28,P.monScreen2);
  // 2 worker desks
  desk(ctx,280,r.y+42,'oak'); mon(ctx,272,r.y+28);
  desk(ctx,480,r.y+42,'oak'); mon(ctx,472,r.y+28);
  // Bookshelf left wall
  bookshelf(ctx,r.x+4,r.y+10,32,50);
  // Painting on wall
  painting(ctx,r.x+80,r.y+4,36,20);
  painting(ctx,r.x+200,r.y+4,24,16);
  // Sofa in corner
  sofa(ctx,r.x+r.w-90,r.y+28,52);
  // Plants
  plant(ctx,r.x+r.w-10,r.y+8,true); plant(ctx,r.x+45,r.y+8,true);
  // Neon accent
  neonStrip(ctx,r.x+2,r.y+2,r.w-4,r.color);
  // Label
  label(ctx,r,r.x+4,r.y+4);
}

function drawEngineering(ctx:CanvasRenderingContext2D, r:Room) {
  fl(ctx,r.x+2,r.y+2,r.w-4,r.h-4,'tech');
  wall(ctx,r.x,r.y,r.w,r.h,r.color);
  desk(ctx,60,r.y+54,'dark'); mon(ctx,50,r.y+40,P.monScreen); mon(ctx,65,r.y+40,P.monScreen2);
  desk(ctx,142,r.y+54,'dark'); mon(ctx,134,r.y+40,P.monScreen);
  serverRack(ctx,r.x+r.w-22,r.y+8);
  // Cable art on floor
  ctx.strokeStyle='#1A3A28'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(r.x+r.w-14,r.y+48); ctx.lineTo(r.x+r.w-50,r.y+54); ctx.stroke();
  plant(ctx,r.x+4,r.y+r.h-20);
  neonStrip(ctx,r.x+2,r.y+2,r.w-4,r.color);
  label(ctx,r,r.x+4,r.y+4);
}

function drawOps(ctx:CanvasRenderingContext2D, r:Room) {
  fl(ctx,r.x+2,r.y+2,r.w-4,r.h-4,'wood');
  wall(ctx,r.x,r.y,r.w,r.h,r.color);
  desk(ctx,268,r.y+54,'oak'); mon(ctx,260,r.y+40);
  desk(ctx,358,r.y+54,'oak'); mon(ctx,350,r.y+40);
  whiteboard(ctx,r.x+4,r.y+10,55,30);
  cabinet(ctx,r.x+r.w-20,r.y+10);
  plant(ctx,r.x+r.w-12,r.y+r.h-22);
  neonStrip(ctx,r.x+2,r.y+2,r.w-4,r.color);
  label(ctx,r,r.x+4,r.y+4);
}

function drawMarketing(ctx:CanvasRenderingContext2D, r:Room) {
  fl(ctx,r.x+2,r.y+2,r.w-4,r.h-4,'ceo');
  wall(ctx,r.x,r.y,r.w,r.h,r.color);
  desk(ctx,488,r.y+54,'oak'); mon(ctx,480,r.y+40,P.monScreen2);
  desk(ctx,576,r.y+54,'oak'); mon(ctx,568,r.y+40,P.monScreen2);
  // Mood board
  painting(ctx,r.x+4,r.y+8,30,24);
  painting(ctx,r.x+38,r.y+8,20,18);
  // Coffee station
  coffee(ctx,r.x+r.w-18,r.y+10);
  plant(ctx,r.x+4,r.y+r.h-22,true); plant(ctx,r.x+r.w-12,r.y+r.h-22);
  neonStrip(ctx,r.x+2,r.y+2,r.w-4,r.color);
  label(ctx,r,r.x+4,r.y+4);
}

function drawSales(ctx:CanvasRenderingContext2D, r:Room) {
  fl(ctx,r.x+2,r.y+2,r.w-4,r.h-4,'wood');
  wall(ctx,r.x,r.y,r.w,r.h,r.color);
  desk(ctx,60,r.y+54,'oak'); mon(ctx,52,r.y+40);
  desk(ctx,142,r.y+54,'oak'); mon(ctx,134,r.y+40);
  whiteboard(ctx,r.x+4,r.y+8,50,26);
  watercooler(ctx,r.x+r.w-16,r.y+10);
  plant(ctx,r.x+r.w-12,r.y+r.h-20);
  neonStrip(ctx,r.x+2,r.y+2,r.w-4,r.color);
  label(ctx,r,r.x+4,r.y+4);
}

function drawAnalytics(ctx:CanvasRenderingContext2D, r:Room) {
  fl(ctx,r.x+2,r.y+2,r.w-4,r.h-4,'tile');
  wall(ctx,r.x,r.y,r.w,r.h,r.color);
  // Large dual-monitor setup
  desk(ctx,268,r.y+54,'dark'); mon(ctx,254,r.y+38,P.monScreen); mon(ctx,268,r.y+38,P.monScreen); mon(ctx,282,r.y+38,'#FF8800');
  desk(ctx,360,r.y+54,'dark'); mon(ctx,352,r.y+40,P.monScreen2);
  // Charts on wall
  whiteboard(ctx,r.x+4,r.y+8,56,28);
  plant(ctx,r.x+4,r.y+r.h-20);
  neonStrip(ctx,r.x+2,r.y+2,r.w-4,r.color);
  label(ctx,r,r.x+4,r.y+4);
}

function drawIntel(ctx:CanvasRenderingContext2D, r:Room) {
  fl(ctx,r.x+2,r.y+2,r.w-4,r.h-4,'tech');
  wall(ctx,r.x,r.y,r.w,r.h,r.color);
  desk(ctx,488,r.y+54,'dark'); mon(ctx,478,r.y+40,P.monScreen); mon(ctx,492,r.y+40,'#88FF44');
  desk(ctx,578,r.y+54,'dark'); mon(ctx,570,r.y+40,P.monScreen);
  // Map on wall
  ctx.fillStyle='#1A2A1A'; ctx.fillRect(r.x+4,r.y+8,56,22);
  ctx.fillStyle='#2A5A2A'; ctx.fillRect(r.x+6,r.y+10,52,18);
  ctx.fillStyle='#3A8A3A';
  ctx.fillRect(r.x+8,r.y+14,16,8); ctx.fillRect(r.x+28,r.y+12,20,10); ctx.fillRect(r.x+50,r.y+16,8,6);
  plant(ctx,r.x+r.w-12,r.y+r.h-20);
  neonStrip(ctx,r.x+2,r.y+2,r.w-4,r.color);
  label(ctx,r,r.x+4,r.y+4);
}

function drawProduct(ctx:CanvasRenderingContext2D, r:Room) {
  fl(ctx,r.x+2,r.y+2,r.w-4,r.h-4,'wood');
  wall(ctx,r.x,r.y,r.w,r.h,r.color);
  desk(ctx,60,r.y+54,'oak'); mon(ctx,52,r.y+40,P.monScreen2);
  desk(ctx,142,r.y+54,'oak'); mon(ctx,134,r.y+40);
  whiteboard(ctx,r.x+4,r.y+8,50,28);
  // Post-its
  const pColors=['#FFD700','#FF9999','#99FF99','#9999FF'];
  for (let i=0;i<6;i++) { ctx.fillStyle=pColors[i%4]; ctx.fillRect(r.x+58+i*10,r.y+10,8,8); }
  plant(ctx,r.x+r.w-12,r.y+r.h-20);
  neonStrip(ctx,r.x+2,r.y+2,r.w-4,r.color);
  label(ctx,r,r.x+4,r.y+4);
}

function drawQA(ctx:CanvasRenderingContext2D, r:Room) {
  fl(ctx,r.x+2,r.y+2,r.w-4,r.h-4,'tile');
  wall(ctx,r.x,r.y,r.w,r.h,r.color);
  desk(ctx,268,r.y+54,'dark'); mon(ctx,260,r.y+40,'#FF4444'); mon(ctx,274,r.y+40,P.monScreen);
  desk(ctx,358,r.y+54,'dark'); mon(ctx,350,r.y+40);
  // Bug board
  ctx.fillStyle='#2A1A1A'; ctx.fillRect(r.x+4,r.y+8,50,26);
  ctx.fillStyle='#3A2A2A'; ctx.fillRect(r.x+6,r.y+10,46,22);
  for (let i=0;i<6;i++) { ctx.fillStyle=i<2?'#FF4444':i<4?'#FFD700':'#44FF44'; ctx.fillRect(r.x+8+i*8,r.y+16,6,8); }
  cabinet(ctx,r.x+r.w-20,r.y+8);
  neonStrip(ctx,r.x+2,r.y+2,r.w-4,r.color);
  label(ctx,r,r.x+4,r.y+4);
}

function drawRnD(ctx:CanvasRenderingContext2D, r:Room) {
  fl(ctx,r.x+2,r.y+2,r.w-4,r.h-4,'tech');
  wall(ctx,r.x,r.y,r.w,r.h,r.color);
  desk(ctx,488,r.y+54,'dark'); mon(ctx,478,r.y+40,P.monScreen); mon(ctx,494,r.y+40,P.monScreen2);
  desk(ctx,578,r.y+54,'dark'); mon(ctx,570,r.y+40,P.monScreen);
  serverRack(ctx,r.x+4,r.y+8);
  // Lab items
  ctx.fillStyle='#1A2A3A'; ctx.fillRect(r.x+30,r.y+10,16,16);
  ctx.fillStyle='#2A4A5A'; ctx.fillRect(r.x+32,r.y+12,12,12);
  ctx.fillStyle='#44CCEE'; ctx.fillRect(r.x+34,r.y+14,8,8);
  plant(ctx,r.x+r.w-12,r.y+r.h-20);
  neonStrip(ctx,r.x+2,r.y+2,r.w-4,r.color);
  label(ctx,r,r.x+4,r.y+4);
}

function drawMeeting(ctx:CanvasRenderingContext2D) {
  fl(ctx,MX,MY,MW,MH,'ceo');
  // walls
  ctx.fillStyle=P.wallDark; ctx.fillRect(MX,MY,2,MH); ctx.fillRect(MX+MW-2,MY,2,MH);
  meetTable(ctx,MX+MW/2,MY+MH/2+4,22);
  // presentation screen on back wall
  ctx.fillStyle='#1A1A1A'; ctx.fillRect(MX+10,MY+4,MW-20,16);
  ctx.fillStyle='#002233'; ctx.fillRect(MX+12,MY+6,MW-24,12);
  ctx.fillStyle='#00FF99'; ctx.fillRect(MX+14,MY+8,MW-28,3);
  ctx.fillStyle='#FFFFFF50'; ctx.font='5px monospace'; ctx.textAlign='center';
  ctx.fillText('MEETING ROOM',MX+MW/2,MY+10);
  plant(ctx,MX+2,MY+MH-20);
  plant(ctx,MX+MW-14,MY+MH-20);
}

function label(ctx:CanvasRenderingContext2D, r:Room, x:number, y:number) {
  const lw=r.label.length*5+8;
  ctx.fillStyle='rgba(0,0,0,0.75)'; ctx.fillRect(x,y,lw,10);
  ctx.fillStyle=r.color; ctx.font='bold 6px monospace'; ctx.textAlign='left';
  ctx.fillText(r.label,x+4,y+8);
}

// ─── Build background ─────────────────────────────────────────────────────────
function buildBg(canvas:HTMLCanvasElement) {
  const ctx=canvas.getContext('2d')!;
  canvas.width=VW; canvas.height=VH;
  // Dark corridor base
  fl(ctx,0,0,VW,VH,'dark');
  // Corridor grid lines
  ctx.fillStyle='#252015';
  for (let x=0;x<VW;x+=16) ctx.fillRect(x,0,1,VH);
  for (let y=0;y<VH;y+=16) ctx.fillRect(0,y,VW,1);
  // Draw all rooms
  drawExec(ctx,ROOMS[0]);
  drawEngineering(ctx,ROOMS[1]);
  drawOps(ctx,ROOMS[2]);
  drawMarketing(ctx,ROOMS[3]);
  drawSales(ctx,ROOMS[4]);
  drawAnalytics(ctx,ROOMS[5]);
  drawIntel(ctx,ROOMS[6]);
  drawProduct(ctx,ROOMS[7]);
  drawQA(ctx,ROOMS[8]);
  drawRnD(ctx,ROOMS[9]);
  drawMeeting(ctx);
  // Floor glow at room entrances
  ROOMS.slice(1).forEach(r => {
    ctx.fillStyle=r.color+'18';
    ctx.fillRect(r.x,r.y-2,r.w,4);
  });
}

// ─── Character sprite ─────────────────────────────────────────────────────────
function drawAgent(ctx:CanvasRenderingContext2D, a:Agent, showLabel:boolean) {
  const {x,y,shirt,hair,skin:sk,walkF,state,dir,isDir} = a;
  const skin=P.skinTones[sk%P.skinTones.length];
  const hairC=P.hairCols[hair%P.hairCols.length];

  // shadow
  ctx.fillStyle='rgba(0,0,0,0.3)'; ctx.fillRect(x,y+17,12,3);

  if (state==='sit') {
    ctx.fillStyle=hairC; ctx.fillRect(x+3,y-1,6,3);
    ctx.fillStyle=skin;  ctx.fillRect(x+3,y+1,6,5);
    // eyes
    if (dir!=='U') { ctx.fillStyle='#333'; ctx.fillRect(x+4,y+3,1,1); ctx.fillRect(x+7,y+3,1,1); }
    ctx.fillStyle=shirt; ctx.fillRect(x+2,y+6,8,6);
    // arms out typing
    ctx.fillStyle=skin; ctx.fillRect(x,y+7,2,4); ctx.fillRect(x+10,y+7,2,4);
  } else {
    // hair
    ctx.fillStyle=hairC; ctx.fillRect(x+3,y,6,3);
    // head
    ctx.fillStyle=skin; ctx.fillRect(x+3,y+2,6,5);
    if (dir!=='U') { ctx.fillStyle='#333'; ctx.fillRect(x+4,y+4,1,1); ctx.fillRect(x+7,y+4,1,1); }
    // body
    ctx.fillStyle=shirt; ctx.fillRect(x+2,y+7,8,6);
    // arms
    ctx.fillStyle=skin;
    if (state==='talk') { ctx.fillRect(x,y+7,2,2); ctx.fillRect(x+10,y+8,2,4); }
    else { ctx.fillRect(x,y+8,2,4); ctx.fillRect(x+10,y+8,2,4); }
    // legs
    ctx.fillStyle='#2A2838';
    if (state==='walk') {
      walkF===0 ? (ctx.fillRect(x+3,y+13,3,4), ctx.fillRect(x+6,y+14,3,3))
                : (ctx.fillRect(x+3,y+14,3,3), ctx.fillRect(x+6,y+13,3,4));
    } else { ctx.fillRect(x+3,y+13,3,3); ctx.fillRect(x+6,y+13,3,3); }
    ctx.fillStyle='#111'; ctx.fillRect(x+2,y+16,4,1); ctx.fillRect(x+6,y+16,4,1);
  }

  // director star
  if (isDir) { ctx.fillStyle='#FFD700'; ctx.fillRect(x+9,y-1,3,3); }

  // thinking bubble
  if (state==='think') {
    ctx.fillStyle='rgba(255,255,255,0.8)';
    ctx.fillRect(x+12,y-6,16,8);
    ctx.fillStyle='#333'; ctx.font='5px monospace'; ctx.textAlign='left';
    ctx.fillText('💭...',x+13,y-1);
  }

  // name tag
  if (showLabel) {
    ctx.fillStyle='rgba(0,0,0,0.85)';
    const tw=a.name.length*5+6;
    ctx.fillRect(x+6-tw/2,y-11,tw,8);
    ctx.fillStyle='#FFFFFF'; ctx.font='5px monospace'; ctx.textAlign='center';
    ctx.fillText(a.name,x+6,y-5);
  }
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function VirtualOffice() {
  const displayRef = useRef<HTMLCanvasElement>(null);
  const bgRef      = useRef<HTMLCanvasElement|null>(null);
  const agentsRef  = useRef<Agent[]>(buildAgents());
  const rafRef     = useRef<number>(0);
  const [sel, setSel] = useState<Agent|null>(null);
  const [ticker, setTicker] = useState<string[]>([]);
  const tickerRef  = useRef<string[]>([]);

  useEffect(() => {
    const bg=document.createElement('canvas'); buildBg(bg); bgRef.current=bg;
  },[]);

  function handleClick(e:React.MouseEvent<HTMLCanvasElement>) {
    const cv=displayRef.current; if (!cv) return;
    const rect=cv.getBoundingClientRect();
    const vx=(e.clientX-rect.left)/SCALE, vy=(e.clientY-rect.top)/SCALE;
    const hit=agentsRef.current.find(a=>{ const dx=vx-(a.x+6),dy=vy-(a.y+8); return dx*dx+dy*dy<120; });
    setSel(hit?{...hit}:null);
  }

  useEffect(() => {
    const msgs=['Анализ завершён','КП отправлено','Встреча запланирована','Код прошёл тесты',
                'Новая задача','Отчёт MRR обновлён','Клиент подтверждён','Pipeline обновлён'];
    const id=setInterval(()=>{
      const ag=agentsRef.current; const a=ag[Math.floor(Math.random()*ag.length)];
      const m=msgs[Math.floor(Math.random()*msgs.length)];
      const e=`${a.isDir?'⭐':'·'} ${a.name}: ${m}`;
      tickerRef.current=[e,...tickerRef.current.slice(0,4)];
      setTicker([...tickerRef.current]);
    },4000);
    return()=>clearInterval(id);
  },[]);

  useEffect(() => {
    const cv=displayRef.current; if (!cv) return;
    cv.width=VW; cv.height=VH;
    const ctx=cv.getContext('2d')!;
    ctx.imageSmoothingEnabled=false;
    let frame=0;

    function pickTarget(a:Agent):[number,number,AState] {
      const r=ROOMS.find(rm=>rm.id===a.dept);
      if (!r) return [a.homeX,a.homeY,'sit'];
      const rnd=Math.random();
      if (rnd<0.55) return [a.homeX,a.homeY,'sit'];
      if (rnd<0.72) {
        return [r.x+12+Math.random()*(r.w-24), r.y+22+Math.random()*(r.h-32), 'stand'];
      }
      if (rnd<0.85 && a.isDir) {
        return [MX+10+Math.random()*(MW-20), MY+20+Math.random()*(MH-30), 'meet'];
      }
      return [a.homeX,a.homeY,'sit'];
    }

    function tick() {
      frame++;
      const agents=agentsRef.current;
      agents.forEach(a=>{
        a.timer--;
        if (a.timer<=0) {
          const [ntx,nty,ns]=pickTarget(a);
          a.tx=ntx; a.ty=nty; a.state=ns;
          a.timer=200+Math.floor(Math.random()*500);
        }
        // move
        const d2=(a.x-a.tx)**2+(a.y-a.ty)**2;
        if (d2>4) {
          a.state='walk';
          const sp=a.isDir?1.1:0.85;
          const dx=a.tx-a.x, dy=a.ty-a.y, d=Math.sqrt(d2);
          a.x+=dx/d*sp; a.y+=dy/d*sp;
          a.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'R':'L'):(dy>0?'D':'U');
          a.walkF=Math.floor(frame/5)%2;
        } else {
          a.x=a.tx; a.y=a.ty;
          if (a.state==='walk')
            a.state=(Math.abs(a.x-a.homeX)<3&&Math.abs(a.y-a.homeY)<3)?'sit':'stand';
          a.walkF=0;
        }
        a.tick=(a.tick+1)%300;
        if (a.state==='stand'&&a.tick===80) a.state='think';
        else if (a.state==='think'&&a.tick>120) a.state='stand';
        if (a.state==='stand'&&a.tick===180) a.state='talk';
        else if (a.state==='talk'&&a.tick>210) a.state='stand';
      });

      ctx.clearRect(0,0,VW,VH);
      if (bgRef.current) ctx.drawImage(bgRef.current,0,0);

      // monitor screen flicker (working agents)
      if (frame%90<4) {
        agents.filter(a=>a.state==='sit').forEach(a=>{
          ctx.fillStyle='rgba(0,255,153,0.06)';
          ctx.fillRect(a.homeX-5,a.homeY-26,14,8);
        });
      }

      // draw agents sorted by y (depth)
      [...agents].sort((a,b)=>a.y-b.y).forEach(a=>{
        const isSel=sel?.id===a.id;
        if (isSel) {
          ctx.fillStyle=a.shirt+'50';
          ctx.beginPath(); ctx.ellipse(a.x+6,a.y+18,10,4,0,0,Math.PI*2); ctx.fill();
        }
        drawAgent(ctx,a,isSel);
      });

      rafRef.current=requestAnimationFrame(tick);
    }
    rafRef.current=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(rafRef.current);
  },[sel]);

  const agents=agentsRef.current;
  const wCnt=agents.filter(a=>a.state==='sit').length;
  const wkCnt=agents.filter(a=>a.state==='walk').length;
  const mCnt=agents.filter(a=>a.state==='meet').length;

  return (
    <div className="flex flex-col h-full bg-[#09090B]">
      <div className="flex-1 flex items-center justify-center overflow-hidden p-2">
        <canvas
          ref={displayRef}
          onClick={handleClick}
          style={{ width:VW*SCALE, height:VH*SCALE, imageRendering:'pixelated',
                   cursor:'pointer', borderRadius:8, border:'2px solid #27272A',
                   maxWidth:'100%', maxHeight:'100%', objectFit:'contain' }}
        />
      </div>

      {sel && (
        <div className="absolute bottom-14 right-4 w-64 rounded-xl border border-zinc-700 bg-zinc-900/95 backdrop-blur-sm p-4 z-30"
             style={{borderLeftColor:sel.shirt,borderLeftWidth:3}}>
          <div className="flex justify-between items-start mb-2">
            <div>
              <div className="text-sm font-bold text-white">{sel.name}</div>
              <div className="text-xs text-zinc-400">{sel.role}</div>
            </div>
            <button onClick={()=>setSel(null)} className="text-zinc-600 hover:text-white text-xs">✕</button>
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Отдел</span>
              <span className="text-zinc-200 uppercase font-mono">{sel.dept}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Статус</span>
              <span className="text-zinc-200">
                {sel.state==='sit'?'🖥 Работает':sel.state==='walk'?'🚶 Идёт':
                 sel.state==='meet'?'👥 Встреча':sel.state==='think'?'💭 Думает':'💬 Общается'}
              </span>
            </div>
            {sel.isDir&&<div className="flex justify-between"><span className="text-zinc-500">Позиция</span><span className="text-yellow-400">⭐ Директор</span></div>}
            <div className="mt-2 rounded px-2 py-1 text-zinc-300 text-[11px]" style={{background:sel.shirt+'20'}}>{sel.task}</div>
          </div>
        </div>
      )}

      <div className="shrink-0 border-t border-zinc-800/60 bg-[#0C0C0F] px-4 py-2 flex items-center gap-3">
        <span className="text-[10px] font-semibold text-lime-400 uppercase tracking-widest shrink-0">LIVE</span>
        <div className="flex-1 overflow-hidden h-4 relative">
          {ticker.map((m,i)=>(
            <div key={i} className="absolute text-[11px] text-zinc-500 whitespace-nowrap transition-all duration-500"
                 style={{top:`${i*20}px`,opacity:1-i*0.25}}>{m}</div>
          ))}
        </div>
        <div className="flex gap-3 shrink-0 text-[10px] text-zinc-600">
          <span>🖥 {wCnt} работают</span><span>🚶 {wkCnt} ходят</span><span>👥 {mCnt} встреча</span>
        </div>
      </div>
    </div>
  );
}
