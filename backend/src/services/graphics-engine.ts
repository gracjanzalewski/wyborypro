import { createCanvas, type Canvas } from '@napi-rs/canvas';
import sharp from 'sharp';
import { spawn } from 'child_process';
import { nanoid } from 'nanoid';
import * as fs from 'fs/promises';
import * as path from 'path';
import type {
  BarChartOptions,
  PieChartOptions,
  HemicycleOptions,
  SeatAllocation,
} from '../../../shared/types';

type Ctx = ReturnType<Canvas['getContext']>;

interface PartyResult {
  partyId: string;
  partyName: string;
  shortName: string;
  color: string;
  percentage: number;
}

const COLORS = {
  background: '#FFFBF5',
  cardBg: '#FFFFFF',
  text: '#1A1A1A',
  textSecondary: '#4A4A4A',
  textMuted: '#8A8A8A',
  border: '#1A1A1A',
  shadow: '#1A1A1A',
  accent: '#DC2626',
  accentLight: '#FEE2E2',
  threshold: '#DC2626',
  gridLine: '#E5E5E5',
};

// Animation configuration
export interface AnimationOptions {
  fps: number;          // Frames per second (30 or 60)
  duration: number;     // Duration in seconds
  easing: 'linear' | 'easeOut' | 'easeOutBounce' | 'snap';
  format: 'mp4' | 'webm';
  stagger: number;      // Delay between each bar (in seconds)
}

function applyEasing(t: number, type: AnimationOptions['easing']): number {
  switch (type) {
    case 'linear':
      return t;
    case 'easeOut':
      return 1 - Math.pow(1 - t, 3);
    case 'easeOutBounce':
      if (t < 1 / 2.75) {
        return 7.5625 * t * t;
      } else if (t < 2 / 2.75) {
        t -= 1.5 / 2.75;
        return 7.5625 * t * t + 0.75;
      } else if (t < 2.5 / 2.75) {
        t -= 2.25 / 2.75;
        return 7.5625 * t * t + 0.9375;
      } else {
        t -= 2.625 / 2.75;
        return 7.5625 * t * t + 0.984375;
      }
    case 'snap':
      return t < 0.3 ? 0 : Math.min(1, (t - 0.3) / 0.4);
    default:
      return t;
  }
}

function drawShadowBox(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  height: number,
  shadowOffset = 4,
  borderRadius = 0,
  fillColor = COLORS.cardBg
) {
  // Shadow
  ctx.fillStyle = COLORS.shadow;
  if (borderRadius > 0) {
    ctx.beginPath();
    ctx.roundRect(x + shadowOffset, y + shadowOffset, width, height, borderRadius);
    ctx.fill();
  } else {
    ctx.fillRect(x + shadowOffset, y + shadowOffset, width, height);
  }

  // Main box
  ctx.fillStyle = fillColor;
  if (borderRadius > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, borderRadius);
    ctx.fill();
  } else {
    ctx.fillRect(x, y, width, height);
  }

  // Border
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 2;
  if (borderRadius > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, borderRadius);
    ctx.stroke();
  } else {
    ctx.strokeRect(x, y, width, height);
  }
}

function drawBar(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  shadowOffset = 3
) {
  // Shadow
  ctx.fillStyle = COLORS.shadow;
  ctx.fillRect(x + shadowOffset, y + shadowOffset, width, height);

  // Main bar
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);

  // Border
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, height);
}

export async function generateBarChart(
  results: PartyResult[],
  options: BarChartOptions & {
    pollsterName?: string;
    date?: string;
    sampleSize?: number | null;
    fieldworkStart?: string | null;
    fieldworkEnd?: string | null;
  }
): Promise<Buffer> {
  const width = options.width ?? 1200;
  const height = options.height ?? 675;
  const format = options.format ?? 'png';
  const quality = options.quality ?? 90;
  const showThreshold = options.showThreshold ?? true;
  const showWatermark = options.showWatermark ?? true;
  const title = options.title;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Background with subtle pattern
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, width, height);

  // Add subtle grid pattern
  ctx.strokeStyle = '#F0EBE3';
  ctx.lineWidth = 1;
  for (let i = 0; i < width; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, height);
    ctx.stroke();
  }
  for (let i = 0; i < height; i += 20) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(width, i);
    ctx.stroke();
  }

  const sortedResults = [...results]
    .filter((r) => r.partyId !== 'niezdecydowani')
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 8);

  const padding = 50;
  const headerHeight = 100;
  const footerHeight = 80;
  const chartTop = headerHeight;
  const chartBottom = height - footerHeight;
  const chartHeight = chartBottom - chartTop - 60;
  const chartLeft = padding + 40;
  const chartRight = width - padding;
  const chartWidth = chartRight - chartLeft;

  drawShadowBox(ctx, padding, 20, width - padding * 2, 70, 6, 0, COLORS.cardBg);

  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title || 'SONDAŻ POPARCIA', padding + 20, 55);

  if (options.pollsterName) {
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(options.pollsterName.toUpperCase(), width - padding - 20, 45);

    const infoParts: string[] = [];

    if (options.fieldworkStart && options.fieldworkEnd) {
      infoParts.push(`${options.fieldworkStart} – ${options.fieldworkEnd}`);
    } else if (options.fieldworkStart || options.fieldworkEnd) {
      infoParts.push(options.fieldworkStart || options.fieldworkEnd || '');
    } else if (options.date) {
      infoParts.push(options.date);
    }

    if (options.sampleSize) {
      infoParts.push(`n=${options.sampleSize.toLocaleString('pl-PL')}`);
    }

    if (infoParts.length > 0) {
      ctx.fillStyle = COLORS.textSecondary;
      ctx.font = '14px system-ui, -apple-system, sans-serif';
      ctx.fillText(infoParts.join('  •  '), width - padding - 20, 68);
    }
  }

  const maxPercentage = Math.max(...sortedResults.map((r) => r.percentage), 40);
  const barWidth = Math.min(80, (chartWidth - 40) / sortedResults.length - 15);
  const barSpacing = (chartWidth - barWidth * sortedResults.length) / (sortedResults.length + 1);

  ctx.fillStyle = COLORS.textMuted;
  ctx.font = '12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';

  for (let pct = 0; pct <= maxPercentage; pct += 10) {
    const y = chartBottom - 40 - (pct / maxPercentage) * chartHeight;
    ctx.fillText(`${pct}%`, chartLeft - 10, y + 4);

    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(chartLeft, y);
    ctx.lineTo(chartRight, y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  sortedResults.forEach((result, index) => {
    const x = chartLeft + barSpacing + index * (barWidth + barSpacing);
    const barHeightPx = (result.percentage / maxPercentage) * chartHeight;
    const y = chartBottom - 40 - barHeightPx;

    drawBar(ctx, x, y, barWidth, barHeightPx, result.color, 4);

    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(result.shortName, x + barWidth / 2, chartBottom - 15);

    ctx.fillStyle = result.color;
    ctx.beginPath();
    ctx.arc(x + barWidth / 2, chartBottom + 5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  sortedResults.forEach((result, index) => {
    const x = chartLeft + barSpacing + index * (barWidth + barSpacing);
    const barHeightPx = (result.percentage / maxPercentage) * chartHeight;
    const y = chartBottom - 40 - barHeightPx;

    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${result.percentage.toFixed(1)}%`, x + barWidth / 2, y - 12);
  });

  if (showThreshold) {
    const thresholdY = chartBottom - 40 - (5 / maxPercentage) * chartHeight;
    ctx.strokeStyle = COLORS.threshold;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.moveTo(chartLeft, thresholdY);
    ctx.lineTo(chartRight - 70, thresholdY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = COLORS.threshold;
    ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('PRÓG 5%', chartRight - 5, thresholdY - 6);
  }

  if (showWatermark) {
    const watermarkY = height - 25;

    ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
    const textWidth = ctx.measureText('wybory.pro').width;

    const textX = width - padding - 18 - 8 - textWidth; 

    ctx.fillStyle = COLORS.textMuted;
    ctx.textAlign = 'left';
    ctx.fillText('wybory.pro', textX, watermarkY);

    const flagWidth = 18;
    const flagHeight = 12;
    const flagX = textX + textWidth + 8; 
    const flagY = watermarkY - flagHeight + 2;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(flagX, flagY, flagWidth, flagHeight / 2);
    ctx.fillStyle = COLORS.accent;
    ctx.fillRect(flagX, flagY + flagHeight / 2, flagWidth, flagHeight / 2);
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(flagX, flagY, flagWidth, flagHeight);
  }

  return convertToFormat(canvas, format, quality);
}

export async function generateAnimatedBarChart(
  results: PartyResult[],
  options: {
    width?: number;
    height?: number;
    fps?: number;
    duration?: number;
    easing?: AnimationOptions['easing'];
    format?: 'mp4' | 'webm';
    stagger?: number;
    showThreshold?: boolean;
    showWatermark?: boolean;
    holdDuration?: number;
    title?: string;
    pollsterName?: string;
    date?: string;
    sampleSize?: number | null;
    fieldworkStart?: string | null;
    fieldworkEnd?: string | null;
  }
): Promise<Buffer> {
  let width = options.width ?? 1200;
  let height = options.height ?? 675;
  if (width % 2 !== 0) width += 1;
  if (height % 2 !== 0) height += 1;

  const fps = options.fps ?? 30;
  const duration = options.duration ?? 2;
  const holdDuration = options.holdDuration ?? 3;
  const easing = options.easing ?? 'easeOut';
  const videoFormat = options.format ?? 'mp4';
  const stagger = options.stagger ?? 0.1;
  const showThreshold = options.showThreshold ?? true;
  const showWatermark = options.showWatermark ?? true;
  const title = options.title;

  const animFrames = Math.ceil(fps * duration);
  const holdFrames = Math.ceil(fps * holdDuration);
  const tempDir = `/tmp/poll-anim-${nanoid()}`;

  await fs.mkdir(tempDir, { recursive: true });

  const sortedResults = [...results]
    .filter((r) => r.partyId !== 'niezdecydowani')
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 8);

  const maxPercentage = Math.max(...sortedResults.map((r) => r.percentage), 40);

  for (let frameIndex = 0; frameIndex < animFrames; frameIndex++) {
    const globalProgress = frameIndex / (animFrames - 1);

    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#F0EBE3';
    ctx.lineWidth = 1;
    for (let i = 0; i < width; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, height);
      ctx.stroke();
    }
    for (let i = 0; i < height; i += 20) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(width, i);
      ctx.stroke();
    }

    const padding = 50;
    const headerHeight = 100;
    const footerHeight = 80;
    const chartTop = headerHeight;
    const chartBottom = height - footerHeight;
    const chartHeight = chartBottom - chartTop - 60;
    const chartLeft = padding + 40;
    const chartRight = width - padding;
    const chartWidth = chartRight - chartLeft;

    const headerProgress = applyEasing(Math.min(1, globalProgress * 3), easing);
    const headerY = 20 - (1 - headerProgress) * 100;

    if (headerProgress > 0) {
      ctx.save();
      ctx.globalAlpha = headerProgress;
      drawShadowBox(ctx, padding, headerY, width - padding * 2, 70, 6, 0, COLORS.cardBg);

      ctx.fillStyle = COLORS.text;
      ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(title || 'SONDAŻ POPARCIA', padding + 20, headerY + 35);

      if (options.pollsterName) {
        ctx.fillStyle = COLORS.accent;
        ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(options.pollsterName.toUpperCase(), width - padding - 20, headerY + 25);

        const infoParts: string[] = [];
        if (options.fieldworkStart && options.fieldworkEnd) {
          infoParts.push(`${options.fieldworkStart} – ${options.fieldworkEnd}`);
        } else if (options.date) {
          infoParts.push(options.date);
        }
        if (options.sampleSize) {
          infoParts.push(`n=${options.sampleSize.toLocaleString('pl-PL')}`);
        }
        if (infoParts.length > 0) {
          ctx.fillStyle = COLORS.textSecondary;
          ctx.font = '14px system-ui, -apple-system, sans-serif';
          ctx.fillText(infoParts.join('  •  '), width - padding - 20, headerY + 48);
        }
      }
      ctx.restore();
    }

    ctx.fillStyle = COLORS.textMuted;
    ctx.font = '12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';

    for (let pct = 0; pct <= maxPercentage; pct += 10) {
      const y = chartBottom - 40 - (pct / maxPercentage) * chartHeight;
      ctx.fillText(`${pct}%`, chartLeft - 10, y + 4);

      ctx.strokeStyle = COLORS.gridLine;
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(chartLeft, y);
      ctx.lineTo(chartRight, y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const barWidth = Math.min(80, (chartWidth - 40) / sortedResults.length - 15);
    const barSpacing = (chartWidth - barWidth * sortedResults.length) / (sortedResults.length + 1);

    sortedResults.forEach((result, index) => {
      const barStartTime = index * stagger;
      const barEndTime = barStartTime + (duration - stagger * sortedResults.length);
      const barProgress = Math.max(0, Math.min(1, (globalProgress * duration - barStartTime) / (barEndTime - barStartTime)));
      const easedProgress = applyEasing(barProgress, easing);

      const x = chartLeft + barSpacing + index * (barWidth + barSpacing);
      const fullBarHeight = (result.percentage / maxPercentage) * chartHeight;
      const animatedBarHeight = fullBarHeight * easedProgress;
      const y = chartBottom - 40 - animatedBarHeight;

      if (animatedBarHeight > 0) {
        drawBar(ctx, x, y, barWidth, animatedBarHeight, result.color, 4);

        const animatedPercentage = result.percentage * easedProgress;
        ctx.fillStyle = COLORS.text;
        ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${animatedPercentage.toFixed(1)}%`, x + barWidth / 2, y - 12);
      }

      if (barProgress > 0) {
        ctx.fillStyle = COLORS.text;
        ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(result.shortName, x + barWidth / 2, chartBottom - 15);

        ctx.fillStyle = result.color;
        ctx.beginPath();
        ctx.arc(x + barWidth / 2, chartBottom + 5, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = COLORS.border;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });

    if (showThreshold && globalProgress > 0.7) {
      const thresholdProgress = applyEasing((globalProgress - 0.7) / 0.3, easing);
      const thresholdY = chartBottom - 40 - (5 / maxPercentage) * chartHeight;

      ctx.save();
      ctx.globalAlpha = thresholdProgress;
      ctx.strokeStyle = COLORS.threshold;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(chartLeft, thresholdY);
      ctx.lineTo(chartLeft + (chartRight - 70 - chartLeft) * thresholdProgress, thresholdY);
      ctx.stroke();
      ctx.setLineDash([]);

      if (thresholdProgress > 0.5) {
        ctx.fillStyle = COLORS.threshold;
        ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('PRÓG 5%', chartRight - 5, thresholdY - 6);
      }
      ctx.restore();
    }

    if (showWatermark && globalProgress > 0.8) {
      const watermarkProgress = (globalProgress - 0.8) / 0.2;
      ctx.save();
      ctx.globalAlpha = watermarkProgress;

      const watermarkY = height - 25;
      ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
      const textWidth = ctx.measureText('wybory.pro').width;
      const textX = width - padding - 18 - 8 - textWidth;

      ctx.fillStyle = COLORS.textMuted;
      ctx.textAlign = 'left';
      ctx.fillText('wybory.pro', textX, watermarkY);

      const flagWidth = 18;
      const flagHeight = 12;
      const flagX = textX + textWidth + 8;
      const flagY = watermarkY - flagHeight + 2;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(flagX, flagY, flagWidth, flagHeight / 2);
      ctx.fillStyle = COLORS.accent;
      ctx.fillRect(flagX, flagY + flagHeight / 2, flagWidth, flagHeight / 2);
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(flagX, flagY, flagWidth, flagHeight);
      ctx.restore();
    }

    const frameBuffer = canvas.toBuffer('image/png');
    const framePath = path.join(tempDir, `frame-${frameIndex.toString().padStart(5, '0')}.png`);
    await fs.writeFile(framePath, frameBuffer);
  }

  const lastFrameIndex = animFrames - 1;
  const lastFramePath = path.join(tempDir, `frame-${lastFrameIndex.toString().padStart(5, '0')}.png`);
  const lastFrameBuffer = await fs.readFile(lastFramePath);

  for (let i = 0; i < holdFrames; i++) {
    const frameIndex = animFrames + i;
    const framePath = path.join(tempDir, `frame-${frameIndex.toString().padStart(5, '0')}.png`);
    await fs.writeFile(framePath, lastFrameBuffer);
  }

  const outputBuffer = await stitchFramesToVideo(tempDir, fps, videoFormat);

  await fs.rm(tempDir, { recursive: true, force: true });

  return outputBuffer;
}

async function stitchFramesToVideo(
  framesDir: string,
  fps: number,
  format: 'mp4' | 'webm'
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const outputPath = path.join(framesDir, `output.${format}`);
    const args: string[] = [
      '-y',
      '-framerate', fps.toString(),
      '-i', path.join(framesDir, 'frame-%05d.png'),
    ];

    if (format === 'mp4') {
      args.push(
        '-c:v', 'mpeg4',
        '-q:v', '5',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        '-f', 'mp4'
      );
    } else {
      args.push(
        '-c:v', 'libvpx-vp9',
        '-crf', '30',
        '-b:v', '0',
        '-pix_fmt', 'yuva420p',
        '-f', 'webm'
      );
    }

    args.push(outputPath);

    const ffmpeg = spawn('ffmpeg', args);
    const stderrChunks: Buffer[] = [];

    ffmpeg.stderr.on('data', (chunk) => stderrChunks.push(chunk));

    ffmpeg.on('error', (err) => reject(err));
    ffmpeg.on('close', async (code) => {
      if (code === 0) {
        try {
          const buffer = await fs.readFile(outputPath);
          resolve(buffer);
        } catch (err) {
          reject(err);
        }
      } else {
        const stderr = Buffer.concat(stderrChunks).toString();
        reject(new Error(`FFmpeg exited with code ${code}: ${stderr.slice(-500)}`));
      }
    });
  });
}

export async function generatePieChart(
  results: PartyResult[],
  options: PieChartOptions & {
    pollsterName?: string;
    date?: string;
    sampleSize?: number | null;
    fieldworkStart?: string | null;
    fieldworkEnd?: string | null;
  }
): Promise<Buffer> {
  const width = options.width ?? 1200;
  const height = options.height ?? 675;
  const format = options.format ?? 'png';
  const quality = options.quality ?? 90;
  const innerRadius = options.innerRadius ?? 0.5;
  const showLabels = options.showLabels ?? true;
  const showWatermark = options.showWatermark ?? true;
  const title = options.title;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#F0EBE3';
  ctx.lineWidth = 1;
  for (let i = 0; i < width; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, height);
    ctx.stroke();
  }
  for (let i = 0; i < height; i += 20) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(width, i);
    ctx.stroke();
  }

  const filteredResults = [...results]
    .filter((r) => r.partyId !== 'niezdecydowani')
    .sort((a, b) => b.percentage - a.percentage);
  const total = filteredResults.reduce((sum, r) => sum + r.percentage, 0);

  const padding = 50;
  const headerHeight = 90;
  const centerX = width * 0.35;
  const centerY = height / 2 + 20;
  const radius = Math.min(width * 0.28, height * 0.38);
  const innerRadiusPx = radius * innerRadius;

  drawShadowBox(ctx, padding, 20, width - padding * 2, 60, 6, 0, COLORS.cardBg);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title || 'ROZKŁAD POPARCIA', padding + 20, 50);

  if (options.pollsterName) {
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(options.pollsterName.toUpperCase(), width - padding - 20, 42);

    const infoParts: string[] = [];

    if (options.fieldworkStart && options.fieldworkEnd) {
      infoParts.push(`${options.fieldworkStart} – ${options.fieldworkEnd}`);
    } else if (options.fieldworkStart || options.fieldworkEnd) {
      infoParts.push(options.fieldworkStart || options.fieldworkEnd || '');
    } else if (options.date) {
      infoParts.push(options.date);
    }

    if (options.sampleSize) {
      infoParts.push(`n=${options.sampleSize.toLocaleString('pl-PL')}`);
    }

    if (infoParts.length > 0) {
      ctx.fillStyle = COLORS.textSecondary;
      ctx.font = '12px system-ui, -apple-system, sans-serif';
      ctx.fillText(infoParts.join('  •  '), width - padding - 20, 60);
    }
  }

  ctx.fillStyle = COLORS.shadow;
  ctx.beginPath();
  ctx.arc(centerX + 6, centerY + 6, radius, 0, Math.PI * 2);
  ctx.fill();

  let currentAngle = -Math.PI / 2;
  filteredResults.forEach((result) => {
    const sliceAngle = (result.percentage / total) * 2 * Math.PI;

    ctx.fillStyle = result.color;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
    ctx.closePath();
    ctx.stroke();

    currentAngle += sliceAngle;
  });

  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.stroke();

  if (innerRadius > 0) {
    ctx.fillStyle = COLORS.background;
    ctx.beginPath();
    ctx.arc(centerX, centerY, innerRadiusPx, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SUMA', centerX, centerY - 10);
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${total.toFixed(0)}%`, centerX, centerY + 20);
  }

  if (showLabels) {
    const legendX = width * 0.58;
    const legendY = headerHeight + 40;
    const legendItemHeight = 45;

    const legendHeight = filteredResults.length * legendItemHeight + 30;
    drawShadowBox(ctx, legendX - 20, legendY - 15, width - legendX - padding + 10, legendHeight, 5, 0, COLORS.cardBg);

    filteredResults.forEach((result, index) => {
      const y = legendY + index * legendItemHeight + 15;

      ctx.fillStyle = COLORS.shadow;
      ctx.fillRect(legendX + 3, y + 3, 24, 24);
      ctx.fillStyle = result.color;
      ctx.fillRect(legendX, y, 24, 24);
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(legendX, y, 24, 24);

      ctx.fillStyle = COLORS.text;
      ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(result.shortName, legendX + 35, y + 12);

      ctx.fillStyle = COLORS.textSecondary;
      ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${result.percentage.toFixed(1)}%`, width - padding - 30, y + 17);
    });
  }

  if (showWatermark) {
    const watermarkY = height - 25;

    ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
    const textWidth = ctx.measureText('wybory.pro').width;

    const textX = width - padding - 18 - 8 - textWidth;

    ctx.fillStyle = COLORS.textMuted;
    ctx.textAlign = 'left';
    ctx.fillText('wybory.pro', textX, watermarkY);

    const flagWidth = 18;
    const flagHeight = 12;
    const flagX = textX + textWidth + 8;
    const flagY = watermarkY - flagHeight + 2;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(flagX, flagY, flagWidth, flagHeight / 2);
    ctx.fillStyle = COLORS.accent;
    ctx.fillRect(flagX, flagY + flagHeight / 2, flagWidth, flagHeight / 2);
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(flagX, flagY, flagWidth, flagHeight);
  }

  return convertToFormat(canvas, format, quality);
}


/* KEY: 
* Unused but kept for potential future use
*/

export async function generateHemicycle(
  allocations: SeatAllocation[],
  options: HemicycleOptions & {
    pollsterName?: string;
    date?: string;
    sampleSize?: number | null;
    fieldworkStart?: string | null;
    fieldworkEnd?: string | null;
  }
): Promise<Buffer> {
  const width = options.width ?? 1200;
  const height = options.height ?? 675;
  const format = options.format ?? 'png';
  const quality = options.quality ?? 90;
  const totalSeats = options.totalSeats ?? 460;
  const rows = options.rows ?? 12;
  const showWatermark = options.showWatermark ?? true;
  const title = options.title;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#F0EBE3';
  ctx.lineWidth = 1;
  for (let i = 0; i < width; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, height);
    ctx.stroke();
  }
  for (let i = 0; i < height; i += 20) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(width, i);
    ctx.stroke();
  }

  const padding = 50;
  const headerHeight = 80;
  const legendHeight = 100;
  const centerX = width / 2;
  const centerY = height - legendHeight - 20;
  const outerRadius = Math.min(width / 2 - padding, height - headerHeight - legendHeight - 40);
  const innerRadius = outerRadius * 0.35;

  drawShadowBox(ctx, padding, 20, width - padding * 2, 65, 6, 0, COLORS.cardBg);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title || 'PROJEKCJA MANDATÓW SEJMU', padding + 20, 50);

  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${totalSeats} MANDATÓW`, width - padding - 20, 42);

  if (options.pollsterName || options.sampleSize) {
    const infoParts: string[] = [];

    if (options.pollsterName) {
      infoParts.push(options.pollsterName);
    }

    if (options.fieldworkStart && options.fieldworkEnd) {
      infoParts.push(`${options.fieldworkStart} – ${options.fieldworkEnd}`);
    } else if (options.fieldworkStart || options.fieldworkEnd) {
      infoParts.push(options.fieldworkStart || options.fieldworkEnd || '');
    } else if (options.date) {
      infoParts.push(options.date);
    }

    if (options.sampleSize) {
      infoParts.push(`n=${options.sampleSize.toLocaleString('pl-PL')}`);
    }

    if (infoParts.length > 0) {
      ctx.fillStyle = COLORS.textSecondary;
      ctx.font = '12px system-ui, -apple-system, sans-serif';
      ctx.fillText(infoParts.join('  •  '), width - padding - 20, 60);
    }
  }

  const seatsPerRow: number[] = [];
  let totalCalculatedSeats = 0;

  for (let row = 0; row < rows; row++) {
    const rowRadius = innerRadius + ((outerRadius - innerRadius) * (row + 0.5)) / rows;
    const circumference = Math.PI * rowRadius;
    const maxSeatsInRow = Math.floor(circumference / 14);
    seatsPerRow.push(maxSeatsInRow);
    totalCalculatedSeats += maxSeatsInRow;
  }

  const scaleFactor = totalSeats / totalCalculatedSeats;
  const adjustedSeatsPerRow = seatsPerRow.map((s) => Math.round(s * scaleFactor));

  const seatList: { color: string }[] = [];
  const sortedAllocations = [...allocations].sort((a, b) => b.seats - a.seats);

  for (const allocation of sortedAllocations) {
    for (let i = 0; i < allocation.seats; i++) {
      seatList.push({ color: allocation.color });
    }
  }

  ctx.fillStyle = COLORS.shadow;
  ctx.beginPath();
  ctx.arc(centerX + 4, centerY + 4, outerRadius, Math.PI, 0);
  ctx.arc(centerX + 4, centerY + 4, innerRadius, 0, Math.PI, true);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F5F5F5';
  ctx.beginPath();
  ctx.arc(centerX, centerY, outerRadius, Math.PI, 0);
  ctx.arc(centerX, centerY, innerRadius, 0, Math.PI, true);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  let currentSeatIndex = 0;
  for (let row = 0; row < rows && currentSeatIndex < seatList.length; row++) {
    const seatsInRow = adjustedSeatsPerRow[row];
    const rowRadius = innerRadius + ((outerRadius - innerRadius) * (row + 0.5)) / rows;
    const seatRadius = Math.min(7, (outerRadius - innerRadius) / rows / 2.8);

    for (let i = 0; i < seatsInRow && currentSeatIndex < seatList.length; i++) {
      const angle = Math.PI - (Math.PI * (i + 0.5)) / seatsInRow;
      const x = centerX + rowRadius * Math.cos(angle);
      const y = centerY - rowRadius * Math.sin(angle);

      const seat = seatList[currentSeatIndex];

      ctx.fillStyle = COLORS.shadow;
      ctx.beginPath();
      ctx.arc(x + 1.5, y + 1.5, seatRadius, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = seat.color;
      ctx.beginPath();
      ctx.arc(x, y, seatRadius, 0, 2 * Math.PI);
      ctx.fill();

      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      currentSeatIndex++;
    }
  }

  const majoritySeats = Math.ceil(totalSeats / 2);
  ctx.fillStyle = COLORS.textMuted;
  ctx.font = '12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Większość: ${majoritySeats}`, centerX, centerY + 15);

  const legendY = height - legendHeight + 15;
  const legendCardWidth = width - padding * 2;
  drawShadowBox(ctx, padding, legendY - 10, legendCardWidth, legendHeight - 20, 5, 0, COLORS.cardBg);

  const itemsPerRow = Math.min(sortedAllocations.length, 6);
  const legendItemWidth = legendCardWidth / itemsPerRow;

  sortedAllocations.slice(0, 6).forEach((allocation, index) => {
    const x = padding + legendItemWidth * (index + 0.5);
    const y = legendY + 25;

    ctx.fillStyle = COLORS.shadow;
    ctx.beginPath();
    ctx.arc(x + 2, y + 2, 12, 0, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = allocation.color;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${allocation.seats}`, x, y + 40);

    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '11px system-ui, -apple-system, sans-serif';
    ctx.fillText(allocation.partyName.slice(0, 12), x, y + 55);
  });

  if (showWatermark) {
    const watermarkY = legendY + legendHeight - 35;

    ctx.font = 'bold 10px system-ui, -apple-system, sans-serif';
    const textWidth = ctx.measureText('wybory.pro').width;

    const textX = width - padding - 10 - 16 - 6 - textWidth;

    ctx.fillStyle = COLORS.textMuted;
    ctx.textAlign = 'left';
    ctx.fillText('wybory.pro', textX, watermarkY);

    const flagWidth = 16;
    const flagHeight = 10;
    const flagX = textX + textWidth + 6;
    const flagY = watermarkY - flagHeight + 2;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(flagX, flagY, flagWidth, flagHeight / 2);
    ctx.fillStyle = COLORS.accent;
    ctx.fillRect(flagX, flagY + flagHeight / 2, flagWidth, flagHeight / 2);
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(flagX, flagY, flagWidth, flagHeight);
  }

  return convertToFormat(canvas, format, quality);
}

export async function generateTrendChart(
  data: {
    partyId: string;
    partyName: string;
    color: string;
    dataPoints: { date: string; percentage: number }[];
    movingAverage?: { date: string; value: number }[];
  }[],
  options: {
    width: number;
    height: number;
    format: 'png' | 'webp';
    quality: number;
    showWatermark: boolean;
    title?: string;
    showMovingAverage: boolean;
  }
): Promise<Buffer> {
  const { width, height, format, quality, showWatermark, title, showMovingAverage: _showMovingAverage } = options;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#F0EBE3';
  ctx.lineWidth = 1;
  for (let i = 0; i < width; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, height);
    ctx.stroke();
  }
  for (let i = 0; i < height; i += 20) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(width, i);
    ctx.stroke();
  }

  const padding = 60;
  const headerHeight = 80;
  const legendHeight = 70;
  const chartLeft = padding + 30;
  const chartRight = width - padding;
  const chartTop = headerHeight + 20;
  const chartBottom = height - legendHeight - 20;
  const chartWidth = chartRight - chartLeft;
  const chartHeight = chartBottom - chartTop;

  drawShadowBox(ctx, padding - 10, 15, width - padding * 2 + 20, 55, 5, 0, COLORS.cardBg);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title || 'TREND POPARCIA', padding + 10, 50);

  const allDates = new Set<string>();
  let minPct = 100;
  let maxPct = 0;

  for (const party of data) {
    for (const point of party.dataPoints) {
      allDates.add(point.date);
      minPct = Math.min(minPct, point.percentage);
      maxPct = Math.max(maxPct, point.percentage);
    }
  }

  const sortedDates = Array.from(allDates).sort();
  minPct = Math.floor(minPct / 5) * 5;
  maxPct = Math.ceil(maxPct / 5) * 5 + 5;

  ctx.fillStyle = COLORS.cardBg;
  ctx.fillRect(chartLeft - 5, chartTop - 5, chartWidth + 10, chartHeight + 10);
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(chartLeft - 5, chartTop - 5, chartWidth + 10, chartHeight + 10);

  ctx.fillStyle = COLORS.textMuted;
  ctx.font = '11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';

  for (let pct = minPct; pct <= maxPct; pct += 5) {
    const y = chartBottom - ((pct - minPct) / (maxPct - minPct)) * chartHeight;
    ctx.fillText(`${pct}%`, chartLeft - 15, y + 4);

    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(chartLeft, y);
    ctx.lineTo(chartRight, y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (const party of data) {
    if (party.dataPoints.length < 2) continue;

    const sortedPoints = [...party.dataPoints].sort((a, b) => a.date.localeCompare(b.date));

    ctx.strokeStyle = COLORS.shadow;
    ctx.lineWidth = 4;
    ctx.beginPath();
    sortedPoints.forEach((point, index) => {
      const dateIndex = sortedDates.indexOf(point.date);
      const x = chartLeft + (dateIndex / (sortedDates.length - 1)) * chartWidth + 2;
      const y = chartBottom - ((point.percentage - minPct) / (maxPct - minPct)) * chartHeight + 2;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.strokeStyle = party.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    sortedPoints.forEach((point, index) => {
      const dateIndex = sortedDates.indexOf(point.date);
      const x = chartLeft + (dateIndex / (sortedDates.length - 1)) * chartWidth;
      const y = chartBottom - ((point.percentage - minPct) / (maxPct - minPct)) * chartHeight;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    sortedPoints.forEach((point) => {
      const dateIndex = sortedDates.indexOf(point.date);
      const x = chartLeft + (dateIndex / (sortedDates.length - 1)) * chartWidth;
      const y = chartBottom - ((point.percentage - minPct) / (maxPct - minPct)) * chartHeight;

      ctx.fillStyle = COLORS.cardBg;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = party.color;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }

  const legendY = height - legendHeight + 10;
  const legendItemWidth = width / (data.length + 1);

  data.forEach((party, index) => {
    const x = legendItemWidth * (index + 0.5) + padding / 2;

    ctx.strokeStyle = party.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 25, legendY + 15);
    ctx.lineTo(x + 25, legendY + 15);
    ctx.stroke();

    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(party.partyName, x, legendY + 38);
  });

  if (showWatermark) {
    const watermarkY = height - 15;

    ctx.font = 'bold 10px system-ui, -apple-system, sans-serif';
    const textWidth = ctx.measureText('wybory.pro').width;

    const textX = width - padding - 16 - 6 - textWidth;

    ctx.fillStyle = COLORS.textMuted;
    ctx.textAlign = 'left';
    ctx.fillText('wybory.pro', textX, watermarkY);

    const flagWidth = 16;
    const flagHeight = 10;
    const flagX = textX + textWidth + 6;
    const flagY = watermarkY - flagHeight + 2;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(flagX, flagY, flagWidth, flagHeight / 2);
    ctx.fillStyle = COLORS.accent;
    ctx.fillRect(flagX, flagY + flagHeight / 2, flagWidth, flagHeight / 2);
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(flagX, flagY, flagWidth, flagHeight);
  }

  return convertToFormat(canvas, format, quality);
}

async function convertToFormat(
  canvas: Canvas,
  format: 'png' | 'webp',
  quality: number
): Promise<Buffer> {
  const buffer = canvas.toBuffer('image/png');

  if (format === 'webp') {
    return sharp(buffer).webp({ quality }).toBuffer();
  }

  return sharp(buffer).png({ quality: Math.round(quality / 10) }).toBuffer();
}
