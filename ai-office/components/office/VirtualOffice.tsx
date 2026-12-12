'use client';
import { useEffect, useRef, useState } from 'react';

// ═══════════════════════════════════════════════════════════════════════════════
// PIXEL OFFICE — Canvas-based animated office with walking AI agents
// ═══════════════════════════════════════════════════════════════════════════════

// Virtual canvas (displayed at SCALE×, so pixel art looks crisp)
const VW    = 480;
const VH    = 320;
const SCALE = 2;

// ─── Color palette ────────────────────────────────────────────────────────────
const C = {
  floorA:    '#C9985C', floorB:    '#BB8C50',
  floorGray: '#9A9088', floorGrayB:'#8E847C',
  wall:      '#3A2D1A', wallLight: '#5A4A30',
  deskTop:   '#D4A865', deskBody:  '#9A6B30',
  monFrame:  '#1A1830', monScreen: '#00FF99',
  chairSeat: '#2C2020', chairBack: '#221818',
  plantG:    '#2E8B22', plantG2:   '#3DAF2A', plantPot: '#7B4515',
  bg:        '#1A1410',
  carpet:    '#3D3060', carpetB:   '#352A58',
  meetTable: '#4A3520', meetChair: '#2A1F15',
  windowBg:  '#87CEEB', windowFr:  '#8B6540',
  skinTones: ['#FFCC99','#F0A070','#C97040','#8D5524'],
  hairCols:  ['#2C1810','#8B4513','#F4C430','#1C1C1C','#CC6666','#4488CC'],
};

// ─── Types ────────────────────────────────────────────────────────────────────
type Dir4 = 'L' | 'R' | 'U' | 'D';
type AState = 'sit' | 'stand' | 'walk' | 'meet' | 'talk';

interface Agent {
  id: string; name: string; role: string;
  shirt: string; // primary color
  hair: number; skin: number; // indices into palette
  x: number; y: number;   // current pixel pos (virtual)
  tx: number; ty: number; // target
  homeX: number; homeY: number; // desk chair spot
  dir: Dir4; walkF: number; idleTick: number;
  dept: string; isDirector: boolean;
  state: AState; taskText: string;
  stateTimer: number; // countdown frames before next decision
}

// ─── Room layout ──────────────────────────────────────────────────────────────
interface Room {
  id: string; label: string; accentColor: string;
  x: number; y: number; w: number; h: number;
  floorStyle: 'wood' | 'tile' | 'carpet';
  deskPositions: Array<{ x: number; y: number; facesDir: Dir4 }>;
}

const ROOMS: Room[] = [
  // Row 0: exec (full width)
  { id:'exec', label:'Chief of Staff', accentColor:'#C5F23A',
    x:2, y:2, w:476, h:74, floorStyle:'carpet',
    deskPositions:[
      { x:100, y:38, facesDir:'D' },
      { x:230, y:38, facesDir:'D' },
      { x:360, y:38, facesDir:'D' },
    ] },
  // Row 1
  { id:'cto',  label:'CTO',  accentColor:'#5BC6F2',
    x:2, y:80,  w:155, h:76, floorStyle:'tile',
    deskPositions:[{ x:60, y:118, facesDir:'D' },{ x:110, y:118, facesDir:'D' }] },
  { id:'coo',  label:'COO',  accentColor:'#3FD99A',
    x:161, y:80, w:158, h:76, floorStyle:'wood',
    deskPositions:[{ x:220, y:118, facesDir:'D' },{ x:270, y:118, facesDir:'D' }] },
  { id:'cmo',  label:'CMO',  accentColor:'#FF6B7F',
    x:323, y:80, w:155, h:76, floorStyle:'tile',
    deskPositions:[{ x:380, y:118, facesDir:'D' },{ x:430, y:118, facesDir:'D' }] },
  // Row 2
  { id:'cco',  label:'CCO',  accentColor:'#F4C55A',
    x:2, y:160,  w:155, h:76, floorStyle:'wood',
    deskPositions:[{ x:60, y:198, facesDir:'D' },{ x:110, y:198, facesDir:'D' }] },
  { id:'cao',  label:'CAO',  accentColor:'#B49CFF',
    x:161, y:160, w:158, h:76, floorStyle:'carpet',
    deskPositions:[{ x:220, y:198, facesDir:'D' },{ x:270, y:198, facesDir:'D' }] },
  { id:'cmi',  label:'CMI',  accentColor:'#C5F23A',
    x:323, y:160, w:155, h:76, floorStyle:'tile',
    deskPositions:[{ x:380, y:198, facesDir:'D' },{ x:430, y:198, facesDir:'D' }] },
  // Row 3
  { id:'cpo',  label:'CPO',  accentColor:'#FF9E5E',
    x:2, y:240,  w:155, h:76, floorStyle:'wood',
    deskPositions:[{ x:60, y:276, facesDir:'D' },{ x:110, y:276, facesDir:'D' }] },
  { id:'cqa',  label:'CQA',  accentColor:'#FF6B6B',
    x:161, y:240, w:158, h:76, floorStyle:'tile',
    deskPositions:[{ x:220, y:276, facesDir:'D' },{ x:270, y:276, facesDir:'D' }] },
  { id:'rnd',  label:'R&D',  accentColor:'#9B59B6',
    x:323, y:240, w:155, h:76, floorStyle:'wood',
    deskPositions:[{ x:380, y:276, facesDir:'D' },{ x:430, y:276, facesDir:'D' }] },
];

// Meeting room in center corridor
const MEETING_X = 192, MEETING_Y = 76, MEETING_W = 96, MEETING_H = 76;

// ─── Agent roster (directors + workers per dept) ───────────────────────────────
function buildAgents(): Agent[] {
  const specs: Array<{id:string;name:string;role:string;shirt:string;hair:number;skin:number;dept:string;isDir:boolean;deskIdx:number;taskText:string}> = [
    // exec dept
    { id:'cos',  name:'Alex',  role:'Chief of Staff', shirt:'#C5F23A', hair:3, skin:0, dept:'exec', isDir:true,  deskIdx:0, taskText:'Маршрутизация задач...' },
    { id:'cos2', name:'Sam',   role:'EA',              shirt:'#A8CC28', hair:4, skin:1, dept:'exec', isDir:false, deskIdx:1, taskText:'Планирование встреч...' },
    { id:'cos3', name:'Jordan',role:'Coordinator',     shirt:'#90B020', hair:0, skin:2, dept:'exec', isDir:false, deskIdx:2, taskText:'Контроль дедлайнов...' },
    // cto dept
    { id:'cto',  name:'Max',   role:'CTO',             shirt:'#5BC6F2', hair:3, skin:0, dept:'cto',  isDir:true,  deskIdx:0, taskText:'Ревью архитектуры...' },
    { id:'cto2', name:'Dev',   role:'Senior Dev',      shirt:'#3AA0CC', hair:5, skin:1, dept:'cto',  isDir:false, deskIdx:1, taskText:'Пишет бэкенд...' },
    // coo
    { id:'coo',  name:'Riley', role:'COO',             shirt:'#3FD99A', hair:0, skin:2, dept:'coo',  isDir:true,  deskIdx:0, taskText:'Контроль дедлайнов...' },
    { id:'coo2', name:'Pat',   role:'Ops Manager',     shirt:'#28AA78', hair:1, skin:0, dept:'coo',  isDir:false, deskIdx:1, taskText:'Оптимизация процессов...' },
    // cmo
    { id:'cmo',  name:'Luna',  role:'CMO',             shirt:'#FF6B7F', hair:4, skin:1, dept:'cmo',  isDir:true,  deskIdx:0, taskText:'Готовит кампанию...' },
    { id:'cmo2', name:'Aria',  role:'Designer',        shirt:'#CC3355', hair:2, skin:3, dept:'cmo',  isDir:false, deskIdx:1, taskText:'Верстает макет...' },
    // cco
    { id:'cco',  name:'Jake',  role:'CCO',             shirt:'#F4C55A', hair:3, skin:2, dept:'cco',  isDir:true,  deskIdx:0, taskText:'Анализ pipeline...' },
    { id:'cco2', name:'Mia',   role:'Sales Rep',       shirt:'#CC9C30', hair:0, skin:1, dept:'cco',  isDir:false, deskIdx:1, taskText:'Звонок клиенту...' },
    // cao
    { id:'cao',  name:'Quinn', role:'CAO',             shirt:'#B49CFF', hair:5, skin:0, dept:'cao',  isDir:true,  deskIdx:0, taskText:'Анализ MRR...' },
    { id:'cao2', name:'Ash',   role:'Analyst',         shirt:'#8870DD', hair:3, skin:3, dept:'cao',  isDir:false, deskIdx:1, taskText:'Строит дашборд...' },
    // cmi
    { id:'cmi',  name:'Scout', role:'CMI',             shirt:'#C5F23A', hair:2, skin:1, dept:'cmi',  isDir:true,  deskIdx:0, taskText:'Разведка рынка...' },
    { id:'cmi2', name:'Recon', role:'Intelligence',    shirt:'#99CC20', hair:4, skin:0, dept:'cmi',  isDir:false, deskIdx:1, taskText:'Мониторинг конкурентов...' },
    // cpo
    { id:'cpo',  name:'Nova',  role:'CPO',             shirt:'#FF9E5E', hair:1, skin:2, dept:'cpo',  isDir:true,  deskIdx:0, taskText:'Roadmap Q1 2027...' },
    { id:'cpo2', name:'Pixel', role:'PM',              shirt:'#DD7730', hair:0, skin:0, dept:'cpo',  isDir:false, deskIdx:1, taskText:'User stories...' },
    // cqa
    { id:'cqa',  name:'Rex',   role:'CQA',             shirt:'#FF6B6B', hair:3, skin:1, dept:'cqa',  isDir:true,  deskIdx:0, taskText:'Верификация...' },
    { id:'cqa2', name:'Test',  role:'QA Engineer',     shirt:'#CC3333', hair:5, skin:3, dept:'cqa',  isDir:false, deskIdx:1, taskText:'Прогон тестов...' },
    // rnd
    { id:'rnd',  name:'Sage',  role:'R&D Lead',        shirt:'#9B59B6', hair:4, skin:0, dept:'rnd',  isDir:true,  deskIdx:0, taskText:'Тест Claude Opus...' },
    { id:'rnd2', name:'Lab',   role:'Researcher',      shirt:'#7A3D99', hair:0, skin:2, dept:'rnd',  isDir:false, deskIdx:1, taskText:'Эксперимент №42...' },
  ];

  return specs.map(s => {
    const room = ROOMS.find(r => r.id === s.dept)!;
    const dp = room.deskPositions[s.deskIdx] ?? room.deskPositions[0];
    const hx = dp.x - 4; // character center at desk
    const hy = dp.y + 12; // character sits in front of desk
    return {
      id: s.id, name: s.name, role: s.role,
      shirt: s.shirt, hair: s.hair, skin: s.skin,
      x: hx, y: hy, tx: hx, ty: hy,
      homeX: hx, homeY: hy,
      dir: 'D', walkF: 0, idleTick: Math.floor(Math.random() * 120),
      dept: s.dept, isDirector: s.isDir,
      state: 'sit', taskText: s.taskText,
      stateTimer: 100 + Math.floor(Math.random() * 300),
    };
  });
}

// ─── Drawing helpers ──────────────────────────────────────────────────────────

function drawFloor(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, style: Room['floorStyle']) {
  if (style === 'wood') {
    for (let row = 0; row < h; row++) {
      ctx.fillStyle = row % 4 < 2 ? C.floorA : C.floorB;
      ctx.fillRect(x, y + row, w, 1);
    }
  } else if (style === 'tile') {
    for (let ty = y; ty < y + h; ty += 10) {
      for (let tx = x; tx < x + w; tx += 10) {
        const checker = (Math.floor((tx - x) / 10) + Math.floor((ty - y) / 10)) % 2;
        ctx.fillStyle = checker ? C.floorGray : C.floorGrayB;
        ctx.fillRect(tx, ty, 10, 10);
      }
    }
  } else { // carpet
    for (let ty = y; ty < y + h; ty += 6) {
      for (let tx = x; tx < x + w; tx += 6) {
        const checker = (Math.floor((tx - x) / 6) + Math.floor((ty - y) / 6)) % 2;
        ctx.fillStyle = checker ? C.carpet : C.carpetB;
        ctx.fillRect(tx, ty, 6, 6);
      }
    }
  }
}

function drawWallBorder(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, accent: string) {
  // Outer wall
  ctx.fillStyle = C.wall;
  ctx.fillRect(x, y, w, 2);     // top
  ctx.fillRect(x, y, 2, h);     // left
  ctx.fillRect(x, y + h - 2, w, 2); // bottom
  ctx.fillRect(x + w - 2, y, 2, h); // right
  // Accent strip on top
  ctx.fillStyle = accent + '80'; // semi-transparent
  ctx.fillRect(x + 2, y, w - 4, 2);
}

function drawDesk(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Desk body
  ctx.fillStyle = C.deskBody;
  ctx.fillRect(x - 12, y, 24, 10);
  // Desk top surface
  ctx.fillStyle = C.deskTop;
  ctx.fillRect(x - 12, y, 24, 4);
  // Monitor
  ctx.fillStyle = C.monFrame;
  ctx.fillRect(x - 4, y - 8, 10, 8);
  // Screen
  ctx.fillStyle = C.monScreen;
  ctx.fillRect(x - 3, y - 7, 8, 5);
  // Screen shimmer
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(x - 3, y - 7, 3, 2);
  // Monitor stand
  ctx.fillStyle = C.monFrame;
  ctx.fillRect(x, y - 2, 2, 2);
  // Keyboard
  ctx.fillStyle = '#2A2A3A';
  ctx.fillRect(x - 8, y + 2, 14, 2);
  // Chair
  ctx.fillStyle = C.chairBack;
  ctx.fillRect(x - 8, y + 11, 14, 2);
  ctx.fillStyle = C.chairSeat;
  ctx.fillRect(x - 7, y + 13, 12, 5);
}

function drawPlant(ctx: CanvasRenderingContext2D, px: number, py: number) {
  ctx.fillStyle = C.plantPot;
  ctx.fillRect(px, py + 8, 8, 6);
  ctx.fillRect(px + 1, py + 7, 6, 2);
  ctx.fillStyle = C.plantG;
  ctx.fillRect(px + 2, py, 4, 8);
  ctx.fillRect(px, py + 2, 8, 4);
  ctx.fillStyle = C.plantG2;
  ctx.fillRect(px + 3, py + 1, 2, 2);
}

function drawMeetingRoom(ctx: CanvasRenderingContext2D) {
  // Floor
  drawFloor(ctx, MEETING_X, MEETING_Y, MEETING_W, MEETING_H, 'carpet');
  // Walls
  ctx.fillStyle = C.wall;
  ctx.fillRect(MEETING_X, MEETING_Y, MEETING_W, 2);
  ctx.fillRect(MEETING_X, MEETING_Y + MEETING_H - 2, MEETING_W, 2);
  // Round table
  const mx = MEETING_X + MEETING_W / 2;
  const my = MEETING_Y + MEETING_H / 2;
  ctx.fillStyle = C.meetTable;
  ctx.beginPath();
  ctx.ellipse(mx, my, 20, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5A4530';
  ctx.beginPath();
  ctx.ellipse(mx, my - 2, 20, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6A5540';
  ctx.beginPath();
  ctx.ellipse(mx, my - 2, 18, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Chairs around table
  const chairPositions = [
    [mx - 24, my - 2], [mx + 22, my - 2],
    [mx - 10, my - 16], [mx + 8, my - 16],
    [mx - 10, my + 14], [mx + 8, my + 14],
  ];
  chairPositions.forEach(([cx, cy]) => {
    ctx.fillStyle = C.meetChair;
    ctx.fillRect(cx - 4, cy - 3, 8, 6);
  });
  // Label
  ctx.fillStyle = '#FFFFFF50';
  ctx.font = '5px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MEETING', mx, MEETING_Y + 8);
}

// ─── Character sprite ─────────────────────────────────────────────────────────
// 10x16 pixel character
function drawChar(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number,
  shirt: string, hairIdx: number, skinIdx: number,
  walkPhase: number, state: AState, dir: Dir4,
  isDirector: boolean,
  nameLabel?: string,
) {
  const skin = C.skinTones[skinIdx % C.skinTones.length];
  const hair = C.hairCols[hairIdx % C.hairCols.length];

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(cx - 1, cy + 15, 10, 2);

  if (state === 'sit') {
    // Sitting: compact, no legs
    // Head
    ctx.fillStyle = hair;
    ctx.fillRect(cx + 2, cy - 1, 6, 2);
    ctx.fillStyle = skin;
    ctx.fillRect(cx + 2, cy + 1, 6, 5);
    // Body
    ctx.fillStyle = shirt;
    ctx.fillRect(cx + 1, cy + 6, 8, 5);
    // Arms on desk (typing)
    ctx.fillStyle = skin;
    ctx.fillRect(cx - 1, cy + 7, 2, 4);
    ctx.fillRect(cx + 9, cy + 7, 2, 4);
  } else {
    // Standing / walking
    // Hair
    ctx.fillStyle = hair;
    ctx.fillRect(cx + 2, cy, 6, 3);
    // Head
    ctx.fillStyle = skin;
    ctx.fillRect(cx + 2, cy + 2, 6, 5);
    // Face dot eyes
    ctx.fillStyle = '#553322';
    if (dir !== 'U') {
      ctx.fillRect(cx + 3, cy + 4, 1, 1);
      ctx.fillRect(cx + 6, cy + 4, 1, 1);
    }
    // Body
    ctx.fillStyle = shirt;
    ctx.fillRect(cx + 1, cy + 7, 8, 6);
    // Arms
    if (state === 'talk') {
      // Arm raised
      ctx.fillStyle = skin;
      ctx.fillRect(cx - 1, cy + 7, 2, 2);
      ctx.fillRect(cx + 9, cy + 8, 2, 4);
    } else {
      ctx.fillStyle = skin;
      ctx.fillRect(cx - 1, cy + 8, 2, 4);
      ctx.fillRect(cx + 9, cy + 8, 2, 4);
    }
    // Legs (walking animation)
    ctx.fillStyle = '#2A2838';
    if (state === 'walk') {
      if (walkPhase === 0) {
        // left leg forward
        ctx.fillRect(cx + 2, cy + 13, 3, 3);
        ctx.fillRect(cx + 5, cy + 14, 3, 2);
      } else {
        ctx.fillRect(cx + 2, cy + 14, 3, 2);
        ctx.fillRect(cx + 5, cy + 13, 3, 3);
      }
    } else {
      ctx.fillRect(cx + 2, cy + 13, 3, 2);
      ctx.fillRect(cx + 5, cy + 13, 3, 2);
    }
    // Shoes
    ctx.fillStyle = '#1A1818';
    if (state === 'walk') {
      ctx.fillRect(cx + 1, cy + 15, 4, 1);
      ctx.fillRect(cx + 5, cy + 15, 4, 1);
    }
  }

  // Director badge (yellow dot)
  if (isDirector) {
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(cx + 7, cy - 1, 3, 3);
  }

  // Name tag above head
  if (nameLabel) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    const tw = nameLabel.length * 4 + 4;
    ctx.fillRect(cx + 5 - tw / 2, cy - 9, tw, 7);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(nameLabel, cx + 5, cy - 4);
  }
}

// ─── Room label ───────────────────────────────────────────────────────────────
function drawRoomLabel(ctx: CanvasRenderingContext2D, room: Room) {
  ctx.fillStyle = room.accentColor + 'CC';
  ctx.fillRect(room.x + 2, room.y + 2, room.label.length * 5 + 6, 9);
  ctx.fillStyle = '#000000CC';
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(room.label, room.x + 5, room.y + 9);
}

// ─── Build background canvas ──────────────────────────────────────────────────
function buildBackground(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  canvas.width  = VW;
  canvas.height = VH;

  // Dark background (corridors)
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, VW, VH);

  // Corridor floors (between rooms)
  for (let cy = 76; cy < 320; cy++) {
    ctx.fillStyle = cy % 3 < 2 ? '#282018' : '#201A12';
    ctx.fillRect(0, cy, VW, 1);
  }

  // Draw all rooms
  ROOMS.forEach(room => {
    drawFloor(ctx, room.x + 2, room.y + 2, room.w - 4, room.h - 4, room.floorStyle);
    drawWallBorder(ctx, room.x, room.y, room.w, room.h, room.accentColor);
    // Windows on top wall
    if (room.y === 2) {
      // exec room: windows
      for (let wx = 60; wx < room.w - 60; wx += 50) {
        ctx.fillStyle = C.windowBg;
        ctx.fillRect(room.x + wx, room.y + 2, 20, 10);
        ctx.fillStyle = C.windowFr;
        ctx.fillRect(room.x + wx + 10, room.y + 2, 1, 10);
        ctx.fillRect(room.x + wx, room.y + 7, 20, 1);
      }
    }
    // Desk(s)
    room.deskPositions.forEach(dp => {
      drawDesk(ctx, dp.x, dp.y);
    });
    // Plants in corners
    drawPlant(ctx, room.x + 4, room.y + room.h - 18);
    if (room.w > 100) drawPlant(ctx, room.x + room.w - 14, room.y + room.h - 18);
    // Room label
    drawRoomLabel(ctx, room);
  });

  // Meeting room (in corridor between rows)
  drawMeetingRoom(ctx);
}

// ─── Movement helpers ─────────────────────────────────────────────────────────
function distSq(ax: number, ay: number, bx: number, by: number) {
  return (ax - bx) ** 2 + (ay - by) ** 2;
}

function roomForDept(dept: string): Room | undefined {
  return ROOMS.find(r => r.id === dept);
}

function pickWanderTarget(agent: Agent): [number, number, AState] {
  const room = roomForDept(agent.dept);
  if (!room) return [agent.homeX, agent.homeY, 'sit'];

  const r = Math.random();
  if (r < 0.6) {
    // Go back to desk
    return [agent.homeX, agent.homeY, 'sit'];
  } else if (r < 0.75) {
    // Wander within room
    const wx = room.x + 10 + Math.random() * (room.w - 20);
    const wy = room.y + 20 + Math.random() * (room.h - 30);
    return [wx, wy, 'stand'];
  } else if (r < 0.85 && agent.isDirector) {
    // Director goes to meeting room
    const mx = MEETING_X + 10 + Math.random() * (MEETING_W - 20);
    const my = MEETING_Y + 20 + Math.random() * (MEETING_H - 20);
    return [mx, my, 'meet'];
  } else {
    return [agent.homeX, agent.homeY, 'sit'];
  }
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function VirtualOffice() {
  const displayRef  = useRef<HTMLCanvasElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const agentsRef   = useRef<Agent[]>(buildAgents());
  const rafRef      = useRef<number>(0);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [ticker, setTicker] = useState<string[]>([]);
  const tickerRef = useRef<string[]>([]);

  // Build background offscreen canvas once
  useEffect(() => {
    const bg = document.createElement('canvas');
    buildBackground(bg);
    bgCanvasRef.current = bg;
  }, []);

  // Click handler — map click coords to virtual coords
  function handleClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = displayRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const vx = (e.clientX - rect.left) / SCALE;
    const vy = (e.clientY - rect.top) / SCALE;
    const hit = agentsRef.current.find(a => {
      const dx = vx - (a.x + 5), dy = vy - (a.y + 7);
      return dx * dx + dy * dy < 100; // 10px radius
    });
    setSelectedAgent(hit ? { ...hit } : null);
  }

  // Ticker
  useEffect(() => {
    const tasks = [
      'Анализ данных завершён', 'КП отправлено на ревью', 'Встреча запланирована',
      'Код прошёл тесты', 'Новая задача назначена', 'Отчёт MRR обновлён',
      'Клиент подтверждён', 'Pipeline обновлён',
    ];
    const id = setInterval(() => {
      const agents = agentsRef.current;
      const a = agents[Math.floor(Math.random() * agents.length)];
      const t = tasks[Math.floor(Math.random() * tasks.length)];
      const entry = `${a.isDirector ? '⭐' : '·'} ${a.name} (${a.role}): ${t}`;
      tickerRef.current = [entry, ...tickerRef.current.slice(0, 4)];
      setTicker([...tickerRef.current]);
    }, 4000);
    return () => clearInterval(id);
  }, []);

  // Animation loop
  useEffect(() => {
    const display = displayRef.current;
    if (!display) return;
    display.width  = VW;
    display.height = VH;
    const ctx = display.getContext('2d')!;
    // Crisp pixel art rendering
    ctx.imageSmoothingEnabled = false;

    let frame = 0;

    function tick() {
      frame++;
      const agents = agentsRef.current;

      // Update agent positions & states
      agents.forEach(agent => {
        // Count down state timer
        agent.stateTimer--;
        if (agent.stateTimer <= 0) {
          const [ntx, nty, nstate] = pickWanderTarget(agent);
          agent.tx = ntx; agent.ty = nty;
          agent.state = nstate;
          agent.stateTimer = 180 + Math.floor(Math.random() * 400);
        }

        // Move toward target
        const dist2 = distSq(agent.x, agent.y, agent.tx, agent.ty);
        if (dist2 > 4) {
          agent.state = 'walk';
          const speed = agent.isDirector ? 1.0 : 0.8;
          const dx = agent.tx - agent.x;
          const dy = agent.ty - agent.y;
          const d = Math.sqrt(dist2);
          agent.x += (dx / d) * speed;
          agent.y += (dy / d) * speed;
          // Set direction
          if (Math.abs(dx) > Math.abs(dy)) {
            agent.dir = dx > 0 ? 'R' : 'L';
          } else {
            agent.dir = dy > 0 ? 'D' : 'U';
          }
          // Walk animation
          agent.walkF = Math.floor(frame / 6) % 2;
        } else {
          // At destination
          agent.x = agent.tx;
          agent.y = agent.ty;
          if (agent.state === 'walk') {
            agent.state = distSq(agent.x, agent.y, agent.homeX, agent.homeY) < 4 ? 'sit' : 'stand';
          }
          agent.walkF = 0;
        }

        // Idle talk animation
        agent.idleTick = (agent.idleTick + 1) % 240;
        if (agent.state === 'stand' && agent.idleTick === 100) {
          agent.state = 'talk';
        } else if (agent.state === 'talk' && agent.idleTick > 130) {
          agent.state = 'stand';
        }
      });

      // Draw background
      ctx.clearRect(0, 0, VW, VH);
      if (bgCanvasRef.current) {
        ctx.drawImage(bgCanvasRef.current, 0, 0);
      }

      // Screen glow on working monitors (flicker)
      if (frame % 60 < 3) {
        agents.filter(a => a.state === 'sit').forEach(a => {
          const room = roomForDept(a.dept);
          if (!room) return;
          const dp = room.deskPositions[a.isDirector ? 0 : 1] ?? room.deskPositions[0];
          ctx.fillStyle = 'rgba(0,255,153,0.08)';
          ctx.fillRect(dp.x - 3, dp.y - 7, 8, 5);
        });
      }

      // Draw agents (sort by y for depth order)
      const sorted = [...agents].sort((a, b) => a.y - b.y);
      sorted.forEach(agent => {
        const isSelected = selectedAgent?.id === agent.id;
        // Selection ring
        if (isSelected) {
          ctx.fillStyle = agent.shirt + '60';
          ctx.beginPath();
          ctx.ellipse(agent.x + 5, agent.y + 16, 10, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Speech bubble when talking
        if (agent.state === 'talk' && agent.idleTick > 100 && agent.idleTick < 130) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(agent.x + 8, agent.y - 14, 20, 8);
          ctx.fillStyle = '#333333';
          ctx.font = '4px monospace';
          ctx.textAlign = 'left';
          ctx.fillText('...', agent.x + 10, agent.y - 8);
        }
        drawChar(
          ctx,
          Math.round(agent.x), Math.round(agent.y),
          agent.shirt, agent.hair, agent.skin,
          agent.walkF, agent.state, agent.dir,
          agent.isDirector,
          isSelected ? agent.name : undefined,
        );
      });

      // HUD: live agent count
      const working = agents.filter(a => a.state === 'sit').length;
      const walking = agents.filter(a => a.state === 'walk').length;
      const meeting = agents.filter(a => a.state === 'meet').length;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(VW - 110, VH - 16, 110, 16);
      ctx.fillStyle = '#CCCCCC';
      ctx.font = '5px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`🖥 ${working} работают  🚶 ${walking} ходят  👥 ${meeting} встреча`, VW - 108, VH - 6);

      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [selectedAgent]);

  return (
    <div className="flex flex-col h-full bg-[#09090B]">
      {/* Canvas */}
      <div className="flex-1 flex items-center justify-center overflow-hidden p-2">
        <div className="relative" style={{ width: VW * SCALE, height: VH * SCALE }}>
          <canvas
            ref={displayRef}
            onClick={handleClick}
            style={{
              width: VW * SCALE,
              height: VH * SCALE,
              imageRendering: 'pixelated',
              cursor: 'pointer',
              borderRadius: 8,
              border: '2px solid #27272A',
            }}
          />
        </div>
      </div>

      {/* Selected agent panel */}
      {selectedAgent && (
        <div
          className="absolute bottom-14 right-4 w-64 rounded-xl border border-zinc-700 bg-zinc-900/95 backdrop-blur-sm p-4 z-30"
          style={{ borderLeftColor: selectedAgent.shirt, borderLeftWidth: 3 }}
        >
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-sm font-bold text-white">{selectedAgent.name}</div>
              <div className="text-xs text-zinc-400">{selectedAgent.role}</div>
            </div>
            <button onClick={() => setSelectedAgent(null)} className="text-zinc-600 hover:text-white text-xs">✕</button>
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Отдел</span>
              <span className="text-zinc-200 uppercase">{selectedAgent.dept}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Статус</span>
              <span className="text-zinc-200">
                {selectedAgent.state === 'sit' ? '🖥 Работает' :
                 selectedAgent.state === 'walk' ? '🚶 Идёт' :
                 selectedAgent.state === 'meet' ? '👥 На встрече' :
                 selectedAgent.state === 'talk' ? '💬 Общается' : '⌛ Стоит'}
              </span>
            </div>
            {selectedAgent.isDirector && (
              <div className="flex justify-between">
                <span className="text-zinc-500">Позиция</span>
                <span className="text-yellow-400">⭐ Директор</span>
              </div>
            )}
            <div className="mt-2 rounded px-2 py-1 text-zinc-300" style={{ background: selectedAgent.shirt + '20' }}>
              {selectedAgent.taskText}
            </div>
          </div>
        </div>
      )}

      {/* Activity ticker */}
      <div className="shrink-0 border-t border-zinc-800/60 bg-[#0C0C0F] px-4 py-2 flex items-center gap-3">
        <span className="text-[10px] font-semibold text-lime-400 uppercase tracking-widest shrink-0">LIVE</span>
        <div className="flex-1 overflow-hidden h-4 relative">
          {ticker.map((msg, i) => (
            <div key={i} className="absolute text-[11px] text-zinc-500 whitespace-nowrap transition-all duration-500"
              style={{ top: `${i * 20}px`, opacity: 1 - i * 0.25 }}>
              {msg}
            </div>
          ))}
        </div>
        <div className="text-[10px] text-zinc-700 shrink-0">
          {agentsRef.current.length} агентов · нажми на персонажа
        </div>
      </div>
    </div>
  );
}
