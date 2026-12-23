const portrait = document.querySelector(".portrait");
const canvas = document.querySelector(".portrait-traces");
const motionToggle = document.querySelector(".motion-toggle");
const readingProgress = document.querySelector(".reading-progress");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const context = canvas.getContext("2d");
const teal = "125, 244, 219";
const violet = "178, 169, 255";
const traces = [
  { ink: teal, points: [[25, 105], [98, 105], [139, 146], [169, 146]] },
  { ink: violet, points: [[28, 170], [74, 170], [109, 205], [127, 205]] },
  { ink: teal, points: [[25, 310], [72, 310], [112, 270], [135, 270]] },
  { ink: violet, points: [[52, 413], [117, 413], [158, 372], [180, 372]] },
  { ink: violet, points: [[475, 110], [411, 110], [366, 155], [344, 155]] },
  { ink: teal, points: [[474, 189], [426, 189], [398, 217], [370, 217]] },
  { ink: violet, points: [[477, 332], [418, 332], [386, 300], [362, 300]] },
  { ink: teal, points: [[443, 411], [380, 411], [347, 378], [330, 378]] }
].map(({ ink, points }) => {
  const segments = points.slice(1).map(([x, y], index) => {
    const [startX, startY] = points[index];
    return { startX, startY, dx: x - startX, dy: y - startY, length: Math.hypot(x - startX, y - startY) };
  });
  const length = segments.reduce((total, segment) => total + segment.length, 0);
  return { ink, points, segments, length };
});

let paused = false;
let inView = !("IntersectionObserver" in window);
let portraitFrame = 0;
let progressFrame = 0;

function drawPacket(trace, fraction) {
  let distance = fraction * trace.length;
  for (const segment of trace.segments) {
    if (distance > segment.length) {
      distance -= segment.length;
      continue;
    }
    const part = distance / segment.length;
    const x = segment.startX + segment.dx * part;
    const y = segment.startY + segment.dy * part;
    const opacity = Math.min(1, fraction * 8, (1 - fraction) * 7);
    const glow = context.createRadialGradient(x, y, 1, x, y, 10);
    glow.addColorStop(0, `rgba(${trace.ink}, ${opacity})`);
    glow.addColorStop(1, `rgba(${trace.ink}, 0)`);
    context.fillStyle = glow;
    context.fillRect(x - 10, y - 10, 20, 20);
    context.fillStyle = `rgba(${trace.ink}, ${opacity})`;
    context.beginPath();
    context.arc(x, y, 2, 0, Math.PI * 2);
    context.fill();
    break;
  }
}

function drawTraces(time) {
  if (!context) return;
  context.clearRect(0, 0, 500, 500);
  context.lineWidth = 1.15;
  traces.forEach((trace, index) => {
    context.strokeStyle = `rgba(${trace.ink}, .47)`;
    context.beginPath();
    trace.points.forEach(([x, y], point) => {
      if (point === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.stroke();
    const [x, y] = trace.points[0];
    context.strokeRect(x - 3, y - 3, 6, 6);
    if (time !== undefined) {
      const fraction = (time / (3100 + index * 130) + index * .23) % 1;
      drawPacket(trace, fraction);
      drawPacket(trace, (fraction + .48) % 1);
    }
  });
}

function resizeTraces() {
  if (!context) return;
  const resolution = Math.round(portrait.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
  if (!resolution) return;
  canvas.width = resolution;
  canvas.height = resolution;
  context.setTransform(resolution / 500, 0, 0, resolution / 500, 0, 0);
  drawTraces();
}

function canAnimate() {
  return !paused && !reduceMotion.matches;
}

function updateProgress() {
  progressFrame = 0;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const fraction = canAnimate() && maxScroll > 0 ? Math.max(0, Math.min(1, window.scrollY / maxScroll)) : 0;
  readingProgress.style.transform = `scaleX(${fraction})`;
}

function queueProgress() {
  if (canAnimate() && !progressFrame) progressFrame = requestAnimationFrame(updateProgress);
}

function runFrame(time) {
  drawTraces(time);
  portraitFrame = requestAnimationFrame(runFrame);
}

function updatePortrait() {
  const running = canAnimate() && inView && !document.hidden;
  portrait.classList.toggle("portrait-visible", running);
  if (running && !portraitFrame && context) {
    portraitFrame = requestAnimationFrame(runFrame);
  } else if (!running && portraitFrame) {
    cancelAnimationFrame(portraitFrame);
    portraitFrame = 0;
    drawTraces();
  }
}

function applyMotionPreference() {
  document.documentElement.classList.toggle("motion-enabled", canAnimate());
  document.documentElement.classList.toggle("motion-paused", !canAnimate());
  motionToggle.hidden = reduceMotion.matches;
  motionToggle.textContent = paused ? "Resume motion" : "Pause motion";
  updatePortrait();
  updateProgress();
}

motionToggle.addEventListener("click", () => {
  paused = !paused;
  applyMotionPreference();
});
reduceMotion.addEventListener("change", applyMotionPreference);
document.addEventListener("visibilitychange", updatePortrait);
window.addEventListener("scroll", queueProgress, { passive: true });
window.addEventListener("resize", () => {
  resizeTraces();
  queueProgress();
});

if ("IntersectionObserver" in window) {
  const portraitObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updatePortrait();
  });
  portraitObserver.observe(portrait);

  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (canAnimate()) entry.target.classList.add("enter-viewport");
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: .15 });

  document.querySelectorAll(".highlight, .section > h2, .project, .role, .skill-grid article, .contact-panel")
    .forEach((element) => revealObserver.observe(element));
}

resizeTraces();
applyMotionPreference();
