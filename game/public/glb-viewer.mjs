// Pure WebGL binary glTF 2.0 (.glb) parser and interactive turntable viewer with zero dependencies.
const DECODER = new TextDecoder();
const COMP_SIZES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const COMP_ARRAYS = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const TYPE_COMPS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

const VS_SRC = `attribute vec3 aPos;attribute vec3 aNorm;attribute vec2 aUv;
uniform float uYaw;uniform float uPitch;uniform float uScale;uniform vec3 uCenter;uniform float uAspect;
varying vec3 vNorm;varying vec2 vUv;
void main(){vec3 p=(aPos-uCenter)*uScale;float cy=cos(uYaw),sy=sin(uYaw);float cp=cos(uPitch),sp=sin(uPitch);
vec3 r1=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);
vec3 r2=vec3(r1.x,r1.y*cp-r1.z*sp,r1.y*sp+r1.z*cp);
vec3 n1=vec3(aNorm.x*cy+aNorm.z*sy,aNorm.y,-aNorm.x*sy+aNorm.z*cy);
vNorm=vec3(n1.x,n1.y*cp-n1.z*sp,n1.y*sp+n1.z*cp);vUv=aUv;
gl_Position=vec4(r2.x/max(uAspect,0.01),r2.y,r2.z*0.35,1.0+r2.z*0.22);}`;

const FS_SRC = `precision mediump float;varying vec3 vNorm;varying vec2 vUv;
uniform sampler2D uTex;uniform float uHasTex;uniform vec4 uBaseFactor;
void main(){vec4 alb=uHasTex>0.5?texture2D(uTex,vUv)*uBaseFactor:uBaseFactor;
vec3 n=normalize(vNorm);float key=max(dot(n,normalize(vec3(0.55,0.75,0.85))),0.0);
float rim=max(dot(n,normalize(vec3(-0.6,0.3,0.4))),0.0)*0.35;
gl_FragColor=vec4(alb.rgb*(0.38+key*0.70)+vec3(0.16,0.22,0.32)*rim,alb.a);}`;

function readAccessor(gltf, binBytes, idx) {
  const acc = gltf.accessors?.[idx];
  const bv = gltf.bufferViews?.[acc?.bufferView ?? -1];
  if (!acc || !bv) throw new Error(`Missing accessor/view ${idx}`);
  const Ctor = COMP_ARRAYS[acc.componentType];
  if (!Ctor) throw new Error(`Unsupported componentType ${acc.componentType}`);
  const comps = TYPE_COMPS[acc.type] ?? 0;
  const stride = bv.byteStride || COMP_SIZES[acc.componentType] * comps;
  const start = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const out = new Ctor(acc.count * comps);
  if (stride === Ctor.BYTES_PER_ELEMENT * comps) {
    out.set(new Ctor(binBytes.buffer, binBytes.byteOffset + start, out.length));
    return out;
  }
  const view = new DataView(binBytes.buffer, binBytes.byteOffset, binBytes.byteLength);
  const step = COMP_SIZES[acc.componentType];
  const getter = Ctor === Float32Array ? "getFloat32" : Ctor === Uint32Array ? "getUint32" : "getUint16";
  for (let i = 0; i < acc.count; i++) for (let c = 0; c < comps; c++) {
    out[i * comps + c] = view[getter](start + i * stride + c * step, true);
  }
  return out;
}

function readChunks(buffer) {
  const view = new DataView(buffer);
  if (buffer.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2) {
    throw new Error("Invalid binary glTF 2.0 container");
  }
  let offset = 12, gltf = null, bin = null;
  while (offset + 8 <= buffer.byteLength) {
    const len = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const slice = new Uint8Array(buffer, offset + 8, Math.min(len, buffer.byteLength - offset - 8));
    if (type === 0x4e4f534a) gltf = JSON.parse(DECODER.decode(slice));
    else if (type === 0x004e4942) bin = slice;
    offset += 8 + len;
  }
  if (!gltf || !bin) throw new Error("Missing JSON or BIN chunk in GLB");
  return { gltf, bin };
}

function meshBounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let a = 0; a < 3; a++) {
    if (positions[i + a] < min[a]) min[a] = positions[i + a];
    if (positions[i + a] > max[a]) max[a] = positions[i + a];
  }
  return { min, max };
}

/** Parse a binary glTF 2.0 (.glb) buffer into typed geometry arrays and baseColor texture bytes. */
export function parseGlbScene(buffer) {
  const { gltf, bin } = readChunks(buffer);
  const prim = gltf.meshes?.[0]?.primitives?.[0];
  if (!prim?.attributes?.POSITION && prim?.attributes?.POSITION !== 0) throw new Error("GLB missing POSITION");
  const positions = readAccessor(gltf, bin, prim.attributes.POSITION);
  const normals = prim.attributes.NORMAL !== undefined ? readAccessor(gltf, bin, prim.attributes.NORMAL) : null;
  const uvs = prim.attributes.TEXCOORD_0 !== undefined ? readAccessor(gltf, bin, prim.attributes.TEXCOORD_0) : null;
  const indices = prim.indices !== undefined ? readAccessor(gltf, bin, prim.indices) : null;
  const mat = gltf.materials?.[prim.material ?? 0] ?? {};
  const pbr = mat.pbrMetallicRoughness ?? {};
  const imgMeta = pbr.baseColorTexture ? gltf.images?.[gltf.textures?.[pbr.baseColorTexture.index]?.source] : null;
  const imgBv = imgMeta?.bufferView !== undefined ? gltf.bufferViews[imgMeta.bufferView] : null;
  const baseColorBytes = imgBv ? new Uint8Array(bin.buffer, bin.byteOffset + (imgBv.byteOffset || 0), imgBv.byteLength) : null;
  return { positions, normals, uvs, indices, bounds: meshBounds(positions), baseColorFactor: pbr.baseColorFactor ?? [1, 1, 1, 1], baseColorBytes, baseColorMime: imgMeta?.mimeType || null };
}

function makeProgram(gl) {
  const prog = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, VS_SRC], [gl.FRAGMENT_SHADER, FS_SRC]]) {
    const sh = gl.createShader(kind);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || "Shader fail");
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || "Link fail");
  return prog;
}

function bindGeom(gl, prog, scene) {
  const pushBuf = (loc, data, comps, target = gl.ARRAY_BUFFER) => {
    const buf = gl.createBuffer();
    gl.bindBuffer(target, buf);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    if (loc >= 0) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, comps, gl.FLOAT, false, 0, 0); }
    return buf;
  };
  const verts = scene.positions.length / 3;
  const bufs = [
    pushBuf(gl.getAttribLocation(prog, "aPos"), scene.positions, 3),
    pushBuf(gl.getAttribLocation(prog, "aNorm"), scene.normals ?? new Float32Array(verts * 3).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3),
    pushBuf(gl.getAttribLocation(prog, "aUv"), scene.uvs ?? new Float32Array(verts * 2), 2),
  ];
  if (scene.indices) bufs.push(pushBuf(-1, scene.indices, 0, gl.ELEMENT_ARRAY_BUFFER));
  return bufs;
}

async function loadTexture(gl, scene) {
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  try {
    if (scene.baseColorBytes && typeof createImageBitmap === "function") {
      const bmp = await createImageBitmap(new Blob([scene.baseColorBytes], { type: scene.baseColorMime || "image/png" }), { imageOrientation: "flipY" });
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
      bmp.close?.();
      return { tex, hasTex: 1 };
    }
  } catch { /* fallback solid albedo */ }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  return { tex, hasTex: 0 };
}

/** Create an interactive WebGL renderer for a parsed GLB scene inside an existing canvas element. */
export async function createGlbRenderer(canvas, buffer) {
  const scene = parseGlbScene(buffer);
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true }) || canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) throw new Error("WebGL unavailable");
  const prog = makeProgram(gl);
  gl.useProgram(prog);
  const bufs = bindGeom(gl, prog, scene);
  const { tex, hasTex } = await loadTexture(gl, scene);
  const { min, max } = scene.bounds;
  const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  const scale = 1.65 / Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2], 0.001);
  const u = (n) => gl.getUniformLocation(prog, n);
  gl.uniform3fv(u("uCenter"), center);
  gl.uniform4fv(u("uBaseFactor"), scene.baseColorFactor);
  gl.uniform1i(u("uTex"), 0);
  for (const [n, v] of [["uScale", scale], ["uHasTex", hasTex]]) gl.uniform1f(u(n), v);
  const idxType = scene.indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
  const render = (angle, pitch = -0.14) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const [n, v] of [["uYaw", angle], ["uPitch", pitch], ["uAspect", canvas.width / Math.max(canvas.height, 1)]]) gl.uniform1f(u(n), v);
    if (scene.indices) gl.drawElements(gl.TRIANGLES, scene.indices.length, idxType, 0);
    else gl.drawArrays(gl.TRIANGLES, 0, scene.positions.length / 3);
  };
  const dispose = () => { bufs.forEach((b) => gl.deleteBuffer(b)); gl.deleteTexture(tex); gl.deleteProgram(prog); };
  return { scene, render, dispose };
}
