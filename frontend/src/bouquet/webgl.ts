let supported: boolean | undefined

export function hasWebGL() {
  if (supported === undefined) {
    // Checking for the class first avoids asking environments that cannot answer.
    const context =
      typeof WebGL2RenderingContext === 'undefined' ? null : document.createElement('canvas').getContext('webgl2')
    supported = !!context
    context?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return supported
}
