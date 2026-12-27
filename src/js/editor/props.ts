/** Meme props drawn in code, so they stay sharp at any size. Each one is drawn 100 units wide. */

export interface Prop {
  id: string;
  name: string;
  /** Height for a width of 100. */
  height: number;
  /** Width when first added, in document units. */
  size: number;
  draw(ctx: CanvasRenderingContext2D): void;
}

type Ctx = CanvasRenderingContext2D;

function shape(ctx: Ctx, d: string, fill: string, line = '', width = 0): void {
  const path = new Path2D(d);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(path);
  }
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke(path);
  }
}

function disc(ctx: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient, line = '', width = 0): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function glow(ctx: Ctx, x: number, y: number, r: number, stops: [number, string][]): CanvasGradient {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  return gradient;
}

const SHADES = [
  '##########################',
  '##########################',
  '..##w#w#####..##w#w#####..',
  '..###w#w####..###w#w####..',
  '...###w#w##....###w#w##...',
  '....######......######....'
];

const GOLD = '#ffc81e';
const GOLD_EDGE = '#8a5a00';

export const PROPS: Prop[] = [
  {
    id: 'shades',
    name: 'Deal with it',
    height: (100 * 6) / 26,
    size: 420,
    draw(ctx) {
      const px = 100 / 26;
      SHADES.forEach((row, y) =>
        [...row].forEach((mark, x) => {
          if (mark !== '.') {
            ctx.fillStyle = mark === '#' ? '#000000' : '#ffffff';
            // A hair of overlap hides seams between neighbouring squares.
            ctx.fillRect(x * px, y * px, px + 0.15, px + 0.15);
          }
        })
      );
    }
  },
  {
    id: 'laser',
    name: 'Laser eyes',
    height: 60,
    size: 340,
    draw(ctx) {
      ctx.save();
      ctx.translate(50, 30);
      ctx.save();
      ctx.scale(1, 0.13);
      disc(ctx, 0, 0, 50, glow(ctx, 0, 0, 50, [[0, 'rgba(255,60,40,1)'], [0.4, 'rgba(255,0,0,0.75)'], [1, 'rgba(255,0,0,0)']])); // prettier-ignore
      ctx.restore();
      disc(ctx, 0, 0, 30, glow(ctx, 0, 0, 30, [[0, 'rgba(255,90,60,1)'], [0.35, 'rgba(255,0,0,0.8)'], [1, 'rgba(255,0,0,0)']])); // prettier-ignore
      disc(
        ctx,
        0,
        0,
        9,
        glow(ctx, 0, 0, 9, [
          [0, '#ffffff'],
          [0.55, '#ffe9e0'],
          [1, 'rgba(255,150,120,0)']
        ])
      );
      ctx.restore();
    }
  },
  {
    id: 'crown',
    name: 'Crown',
    height: 70,
    size: 320,
    draw(ctx) {
      shape(ctx, 'M9 64L4 18L28 38L50 7L72 38L96 18L91 64Z', GOLD, GOLD_EDGE, 3);
      shape(ctx, 'M8 53H92L91 64H9Z', '#ffe07a', GOLD_EDGE, 2);
      disc(ctx, 4.5, 16, 4, '#e3122f', GOLD_EDGE, 1.5);
      disc(ctx, 50, 7, 5, '#e3122f', GOLD_EDGE, 1.5);
      disc(ctx, 95.5, 16, 4, '#e3122f', GOLD_EDGE, 1.5);
      [25, 50, 75].forEach((x, i) => disc(ctx, x, 58.5, 3.4, i === 1 ? '#0a66ff' : '#19b36b'));
    }
  },
  {
    id: 'chain',
    name: 'Gold chain',
    height: 92,
    size: 380,
    draw(ctx) {
      for (let i = 0; i <= 24; i++) {
        const t = i / 12 - 1;
        disc(ctx, 50 + t * 44, 6 + (1 - t * t) * 54, 4, GOLD, GOLD_EDGE, 1.4);
      }
      disc(ctx, 50, 74, 16, GOLD, GOLD_EDGE, 2.4);
      disc(ctx, 50, 74, 12, '#ffe07a');
      shape(ctx, 'M56 68C53 64 44 65 45 70C46 75 55 73 56 78C57 83 47 84 44 80M50 62V86', '', GOLD_EDGE, 3);
    }
  },
  {
    id: 'hat',
    name: 'Party hat',
    height: 112,
    size: 220,
    draw(ctx) {
      shape(ctx, 'M50 12L90 104Q50 116 10 104Z', '#ff2d78');
      shape(ctx, 'M41 32.700L59 32.700L67 51L33 51ZM25 69.500L75 69.500L83 88L17 88Z', '#ffd60a');
      shape(ctx, 'M50 12L90 104Q50 116 10 104Z', '', '#7a0d38', 3);
      [0, 1, 2, 3, 4, 5, 6].forEach(i =>
        disc(ctx, 50 + Math.cos(i * 0.9) * 6, 12 + Math.sin(i * 0.9) * 6, 5, '#59c8ff')
      );
    }
  },
  {
    id: 'wig',
    name: 'Clown wig',
    height: 74,
    size: 460,
    draw(ctx) {
      const curls: [number, number, number][] = [[14, 50, 13], [10, 34, 10], [21, 24, 12], [22, 40, 11], [35, 15, 11], [50, 12, 11], [65, 15, 11], [79, 24, 12], [78, 40, 11], [90, 34, 10], [86, 50, 13], [17, 62, 10], [83, 62, 10]]; // prettier-ignore
      curls.forEach(([x, y, r], i) => disc(ctx, x, y, r, ['#ff4d3d', '#ff7a00', '#ffb300'][i % 3]!, 'rgba(120,30,0,0.35)', 1.2)); // prettier-ignore
    }
  },
  {
    id: 'nose',
    name: 'Clown nose',
    height: 100,
    size: 120,
    draw(ctx) {
      const ball = ctx.createRadialGradient(36, 32, 4, 50, 50, 48);
      ball.addColorStop(0, '#ff9a8a');
      ball.addColorStop(0.3, '#f5261a');
      ball.addColorStop(1, '#9c0610');
      disc(ctx, 50, 50, 47, ball);
    }
  },
  {
    id: 'googly',
    name: 'Googly eyes',
    height: 50,
    size: 260,
    draw(ctx) {
      disc(ctx, 25, 25, 22.5, '#ffffff', '#111111', 2.5);
      disc(ctx, 75, 25, 22.5, '#ffffff', '#111111', 2.5);
      disc(ctx, 31, 32, 10.5, '#111111');
      disc(ctx, 68, 20, 10.5, '#111111');
    }
  },
  {
    id: 'tears',
    name: 'Crying',
    height: 105,
    size: 260,
    draw(ctx) {
      const stream = (flip: number) => {
        ctx.save();
        ctx.translate(50, 0);
        ctx.scale(flip, 1);
        shape(
          ctx,
          'M17 3Q29 9 41 3Q45 40 47 74Q50 98 35 101Q17 103 18 82Q20 44 17 3Z',
          'rgba(70,170,255,0.82)',
          '#1d72c9',
          2
        );
        shape(ctx, 'M24 14Q25 50 24 80M33 16Q36 48 37 72', '', 'rgba(255,255,255,0.85)', 3);
        ctx.restore();
      };
      stream(1);
      stream(-1);
    }
  },
  {
    id: 'sweat',
    name: 'Sweat drop',
    height: 140,
    size: 90,
    draw(ctx) {
      shape(ctx, 'M50 5C62 42 94 66 94 95A44 41 0 0 1 6 95C6 66 38 42 50 5Z', '#6cc5ff', '#1d72c9', 5);
      shape(ctx, 'M25 92Q24 114 42 121', '', '#ffffff', 8);
    }
  },
  {
    id: 'vein',
    name: 'Anger mark',
    height: 100,
    size: 130,
    draw(ctx) {
      const mark = 'M40 8Q42 40 8 40M60 8Q58 40 92 40M40 92Q42 60 8 60M60 92Q58 60 92 60';
      shape(ctx, mark, '', '#ffffff', 19);
      shape(ctx, mark, '', '#e3122f', 11);
    }
  },
  {
    id: 'mustache',
    name: 'Mustache',
    height: 36,
    size: 240,
    draw(ctx) {
      shape(ctx, 'M50 10C42 0 28 2 22 12C16 22 8 22 2 16C5 32 24 37 37 31C44 28 48 23 50 18C52 23 56 28 63 31C76 37 95 32 98 16C92 22 84 22 78 12C72 2 58 0 50 10Z', '#1d120c'); // prettier-ignore
    }
  },
  {
    id: 'monocle',
    name: 'Monocle',
    height: 150,
    size: 150,
    draw(ctx) {
      shape(ctx, 'M88 62C104 96 84 118 90 146', '', GOLD_EDGE, 4);
      disc(ctx, 48, 48, 41, 'rgba(210,235,255,0.35)', GOLD_EDGE, 11);
      ctx.beginPath();
      ctx.arc(48, 48, 41, 0, Math.PI * 2);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 7;
      ctx.stroke();
      shape(ctx, 'M26 44Q30 28 45 24', '', 'rgba(255,255,255,0.9)', 5);
    }
  },
  {
    id: 'halo',
    name: 'Halo',
    height: 38,
    size: 320,
    draw(ctx) {
      (
        [
          [17, 'rgba(255,225,90,0.25)'],
          [11, 'rgba(255,220,70,0.55)'],
          [6, '#fff3b0']
        ] as const
      ).forEach(([width, color]) => {
        // prettier-ignore
        ctx.beginPath();
        ctx.ellipse(50, 19, 40, 10, 0, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      });
    }
  },
  {
    id: 'horns',
    name: 'Devil horns',
    height: 52,
    size: 340,
    draw(ctx) {
      shape(ctx, 'M22 50C4 44 0 20 8 2C12 20 24 26 38 34Z', '#c8001e', '#5a000d', 2.5);
      shape(ctx, 'M78 50C96 44 100 20 92 2C88 20 76 26 62 34Z', '#c8001e', '#5a000d', 2.5);
    }
  },
  {
    id: 'ears',
    name: 'Cat ears',
    height: 46,
    size: 380,
    draw(ctx) {
      shape(ctx, 'M4 44L10 3Q26 12 37 31ZM96 44L90 3Q74 12 63 31Z', '#20222b', '#000000', 2);
      shape(ctx, 'M11 36L14 13Q23 19 29 29ZM89 36L86 13Q77 19 71 29Z', '#ff9fc0');
    }
  },
  {
    id: 'burst',
    name: 'Pow',
    height: 80,
    size: 460,
    draw(ctx) {
      const star = (rx: number, ry: number) =>
        Array.from({ length: 24 }, (_, i) => {
          const reach = i % 2 ? 0.68 : i % 4 ? 0.88 : 1;
          const a = (i * Math.PI) / 12;
          return `${i ? 'L' : 'M'}${50 + Math.cos(a) * rx * reach} ${40 + Math.sin(a) * ry * reach}`;
        }).join('') + 'Z';
      shape(ctx, star(48, 38), '#e3122f', '#111111', 2.5);
      shape(ctx, star(37, 29), '#ffd60a', '#111111', 1.8);
    }
  },
  {
    id: 'lines',
    name: 'Speed lines',
    height: 100,
    size: 1000,
    draw(ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.88)';
      for (let i = 0; i < 64; i++) {
        const a = (i * Math.PI) / 32;
        const spread = 0.012 + ((i * 7) % 5) * 0.007;
        const inner = 33 + ((i * 13) % 7) * 2.2;
        // Ends are placed on the square's edge, so nothing spills outside the prop.
        const edge = (angle: number) => 50 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
        ctx.beginPath();
        ctx.moveTo(50 + Math.cos(a) * inner, 50 + Math.sin(a) * inner);
        [a - spread, a + spread].forEach(b => ctx.lineTo(50 + Math.cos(b) * edge(b), 50 + Math.sin(b) * edge(b)));
        ctx.fill();
      }
    }
  }
];

export const findProp = (id: string): Prop | undefined => PROPS.find(p => p.id === id);
