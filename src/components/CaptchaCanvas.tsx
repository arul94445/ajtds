import { useEffect, useRef } from 'react';

interface CaptchaCanvasProps {
  code: string;
}

export function CaptchaCanvas({ code }: CaptchaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#f1f5f9');
    bg.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle distortion lines
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(15, 42, 82, 0.22)' : 'rgba(217, 119, 6, 0.28)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(Math.random() * width, Math.random() * height);
      ctx.bezierCurveTo(
        Math.random() * width,
        Math.random() * height,
        Math.random() * width,
        Math.random() * height,
        Math.random() * width,
        Math.random() * height
      );
      ctx.stroke();
    }

    // Light speckles
    for (let i = 0; i < 38; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(217, 119, 6, 0.3)' : 'rgba(15, 42, 82, 0.2)';
      ctx.beginPath();
      ctx.arc(Math.random() * width, Math.random() * height, 1 + Math.random(), 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw 6 characters with subtle rotation and color variation
    const charColors = ['#0f2a52', '#153668', '#9a3412', '#1e3a8a', '#334155'];
    const step = width / (code.length + 1);
    for (let i = 0; i < code.length; i++) {
      const ch = code[i];
      ctx.save();
      const x = step * (i + 1) + (Math.random() * 4 - 2);
      const y = height / 2 + 8 + (Math.random() * 5 - 2.5);
      ctx.translate(x, y);
      ctx.rotate((Math.random() - 0.5) * 0.32);
      ctx.font = 'bold 22px "JetBrains Mono", monospace';
      ctx.fillStyle = charColors[i % charColors.length];
      ctx.textAlign = 'center';
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
  }, [code]);

  return (
    <canvas
      ref={canvasRef}
      width={176}
      height={46}
      data-testid="captcha-canvas"
      data-code-length={code.length}
      aria-label="Security verification captcha image"
      className="rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-100 shrink-0 select-none"
    />
  );
}
