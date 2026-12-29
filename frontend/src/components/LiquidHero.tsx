import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { GradientWaves } from './GradientWaves';

interface Ripple {
  x: number;
  y: number;
  born: number;
  phase: number;
}

const VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;
uniform vec2 u_res;
uniform float u_time;
uniform int u_count;
uniform vec4 u_ripples[64];

void main() {
  vec2 px = vec2(v_uv.x, 1.0 - v_uv.y) * u_res;
  float field = 0.0;
  for (int i = 0; i < 64; i++) {
    if (i >= u_count) break;
    vec4 r = u_ripples[i];
    float age = u_time - r.z;
    if (age < 0.0 || age > 2.6) continue;
    float radius = (190.0 + 110.0 * (1.0 - exp(-age / 0.9)));
    float d = length(px - r.xy) / max(radius, 1.0);
    if (d < 1.0) {
      float angle = atan(px.y - r.y, px.x - r.x) + r.w + age * 0.5;
      float warp = 1.0 + 0.07 * sin(3.0 * angle) + 0.05 * sin(5.0 * angle + 1.7);
      float k = smoothstep(1.0, 0.35, d * warp);
      float strength = 0.42 * exp(-age / 0.45) * (1.0 - smoothstep(2.0, 2.6, age));
      field += k * strength;
    }
  }
  vec2 shift = vec2(sin(6.28318 * field), cos(6.28318 * field)) * field * 0.045;
  vec2 uv = clamp(v_uv + shift, 0.0, 1.0);
  float band = smoothstep(0.0, 1.0, uv.x * 0.65 + uv.y * 0.35);
  vec3 base = mix(vec3(0.02, 0.04, 0.08), vec3(0.05, 0.16, 0.28), band);
  vec3 cyan = vec3(0.13, 0.82, 0.93) * clamp(field * 0.55, 0.0, 0.65);
  fragColor = vec4(base + cyan, 1.0);
}`;

export function LiquidHero({
  featured,
}: {
  featured: Array<{ slug: string; title: string; category?: string; cover_image_url?: string | null }>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: false });
    if (!gl || reduced) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const ripples: Ripple[] = [];
    let lastMove = 0;
    let phaseSeed = 0;
    const start = performance.now();

    const drop = (clientX: number, clientY: number) => {
      const now = performance.now();
      if (now - lastMove < 15) return;
      lastMove = now;
      const rect = canvas.getBoundingClientRect();
      phaseSeed += 2.4;
      ripples.push({
        x: clientX - rect.left,
        y: clientY - rect.top,
        born: (now - start) / 1000,
        phase: phaseSeed,
      });
      if (ripples.length > 64) ripples.shift();
    };

    const onPointerMove = (e: PointerEvent) => drop(e.clientX, e.clientY);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const sweepTimer = window.setTimeout(() => {
      const rect = canvas.getBoundingClientRect();
      [0.2, 0.5, 0.8].forEach((p, idx) => {
        window.setTimeout(() => drop(rect.left + rect.width * p, rect.top + rect.height * 0.5), idx * 220);
      });
    }, 600);

    let raf = 0;
    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.min(canvas.clientWidth * dpr, 3000);
      const h = canvas.clientHeight * dpr;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);

      const nowSec = (performance.now() - start) / 1000;
      const active = ripples.filter((r) => nowSec - r.born <= 2.6);
      ripples.length = 0;
      ripples.push(...active);

      const arr = new Float32Array(64 * 4);
      active.forEach((r, i) => {
        arr[i * 4] = r.x * dpr;
        arr[i * 4 + 1] = r.y * dpr;
        arr[i * 4 + 2] = r.born;
        arr[i * 4 + 3] = r.phase;
      });

      gl.uniform2f(gl.getUniformLocation(prog, 'u_res'), w, h);
      gl.uniform1f(gl.getUniformLocation(prog, 'u_time'), nowSec);
      gl.uniform1i(gl.getUniformLocation(prog, 'u_count'), active.length);
      gl.uniform4fv(gl.getUniformLocation(prog, 'u_ripples'), arr);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      clearTimeout(sweepTimer);
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <section className="relative min-h-[88svh] flex flex-col justify-between overflow-hidden drafting-grid border-b border-cyan-500/15">
      <GradientWaves className="absolute inset-0 w-full h-full opacity-50" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-75" aria-hidden="true" />
      <svg className="pointer-events-none absolute inset-0 w-full h-full opacity-25" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
        <circle cx="720" cy="450" r="320" fill="none" stroke="#22d3ee" strokeDasharray="6 6" strokeWidth="1" />
        <line x1="720" y1="0" x2="720" y2="900" stroke="#38bdf8" strokeDasharray="4 8" strokeWidth="0.75" />
        <line x1="0" y1="450" x2="1440" y2="450" stroke="#38bdf8" strokeDasharray="4 8" strokeWidth="0.75" />
      </svg>
      <div className="relative z-10 max-w-6xl mx-auto w-full px-6 pt-28 pb-14">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/85 mb-4">
          Embedded Systems · ESP32 / ESP32-S3 · Hardware Lab
        </p>
        <h1 className="text-5xl sm:text-7xl font-semibold tracking-tight text-white max-w-4xl">DEV LABS</h1>
        <p className="mt-3 text-xl sm:text-2xl text-cyan-100/90 font-light">Exploring Electronics, Building Ideas</p>
        <p className="mt-6 max-w-2xl text-slate-300 leading-relaxed">
          Debargha Pal’s hardware laboratory — practical prototypes, voice-enabled assistants,
          display/sensor integration, and multi-channel automation.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link to="/projects" className="px-6 py-3 rounded-lg bg-cyan-400 text-slate-950 font-medium hover:bg-cyan-300 transition">
            Explore Projects
          </Link>
          <Link to="/contact" className="px-6 py-3 rounded-lg glass-panel text-white hover:border-cyan-400/50 transition">
            Contact Me
          </Link>
        </div>
        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-5">
          {featured.slice(0, 3).map((item) => (
            <Link key={item.slug} to={`/projects/${item.slug}`} className="group glass-panel rounded-xl overflow-hidden hover:border-cyan-400/45 transition">
              <div className="aspect-[16/10] bg-slate-950 overflow-hidden">
                {item.cover_image_url ? (
                  <img src={item.cover_image_url} alt={item.title} loading="lazy" className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-[1.03] transition duration-500" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs tracking-widest text-cyan-300/60 uppercase">Published Build Log</div>
                )}
              </div>
              <div className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-cyan-400/80">{item.category || 'Hardware'}</div>
                  <div className="font-medium text-white mt-0.5">{item.title}</div>
                </div>
                <span className="text-cyan-300 text-sm">→</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
