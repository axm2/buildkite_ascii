import * as THREE from 'three';

const fragmentShader = `
uniform sampler2D uTexture;
uniform float cellSize;
uniform vec2 resolution;
uniform vec2 mousePos;
uniform vec3 uColor;
uniform int asciiStyle;
uniform bool invert;
uniform bool colorMode;
uniform int colorPalette;
uniform float brightnessAdjust;
uniform float contrastAdjust;

varying vec2 vUv;

float getChar(float brightness, vec2 p, int style) {
  vec2 grid = floor(p * 5.0);
  float val = 0.0;

  if (style == 0) { // Standard
    if (brightness < 0.15) val = 0.0;
    else if (brightness < 0.30) val = (grid.x == 2.0 && grid.y == 1.0) ? 1.0 : 0.0;
    else if (brightness < 0.45) val = (grid.x == 2.0 && (grid.y == 1.0 || grid.y == 3.0)) ? 1.0 : 0.0;
    else if (brightness < 0.60) val = (grid.x == 2.0 || grid.y == 2.0) ? 1.0 : 0.0;
    else if (brightness < 0.80) val = (grid.x == 2.0 || grid.y == 2.0 || abs(grid.x - grid.y) == 0.0 || abs(grid.x + grid.y - 4.0) == 0.0) ? 1.0 : 0.0;
    else val = (grid.x == 1.0 || grid.x == 3.0 || grid.y == 1.0 || grid.y == 3.0) ? 1.0 : 0.0;
  } else if (style == 2) { // Minimal
    if (brightness < 0.05) val = 0.0;
    else if (brightness < 0.25) val = (grid.x == 2.0 && grid.y == 2.0) ? 1.0 : 0.0; // Dot
    else if (brightness < 0.5) val = (grid.y == 2.0 && (grid.x > 0.0 && grid.x < 4.0)) ? 1.0 : 0.0; // Dash
    else val = (grid.x == 2.0 || grid.y == 2.0) ? 1.0 : 0.0; // Plus
  }
  return val;
}

vec3 applyColorPalette(vec3 color, int palette) {
  if (palette == 1) { // Buildkite Green (#00E680)
    float lum = dot(color, vec3(0.299, 0.587, 0.114));
    return vec3(0.0, 0.902, 0.502) * lum * 1.5;
  }
  if (palette == 2) { float l = dot(color, vec3(0.299, 0.587, 0.114)); return vec3(l * 1.0, l * 0.6, l * 0.2); }
  if (palette == 3) { float l = dot(color, vec3(0.299, 0.587, 0.114)); return vec3(0.0, l * 0.8, l); }
  if (palette == 4) { float l = dot(color, vec3(0.299, 0.587, 0.114)); return vec3(0.1, 0.2, l); }
  if (palette == 5) { // Custom Color
    float lum = dot(color, vec3(0.299, 0.587, 0.114));
    return uColor * lum * 1.5;
  }
  return color;
}

void main() {
  vec2 uv = vUv;

  // Pixelate logic: resolution must match screen size for square cells
  vec2 cellCount = resolution / cellSize;
  vec2 cellCoord = floor(uv * cellCount);
  vec2 cellUV = (cellCoord + 0.5) / cellCount;

  vec4 cellColor = texture2D(uTexture, cellUV);

  if (cellColor.a < 0.1) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float brightness = dot(cellColor.rgb * 1.2, vec3(0.299, 0.587, 0.114));
  brightness = (brightness - 0.5) * contrastAdjust + 0.5 + brightnessAdjust;

  if (invert) brightness = 1.0 - brightness;

  vec2 localUV = fract(uv * cellCount);
  float charValue = getChar(brightness, localUV, asciiStyle);

  vec3 finalColor;
  if (colorMode) {
    finalColor = cellColor.rgb * charValue;
  } else {
    finalColor = vec3(brightness * charValue);
  }

  if (colorPalette == 5) {
    float lum = dot(finalColor, vec3(0.299, 0.587, 0.114));
    finalColor = uColor * lum * 2.0; 
  } else {
    finalColor = applyColorPalette(finalColor, colorPalette);
  }

  gl_FragColor = vec4(finalColor, charValue);
}
`;

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export class AsciiMaterial extends THREE.ShaderMaterial {
  constructor(options = {}) {
    super({
      uniforms: {
        uTexture: { value: null },
        cellSize: { value: options.cellSize || 10 },
        resolution: { value: new THREE.Vector2(800, 600) }, // Default placeholder, updated in init
        mousePos: { value: new THREE.Vector2(0, 0) },
        uColor: { value: options.uColor || new THREE.Color(0, 1, 0) },
        asciiStyle: { value: options.asciiStyle || 2 },
        invert: { value: options.invert || false },
        colorMode: { value: options.colorMode !== undefined ? options.colorMode : true },
        colorPalette: { value: options.colorPalette || 0 },
        brightnessAdjust: { value: options.brightnessAdjust || 0.0 },
        contrastAdjust: { value: options.contrastAdjust || 1.0 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
    });
  }
}