'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { DEPARTMENTS, AGENT_REGISTRY } from '@/agents/registry';
import type { AgentStatusEntry } from '@/app/api/agent-status/route';

// ═══════════════════════════════════════════════════════════════════════════════
// RESTI AI OFFICE — Isometric 2.5D Edition
// Folk sprites from ai-town (a16z-infra) | OCEAN personality | Live status API
// ═══════════════════════════════════════════════════════════════════════════════

// ─── Spritesheet constants (32x32folk.png, 384x256, 8 chars in 4x2 grid) ─────
const COX = [0, 96, 192, 288, 0, 96, 192, 288];
const COY = [0, 0, 0, 0, 128, 128, 128, 128];
const DROW = [0, 32, 64, 96]; // down, left, right, up

// ─── Isometric engine constants ───────────────────────────────────────────────
const TW = 64, TH = 32, WH = 50;
const GW = 16, GH = 12;

// ─── Room layout (grid coords) ────────────────────────────────────────────────
const ISO_ROOMS: Record<string, { x: number; y: number; w: number; h: number; fl: string; wl: string; nm: string; cl: string }> = {
  exec:  { x: 0, y: 0, w: 4, h: 4, fl: 'rgba(140,90,30,.55)',  wl: '#7A5C18', nm: 'Executive Suite', cl: '#C5F23A' },
  conf:  { x: 4, y: 0, w: 4, h: 4, fl: 'rgba(50,90,200,.30)',  wl: '#3A5FAA', nm: 'Conference',       cl: '#7986CB' },
  tech:  { x: 8, y: 0, w: 4, h: 4, fl: 'rgba(20,150,70,.30)',  wl: '#148044', nm: 'Tech Hub',         cl: '#4CAF50' },
  mkt:   { x: 0, y: 4, w: 4, h: 4, fl: 'rgba(210,60,130,.25)', wl: '#B02878', nm: 'Marketing',        cl: '#F472B6' },
  ops:   { x: 4, y: 4, w: 4, h: 4, fl: 'rgba(150,130,20,.30)', wl: '#827214', nm: 'Operations',       cl: '#FFD54F' },
  prod:  { x: 8, y: 4, w: 4, h: 4, fl: 'rgba(170,40,40,.30)',  wl: '#962222', nm: 'Product & QA',     cl: '#FF7043' },
  cafe:  { x: 0, y: 8, w: 4, h: 4, fl: 'rgba(160,110,60,.40)', wl: '#8A5E20', nm: 'Café',             cl: '#FF9500' },
  recep: { x: 4, y: 8, w: 4, h: 4, fl: 'rgba(40,160,110,.25)', wl: '#208A58', nm: 'Reception',        cl: '#26A69A' },
  game:  { x: 8, y: 8, w: 4, h: 4, fl: 'rgba(110,40,190,.30)', wl: '#5A20AA', nm: 'Game Room',        cl: '#AB47BC' },
  hall:  { x: 12, y: 0, w: 4, h: 12,fl: 'rgba(255,255,255,.04)',wl: '#333',   nm: 'Corridor',         cl: '#666' },
};

// Map dept id → room key
const DEPT_ROOM: Record<string, string> = {
  executive: 'exec', cto: 'tech', coo: 'ops', cmo: 'mkt',
  cco: 'recep', cao: 'ops', cmi: 'tech', cpo: 'prod',
  cqa: 'prod', rnd: 'tech', mob: 'mkt',
};

// ─── OCEAN personality ────────────────────────────────────────────────────────
interface Ocean { O: number; C: number; E: number; A: number; N: number }
const OCEAN_BY_DEPT: Record<string, Ocean> = {
  executive: { O: .6, C: .9, E: .7, A: .8, N: .2 },
  cto:       { O: .9, C: .8, E: .5, A: .7, N: .3 },
  coo:       { O: .5, C: .9, E: .6, A: .8, N: .2 },
  cmo:       { O: .8, C: .6, E: .9, A: .8, N: .4 },
  cco:       { O: .6, C: .7, E: .9, A: .9, N: .3 },
  cao:       { O: .7, C: .9, E: .4, A: .6, N: .3 },
  cmi:       { O: .8, C: .8, E: .5, A: .6, N: .4 },
  cpo:       { O: .8, C: .7, E: .7, A: .8, N: .3 },
  cqa:       { O: .5, C: .9, E: .4, A: .7, N: .5 },
  rnd:       { O: .9, C: .7, E: .6, A: .7, N: .3 },
  mob:       { O: .8, C: .6, E: .8, A: .8, N: .3 },
};

type AgentStatusValue = 'working' | 'thinking' | 'idle' | 'blocked' | 'reviewing';

interface IsoAgent {
  id: string; name: string; role: string; emoji: string;
  dept: string; isDir: boolean;
  ci: number;    // folk sprite index 0-7
  mirror: boolean;
  gx: number; gy: number; // current grid pos (float)
  tx: number; ty: number; // target grid pos
  homeRm: string;
  dir: number;   // 0=down 1=left 2=right 3=up
  frame: number; // 0-2
  ft: number;    // frame ticker
  idle: number;  // countdown before next move
  ocean: Ocean;
  state: 'sit' | 'walk' | 'meet' | 'think' | 'talk';
  task: string;
  liveStatus?: AgentStatusValue;
  liveTask?: string;
  liveProgress?: number;
  liveTokens?: number;
}

function buildAgents(): IsoAgent[] {
  const agents: IsoAgent[] = [];
  let ci = 0;

  // CEO + Chief of Staff in exec
  const cos = AGENT_REGISTRY.find(a => a.slug === 'chief-of-staff');
  if (cos) {
    const r = ISO_ROOMS.exec;
    agents.push({
      id: cos.slug, name: cos.name.split(' ').pop()!, role: cos.role,
      emoji: cos.emoji, dept: 'executive', isDir: true,
      ci: ci % 8, mirror: false,
      gx: r.x + 0.8, gy: r.y + 0.8,
      tx: r.x + 0.8, ty: r.y + 0.8,
      homeRm: 'exec', dir: 1, frame: 0, ft: 0,
      idle: 150 + Math.floor(Math.random() * 200),
      ocean: OCEAN_BY_DEPT.executive,
      state: 'sit', task: 'Маршрутизация задач CEO...',
    });
    ci++;
  }

  for (const dept of DEPARTMENTS) {
    const roomKey = DEPT_ROOM[dept.id] ?? 'hall';
    const r = ISO_ROOMS[roomKey];
    if (!r) continue;
    const ocean = OCEAN_BY_DEPT[dept.id] ?? { O: .6, C: .7, E: .6, A: .7, N: .3 };

    const director = AGENT_REGISTRY.find(a => a.slug === dept.director);
    if (director) {
      const col = ci % 8;
      const spawnX = r.x + 0.5 + (agents.filter(a => a.homeRm === roomKey).length % 3) * 0.9;
      const spawnY = r.y + 0.5 + Math.floor(agents.filter(a => a.homeRm === roomKey).length / 3) * 1.0;
      agents.push({
        id: director.slug, name: director.name.split(' ').slice(-1)[0], role: director.role,
        emoji: director.emoji, dept: dept.id, isDir: true,
        ci: col, mirror: false,
        gx: Math.min(spawnX, r.x + r.w - 0.6), gy: Math.min(spawnY, r.y + r.h - 0.6),
        tx: Math.min(spawnX, r.x + r.w - 0.6), ty: Math.min(spawnY, r.y + r.h - 0.6),
        homeRm: roomKey, dir: 1, frame: 0, ft: 0,
        idle: 180 + Math.floor(Math.random() * 300),
        ocean, state: 'sit', task: director.capabilities?.[0] ?? dept.description,
      });
      ci++;
    }

    dept.employees.slice(0, 2).forEach((slug, wi) => {
      const col = ci % 8;
      const inRoom = agents.filter(a => a.homeRm === roomKey).length;
      const spawnX = r.x + 0.5 + (inRoom % 3) * 0.9;
      const spawnY = r.y + 0.5 + Math.floor(inRoom / 3) * 1.0;
      agents.push({
        id: slug, name: slug.replace(/-/g, ' ').split(' ')[0], role: slug.replace(/-/g, ' '),
        emoji: dept.emoji, dept: dept.id, isDir: false,
        ci: col, mirror: wi % 2 === 1,
        gx: Math.min(spawnX, r.x + r.w - 0.6), gy: Math.min(spawnY, r.y + r.h - 0.6),
        tx: Math.min(spawnX, r.x + r.w - 0.6), ty: Math.min(spawnY, r.y + r.h - 0.6),
        homeRm: roomKey, dir: 1, frame: 0, ft: 0,
        idle: 200 + Math.floor(Math.random() * 300),
        ocean, state: 'sit', task: dept.description,
      });
      ci++;
    });
  }

  return agents;
}

// ─── Status colours ───────────────────────────────────────────────────────────
function dotColor(s: AgentStatusValue | undefined): string {
  switch (s) {
    case 'working':   return '#00FF88';
    case 'thinking':  return '#FFD700';
    case 'reviewing': return '#88AAFF';
    case 'blocked':   return '#FF4444';
    default:          return '#448888';
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
export function VirtualOffice() {
  const cvs    = useRef<HTMLCanvasElement>(null);
  const folkRef= useRef<HTMLImageElement | null>(null);
  const agents = useRef<IsoAgent[]>(buildAgents());
  const rafRef = useRef<number>(0);
  const ppT    = useRef<number>(0);

  const [sel, setSel]       = useState<IsoAgent | null>(null);
  const [ticker, setTicker] = useState<string[]>([]);
  const tickerRef = useRef<string[]>([]);
  const [liveStatuses, setLiveStatuses] = useState<Record<string, AgentStatusEntry>>({});

  // ─── Load folk spritesheet ─────────────────────────────────────────────────
  useEffect(() => {
    const img = new Image();
    img.src = '/assets/32x32folk.png';
    img.onload = () => { folkRef.current = img; };
    folkRef.current = img;
  }, []);

  // ─── Poll live statuses every 4s ──────────────────────────────────────────
  const pollStatuses = useCallback(async () => {
    try {
      const r = await fetch('/api/agent-status');
      if (!r.ok) return;
      const data = await r.json() as { statuses: Record<string, AgentStatusEntry> };
      setLiveStatuses(data.statuses ?? {});
      for (const a of agents.current) {
        const live = data.statuses?.[a.id];
        if (live) {
          a.liveStatus  = live.status as AgentStatusValue;
          a.liveTask    = live.task;
          a.liveProgress= live.progress;
          a.liveTokens  = live.tokensUsed;
        }
      }
    } catch { /* network error — keep showing simulation */ }
  }, []);

  useEffect(() => {
    pollStatuses();
    const id = setInterval(pollStatuses, 4000);
    return () => clearInterval(id);
  }, [pollStatuses]);

  // ─── Live ticker ───────────────────────────────────────────────────────────
  useEffect(() => {
    const tasks = ['Анализ завершён', 'КП отправлено', 'Встреча запланирована',
                   'Код прошёл тесты', 'Задача роутирована', 'MRR обновлён',
                   'Клиент подтверждён', 'Pipeline обновлён', 'Видео рендеринг',
                   'Аудит завершён', 'Исследование готово'];
    const id = setInterval(() => {
      const all = agents.current;
      const a   = all[Math.floor(Math.random() * all.length)];
      const t   = a.liveTask ?? tasks[Math.floor(Math.random() * tasks.length)];
      const e   = `${a.isDir ? '⭐' : '·'} ${a.name}: ${t}`;
      tickerRef.current = [e, ...tickerRef.current.slice(0, 4)];
      setTicker([...tickerRef.current]);
    }, 3500);
    return () => clearInterval(id);
  }, []);

  // ─── Main canvas loop ──────────────────────────────────────────────────────
  useEffect(() => {
    const el = cvs.current;
    if (!el) return;

    const ctx = el.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    let VW = 0, VH = 0, SC = 1, OX = 0, OY = 0;

    function resize() {
      const parent = el!.parentElement!;
      VW = parent.clientWidth;
      VH = parent.clientHeight;
      el!.width  = VW;
      el!.height = VH;
      SC = Math.min(VW / 950, VH / 580, 1.6) * 0.88;
      OX = VW * 0.5;
      OY = VH * 0.12;
    }
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(el.parentElement!);

    function ix(wx: number, wy: number) { return OX + (wx - wy) * TW / 2 * SC; }
    function iy(wx: number, wy: number) { return OY + (wx + wy) * TH / 2 * SC; }

    // Isometric tile (diamond)
    function drawTile(wx: number, wy: number, fill: string) {
      const x = ix(wx, wy), y = iy(wx, wy), s = SC;
      ctx.beginPath();
      ctx.moveTo(x + TW / 2 * s, y);
      ctx.lineTo(x + TW * s,     y + TH / 2 * s);
      ctx.lineTo(x + TW / 2 * s, y + TH * s);
      ctx.lineTo(x,               y + TH / 2 * s);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }

    function wallL(wx: number, wy: number, c: string) {
      const x = ix(wx, wy), y = iy(wx, wy), s = SC, h = WH * s, tw = TW * s, th = TH * s;
      ctx.beginPath();
      ctx.moveTo(x,         y + th / 2);
      ctx.lineTo(x,         y + th / 2 - h);
      ctx.lineTo(x + tw / 2, y - h);
      ctx.lineTo(x + tw / 2, y);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.05)';
      ctx.lineWidth = .5;
      ctx.stroke();
    }

    function wallR(wx: number, wy: number, c: string) {
      const x = ix(wx, wy), y = iy(wx, wy), s = SC, h = WH * s, tw = TW * s, th = TH * s;
      ctx.beginPath();
      ctx.moveTo(x + tw / 2, y);
      ctx.lineTo(x + tw / 2, y - h);
      ctx.lineTo(x + tw,     y + th / 2 - h);
      ctx.lineTo(x + tw,     y + th / 2);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.05)';
      ctx.lineWidth = .5;
      ctx.stroke();
    }

    function drawDesk(wx: number, wy: number, c: string) {
      const x = ix(wx, wy), y = iy(wx, wy), s = SC, tw = TW * .65 * s, th = TH * .65 * s, h = 7 * s;
      ctx.beginPath();
      ctx.moveTo(x + tw / 2, y); ctx.lineTo(x + tw, y + th / 2);
      ctx.lineTo(x + tw / 2, y + th); ctx.lineTo(x, y + th / 2);
      ctx.closePath(); ctx.fillStyle = c; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y + th / 2); ctx.lineTo(x + tw / 2, y + th);
      ctx.lineTo(x + tw / 2, y + th + h); ctx.lineTo(x, y + th / 2 + h);
      ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + tw / 2, y + th); ctx.lineTo(x + tw, y + th / 2);
      ctx.lineTo(x + tw, y + th / 2 + h); ctx.lineTo(x + tw / 2, y + th + h);
      ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
    }

    function drawPlant(wx: number, wy: number) {
      const bx = ix(wx + 0.3, wy + 0.3) + TW / 2 * SC, by = iy(wx + 0.3, wy + 0.3) + TH / 4 * SC;
      ctx.fillStyle = '#5D4037'; ctx.fillRect(bx - 3 * SC, by - 4 * SC, 6 * SC, 8 * SC);
      ctx.fillStyle = '#2E7D32';
      ctx.beginPath(); ctx.arc(bx, by - 10 * SC, 10 * SC, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#388E3C';
      ctx.beginPath(); ctx.arc(bx - 5 * SC, by - 14 * SC, 7 * SC, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bx + 4 * SC, by - 13 * SC, 6 * SC, 0, Math.PI * 2); ctx.fill();
    }

    function drawLabel(wx: number, wy: number, text: string, color: string) {
      const x = ix(wx, wy) + TW / 2 * SC, y = iy(wx, wy) - 5 * SC;
      ctx.save();
      ctx.font = `700 ${Math.round(8.5 * SC)}px 'Segoe UI',sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = color; ctx.shadowBlur = 8;
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
      ctx.restore();
    }

    function drawConferenceTable(wx: number, wy: number) {
      const s = SC;
      ctx.fillStyle = '#2A3A4A';
      ctx.beginPath();
      ctx.moveTo(ix(wx + 0.5, wy + 0.3) + TW / 2 * s, iy(wx + 0.5, wy + 0.3));
      ctx.lineTo(ix(wx + 3.1, wy + 0.3) + TW / 2 * s, iy(wx + 3.1, wy + 0.3));
      ctx.lineTo(ix(wx + 3.5, wy + 1.5) + TW / 2 * s, iy(wx + 3.5, wy + 1.5));
      ctx.lineTo(ix(wx + 3.0, wy + 3.4) + TW / 2 * s, iy(wx + 3.0, wy + 3.4));
      ctx.lineTo(ix(wx + 0.5, wy + 3.4) + TW / 2 * s, iy(wx + 0.5, wy + 3.4));
      ctx.lineTo(ix(wx + 0.1, wy + 1.5) + TW / 2 * s, iy(wx + 0.1, wy + 1.5));
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4A5A6A'; ctx.lineWidth = s; ctx.stroke();
      [[1, .1], [2.5, .1], [3.4, .8], [3.6, 2], [3, 3.5], [1.8, 3.6], [.5, 3.5], [0, 2], [0, .8]].forEach(([cx, cy]) => {
        const bx = ix(wx + cx, wy + cy) + TW / 2 * s, by = iy(wx + cx, wy + cy) + TH / 2 * s;
        ctx.fillStyle = '#1A2A3A';
        ctx.beginPath(); ctx.arc(bx, by, 4 * s, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3A5A7A'; ctx.lineWidth = .5; ctx.stroke();
      });
    }

    function drawPingPong(wx: number, wy: number) {
      const s = SC;
      ctx.fillStyle = '#1B5E20';
      ctx.beginPath();
      ctx.moveTo(ix(wx + .2, wy + .2) + TW / 2 * s, iy(wx + .2, wy + .2));
      ctx.lineTo(ix(wx + 2.8, wy + .2) + TW / 2 * s, iy(wx + 2.8, wy + .2));
      ctx.lineTo(ix(wx + 2.8, wy + 1.8) + TW / 2 * s, iy(wx + 2.8, wy + 1.8));
      ctx.lineTo(ix(wx + .2, wy + 1.8) + TW / 2 * s, iy(wx + .2, wy + 1.8));
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = .8 * s;
      ctx.beginPath();
      ctx.moveTo(ix(wx + 1.5, wy + .2) + TW / 2 * s, iy(wx + 1.5, wy + .2));
      ctx.lineTo(ix(wx + 1.5, wy + 1.8) + TW / 2 * s, iy(wx + 1.5, wy + 1.8));
      ctx.stroke();
      ppT.current += 0.04;
      const bf = (ppT.current % (Math.PI * 2)) / (Math.PI * 2);
      const bwx = wx + 0.4 + bf * 2.2;
      const bx = ix(bwx, wy + 1.0) + TW / 2 * s;
      const by = iy(bwx, wy + 1.0) - Math.abs(Math.sin(ppT.current * 2)) * 18 * s;
      ctx.fillStyle = '#FFEB3B';
      ctx.beginPath(); ctx.arc(bx, by, 3 * s, 0, Math.PI * 2); ctx.fill();
    }

    function drawSofa(wx: number, wy: number, c: string) {
      const x = ix(wx, wy), y = iy(wx, wy), s = SC, tw = TW * .9 * s, th = TH * .9 * s;
      ctx.beginPath();
      ctx.moveTo(x + tw / 2, y); ctx.lineTo(x + tw, y + th / 2);
      ctx.lineTo(x + tw / 2, y + th); ctx.lineTo(x, y + th / 2);
      ctx.closePath(); ctx.fillStyle = c; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.08)';
      ctx.beginPath();
      ctx.moveTo(x + tw * .3, y + th * .3); ctx.lineTo(x + tw * .5, y + th * .2);
      ctx.lineTo(x + tw * .7, y + th * .3); ctx.lineTo(x + tw * .5, y + th * .4);
      ctx.closePath(); ctx.fill();
    }

    function drawSprite(x: number, y: number, ci: number, dir: number, frame: number, mirror: boolean, alpha: number) {
      const folk = folkRef.current;
      if (!folk || !folk.complete || folk.naturalWidth === 0) {
        // Fallback: coloured circle
        ctx.save(); ctx.globalAlpha = alpha;
        ctx.fillStyle = ['#C5F23A', '#4CAF50', '#F472B6', '#FFD54F', '#FF7043', '#26A69A', '#AB47BC', '#7986CB'][ci % 8];
        ctx.beginPath(); ctx.arc(x, y - 12 * SC, 8 * SC, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
      }
      const sx = COX[ci % 8] + frame * 32, sy = COY[ci % 8] + (DROW[dir] ?? 0);
      const dw = 32 * 1.5 * SC, dh = 32 * 1.5 * SC;
      const dx = Math.round(x - dw / 2), dy = Math.round(y - dh * 0.82);
      ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = false;
      if (mirror) {
        ctx.translate(dx + dw, dy); ctx.scale(-1, 1);
        ctx.drawImage(folk, sx, sy, 32, 32, 0, 0, dw, dh);
      } else {
        ctx.drawImage(folk, sx, sy, 32, 32, dx, dy, dw, dh);
      }
      ctx.restore();
    }

    function pickTarget(a: IsoAgent): void {
      if (a.liveStatus === 'blocked') {
        const r = ISO_ROOMS[a.homeRm];
        a.tx = r.x + 0.6; a.ty = r.y + 0.6;
        return;
      }
      const { E, C } = a.ocean;
      const deskP   = 0.35 + C * 0.3;
      const wanderP = 0.15 + E * 0.2;
      const meetP   = a.isDir ? 0.08 + E * 0.1 : 0.03;
      const rnd = Math.random();
      let rk: string;
      if (rnd < deskP)                    rk = a.homeRm;
      else if (rnd < deskP + wanderP)     rk = a.homeRm;
      else if (rnd < deskP + wanderP + meetP) rk = 'conf';
      else if (rnd < deskP + wanderP + meetP + 0.08) rk = 'cafe';
      else if (rnd < deskP + wanderP + meetP + 0.14) rk = 'game';
      else {
        const ks = Object.keys(ISO_ROOMS);
        rk = ks[Math.floor(Math.random() * ks.length)];
      }
      const r = ISO_ROOMS[rk];
      a.tx = r.x + 0.4 + Math.random() * (r.w - 0.8);
      a.ty = r.y + 0.4 + Math.random() * (r.h - 0.8);
    }

    let lastT = 0, tickN = 0;

    function loop(ts: number) {
      rafRef.current = requestAnimationFrame(loop);
      const dt = Math.min(ts - lastT, 50); lastT = ts; tickN++;

      ctx.clearRect(0, 0, VW, VH);

      // Background
      const bg = ctx.createLinearGradient(0, 0, 0, VH);
      bg.addColorStop(0, '#080715'); bg.addColorStop(1, '#120F22');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);

      // Build draw list
      type DLItem =
        | { d: number; t: 'tile'; wx: number; wy: number; fl: string }
        | { d: number; t: 'wL' | 'wR'; wx: number; wy: number; c: string }
        | { d: number; t: 'lbl'; wx: number; wy: number; text: string; cl: string }
        | { d: number; t: 'desk'; wx: number; wy: number; c: string }
        | { d: number; t: 'ctbl'; wx: number; wy: number }
        | { d: number; t: 'pp'; wx: number; wy: number }
        | { d: number; t: 'sofa'; wx: number; wy: number; c: string }
        | { d: number; t: 'plant'; wx: number; wy: number }
        | { d: number; t: 'agent'; a: IsoAgent };

      const dl: DLItem[] = [];

      // Floor tiles
      for (let wy = 0; wy < GH; wy++) {
        for (let wx = 0; wx < GW; wx++) {
          let fl = 'rgba(20,16,40,.6)';
          for (const r of Object.values(ISO_ROOMS)) {
            if (wx >= r.x && wx < r.x + r.w && wy >= r.y && wy < r.y + r.h) { fl = r.fl; break; }
          }
          dl.push({ d: wx + wy - .01, t: 'tile', wx, wy, fl });
        }
      }

      // Outer walls
      for (let wx = 0; wx < GW; wx++) dl.push({ d: wx - .4, t: 'wR', wx, wy: 0, c: 'rgba(40,32,65,.85)' });
      for (let wy = 0; wy < GH; wy++) dl.push({ d: wy - .4, t: 'wL', wx: 0, wy, c: 'rgba(32,25,55,.85)' });

      // Room walls + labels
      for (const [k, r] of Object.entries(ISO_ROOMS)) {
        if (k === 'hall') continue;
        for (let wx2 = r.x; wx2 < r.x + r.w; wx2++)
          dl.push({ d: wx2 + (r.y + r.h) - .25, t: 'wR', wx: wx2, wy: r.y + r.h, c: 'rgba(32,25,55,.55)' });
        for (let wy2 = r.y; wy2 < r.y + r.h; wy2++)
          dl.push({ d: (r.x + r.w) + wy2 - .25, t: 'wL', wx: r.x + r.w, wy: wy2, c: 'rgba(32,25,55,.55)' });
        dl.push({ d: r.x + r.w / 2 + r.y + r.h / 2 - .1, t: 'lbl', wx: r.x + r.w / 2, wy: r.y + r.h / 2, text: r.nm, cl: r.cl });
      }

      // Furniture
      const ex = ISO_ROOMS.exec;
      [[.3, .4], [1.9, .4], [.3, 2.0], [1.9, 2.0]].forEach(([dx, dy]) => {
        const wx = ex.x + dx, wy = ex.y + dy;
        dl.push({ d: wx + wy + .21, t: 'desk', wx, wy, c: '#8B6914' });
      });
      const tech = ISO_ROOMS.tech;
      [[.3, .4], [1.9, .4], [.3, 2.2], [1.9, 2.2]].forEach(([dx, dy]) => {
        dl.push({ d: tech.x + dx + tech.y + dy + .21, t: 'desk', wx: tech.x + dx, wy: tech.y + dy, c: '#1A3A2A' });
      });
      const mkt = ISO_ROOMS.mkt;
      dl.push({ d: mkt.x + 1 + mkt.y + 2 + .21, t: 'sofa', wx: mkt.x + .5, wy: mkt.y + 1.5, c: '#C2185B' });
      dl.push({ d: mkt.x + 2.5 + mkt.y + .5 + .21, t: 'sofa', wx: mkt.x + 2, wy: mkt.y + .3, c: '#E91E63' });
      const conf = ISO_ROOMS.conf;
      dl.push({ d: conf.x + 2 + conf.y + 2 + .21, t: 'ctbl', wx: conf.x, wy: conf.y });
      const game = ISO_ROOMS.game;
      dl.push({ d: game.x + 1.5 + game.y + 1 + .21, t: 'pp', wx: game.x + .3, wy: game.y + .3 });
      const cafe = ISO_ROOMS.cafe;
      dl.push({ d: cafe.x + 1 + cafe.y + 1 + .21, t: 'sofa', wx: cafe.x + .3, wy: cafe.y + .8, c: '#E65100' });
      dl.push({ d: cafe.x + 3 + cafe.y + .3 + .21, t: 'plant', wx: cafe.x + 2.8, wy: cafe.y + .1 });
      const recep = ISO_ROOMS.recep;
      dl.push({ d: recep.x + .3 + recep.y + .3 + .21, t: 'plant', wx: recep.x + .1, wy: recep.y + .1 });
      dl.push({ d: recep.x + 3.3 + recep.y + .3 + .21, t: 'plant', wx: recep.x + 3.1, wy: recep.y + .1 });

      // Update agents
      for (const a of agents.current) {
        a.idle--;
        const dist = Math.hypot(a.gx - a.tx, a.gy - a.ty);
        if (a.idle <= 0 && dist > 0.1) {
          const spd = 0.015, ddx = a.tx - a.gx, ddy = a.ty - a.gy;
          a.gx += ddx / dist * spd * dt;
          a.gy += ddy / dist * spd * dt;
          a.dir = Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 2 : 1) : (ddy > 0 ? 0 : 3);
          a.ft += dt * 0.07; a.frame = Math.floor(a.ft) % 3;
          a.state = 'walk';
        } else if (dist <= 0.1) {
          a.gx = a.tx; a.gy = a.ty; a.frame = 0;
          a.idle = 80 + Math.floor(Math.random() * 220);
          pickTarget(a);
          a.state = 'sit';
        }
        dl.push({ d: a.gx + a.gy + .5, t: 'agent', a });
      }

      // Sort by depth (painter's algorithm)
      dl.sort((a, b) => a.d - b.d);

      // Render
      for (const item of dl) {
        switch (item.t) {
          case 'tile':
            drawTile(item.wx, item.wy, item.fl);
            ctx.strokeStyle = 'rgba(255,255,255,.025)'; ctx.lineWidth = .4; ctx.stroke();
            break;
          case 'wL': wallL(item.wx, item.wy, item.c); break;
          case 'wR': wallR(item.wx, item.wy, item.c); break;
          case 'lbl': drawLabel(item.wx, item.wy, item.text, item.cl); break;
          case 'desk': drawDesk(item.wx, item.wy, item.c); break;
          case 'ctbl': drawConferenceTable(item.wx, item.wy); break;
          case 'pp': drawPingPong(item.wx, item.wy); break;
          case 'sofa': drawSofa(item.wx, item.wy, item.c); break;
          case 'plant': drawPlant(item.wx, item.wy); break;
          case 'agent': {
            const a = item.a;
            const sx = ix(a.gx, a.gy) + TW / 2 * SC;
            const sy = iy(a.gx, a.gy) + TH / 2 * SC;
            // Shadow
            ctx.save(); ctx.globalAlpha = .28; ctx.fillStyle = '#000';
            ctx.beginPath(); ctx.ellipse(sx, sy + 3 * SC, 8 * SC, 3 * SC, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            // Folk sprite
            drawSprite(sx, sy, a.ci, a.dir, a.frame, a.mirror, 1);
            // Director crown
            if (a.isDir) {
              ctx.fillStyle = '#FFD700';
              ctx.font = `${Math.round(10 * SC)}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.fillText('★', sx, sy - 22 * SC);
            }
            // Status dot
            const dotC = dotColor(a.liveStatus);
            ctx.fillStyle = dotC;
            ctx.beginPath(); ctx.arc(sx + 10 * SC, sy - 22 * SC, 3 * SC, 0, Math.PI * 2); ctx.fill();
            // Progress bar
            if (a.liveStatus === 'working' && (a.liveProgress ?? 0) > 0) {
              const bw = 20 * SC, bx2 = sx - bw / 2, by2 = sy - 28 * SC;
              ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(bx2, by2, bw, 2 * SC);
              ctx.fillStyle = dotC; ctx.fillRect(bx2, by2, bw * (a.liveProgress! / 100), 2 * SC);
            }
            // Selected highlight
            if (sel?.id === a.id) {
              ctx.strokeStyle = '#C5F23A'; ctx.lineWidth = 2 * SC;
              ctx.beginPath(); ctx.ellipse(sx, sy + 3 * SC, 12 * SC, 4 * SC, 0, 0, Math.PI * 2); ctx.stroke();
            }
            break;
          }
        }
      }

      // HUD time (every second)
      if (tickN % 60 === 0) {
        const el2 = document.getElementById('iso-time');
        if (el2) el2.textContent = new Date().toLocaleTimeString('ru');
      }
    }

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, [sel]);

  // ─── Click to select agent ────────────────────────────────────────────────
  function handleClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const el = cvs.current; if (!el) return;
    const rect = el.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    // find nearest agent (approximation — compare screen coords)
    // We re-use the last known SC/OX/OY by computing from canvas size
    const VW2 = el.width, VH2 = el.height;
    const SC2 = Math.min(VW2 / 950, VH2 / 580, 1.6) * 0.88;
    const OX2 = VW2 * 0.5, OY2 = VH2 * 0.12;
    const iix = (wx: number, wy: number) => OX2 + (wx - wy) * TW / 2 * SC2;
    const iiy = (wx: number, wy: number) => OY2 + (wx + wy) * TH / 2 * SC2;
    const hit = agents.current.find(a => {
      const sx = iix(a.gx, a.gy) + TW / 2 * SC2;
      const sy = iiy(a.gx, a.gy) + TH / 2 * SC2;
      return Math.hypot(mx - sx, my - sy) < 16 * SC2;
    });
    setSel(hit ? { ...hit } : null);
  }

  const all = agents.current;
  const liveCount = Object.keys(liveStatuses).length;
  const walkCnt  = all.filter(a => a.state === 'walk').length;
  const blockedCnt = all.filter(a => a.liveStatus === 'blocked').length;

  const statusLabel = (s: AgentStatusValue | undefined) => {
    switch (s) {
      case 'working':   return '🟢 Работает';
      case 'thinking':  return '🟡 Думает';
      case 'reviewing': return '🔵 Проверяет';
      case 'blocked':   return '🔴 Блокирован';
      default:          return '⚪ Ожидает';
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#09090B]">
      <div className="relative flex-1 overflow-hidden">
        <canvas
          ref={cvs}
          onClick={handleClick}
          className="w-full h-full"
          style={{ imageRendering: 'pixelated', cursor: 'pointer' }}
        />
        {/* HUD */}
        <div className="absolute top-3 right-3 rounded-lg border border-zinc-800 bg-black/85 backdrop-blur-sm p-3 min-w-[180px] text-[10px]">
          <div className="text-[9px] font-bold text-lime-400 tracking-widest mb-2 uppercase">RESTI HQ</div>
          <div className="flex justify-between mb-1 text-zinc-500"><span>Агентов</span><span className="text-zinc-200">{all.length}</span></div>
          <div className="flex justify-between mb-1 text-zinc-500"><span>Движется</span><span className="text-zinc-200">{walkCnt}</span></div>
          <div className="flex justify-between mb-1 text-zinc-500"><span>Live API</span><span className="text-zinc-200">{liveCount || '—'}</span></div>
          <div className="flex justify-between text-zinc-500"><span>Время</span><span id="iso-time" className="text-zinc-200">—</span></div>
        </div>
        {/* Selected agent panel */}
        {sel && (
          <div className="absolute bottom-3 right-3 w-64 rounded-xl border border-zinc-700 bg-zinc-900/95 backdrop-blur-sm p-4"
               style={{ borderLeftColor: '#C5F23A', borderLeftWidth: 3 }}>
            <div className="flex justify-between items-start mb-2">
              <div>
                <div className="text-sm font-bold text-white">{sel.emoji} {sel.name}</div>
                <div className="text-xs text-zinc-400">{sel.role}</div>
              </div>
              <button onClick={() => setSel(null)} className="text-zinc-600 hover:text-white text-xs ml-2">✕</button>
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-500">Отдел</span>
                <span className="text-zinc-200 uppercase font-mono text-[10px]">{sel.dept}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Локация</span>
                <span className="text-zinc-300">{ISO_ROOMS[sel.homeRm]?.nm ?? sel.homeRm}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Live статус</span>
                <span className="text-zinc-300">{statusLabel(sel.liveStatus)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">OCEAN E/C/O</span>
                <span className="text-zinc-500 text-[10px]">
                  {(sel.ocean.E * 10).toFixed(0)}/{(sel.ocean.C * 10).toFixed(0)}/{(sel.ocean.O * 10).toFixed(0)}
                </span>
              </div>
              {sel.isDir && <div className="flex justify-between"><span className="text-zinc-500">Позиция</span><span className="text-yellow-400">★ Директор</span></div>}
              {(sel.liveProgress ?? 0) > 0 && (
                <div>
                  <div className="flex justify-between mb-1"><span className="text-zinc-500">Прогресс</span><span className="text-zinc-300">{sel.liveProgress}%</span></div>
                  <div className="h-1 bg-zinc-700 rounded"><div className="h-1 rounded bg-lime-400" style={{ width: `${sel.liveProgress}%` }} /></div>
                </div>
              )}
              <div className="mt-2 rounded px-2 py-1 bg-zinc-800 text-zinc-300 text-[11px]">{sel.liveTask ?? sel.task}</div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom ticker */}
      <div className="shrink-0 border-t border-zinc-800/60 bg-[#0C0C0F] px-4 py-2 flex items-center gap-3">
        <div className="flex items-center gap-1 shrink-0">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-lime-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-lime-500" />
          </span>
          <span className="text-[10px] font-semibold text-lime-400 uppercase tracking-widest">LIVE</span>
          {liveCount > 0 && <span className="text-[10px] text-lime-600 ml-1">API:{liveCount}</span>}
        </div>
        <div className="flex-1 overflow-hidden h-4 relative">
          {ticker.map((m, i) => (
            <div key={i} className="absolute text-[11px] text-zinc-500 whitespace-nowrap transition-all"
                 style={{ top: `${i * 20}px`, opacity: 1 - i * 0.25 }}>{m}</div>
          ))}
        </div>
        <div className="flex gap-3 shrink-0 text-[10px] text-zinc-600">
          <span>{DEPARTMENTS.length} отд</span>
          <span>🏃 {walkCnt}</span>
          {blockedCnt > 0 && <span className="text-red-500">🔴 {blockedCnt}</span>}
        </div>
      </div>
    </div>
  );
}
