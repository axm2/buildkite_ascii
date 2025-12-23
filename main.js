import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AsciiMaterial } from './ascii-shader.js';

const CONFIG = {
  containerId: 'canvas-container',
  camera: { x: -10, y: 6, z: 160, fov: 50 },
  model: { path: './buildkite-logomark-3d.gltf', scale: 30, x: 0, y: 0, z: 0 },
  lights: { ambient: 2.0, main: 4.0, secondary: 2.0 },
  scene: {
    bgColor: '#00E680', // Default accent color from theme
    rotationSpeed: 0.3
  }
};

class AsciiScene {
  constructor() {
    this.container = document.getElementById(CONFIG.containerId);
    if (!this.container) {
        console.error("Container not found");
        return;
    }
    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;
    this.clock = new THREE.Clock();
    
    this.init();
    this.setupEvents();
    this.animate();
  }

  init() {
    // 1. Setup Renderer
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.container.appendChild(this.renderer.domElement);

    // 2. Setup Off-Screen Scene (The 3D content)
    this.offScreenScene = new THREE.Scene();
    
    const aspect = this.width / this.height;
    this.offScreenCamera = new THREE.PerspectiveCamera(CONFIG.camera.fov, aspect, 0.1, 1000);
    this.offScreenCamera.position.set(CONFIG.camera.x, CONFIG.camera.y, CONFIG.camera.z);

    // 3. Setup Render Target (FBO)
    this.renderTarget = new THREE.WebGLRenderTarget(
      this.width * window.devicePixelRatio, 
      this.height * window.devicePixelRatio, 
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        samples: 4 
      }
    );

    // 4. Setup Main Scene (The Quad showing the effect)
    this.mainScene = new THREE.Scene();
    this.orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    
    // ASCII Material Setup
    this.asciiMaterial = new AsciiMaterial({
      uColor: new THREE.Color(CONFIG.scene.bgColor),
      colorPalette: 5, // Use custom palette
      cellSize: 5,     // Match React default
      asciiStyle: 2    // Minimal
    });
    
    // Explicitly set resolution uniform to match initial container size
    this.asciiMaterial.uniforms.resolution.value.set(this.width, this.height);
    
    // Fullscreen Quad
    const geometry = new THREE.PlaneGeometry(2, 2);
    this.quad = new THREE.Mesh(geometry, this.asciiMaterial);
    this.mainScene.add(this.quad);

    // 5. Add Lights
    this.addLights();

    // 6. Load Model
    this.loadModel();
  }

  addLights() {
    const ambientLight = new THREE.HemisphereLight(0xffffff, 0x000000, CONFIG.lights.ambient);
    this.offScreenScene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, CONFIG.lights.main);
    mainLight.position.set(5, 5, 5);
    this.offScreenScene.add(mainLight);

    const secondaryLight = new THREE.DirectionalLight(0xffffff, CONFIG.lights.secondary);
    secondaryLight.position.set(-5, 300, -500);
    this.offScreenScene.add(secondaryLight);
  }

  loadModel() {
    const loader = new GLTFLoader();
    
    loader.load(
      CONFIG.model.path,
      (gltf) => {
        this.modelGroup = new THREE.Group();
        const model = gltf.scene;
        model.scale.set(CONFIG.model.scale, CONFIG.model.scale, CONFIG.model.scale);
        model.position.set(CONFIG.model.x, CONFIG.model.y, CONFIG.model.z);
        
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        model.position.sub(center);
        
        this.modelGroup.add(model);
        this.offScreenScene.add(this.modelGroup);
      },
      undefined,
      (error) => {
        console.warn('Model load failed, using fallback geometry.', error);
        this.createFallbackGeometry();
      }
    );
  }

  createFallbackGeometry() {
    // Fallback: A simple torus knot if the custom GLTF is missing
    const geometry = new THREE.TorusKnotGeometry(10, 3, 100, 16);
    const material = new THREE.MeshStandardMaterial({ 
      color: 0x00E680, 
      roughness: 0.2,
      metalness: 0.5
    });
    this.modelGroup = new THREE.Group();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.set(2, 2, 2);
    this.modelGroup.add(mesh);
    this.offScreenScene.add(this.modelGroup);
  }

  setupEvents() {
    window.addEventListener('resize', this.onResize.bind(this));
    this.container.addEventListener('mousemove', this.onMouseMove.bind(this));
  }

  onResize() {
    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;

    this.offScreenCamera.aspect = this.width / this.height;
    this.offScreenCamera.updateProjectionMatrix();

    this.renderer.setSize(this.width, this.height);
    this.renderTarget.setSize(this.width * window.devicePixelRatio, this.height * window.devicePixelRatio);
    
    // CRITICAL: Update resolution uniform so cells stay square and correct size
    if (this.asciiMaterial) {
        this.asciiMaterial.uniforms.resolution.value.set(this.width, this.height);
    }
  }

  onMouseMove(event) {
    const rect = this.container.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = rect.height - (event.clientY - rect.top); // Flip Y
    if (this.asciiMaterial) {
        this.asciiMaterial.uniforms.mousePos.value.set(x, y);
    }
  }

  animate() {
    requestAnimationFrame(this.animate.bind(this));
    
    const delta = this.clock.getDelta();

    if (this.modelGroup) {
      this.modelGroup.rotation.y += delta * CONFIG.scene.rotationSpeed;
    }

    // 1. Render Off-Screen
    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.clear(); 
    this.renderer.render(this.offScreenScene, this.offScreenCamera);

    // 2. Render ASCII Effect
    this.renderer.setRenderTarget(null);
    this.asciiMaterial.uniforms.uTexture.value = this.renderTarget.texture;
    this.renderer.render(this.mainScene, this.orthoCamera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
    new AsciiScene();
});