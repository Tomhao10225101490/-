const functionInput = document.getElementById("function-input");
const xMinInput = document.getElementById("x-min");
const xMaxInput = document.getElementById("x-max");
const yMinInput = document.getElementById("y-min");
const yMaxInput = document.getElementById("y-max");
const plotBtn = document.getElementById("plot-btn");
const autoFitBtn = document.getElementById("auto-fit-btn");
const resetBtn = document.getElementById("reset-btn");
const errorMsg = document.getElementById("error-msg");
const graphTitle = document.getElementById("graph-title");
const cursorInfo = document.getElementById("cursor-info");
const canvas = document.getElementById("graph-canvas");
const ctx = canvas.getContext("2d");

const DEFAULTS = {
  fn: "sin(x)",
  xMin: -10,
  xMax: 10,
  yMin: -2,
  yMax: 2,
};

let compiledFn = null;
let currentExpression = DEFAULTS.fn;

function showError(message) {
  errorMsg.hidden = !message;
  errorMsg.textContent = message || "";
}

function parseNumber(input, fallback) {
  const value = Number(input.value);
  return Number.isFinite(value) ? value : fallback;
}

function compileExpression(expression) {
  const node = math.parse(expression);
  return node.compile();
}

function evaluateY(fn, x) {
  const y = fn.evaluate({ x });
  return typeof y === "number" && Number.isFinite(y) ? y : null;
}

function sampleFunction(fn, xMin, xMax, sampleCount) {
  const points = [];
  const step = (xMax - xMin) / (sampleCount - 1);

  for (let i = 0; i < sampleCount; i += 1) {
    const x = xMin + step * i;
    points.push({ x, y: evaluateY(fn, x) });
  }

  return points;
}

function getRanges() {
  let xMin = parseNumber(xMinInput, DEFAULTS.xMin);
  let xMax = parseNumber(xMaxInput, DEFAULTS.xMax);
  let yMin = parseNumber(yMinInput, DEFAULTS.yMin);
  let yMax = parseNumber(yMaxInput, DEFAULTS.yMax);

  if (xMin === xMax) xMax = xMin + 1;
  if (yMin === yMax) yMax = yMin + 1;

  if (xMin > xMax) [xMin, xMax] = [xMax, xMin];
  if (yMin > yMax) [yMin, yMax] = [yMax, yMin];

  return { xMin, xMax, yMin, yMax };
}

function worldToCanvas(x, y, ranges, width, height, padding) {
  const plotWidth = width - padding * 2;
  const plotHeight = height - padding * 2;
  const px = padding + ((x - ranges.xMin) / (ranges.xMax - ranges.xMin)) * plotWidth;
  const py = padding + ((ranges.yMax - y) / (ranges.yMax - ranges.yMin)) * plotHeight;
  return { px, py };
}

function drawGrid(ranges, width, height, padding) {
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--grid").trim();
  ctx.lineWidth = 1;

  const xTicks = niceTicks(ranges.xMin, ranges.xMax, 10);
  const yTicks = niceTicks(ranges.yMin, ranges.yMax, 8);

  xTicks.forEach((tick) => {
    const { px } = worldToCanvas(tick, 0, ranges, width, height, padding);
    ctx.beginPath();
    ctx.moveTo(px, padding);
    ctx.lineTo(px, height - padding);
    ctx.stroke();
  });

  yTicks.forEach((tick) => {
    const { py } = worldToCanvas(0, tick, ranges, width, height, padding);
    ctx.beginPath();
    ctx.moveTo(padding, py);
    ctx.lineTo(width - padding, py);
    ctx.stroke();
  });
}

function drawAxes(ranges, width, height, padding) {
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--axis").trim();
  ctx.lineWidth = 1.5;

  if (ranges.yMin <= 0 && ranges.yMax >= 0) {
    const { py } = worldToCanvas(0, 0, ranges, width, height, padding);
    ctx.beginPath();
    ctx.moveTo(padding, py);
    ctx.lineTo(width - padding, py);
    ctx.stroke();
  }

  if (ranges.xMin <= 0 && ranges.xMax >= 0) {
    const { px } = worldToCanvas(0, 0, ranges, width, height, padding);
    ctx.beginPath();
    ctx.moveTo(px, padding);
    ctx.lineTo(px, height - padding);
    ctx.stroke();
  }
}

function drawLabels(ranges, width, height, padding) {
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--muted").trim();
  ctx.font = "12px Inter, sans-serif";

  const xTicks = niceTicks(ranges.xMin, ranges.xMax, 6);
  const yTicks = niceTicks(ranges.yMin, ranges.yMax, 6);

  xTicks.forEach((tick) => {
    const { px, py } = worldToCanvas(tick, ranges.yMin, ranges, width, height, padding);
    ctx.fillText(formatTick(tick), px - 12, height - padding + 18);
    if (Math.abs(tick) < 1e-10) ctx.fillText("0", px - 4, py - 8);
  });

  yTicks.forEach((tick) => {
    const { px, py } = worldToCanvas(ranges.xMin, tick, ranges, width, height, padding);
    ctx.fillText(formatTick(tick), px - 34, py + 4);
  });
}

function drawCurve(points, ranges, width, height, padding) {
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--curve").trim();
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  let drawing = false;

  points.forEach(({ x, y }) => {
    const { px, py } = worldToCanvas(x, y, ranges, width, height, padding);

    if (y === null) {
      drawing = false;
      return;
    }

    if (!drawing) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      drawing = true;
    } else {
      ctx.lineTo(px, py);
    }
  });

  if (drawing) ctx.stroke();
}

function niceTicks(min, max, targetCount) {
  const span = max - min || 1;
  const rawStep = span / targetCount;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  let step;

  if (normalized <= 1) step = magnitude;
  else if (normalized <= 2) step = 2 * magnitude;
  else if (normalized <= 5) step = 5 * magnitude;
  else step = 10 * magnitude;

  const start = Math.ceil(min / step) * step;
  const ticks = [];

  for (let value = start; value <= max + step * 0.5; value += step) {
    ticks.push(Number(value.toPrecision(12)));
  }

  return ticks;
}

function formatTick(value) {
  if (Math.abs(value) >= 1000 || (Math.abs(value) > 0 && Math.abs(value) < 0.01)) {
    return value.toExponential(1);
  }
  return Number(value.toFixed(2)).toString();
}

function renderGraph() {
  const ranges = getRanges();
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(320, Math.floor(rect.width * dpr));
  const height = Math.floor((width / 900) * 520);
  const padding = 42;

  canvas.width = width;
  canvas.height = height;

  ctx.clearRect(0, 0, width, height);
  drawGrid(ranges, width, height, padding);
  drawAxes(ranges, width, height, padding);

  if (compiledFn) {
    const points = sampleFunction(compiledFn, ranges.xMin, ranges.xMax, Math.max(500, Math.floor(width * 0.9)));
    drawCurve(points, ranges, width, height, padding);
  }

  drawLabels(ranges, width, height, padding);
}

function plotFunction(options = {}) {
  const expression = functionInput.value.trim() || DEFAULTS.fn;
  const { autoFit = false, silent = false } = options;

  try {
    compiledFn = compileExpression(expression);
    currentExpression = expression;
    graphTitle.textContent = `f(x) = ${expression}`;
    showError("");

    if (autoFit) {
      autoFitYAxis(compiledFn);
    }

    renderGraph();
    return true;
  } catch (error) {
    compiledFn = null;
    if (!silent) {
      showError(`表达式无效：${error.message}`);
      renderGraph();
    }
    return false;
  }
}

function autoFitYAxis(fn) {
  const { xMin, xMax } = getRanges();
  const samples = sampleFunction(fn, xMin, xMax, 800);
  const validYs = samples.map((point) => point.y).filter((y) => y !== null);

  if (validYs.length === 0) {
    showError("无法在该区间内计算有效 y 值。");
    return;
  }

  let yMin = Math.min(...validYs);
  let yMax = Math.max(...validYs);

  if (yMin === yMax) {
    yMin -= 1;
    yMax += 1;
  }

  const padding = (yMax - yMin) * 0.12 || 1;
  yMinInput.value = (yMin - padding).toFixed(2);
  yMaxInput.value = (yMax + padding).toFixed(2);
  showError("");
}

function resetView() {
  functionInput.value = DEFAULTS.fn;
  xMinInput.value = DEFAULTS.xMin;
  xMaxInput.value = DEFAULTS.xMax;
  yMinInput.value = DEFAULTS.yMin;
  yMaxInput.value = DEFAULTS.yMax;
  plotFunction();
}

function handleCanvasMove(event) {
  if (!compiledFn) return;

  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const px = (event.clientX - rect.left) * scaleX;
  const py = (event.clientY - rect.top) * scaleY;
  const padding = 42;
  const plotWidth = canvas.width - padding * 2;
  const plotHeight = canvas.height - padding * 2;
  const ranges = getRanges();

  const x = ranges.xMin + ((px - padding) / plotWidth) * (ranges.xMax - ranges.xMin);
  const y = ranges.yMax - ((py - padding) / plotHeight) * (ranges.yMax - ranges.yMin);

  if (px < padding || px > canvas.width - padding || py < padding || py > canvas.height - padding) {
    cursorInfo.textContent = "";
    return;
  }

  const fx = evaluateY(compiledFn, x);
  cursorInfo.textContent = fx === null
    ? `x = ${x.toFixed(3)}，f(x) 未定义`
    : `x = ${x.toFixed(3)}，f(x) = ${fx.toFixed(4)}`;
}

plotBtn.addEventListener("click", () => plotFunction());
autoFitBtn.addEventListener("click", () => plotFunction({ autoFit: true }));
resetBtn.addEventListener("click", resetView);

functionInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") plotFunction();
});

[xMinInput, xMaxInput, yMinInput, yMaxInput].forEach((input) => {
  input.addEventListener("change", () => {
    if (compiledFn) renderGraph();
  });
});

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    functionInput.value = chip.dataset.fn;
    plotFunction();
  });
});

canvas.addEventListener("mousemove", handleCanvasMove);
canvas.addEventListener("mouseleave", () => {
  cursorInfo.textContent = "";
});

window.addEventListener("resize", () => {
  if (compiledFn) renderGraph();
});

plotFunction();
