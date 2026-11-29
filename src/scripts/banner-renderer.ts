interface ClothFrame {
  centerX: number;
  centerY: number;
  pullX: number;
  pullY: number;
}

const vertexSource = `
  attribute vec2 a_uv;
  uniform vec2 u_canvas;
  uniform vec2 u_origin;
  uniform vec2 u_size;
  uniform vec2 u_center;
  uniform vec2 u_pull;
  varying mediump vec2 v_uv;
  varying mediump float v_light;

  float support(float x) {
    return sin(clamp(x, 0.0, 1.0) * 3.14159265);
  }

  float depth(vec2 uv) {
    vec2 d = uv - u_center;
    float influence = exp(-dot(d * d, vec2(19.0, 5.0)));
    float move = length(u_pull);
    float hems = exp(-uv.x * 17.0) + exp(-(1.0 - uv.x) * 17.0);
    float folds = sin(uv.x * 17.0 - uv.y * 2.3) * .016
                + sin(uv.x * 36.0 + uv.y * 4.0) * .004
                + sin(uv.x * 47.0 - uv.y * 6.0) * hems * .009;
    return folds + sin(d.x * 38.0 - d.y * 6.0) * influence * move * .18;
  }

  void main() {
    vec2 uv = a_uv;
    float arch = support(uv.x);
    float anchor = mix(arch, 1.0, smoothstep(.08, 1.0, uv.y) * .62);
    vec2 d = uv - u_center;
    float influence = exp(-dot(d * d, vec2(18.0, 4.5)));
    float move = length(u_pull);
    float z = depth(uv);
    vec2 p = uv;
    p.x += u_pull.x * (.15 + influence * .57) * anchor;
    p.x += z * uv.y * (uv.x - .5) * .42;
    p.y += arch * (.09 + u_pull.y * .30);
    p.y += (u_pull.y + abs(u_pull.x) * .29) * influence * anchor * (.19 + uv.y * .67);
    p.y += sin(d.x * 28.0 - d.y * 4.0) * move * influence * uv.y * .13;
    p.y += z * uv.y * .30;

    const float stepSize = .004;
    float zx = (depth(uv + vec2(stepSize, 0.0)) - z) / stepSize;
    float zy = (depth(uv + vec2(0.0, stepSize)) - z) / stepSize;
    vec3 normal = normalize(vec3(-zx * .70, -zy * 1.7, 1.0));
    float angle = dot(normal, normalize(vec3(-.56, -.43, .77)));
    v_light = .77 + angle * .28 + z * .42;
    v_uv = uv;
    vec2 point = (u_origin + p * u_size) / u_canvas;
    gl_Position = vec4(point.x * 2.0 - 1.0, 1.0 - point.y * 2.0, 0.0, 1.0);
  }
`;

const fragmentSource = `
  precision mediump float;
  uniform sampler2D u_ink;
  varying mediump vec2 v_uv;
  varying mediump float v_light;

  void main() {
    vec3 dye = texture2D(u_ink, v_uv).rgb;
    gl_FragColor = vec4(dye * v_light, 1.0);
  }
`;

function shader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && context.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function paintBanner(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  density: number,
  headline: string,
  caption: string,
  stamps: string[],
) {
  context.setTransform(density, 0, 0, density, 0, 0);

  const fabric = context.createLinearGradient(0, 0, width * .38, height);
  fabric.addColorStop(0, '#fffcf4');
  fabric.addColorStop(.53, '#fcf8ef');
  fabric.addColorStop(1, '#f0e7d6');
  context.fillStyle = fabric;
  context.fillRect(0, 0, width, height);

  for (let x = 0; x < width; x += 1.7) {
    context.fillStyle = x % 3.4 < .9 ? 'rgba(85,64,37,.040)' : 'rgba(255,255,255,.22)';
    context.fillRect(x, 0, .44, height);
  }
  for (let y = .7; y < height; y += 1.8) {
    context.fillStyle = y % 3.6 < 1.8 ? 'rgba(74,53,28,.033)' : 'rgba(255,255,255,.26)';
    context.fillRect(0, y, width, .42);
  }

  context.fillStyle = 'rgba(111,82,51,.12)';
  context.fillRect(0, 0, width, 1);
  context.fillRect(0, height - 5, width, 5);
  context.fillRect(0, 0, 5, height);
  context.fillRect(width - 5, 0, 5, height);

  context.strokeStyle = 'rgba(115,85,58,.28)';
  context.lineWidth = .75;
  context.setLineDash([1.25, 1.85]);
  context.strokeRect(4.5, 4.5, width - 9, height - 9);
  context.setLineDash([]);

  const radius = Math.min(27, Math.max(16, width * .034));
  const edge = radius + Math.max(8, width * .025);
  const textWidth = width - 2 * (edge + radius + 8);
  const headlineSize = Math.min(38, Math.max(22, width * .050));
  const captionSize = Math.min(15, Math.max(11.5, width * .021));
  const sans = '"Pretendard", -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  const titleFont = `850 ${headlineSize}px ${sans}`;
  const captionFont = `650 ${captionSize}px ${sans}`;

  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = titleFont;
  const titleLines = wrapText(context, headline, textWidth);
  context.font = captionFont;
  const captionLines = wrapText(context, caption, textWidth);
  const titleLeading = headlineSize * 1.16;
  const captionLeading = captionSize * 1.22;
  const gap = width < 420 ? 5 : 8;
  let y = (height - titleLines.length * titleLeading - captionLines.length * captionLeading - gap) / 2;

  context.font = titleFont;
  context.fillStyle = '#291c19';
  for (const line of titleLines) {
    context.fillText(line, width / 2, y + titleLeading / 2, textWidth);
    y += titleLeading;
  }

  y += gap;
  context.font = captionFont;
  context.fillStyle = '#594637';
  for (const line of captionLines) {
    context.fillText(line, width / 2, y + captionLeading / 2, textWidth);
    y += captionLeading;
  }

  context.strokeStyle = '#9e2f29';
  context.fillStyle = '#9e2f29';
  context.font = `${radius * 1.28}px "AppleMyungjo", "Noto Serif CJK KR", serif`;
  for (const [i, x] of [edge, width - edge].entries()) {
    context.beginPath();
    context.lineWidth = 1.7;
    context.arc(x, height * .53, radius, 0, 2 * Math.PI);
    context.stroke();
    context.fillText(stamps[i] ?? '', x, height * .53, radius * 1.7);
  }

  for (const x of [10, width - 10]) {
    const metal = context.createRadialGradient(x - 1.5, 8.5, .6, x, 10, 4);
    metal.addColorStop(0, '#e2c9a7');
    metal.addColorStop(.64, '#a68a6a');
    metal.addColorStop(1, '#56463a');
    context.beginPath();
    context.arc(x, 10, 3.7, 0, 2 * Math.PI);
    context.fillStyle = metal;
    context.fill();
    context.beginPath();
    context.arc(x, 10, 1.5, 0, 2 * Math.PI);
    context.fillStyle = '#68503a';
    context.fill();
  }
}

export function createBannerRenderer(canvas: HTMLCanvasElement, cloth: HTMLElement) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  const print = document.createElement('canvas');
  const context = print.getContext('2d');
  if (!gl || !context) return;

  const vertex = shader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = shader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  const vertices = gl.createBuffer();
  const indices = gl.createBuffer();
  const ink = gl.createTexture();
  if (!vertex || !fragment || !program || !vertices || !indices || !ink) return;

  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

  const columns = 52;
  const rows = 14;
  const uv: number[] = [];
  const triangles: number[] = [];
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= columns; x++) {
      uv.push(x / columns, y / rows);
      if (x === columns || y === rows) continue;
      const top = y * (columns + 1) + x;
      const bottom = top + columns + 1;
      triangles.push(top, top + 1, bottom, top + 1, bottom + 1, bottom);
    }
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
  const uvAttribute = gl.getAttribLocation(program, 'a_uv');
  gl.enableVertexAttribArray(uvAttribute);
  gl.vertexAttribPointer(uvAttribute, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, ink);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const uCanvas = gl.getUniformLocation(program, 'u_canvas');
  const uOrigin = gl.getUniformLocation(program, 'u_origin');
  const uSize = gl.getUniformLocation(program, 'u_size');
  const uCenter = gl.getUniformLocation(program, 'u_center');
  const uPull = gl.getUniformLocation(program, 'u_pull');
  let surfaceWidth = 1;
  let surfaceHeight = 1;

  const headline = cloth.querySelector('[data-banner-headline]')?.textContent?.trim() ?? '';
  const caption = cloth.querySelector('[data-banner-caption]')?.textContent?.trim() ?? '';
  const stamps = Array.from(cloth.querySelectorAll('[data-banner-stamp]'), (stamp) => stamp.textContent?.trim() ?? '');

  return {
    resize() {
      const bounds = canvas.getBoundingClientRect();
      const surface = cloth.getBoundingClientRect();
      if (!bounds.width || !bounds.height || !surface.width || !surface.height) return false;

      const density = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(bounds.width * density);
      canvas.height = Math.round(bounds.height * density);
      print.width = Math.round(surface.width * density);
      print.height = Math.round(surface.height * density);
      surfaceWidth = surface.width;
      surfaceHeight = surface.height;
      paintBanner(context, surfaceWidth, surfaceHeight, density, headline, caption, stamps);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uCanvas, bounds.width, bounds.height);
      gl.uniform2f(uOrigin, surface.left - bounds.left, surface.top - bounds.top);
      gl.uniform2f(uSize, surfaceWidth, surfaceHeight);
      return true;
    },
    draw(frame: ClothFrame) {
      gl.uniform2f(uCenter, frame.centerX, frame.centerY);
      gl.uniform2f(uPull, frame.pullX / surfaceWidth, frame.pullY / surfaceHeight);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gl.deleteTexture(ink);
      gl.deleteBuffer(vertices);
      gl.deleteBuffer(indices);
      gl.deleteProgram(program);
    },
  };
}
