import { Pause, Play, Square, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';
import { useSimulationStore } from '@/stores/simulationStore';
import type { Agent } from '@/types';
import './NeuronCanvas.css';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Connection {
  from: string;
  to: string;
  progress: number;
}

export function NeuronCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const connectionsRef = useRef<Connection[]>([]);
  const timeRef = useRef<number>(0);
  const zoomRef = useRef<number>(1);
  const panRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });

  const {
    currentSimulation,
    isRunning,
    isPaused,
    pauseSimulation,
    resumeSimulation,
    stopSimulation,
  } = useSimulationStore();

  const spawnParticles = useCallback((x: number, y: number, color: string, count: number = 8) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const speed = 2 + Math.random() * 3;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        maxLife: 1,
        color,
      });
    }
  }, []);

  const drawAgent = useCallback((ctx: CanvasRenderingContext2D, agent: Agent, time: number) => {
    const {
      position: { x, y },
      color,
      status,
      label,
    } = agent;
    const radius = status === 'thinking' ? 18 : 14;

    ctx.save();

    if (status === 'thinking') {
      const pulse = Math.sin(time * 0.1) * 0.3 + 0.7;
      ctx.shadowColor = color;
      ctx.shadowBlur = 30 * pulse;
    } else {
      ctx.shadowColor = color;
      ctx.shadowBlur = 15;
    }

    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(0.7, color);
    gradient.addColorStop(1, 'transparent');

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, radius * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + radius + 14);

    ctx.restore();
  }, []);

  const drawConnection = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      from: { x: number; y: number },
      to: { x: number; y: number },
      progress: number,
      color: string,
    ) => {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      const midX = (from.x + to.x) / 2;
      const midY = (from.y + to.y) / 2;

      const offset = dist * 0.2 * Math.sin(timeRef.current * 0.02);
      const controlX = midX + (dy / dist) * offset;
      const controlY = midY - (dx / dist) * offset;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2 * progress;
      ctx.globalAlpha = 0.3 * progress;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -timeRef.current * 0.5;

      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo(controlX, controlY, to.x, to.y);
      ctx.stroke();

      const particleX = from.x + (to.x - from.x) * progress;
      const particleY = from.y + (to.y - from.y) * progress;

      ctx.beginPath();
      ctx.arc(particleX, particleY, 3, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = 1;
      ctx.fill();

      ctx.restore();
    },
    [],
  );

  const drawParticles = useCallback((ctx: CanvasRenderingContext2D) => {
    particlesRef.current = particlesRef.current.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= 0.02;

      if (p.life <= 0) return false;

      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4 * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      return true;
    });
  }, []);

  const drawBackground = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      const gradient = ctx.createRadialGradient(
        width / 2,
        height / 2,
        0,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.7,
      );
      gradient.addColorStop(0, '#0d0d14');
      gradient.addColorStop(1, '#06060a');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(30, 30, 46, 0.5)';
      ctx.lineWidth = 1;
      const gridSize = 50;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    },
    [],
  );

  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !currentSimulation) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = container.getBoundingClientRect();
    canvas.width = width;
    canvas.height = height;

    timeRef.current += 1;

    ctx.save();
    ctx.translate(panRef.current.x, panRef.current.y);
    ctx.scale(zoomRef.current, zoomRef.current);

    drawBackground(ctx, width, height);

    const agents = currentSimulation.agents;
    connectionsRef.current.forEach((conn) => {
      const fromAgent = agents.find((a) => a.id === conn.from);
      const toAgent = agents.find((a) => a.id === conn.to);
      if (fromAgent && toAgent) {
        conn.progress = Math.min(1, conn.progress + 0.02);
        drawConnection(ctx, fromAgent.position, toAgent.position, conn.progress, fromAgent.color);
      }
    });

    agents.forEach((agent) => drawAgent(ctx, agent, timeRef.current));

    drawParticles(ctx);

    ctx.restore();

    animationRef.current = requestAnimationFrame(animate);
  }, [
    currentSimulation,
    isRunning,
    isPaused,
    drawBackground,
    drawAgent,
    drawConnection,
    drawParticles,
    spawnParticles,
  ]);

  useEffect(() => {
    animate();
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [animate]);

  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastMouseRef.current.x;
    const dy = e.clientY - lastMouseRef.current.y;
    panRef.current.x += dx;
    panRef.current.y += dy;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    zoomRef.current = Math.max(0.3, Math.min(3, zoomRef.current * delta));
  };

  const handleZoomIn = () => {
    zoomRef.current = Math.min(3, zoomRef.current * 1.2);
  };

  const handleZoomOut = () => {
    zoomRef.current = Math.max(0.3, zoomRef.current * 0.8);
  };

  const handleResetView = () => {
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
  };

  return (
    <div className="neuron-canvas-container" ref={containerRef}>
      <canvas
        ref={canvasRef}
        className="neuron-canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      />

      <div className="canvas-controls">
        <button onClick={handleZoomIn} title="Zoom In">
          <ZoomIn size={18} />
        </button>
        <button onClick={handleZoomOut} title="Zoom Out">
          <ZoomOut size={18} />
        </button>
        <button onClick={handleResetView} title="Reset View">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
          </svg>
        </button>
      </div>

      <div className="canvas-controls simulation-controls">
        {isRunning ? (
          isPaused ? (
            <button className="control-btn play" onClick={resumeSimulation} title="Resume">
              <Play size={20} />
            </button>
          ) : (
            <button className="control-btn pause" onClick={pauseSimulation} title="Pause">
              <Pause size={20} />
            </button>
          )
        ) : null}
        <button className="control-btn stop" onClick={stopSimulation} title="Stop">
          <Square size={20} />
        </button>
      </div>

      <div className="canvas-legend">
        <div className="legend-item">
          <span className="legend-dot idle" />
          <span>Idle</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot thinking" />
          <span>Thinking</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot communicating" />
          <span>Communicating</span>
        </div>
      </div>
    </div>
  );
}
