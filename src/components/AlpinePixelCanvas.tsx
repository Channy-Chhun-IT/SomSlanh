import React, { useEffect, useRef } from 'react';
import type { QuestStage } from '../types/confession';

interface AlpinePixelCanvasProps {
  stage: QuestStage;
  /** 0 to 1 representing how close the two pixel characters have walked together */
  closeness: number;
  /** Increment to trigger a celebratory burst of pixel hearts in the sky */
  burstNonce: number;
  className?: string;
}

interface Snowflake {
  x: number;
  y: number;
  speedY: number;
  drift: number;
  size: number;
}

interface FloatingHeart {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Balloon {
  x: number;
  y: number;
  speed: number;
  phase: number;
  palette: [string, string, string];
  isHeart?: boolean;
}

const W = 320;
const H = 188;

const HEART_COLORS = ['#FF5C7C', '#FF9EB5', '#FFD166', '#FFF4F6'];
const FIREWORK_COLORS = ['#FF6B8A', '#FFD166', '#9BF6FF', '#FFADAD', '#FFF8F0'];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function drawPixelHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string,
  scale = 1
) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const s = scale;
  ctx.fillStyle = color;
  // 5x5 tiny pixel heart
  const pts = [
    [-2, -1], [-1, -1], [1, -1], [2, -1],
    [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0],
    [-1, 1], [0, 1], [1, 1],
    [0, 2],
  ];
  for (const [dx, dy] of pts) {
    ctx.fillRect(x + dx * s, y + dy * s, s, s);
  }
}

function drawPineTree(ctx: CanvasRenderingContext2D, x: number, baseY: number, height: number, shade: string) {
  ctx.fillStyle = '#3B2316';
  ctx.fillRect(x - 1, baseY - 3, 2, 3);
  ctx.fillStyle = shade;
  const layers = Math.max(3, Math.floor(height / 4));
  for (let i = 0; i < layers; i++) {
    const w = 2 + i * 2;
    const ly = baseY - height + i * 3;
    ctx.fillRect(x - Math.floor(w / 2), ly, w, 3);
  }
  // Tiny snow cap flecks
  ctx.fillStyle = '#E8F4FD';
  ctx.fillRect(x - 1, baseY - height, 2, 1);
  ctx.fillRect(x - 2, baseY - height + 3, 2, 1);
}

function drawChalet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  warmGlow: boolean,
  tick: number
) {
  // Timber walls
  ctx.fillStyle = '#5E3419';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#7B4622';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);

  // Dark wood horizontal timber seams
  ctx.fillStyle = '#472510';
  for (let py = y + 3; py < y + h - 1; py += 3) {
    ctx.fillRect(x + 1, py, w - 2, 1);
  }

  // Steep pitched snowy roof
  const peak = Math.floor(w / 2) + 2;
  for (let i = 0; i < peak; i++) {
    const rw = w + 4 - i * 2;
    if (rw <= 0) break;
    ctx.fillStyle = i < 2 ? '#FFFFFF' : i < 4 ? '#E1F0FB' : '#B7D5ED';
    ctx.fillRect(x - 2 + i, y - i, rw, 1);
  }
  // Roof underside shadow
  ctx.fillStyle = '#3B1E0D';
  ctx.fillRect(x - 1, y, w + 2, 1);

  // Chimney + rising pixel smoke
  const chX = x + w - 4;
  ctx.fillStyle = '#6D4C41';
  ctx.fillRect(chX, y - peak + 2, 3, 5);
  const puffOffset = Math.floor(tick * 0.08) % 12;
  ctx.fillStyle = 'rgba(244, 249, 255, 0.65)';
  ctx.fillRect(chX + 1 + (puffOffset % 3 === 0 ? 1 : 0), y - peak - puffOffset, 2, 2);
  ctx.fillRect(chX + 2, y - peak - ((puffOffset + 6) % 12), 2, 1);

  // Glowing cozy windows
  const flicker = Math.sin(tick * 0.09 + x) > -0.7;
  const winColor = warmGlow ? (flicker ? '#FFD166' : '#F4A261') : '#FFE49E';
  ctx.fillStyle = '#3A1D0D';
  ctx.fillRect(x + 3, y + 4, 5, 5);
  ctx.fillStyle = winColor;
  ctx.fillRect(x + 4, y + 5, 3, 3);
  if (w >= 20) {
    ctx.fillStyle = '#3A1D0D';
    ctx.fillRect(x + w - 8, y + 4, 5, 5);
    ctx.fillStyle = winColor;
    ctx.fillRect(x + w - 7, y + 5, 3, 3);
  }
}

function drawFerrisWheel(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, tick: number) {
  // Support legs
  ctx.fillStyle = '#4B362C';
  for (let i = 0; i <= r + 4; i++) {
    const spread = Math.floor(i * 0.42);
    ctx.fillRect(cx - spread, cy + i, 1, 1);
    ctx.fillRect(cx + spread, cy + i, 1, 1);
  }

  // Wheel rim
  const angleOffset = tick * 0.012;
  ctx.fillStyle = '#D9B382';
  for (let a = 0; a < 28; a++) {
    const rad = (a / 28) * Math.PI * 2;
    ctx.fillRect(Math.round(cx + Math.cos(rad) * r), Math.round(cy + Math.sin(rad) * r), 1, 1);
  }

  // Spokes + cute lit cabins
  const cabins = 8;
  for (let i = 0; i < cabins; i++) {
    const rad = angleOffset + (i / cabins) * Math.PI * 2;
    const gx = Math.round(cx + Math.cos(rad) * r);
    const gy = Math.round(cy + Math.sin(rad) * r);
    // Mid spoke dot
    ctx.fillStyle = '#A8825C';
    ctx.fillRect(Math.round(cx + Math.cos(rad) * (r * 0.5)), Math.round(cy + Math.sin(rad) * (r * 0.5)), 1, 1);
    // Cabin
    ctx.fillStyle = i % 2 === 0 ? '#E54B6B' : '#FFD166';
    ctx.fillRect(gx - 1, gy, 3, 3);
    ctx.fillStyle = '#FFF7E8';
    ctx.fillRect(gx, gy + 1, 1, 1);
  }
  // Hub
  ctx.fillStyle = '#FFE082';
  ctx.fillRect(cx - 1, cy - 1, 3, 3);
}

function drawHotAirBalloon(ctx: CanvasRenderingContext2D, b: Balloon, tick: number) {
  const bx = Math.round(b.x);
  const by = Math.round(b.y + Math.sin(tick * 0.03 + b.phase) * 2.5);

  if (b.isHeart) {
    drawPixelHeart(ctx, bx, by, '#E84A66', 2);
    drawPixelHeart(ctx, bx - 1, by - 1, '#FF9EB5', 1);
    // Ropes & basket
    ctx.fillStyle = '#5D3A1A';
    ctx.fillRect(bx - 1, by + 5, 1, 3);
    ctx.fillRect(bx + 1, by + 5, 1, 3);
    ctx.fillStyle = '#8C5225';
    ctx.fillRect(bx - 2, by + 8, 5, 3);
    return;
  }

  // Classic Alpine Peak striped balloon
  const rows = [
    { dy: -7, w: 6 },
    { dy: -6, w: 10 },
    { dy: -5, w: 12 },
    { dy: -4, w: 12 },
    { dy: -3, w: 12 },
    { dy: -2, w: 10 },
    { dy: -1, w: 8 },
    { dy: 0, w: 6 },
    { dy: 1, w: 4 },
  ];
  for (const row of rows) {
    const startX = bx - Math.floor(row.w / 2);
    for (let i = 0; i < row.w; i++) {
      const stripe = Math.floor((i / row.w) * 3);
      ctx.fillStyle = b.palette[stripe % 3];
      ctx.fillRect(startX + i, by + row.dy, 1, 1);
    }
  }
  // Basket
  ctx.fillStyle = '#593316';
  ctx.fillRect(bx - 1, by + 2, 1, 2);
  ctx.fillRect(bx + 1, by + 2, 1, 2);
  ctx.fillStyle = '#9A5B25';
  ctx.fillRect(bx - 2, by + 4, 5, 3);
  ctx.fillStyle = '#6E3C14';
  ctx.fillRect(bx - 2, by + 6, 5, 1);
}

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  who: 'sender' | 'crush',
  facingRight: boolean,
  celebrating: boolean,
  tick: number
) {
  const x = Math.round(cx);
  const hop = celebrating ? Math.abs(Math.round(Math.sin(tick * 0.16 + (who === 'sender' ? 0 : 1)) * 4)) : Math.round(Math.sin(tick * 0.08) * 0.6);
  const y = Math.round(footY) - hop;

  // Snow shadow
  ctx.fillStyle = 'rgba(42, 68, 99, 0.28)';
  ctx.fillRect(x - 4, Math.round(footY) + 1, 9, 2);

  // Boots
  ctx.fillStyle = '#3B2214';
  ctx.fillRect(x - 2, y - 2, 2, 2);
  ctx.fillRect(x + 1, y - 2, 2, 2);

  // Winter coat
  ctx.fillStyle = who === 'sender' ? '#2E4C6D' : '#8E3A59';
  ctx.fillRect(x - 3, y - 8, 7, 6);

  // Scarf
  ctx.fillStyle = who === 'sender' ? '#EAB64D' : '#FF6B8A';
  ctx.fillRect(x - 3, y - 9, 7, 2);
  // Scarf tail fluttering gently
  const tailDir = facingRight ? -4 : 4;
  ctx.fillRect(x + tailDir, y - 8 + (Math.floor(tick / 14) % 2), 2, 2);

  // Head
  ctx.fillStyle = '#FFD9BE';
  ctx.fillRect(x - 3, y - 14, 7, 5);

  // Hair + Beanie
  ctx.fillStyle = who === 'sender' ? '#3B261B' : '#4C2A20';
  ctx.fillRect(x - 3, y - 15, 7, 2);
  if (who === 'crush') {
    ctx.fillRect(x - 4, y - 13, 1, 5);
    ctx.fillRect(x + 4, y - 13, 1, 5);
  }
  ctx.fillStyle = who === 'sender' ? '#3D6FA3' : '#D93B58';
  ctx.fillRect(x - 3, y - 17, 7, 2);
  // Pom-pom
  ctx.fillStyle = '#FFF9F0';
  ctx.fillRect(x - 1, y - 18, 3, 1);

  // Eyes
  ctx.fillStyle = '#24140D';
  const eyeOffset = facingRight ? 1 : -1;
  ctx.fillRect(x - 1 + eyeOffset, y - 12, 1, 1);
  ctx.fillRect(x + 1 + eyeOffset, y - 12, 1, 1);

  // Blushing pixel cheeks
  ctx.fillStyle = '#F58599';
  ctx.fillRect(x - 2 + eyeOffset, y - 11, 1, 1);
  ctx.fillRect(x + 2 + eyeOffset, y - 11, 1, 1);

  // Raised waving arm during celebration
  if (celebrating) {
    ctx.fillStyle = who === 'sender' ? '#2E4C6D' : '#8E3A59';
    ctx.fillRect(x - 5, y - 10, 2, 3);
    ctx.fillRect(x + 4, y - 10, 2, 3);
  }
}

export const AlpinePixelCanvas: React.FC<AlpinePixelCanvasProps> = ({
  stage,
  closeness,
  burstNonce,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<QuestStage>(stage);
  const targetClosenessRef = useRef<number>(closeness);
  const currentClosenessRef = useRef<number>(closeness);
  const heartsRef = useRef<FloatingHeart[]>([]);
  const fireworksRef = useRef<FireworkParticle[]>([]);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    targetClosenessRef.current = Math.max(0, Math.min(1, closeness));
  }, [closeness]);

  // Spawn heart burst when user answers a quiz or taps YES
  useEffect(() => {
    if (burstNonce === 0) return;
    const count = stage === 'CELEBRATION' ? 18 : 8;
    for (let i = 0; i < count; i++) {
      heartsRef.current.push({
        x: W / 2 + (Math.random() - 0.5) * 90,
        y: H - 30 + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 0.7,
        vy: -0.55 - Math.random() * 0.75,
        life: 0,
        maxLife: 70 + Math.random() * 45,
        color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
      });
    }
  }, [burstNonce, stage]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const snow: Snowflake[] = Array.from({ length: 48 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      speedY: 0.25 + Math.random() * 0.45,
      drift: (Math.random() - 0.5) * 0.25,
      size: Math.random() > 0.75 ? 2 : 1,
    }));

    const stars = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 53 + 17) % (W - 12)) + 6,
      y: ((i * 29 + 7) % 68) + 4,
      twinkleOffset: i * 0.7,
    }));

    const balloons: Balloon[] = [
      { x: 42, y: 34, speed: 0.08, phase: 0, palette: ['#E05263', '#F5D061', '#4882B4'] },
      { x: 268, y: 28, speed: 0.06, phase: 2.1, palette: ['#F2C94C', '#D94E5A', '#5D8AA8'] },
      { x: 185, y: 46, speed: 0.05, phase: 4.3, palette: ['#E84A66', '#FF9EB5', '#FFF2F4'], isHeart: true },
    ];

    let rafId = 0;
    let tick = 0;

    const spawnFirework = () => {
      const fx = 55 + Math.random() * (W - 110);
      const fy = 26 + Math.random() * 46;
      const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        const spd = 0.45 + Math.random() * 0.85;
        fireworksRef.current.push({
          x: fx,
          y: fy,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          life: 0,
          maxLife: 34 + Math.random() * 18,
          color,
        });
      }
    };

    const render = () => {
      tick += prefersReduced ? 0.15 : 1;
      const activeStage = stageRef.current;

      // Smoothly move avatars closer together
      currentClosenessRef.current = lerp(
        currentClosenessRef.current,
        targetClosenessRef.current,
        0.045
      );

      // 1. Sky palette by stage (directly inspired by Alpine Peak twilight rose-blue)
      const isNight = activeStage === 'CONFESSION' || activeStage === 'CELEBRATION';
      const isDusk = activeStage === 'MEMORY_QUIZ' || activeStage === 'HEART_SURVEY';

      const skyBands = isNight
        ? ['#151B3B', '#1F2752', '#2E3061', '#473668', '#6B426D', '#9B5D7A']
        : isDusk
          ? ['#3E6294', '#5A7BA8', '#838EB4', '#B593AE', '#D99EA6', '#F0BAAC']
          : ['#73A9D8', '#8ABBE0', '#A3C5E2', '#BFA8C5', '#D6A0AF', '#E7B0AB'];

      const bandHeight = Math.ceil(106 / skyBands.length);
      skyBands.forEach((color, idx) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, idx * bandHeight, W, bandHeight + 1);
      });

      // Subtle dither strips between sky bands for authentic 16-bit texture
      for (let idx = 1; idx < skyBands.length; idx++) {
        const seamY = idx * bandHeight;
        ctx.fillStyle = skyBands[idx];
        for (let x = 0; x < W; x += 2) {
          ctx.fillRect(x, seamY - 1, 1, 1);
        }
      }

      // 2. Twinkling pixel stars & soft aurora during Heart Survey / Confession / Celebration
      if (isNight || activeStage === 'HEART_SURVEY') {
        const starAlpha = isNight ? 1 : 0.6;
        for (const s of stars) {
          const bright = Math.sin(tick * 0.08 + s.twinkleOffset) > 0.25;
          ctx.fillStyle = bright
            ? `rgba(255, 250, 232, ${starAlpha})`
            : `rgba(189, 218, 255, ${starAlpha * 0.55})`;
          ctx.fillRect(s.x, s.y, 1, 1);
          if (bright && isNight && s.x % 5 === 0) {
            ctx.fillRect(s.x - 1, s.y, 3, 1);
            ctx.fillRect(s.x, s.y - 1, 1, 3);
          }
        }
      }

      if (isNight) {
        // Gentle pixel aurora ribbon
        for (let x = 0; x < W; x += 4) {
          const waveY = Math.round(24 + Math.sin(x * 0.03 + tick * 0.025) * 7);
          ctx.fillStyle = 'rgba(130, 235, 210, 0.14)';
          ctx.fillRect(x, waveY, 4, 10);
          ctx.fillStyle = 'rgba(244, 143, 177, 0.12)';
          ctx.fillRect(x, waveY + 6, 4, 8);
        }
      }

      // 3. Hot Air Balloons drifting across the sky
      for (const b of balloons) {
        if (!prefersReduced) {
          b.x += b.speed;
          if (b.x > W + 16) b.x = -16;
        }
        // Only show heart balloon prominently once past title, or always softly
        if (!b.isHeart || activeStage !== 'TITLE') {
          drawHotAirBalloon(ctx, b, tick);
        }
      }

      // 4. Distant snowy mountain range + iconic center Matterhorn Peak (Alpine Peak homage)
      // Left & right far ridges
      ctx.fillStyle = isNight ? '#394D73' : '#9EBBD8';
      ctx.beginPath();
      ctx.moveTo(0, 110);
      ctx.lineTo(48, 68);
      ctx.lineTo(96, 98);
      ctx.lineTo(140, 82);
      ctx.lineTo(222, 92);
      ctx.lineTo(274, 62);
      ctx.lineTo(320, 96);
      ctx.lineTo(320, 118);
      ctx.lineTo(0, 118);
      ctx.closePath();
      ctx.fill();

      // Main center Alpine Peak (sunlit rose-white left face, cool icy shadow right face)
      ctx.fillStyle = isNight ? '#8AA6C9' : '#F4ECEB';
      ctx.beginPath();
      ctx.moveTo(92, 112);
      ctx.lineTo(148, 36);
      ctx.lineTo(160, 22);
      ctx.lineTo(176, 46);
      ctx.lineTo(228, 112);
      ctx.closePath();
      ctx.fill();

      // Sunlit warm blush on left peak slope
      ctx.fillStyle = isNight ? '#5C6F99' : '#DFC1BA';
      ctx.beginPath();
      ctx.moveTo(106, 108);
      ctx.lineTo(155, 34);
      ctx.lineTo(160, 22);
      ctx.lineTo(154, 72);
      ctx.lineTo(132, 108);
      ctx.closePath();
      ctx.fill();

      // Cool alpine blue shadow on right face
      ctx.fillStyle = isNight ? '#2D4168' : '#739FC6';
      ctx.beginPath();
      ctx.moveTo(160, 22);
      ctx.lineTo(176, 46);
      ctx.lineTo(228, 112);
      ctx.lineTo(154, 112);
      ctx.lineTo(164, 68);
      ctx.closePath();
      ctx.fill();

      // Crisp bright snow ridge accent
      ctx.fillStyle = isNight ? '#C8DCF2' : '#FFFFFF';
      ctx.fillRect(158, 23, 3, 5);
      ctx.fillRect(156, 28, 4, 6);
      ctx.fillRect(152, 34, 5, 8);

      // 5. Rolling snowy valley slopes
      ctx.fillStyle = isNight ? '#96B0CE' : '#EBF5FD';
      ctx.fillRect(0, 108, W, 80);

      // Subtle snow contour shadows
      ctx.fillStyle = isNight ? '#7692B8' : '#CFE4F6';
      ctx.fillRect(0, 116, 130, 8);
      ctx.fillRect(190, 122, 130, 10);
      ctx.fillRect(40, 146, 240, 6);

      // 6. Evergreen pine silhouettes along valley edge
      const treeColor = isNight ? '#16283B' : '#1E3C4C';
      const treePositions = [18, 30, 44, 78, 92, 230, 244, 258, 294, 308];
      treePositions.forEach((tx, idx) => {
        drawPineTree(ctx, tx, 116 + (idx % 3) * 3, 14 + (idx % 3) * 4, treeColor);
      });

      // 7. Turning Alpine Ferris Wheel in the valley
      drawFerrisWheel(ctx, 160, 115, 13, tick);

      // 8. Cozy Snowy Timber Chalets on left & right hillsides
      drawChalet(ctx, 18, 124, 24, 15, isNight || isDusk, tick);
      drawChalet(ctx, 50, 131, 18, 12, isNight || isDusk, tick + 18);
      drawChalet(ctx, 250, 126, 22, 14, isNight || isDusk, tick + 7);
      drawChalet(ctx, 280, 133, 22, 13, isNight || isDusk, tick + 25);

      // 9. Foreground snowy wooden bridge / romantic promenade
      ctx.fillStyle = isNight ? '#607B9F' : '#C2DCF2';
      ctx.fillRect(0, 154, W, 34);
      ctx.fillStyle = isNight ? '#829EC2' : '#F4FAFF';
      ctx.fillRect(0, 154, W, 3);

      // Wooden bridge railings & warm alpine string lanterns
      ctx.fillStyle = '#5E3216';
      ctx.fillRect(58, 159, 204, 3);
      ctx.fillRect(58, 174, 204, 4);
      for (let px = 64; px <= 256; px += 24) {
        ctx.fillStyle = '#47230D';
        ctx.fillRect(px, 152, 3, 25);
        // Tiny golden lantern on alternating posts
        if (px % 48 === 16) {
          ctx.fillStyle = '#FFD166';
          ctx.fillRect(px, 150, 3, 3);
          ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
          ctx.fillRect(px - 2, 148, 7, 7);
        }
      }

      // 10. Two Cute Pixel Characters walking closer together!
      const c = currentClosenessRef.current;
      const boyX = lerp(96, 152, c);
      const girlX = lerp(224, 168, c);
      const celebrating = activeStage === 'CELEBRATION';

      drawCharacter(ctx, boyX, 174, 'sender', true, celebrating, tick);
      drawCharacter(ctx, girlX, 174, 'crush', false, celebrating, tick);

      // Floating glowing heart right between them once close enough!
      if (c > 0.72 || celebrating) {
        const pulseY = 148 + Math.sin(tick * 0.12) * 2;
        drawPixelHeart(ctx, 160, pulseY, '#FF5C7C', celebrating ? 2 : 1);
      }

      // 11. Celebration Fireworks
      if (celebrating && !prefersReduced && Math.floor(tick) % 32 === 0) {
        spawnFirework();
      }
      for (let i = fireworksRef.current.length - 1; i >= 0; i--) {
        const p = fireworksRef.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.015;
        p.life += 1;
        if (p.life >= p.maxLife) {
          fireworksRef.current.splice(i, 1);
          continue;
        }
        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
        ctx.globalAlpha = 1;
      }

      // 12. Floating tapped/celebration pixel hearts
      for (let i = heartsRef.current.length - 1; i >= 0; i--) {
        const h = heartsRef.current[i];
        h.x += h.vx + Math.sin(h.life * 0.1) * 0.18;
        h.y += h.vy;
        h.life += 1;
        if (h.life >= h.maxLife) {
          heartsRef.current.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, 1 - h.life / h.maxLife);
        drawPixelHeart(ctx, h.x, h.y, h.color, 1);
        ctx.globalAlpha = 1;
      }

      // 13. Gently falling pixel snowflakes
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      for (const s of snow) {
        if (!prefersReduced) {
          s.y += s.speedY;
          s.x += s.drift + Math.sin(tick * 0.02 + s.y * 0.05) * 0.12;
          if (s.y > H) {
            s.y = -2;
            s.x = Math.random() * W;
          }
          if (s.x < 0) s.x = W;
          if (s.x > W) s.x = 0;
        }
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasTap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    for (let i = 0; i < 5; i++) {
      heartsRef.current.push({
        x: px + (Math.random() - 0.5) * 14,
        y: py + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -0.45 - Math.random() * 0.55,
        life: 0,
        maxLife: 45 + Math.random() * 25,
        color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
      });
    }
  };

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      onClick={handleCanvasTap}
      aria-label="Animated pixel-art alpine winter village with two characters walking closer together in the snow"
      className={`pixel-canvas block w-full h-full cursor-pointer select-none ${className}`}
    />
  );
};
