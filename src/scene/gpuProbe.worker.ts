/** Runs off the main thread: asks for a WebGL context on an OffscreenCanvas and reports whether it is backed by a real GPU. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|basic render|software|microsoft basic/i;

self.onmessage = () => {
  let real = false;
  try {
    const canvas = new OffscreenCanvas(1, 1);
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGL2RenderingContext | WebGLRenderingContext | null;
    if (gl) {
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
      real = !SOFTWARE.test(renderer);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    real = false;
  }
  (self as unknown as Worker).postMessage(real);
};
