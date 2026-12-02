/**
 * WineIQ - 3D Interactive Hero Experience
 * Procedural Three.js luxury dark burgundy red wine bottle with brushed gold foil neck,
 * ultra-sharp WineIQ cream-and-gold label, realistic studio glass reflections, soft shadows,
 * subtle golden bokeh particles, and smooth slow 360-degree rotation.
 */

const Wine3DModule = (function () {
  'use strict';

  let scene, camera, renderer, container;
  let bottleGroup, particleSystem, baseGlowMesh;
  let frontLabelTex, backLabelTex;
  let animationFrameId = null;
  let isRenderingActive = false;
  let isIntersecting = true;
  let isDocumentVisible = true;
  let lastFrameTime = null;

  // Automatic 360-degree rotation (~26 seconds per full revolution, enabled by default)
  const FULL_REVOLUTION_SECONDS = 26;
  const ROTATION_SPEED = (Math.PI * 2) / FULL_REVOLUTION_SECONDS;
  let autoRotateEnabled = true;
  let autoRotateAngle = -0.28; // Angled slightly so label & vertical glass reflection glint immediately

  // Drag & hover interaction state
  let isDragging = false;
  let activePointerId = null;
  let dragLastX = 0;
  let dragLastY = 0;
  let userRotationY = 0;
  let userRotationX = 0;
  let targetTiltX = 0;
  let targetTiltY = 0;
  let currentTiltX = 0;
  let currentTiltY = 0;

  // Performance & accessibility flags
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  // Track textures/geometries for clean disposal
  const disposableAssets = [];

  function checkWebGLSupport() {
    try {
      const canvas = document.createElement('canvas');
      return !!(
        window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
      );
    } catch (e) {
      return false;
    }
  }

  function init() {
    container = document.getElementById('hero3dContainer');
    if (!container) return;

    const existingCanvas = container.querySelector('canvas.hero-3d-canvas');
    if (existingCanvas) {
      existingCanvas.remove();
    }

    if (!window.THREE || !checkWebGLSupport()) {
      showFallback();
      return;
    }

    try {
      setupScene();
      createEnvironment();
      createLighting();
      createWineBottle();
      createRealisticShadows();
      createGoldParticles();
      setupEvents();
      setupVisibilityObserver();

      // Re-render label textures once custom Google Fonts finish loading for razor-sharp serif typography
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (frontLabelTex && frontLabelTex.image) {
            drawLabelCanvas(frontLabelTex.image, false);
            frontLabelTex.needsUpdate = true;
          }
          if (backLabelTex && backLabelTex.image) {
            drawLabelCanvas(backLabelTex.image, true);
            backLabelTex.needsUpdate = true;
          }
          renderFrame(0);
        });
      }

      lastFrameTime = null;
      renderFrame(0);
      startAnimationLoop();
    } catch (err) {
      console.warn('WineIQ 3D Initialization graceful fallback:', err);
      showFallback();
    }
  }

  function showFallback() {
    if (!container) return;
    const fallback = document.getElementById('hero3dFallback');
    if (fallback) {
      fallback.style.display = 'flex';
    }
  }

  function getResponsiveCameraDistance(width, height) {
    const aspect = width / Math.max(height, 1);
    // Slightly closer framing so bottle is bold and centered while preserving clean margins
    if (aspect < 0.85) return 12.6;
    if (aspect < 1.1) return 11.4;
    return 10.6;
  }

  function setupScene() {
    const width = container.clientWidth || 460;
    const height = container.clientHeight || 520;

    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.18, getResponsiveCameraDistance(width, height));
    camera.lookAt(0, -0.04, 0);

    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isMobile,
      powerPreference: 'high-performance'
    });

    const maxPixelRatio = isMobile ? 1.5 : 2.0;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    renderer.domElement.className = 'hero-3d-canvas';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);
  }

  function createEnvironment() {
    // Realistic dark studio environment with tall vertical softbox strips for natural wine-bottle reflections
    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();

      // Deep espresso-burgundy studio enclosure keeps dark glass rich & moody (never bright pink)
      const sphereGeo = new THREE.SphereGeometry(20, 24, 24);
      const sphereMat = new THREE.MeshBasicMaterial({
        color: 0x160307,
        side: THREE.BackSide
      });
      envScene.add(new THREE.Mesh(sphereGeo, sphereMat));

      // Warm natural ceiling diffuser
      const topDomeGeo = new THREE.CircleGeometry(11, 24);
      topDomeGeo.rotateX(Math.PI / 2);
      const topDomeMat = new THREE.MeshBasicMaterial({ color: 0xf4ede0, side: THREE.DoubleSide });
      const topDome = new THREE.Mesh(topDomeGeo, topDomeMat);
      topDome.position.set(0, 12, 0);
      envScene.add(topDome);

      // Subtle warm cream floor bounce reflection
      const bottomBounceGeo = new THREE.CircleGeometry(10, 24);
      bottomBounceGeo.rotateX(-Math.PI / 2);
      const bottomBounceMat = new THREE.MeshBasicMaterial({ color: 0x2b1b16, side: THREE.DoubleSide });
      const bottomBounce = new THREE.Mesh(bottomBounceGeo, bottomBounceMat);
      bottomBounce.position.set(0, -10, 0);
      envScene.add(bottomBounce);

      // Primary crisp white studio softbox strip (creates classic vertical glass highlight)
      const stripGeo = new THREE.PlaneGeometry(1.85, 16);
      const stripMat = new THREE.MeshBasicMaterial({ color: 0xfffcf5, side: THREE.DoubleSide });
      const stripRight = new THREE.Mesh(stripGeo, stripMat);
      stripRight.position.set(6.5, 1.0, 6.0);
      stripRight.lookAt(0, 0, 0);
      envScene.add(stripRight);

      // Thin secondary champagne-gold accent strip on left flank
      const goldStripGeo = new THREE.PlaneGeometry(1.1, 15);
      const goldMat = new THREE.MeshBasicMaterial({ color: 0xf2d482, side: THREE.DoubleSide });
      const stripLeft = new THREE.Mesh(goldStripGeo, goldMat);
      stripLeft.position.set(-7.2, 0.8, 4.8);
      stripLeft.lookAt(0, 0, 0);
      envScene.add(stripLeft);

      // Subtle deep burgundy edge-definition strip behind left shoulder
      const rimStripGeo = new THREE.PlaneGeometry(2.2, 14);
      const rimMat = new THREE.MeshBasicMaterial({ color: 0x4e0916, side: THREE.DoubleSide });
      const stripBack = new THREE.Mesh(rimStripGeo, rimMat);
      stripBack.position.set(-4.5, 2.0, -7.5);
      stripBack.lookAt(0, 0, 0);
      envScene.add(stripBack);

      const renderTarget = pmremGenerator.fromScene(envScene, 0.03);
      scene.environment = renderTarget.texture;
      disposableAssets.push(renderTarget);
      pmremGenerator.dispose();
    } catch (e) {
      console.info('Using direct lighting mode.');
    }
  }

  function createLighting() {
    // Natural warm studio ambient light
    const ambientLight = new THREE.AmbientLight(0x3a181e, 1.05);
    scene.add(ambientLight);

    // Primary natural studio key light (casts soft real shadow)
    const keyLight = new THREE.DirectionalLight(0xfff8ed, 2.15);
    keyLight.position.set(4.8, 7.5, 6.2);
    keyLight.castShadow = true;
    const shadowRes = isMobile ? 512 : 1024;
    keyLight.shadow.mapSize.width = shadowRes;
    keyLight.shadow.mapSize.height = shadowRes;
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -6.5;
    keyLight.shadow.camera.right = 6.5;
    keyLight.shadow.camera.top = 6.5;
    keyLight.shadow.camera.bottom = -6.5;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    // Gentle front-left fill light so the cream WineIQ label reads naturally
    const frontFillLight = new THREE.DirectionalLight(0xfcf4e6, 0.95);
    frontFillLight.position.set(-2.5, 1.8, 7.5);
    scene.add(frontFillLight);

    // Controlled deep burgundy rim light for shoulder separation (not bright pink)
    const rimLight = new THREE.PointLight(0x5e0a1a, 1.85, 18);
    rimLight.position.set(-4.8, 3.2, -4.5);
    scene.add(rimLight);

    // Warm gold specular accent catching the foil neck and collar
    const goldAccentLight = new THREE.PointLight(0xd4af37, 2.1, 15);
    goldAccentLight.position.set(3.5, 3.8, 4.4);
    scene.add(goldAccentLight);
  }

  function drawLabelCanvas(canvas, isBackLabel) {
    const size = canvas.width;
    const s = size / 1024; // Coordinate scale factor so 2048px renders identically & razor-sharp
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(s, s);

    // 1. Luxury Warm Ivory-Cream Cotton Paper Background
    const bgGrad = ctx.createLinearGradient(0, 0, 1024, 1024);
    bgGrad.addColorStop(0, '#FDFBF6');
    bgGrad.addColorStop(0.5, '#F7F1E4');
    bgGrad.addColorStop(1, '#EFE5D3');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle fine laid-paper horizontal grain
    ctx.fillStyle = 'rgba(65, 14, 24, 0.015)';
    for (let y = 0; y < 1024; y += 6) {
      ctx.fillRect(0, y, 1024, 1.5);
    }

    // Metallic Gold Foil Gradient
    const goldGrad = ctx.createLinearGradient(60, 60, 964, 964);
    goldGrad.addColorStop(0.0, '#A57F1D');
    goldGrad.addColorStop(0.28, '#EBD17D');
    goldGrad.addColorStop(0.52, '#D4AF37');
    goldGrad.addColorStop(0.78, '#F2DE96');
    goldGrad.addColorStop(1.0, '#967014');

    // 2. Crisp Multi-Rule Border (Deep Burgundy Outer + Metallic Gold Double Frame)
    ctx.strokeStyle = '#3B0813';
    ctx.lineWidth = 5;
    ctx.strokeRect(36, 36, 952, 952);

    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 11;
    ctx.strokeRect(56, 56, 912, 912);

    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(76, 76, 872, 872);

    // Refined inner burgundy hairline rule
    ctx.strokeStyle = 'rgba(59, 8, 19, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(92, 92, 840, 840);

    // Corner gold miter diamonds
    const corners = [
      [76, 76], [948, 76], [76, 948], [948, 948]
    ];
    ctx.fillStyle = goldGrad;
    corners.forEach(([cx, cy]) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-10, -10, 20, 20);
      ctx.restore();
    });

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (!isBackLabel) {
      // --- FRONT LUXURY LABEL ---
      // Top filigree divider + heraldic diamond crest
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(512, 148);
      ctx.lineTo(548, 186);
      ctx.lineTo(512, 224);
      ctx.lineTo(476, 186);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#3B0813';
      ctx.beginPath();
      ctx.arc(512, 186, 12, 0, Math.PI * 2);
      ctx.fill();

      // Thin flanking gold hairlines
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(205, 186);
      ctx.lineTo(445, 186);
      ctx.moveTo(579, 186);
      ctx.lineTo(819, 186);
      ctx.stroke();

      // Tracked Eyebrow Subtitle
      ctx.fillStyle = '#876718';
      ctx.font = '600 28px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('G R A N D   R E S E R V E', 512, 290);

      // Sharp Editorial Wordmark: "WineIQ"
      ctx.font = '700 184px "Playfair Display", Georgia, serif';
      const wineWidth = ctx.measureText('Wine').width;
      const iqWidth = ctx.measureText('IQ').width;
      const totalWidth = wineWidth + iqWidth;
      const startX = 512 - totalWidth / 2;

      // Subtle embossed drop shadow for depth
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(36, 10, 16, 0.08)';
      ctx.fillText('Wine', startX + 2, 462);
      ctx.fillStyle = '#2B040C';
      ctx.fillText('Wine', startX, 460);

      // Deep rich antique gold gradient for crisp legibility on cream label
      const textGoldGrad = ctx.createLinearGradient(startX + wineWidth, 380, startX + totalWidth, 540);
      textGoldGrad.addColorStop(0.0, '#8E640C');
      textGoldGrad.addColorStop(0.45, '#C49322');
      textGoldGrad.addColorStop(0.75, '#B28016');
      textGoldGrad.addColorStop(1.0, '#7D5608');

      ctx.fillStyle = 'rgba(110, 76, 10, 0.16)';
      ctx.fillText('IQ', startX + wineWidth + 2, 462);
      ctx.fillStyle = textGoldGrad;
      ctx.fillText('IQ', startX + wineWidth, 460);

      ctx.textAlign = 'center';

      // Minimalist gold & burgundy separator rule
      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(235, 582);
      ctx.lineTo(789, 582);
      ctx.stroke();

      // Luxury Medallion Crest Seal
      ctx.fillStyle = '#3B0813';
      ctx.beginPath();
      ctx.arc(512, 688, 50, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(512, 688, 42, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#F5E6B3';
      ctx.font = '700 26px "Playfair Display", Georgia, serif';
      ctx.fillText('ML', 512, 689);

      // Crisp Footer Typography
      ctx.fillStyle = '#240A10';
      ctx.font = '700 32px "Playfair Display", Georgia, serif';
      ctx.fillText('RED WINE ANALYTICS', 512, 808);

      ctx.fillStyle = '#876718';
      ctx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('PRECISION ENOLOGY  •  UCI BENCHMARK', 512, 868);
    } else {
      // --- BACK MINIMAL LABEL ---
      ctx.fillStyle = '#2B040C';
      ctx.font = '700 76px "Playfair Display", Georgia, serif';
      ctx.fillText('WineIQ', 512, 248);

      ctx.strokeStyle = goldGrad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(300, 322);
      ctx.lineTo(724, 322);
      ctx.stroke();

      ctx.fillStyle = '#3B2C2C';
      ctx.font = '600 28px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('RANDOM FOREST REGRESSION', 512, 422);
      ctx.fillText('11 PHYSICOCHEMICAL PROPERTIES', 512, 488);
      ctx.fillText('1,599 VERIFIED SAMPLES', 512, 554);

      ctx.strokeStyle = 'rgba(179, 143, 43, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(340, 636);
      ctx.lineTo(684, 636);
      ctx.stroke();

      ctx.fillStyle = '#3B0813';
      ctx.font = '700 34px "Playfair Display", Georgia, serif';
      ctx.fillText('QUALITY SCALE  3.0 – 8.0', 512, 724);

      ctx.fillStyle = '#876718';
      ctx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('VINTAGE RESERVE EDITION', 512, 825);
    }

    ctx.restore();
  }

  function createLabelTexture(isBackLabel) {
    const canvas = document.createElement('canvas');
    const resolution = isMobile ? 1024 : 2048;
    canvas.width = resolution;
    canvas.height = resolution;

    drawLabelCanvas(canvas, isBackLabel);

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = renderer.capabilities ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 4;
    disposableAssets.push(texture);
    return texture;
  }

  function createGoldFoilTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0.0, '#B98E23');
    grad.addColorStop(0.25, '#EAD07A');
    grad.addColorStop(0.5, '#D4AF37');
    grad.addColorStop(0.75, '#F3DF98');
    grad.addColorStop(1.0, '#B98E23');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Fine vertical metallic foil brush lines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (let x = 0; x < 512; x += 4) {
      ctx.fillRect(x, 0, 1, 512);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    disposableAssets.push(tex);
    return tex;
  }

  function createWineBottle() {
    bottleGroup = new THREE.Group();

    const modelPivot = new THREE.Group();
    modelPivot.position.y = -3.72;
    bottleGroup.add(modelPivot);

    const radialSegments = isMobile ? 44 : 72;

    // 1. Bottle Glass Profile using smooth SplineCurve shoulders
    const shoulderCurve = new THREE.SplineCurve([
      new THREE.Vector2(1.095, 4.10),
      new THREE.Vector2(1.075, 4.48),
      new THREE.Vector2(0.92, 4.82),
      new THREE.Vector2(0.62, 5.14),
      new THREE.Vector2(0.41, 5.44),
      new THREE.Vector2(0.365, 5.75)
    ]);
    const shoulderPoints = shoulderCurve.getPoints(24);

    const bottlePoints = [
      // Indented punt base
      new THREE.Vector2(0.00, 0.34),
      new THREE.Vector2(0.42, 0.28),
      new THREE.Vector2(0.74, 0.04),
      new THREE.Vector2(0.95, 0.00),
      new THREE.Vector2(1.04, 0.06),
      new THREE.Vector2(1.095, 0.24),
      // Cylindrical body
      new THREE.Vector2(1.095, 1.50),
      new THREE.Vector2(1.095, 3.00),
      // Smooth curved shoulder into neck
      ...shoulderPoints,
      // Neck & glass collar lip
      new THREE.Vector2(0.355, 6.75),
      new THREE.Vector2(0.365, 7.02),
      new THREE.Vector2(0.425, 7.12),
      new THREE.Vector2(0.425, 7.34),
      new THREE.Vector2(0.39, 7.42),
      new THREE.Vector2(0.28, 7.42),
      new THREE.Vector2(0.26, 7.20),
      new THREE.Vector2(0.00, 7.18)
    ];

    const bottleGeo = new THREE.LatheGeometry(bottlePoints, radialSegments);
    disposableAssets.push(bottleGeo);

    // Deep, rich dark burgundy wine glass with crisp specular clearcoat reflections
    const bottleGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x1c0308,
      emissive: 0x070002,
      emissiveIntensity: 0.05,
      roughness: 0.05,
      metalness: 0.08,
      transmission: 0.04,
      transparent: true,
      opacity: 0.99,
      ior: 1.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.025,
      reflectivity: 0.98,
      envMapIntensity: 1.85
    });
    disposableAssets.push(bottleGlassMat);

    const bottleMesh = new THREE.Mesh(bottleGeo, bottleGlassMat);
    bottleMesh.castShadow = true;
    bottleMesh.receiveShadow = true;
    modelPivot.add(bottleMesh);

    // 2. Subtle Deep Garnet Internal Core
    const wineCoreGeo = new THREE.CylinderGeometry(0.92, 0.96, 4.10, 32);
    const wineCoreMat = new THREE.MeshStandardMaterial({
      color: 0x260208,
      roughness: 0.28,
      metalness: 0.05
    });
    const wineCoreMesh = new THREE.Mesh(wineCoreGeo, wineCoreMat);
    wineCoreMesh.position.y = 2.40;
    modelPivot.add(wineCoreMesh);
    disposableAssets.push(wineCoreGeo, wineCoreMat);

    // 3. Premium Brushed Gold Foil Neck Capsule
    const foilPoints = [
      new THREE.Vector2(0.376, 5.68),
      new THREE.Vector2(0.370, 6.35),
      new THREE.Vector2(0.368, 6.80),
      new THREE.Vector2(0.378, 7.03),
      new THREE.Vector2(0.436, 7.12),
      new THREE.Vector2(0.436, 7.36),
      new THREE.Vector2(0.400, 7.45),
      new THREE.Vector2(0.000, 7.45)
    ];
    const foilGeo = new THREE.LatheGeometry(foilPoints, radialSegments);
    const goldFoilTex = createGoldFoilTexture();

    const goldFoilMat = new THREE.MeshPhysicalMaterial({
      map: goldFoilTex,
      color: 0xf4dc8c,
      metalness: 0.90,
      roughness: 0.22,
      clearcoat: 0.45,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.65
    });

    const foilMesh = new THREE.Mesh(foilGeo, goldFoilMat);
    foilMesh.castShadow = true;
    modelPivot.add(foilMesh);
    disposableAssets.push(foilGeo, goldFoilMat);

    // Embossed gold capsule collar ring
    const bandGeo = new THREE.TorusGeometry(0.378, 0.015, 12, radialSegments);
    bandGeo.rotateX(Math.PI / 2);
    const bandMesh = new THREE.Mesh(bandGeo, goldFoilMat);
    bandMesh.position.y = 5.68;
    modelPivot.add(bandMesh);
    disposableAssets.push(bandGeo);

    // Subtle dark burgundy neck trim band below gold foil
    const neckBandGeo = new THREE.CylinderGeometry(0.382, 0.392, 0.13, radialSegments, 1, true);
    const neckBandMat = new THREE.MeshPhysicalMaterial({
      color: 0x2b040c,
      roughness: 0.32,
      metalness: 0.20,
      clearcoat: 0.55
    });
    const neckBandMesh = new THREE.Mesh(neckBandGeo, neckBandMat);
    neckBandMesh.position.y = 5.60;
    modelPivot.add(neckBandMesh);
    disposableAssets.push(neckBandGeo, neckBandMat);

    // 4. Crisp Luxury WineIQ Front Label (centered facing +Z)
    const frontLabelArc = Math.PI * 0.72;
    const frontLabelGeo = new THREE.CylinderGeometry(
      1.103,
      1.103,
      2.28,
      48,
      1,
      true,
      -frontLabelArc / 2,
      frontLabelArc
    );
    frontLabelTex = createLabelTexture(false);
    const frontLabelMat = new THREE.MeshPhysicalMaterial({
      map: frontLabelTex,
      roughness: 0.46,
      metalness: 0.12,
      clearcoat: 0.20,
      clearcoatRoughness: 0.32,
      envMapIntensity: 0.90
    });
    const frontLabelMesh = new THREE.Mesh(frontLabelGeo, frontLabelMat);
    frontLabelMesh.position.y = 2.48;
    frontLabelMesh.receiveShadow = true;
    modelPivot.add(frontLabelMesh);
    disposableAssets.push(frontLabelGeo, frontLabelMat);

    // 5. Minimal Back Label (centered facing -Z for 360-degree rotation)
    const backLabelArc = Math.PI * 0.48;
    const backLabelGeo = new THREE.CylinderGeometry(
      1.103,
      1.103,
      1.58,
      36,
      1,
      true,
      Math.PI - backLabelArc / 2,
      backLabelArc
    );
    backLabelTex = createLabelTexture(true);
    const backLabelMat = new THREE.MeshPhysicalMaterial({
      map: backLabelTex,
      roughness: 0.50,
      metalness: 0.10,
      clearcoat: 0.15,
      envMapIntensity: 0.80
    });
    const backLabelMesh = new THREE.Mesh(backLabelGeo, backLabelMat);
    backLabelMesh.position.y = 2.38;
    backLabelMesh.receiveShadow = true;
    modelPivot.add(backLabelMesh);
    disposableAssets.push(backLabelGeo, backLabelMat);

    // Centered horizontally with poised slight editorial tilt
    bottleGroup.position.set(0, 0, 0);
    bottleGroup.rotation.z = -0.04;
    bottleGroup.rotation.y = autoRotateAngle;
    scene.add(bottleGroup);
  }

  function createRealisticShadows() {
    // 1. Directional Shadow Catcher Plane directly beneath the bottle
    const shadowPlaneGeo = new THREE.PlaneGeometry(18, 18);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.14 });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.position.set(0, -3.98, 0);
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);
    disposableAssets.push(shadowPlaneGeo, shadowPlaneMat);

    // 2. Soft Ambient Contact Shadow + Subtle Gold Halo directly under the punt base
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 120);
    grad.addColorStop(0.0, 'rgba(30, 8, 14, 0.36)');
    grad.addColorStop(0.4, 'rgba(59, 12, 22, 0.14)');
    grad.addColorStop(0.75, 'rgba(212, 175, 55, 0.06)');
    grad.addColorStop(1.0, 'rgba(249, 246, 240, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(canvas);
    const geo = new THREE.PlaneGeometry(3.8, 3.8);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false
    });

    baseGlowMesh = new THREE.Mesh(geo, mat);
    baseGlowMesh.position.set(0, -3.97, 0);
    scene.add(baseGlowMesh);
    disposableAssets.push(tex, geo, mat);
  }

  function createParticleSpriteTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(32, 32, 1.5, 32, 32, 30);
    grad.addColorStop(0.0, 'rgba(255, 246, 210, 0.95)');
    grad.addColorStop(0.32, 'rgba(212, 175, 55, 0.72)');
    grad.addColorStop(0.68, 'rgba(212, 175, 55, 0.18)');
    grad.addColorStop(1.0, 'rgba(212, 175, 55, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const tex = new THREE.CanvasTexture(canvas);
    disposableAssets.push(tex);
    return tex;
  }

  function createGoldParticles() {
    // Refined, understated gold dust particles (30 desktop / 14 mobile)
    const particleCount = isMobile ? 14 : 30;
    const positions = new Float32Array(particleCount * 3);
    const speeds = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      const radius = 1.75 + Math.random() * 1.95;
      const angle = Math.random() * Math.PI * 2;

      positions[i3] = Math.cos(angle) * radius;
      positions[i3 + 1] = -3.6 + Math.random() * 7.2;
      positions[i3 + 2] = Math.sin(angle) * radius;

      speeds[i] = 0.18 + Math.random() * 0.24;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const particleSprite = createParticleSpriteTexture();
    const particleMaterial = new THREE.PointsMaterial({
      map: particleSprite,
      color: 0xD4AF37,
      size: isMobile ? 0.14 : 0.17,
      transparent: true,
      opacity: 0.58,
      blending: THREE.NormalBlending,
      depthWrite: false
    });

    particleSystem = new THREE.Points(geometry, particleMaterial);
    particleSystem.userData = { speeds, phases, particleCount };
    scene.add(particleSystem);
    disposableAssets.push(geometry, particleMaterial);
  }

  function setupEvents() {
    if (renderer && renderer.domElement) {
      const canvas = renderer.domElement;
      canvas.addEventListener('pointerdown', onCanvasPointerDown, { passive: true });
      canvas.addEventListener('pointerup', onCanvasPointerUp, { passive: true });
      canvas.addEventListener('pointercancel', onCanvasPointerUp, { passive: true });
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onCanvasPointerUp, { passive: true });
    window.addEventListener('resize', onWindowResize, { passive: true });

    document.addEventListener('visibilitychange', () => {
      isDocumentVisible = !document.hidden;
      if (isDocumentVisible) {
        lastFrameTime = null;
      }
      checkAnimationLoopState();
    });
  }

  function onCanvasPointerDown(e) {
    isDragging = true;
    activePointerId = e.pointerId;
    dragLastX = e.clientX;
    dragLastY = e.clientY;
    if (renderer && renderer.domElement && renderer.domElement.setPointerCapture) {
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch (_) {}
    }
  }

  function onCanvasPointerUp(e) {
    if (!isDragging) return;
    if (activePointerId !== null && e && e.pointerId !== undefined && e.pointerId !== activePointerId) {
      return;
    }
    isDragging = false;
    if (renderer && renderer.domElement && renderer.domElement.releasePointerCapture && activePointerId !== null) {
      try {
        renderer.domElement.releasePointerCapture(activePointerId);
      } catch (_) {}
    }
    activePointerId = null;
  }

  function onPointerMove(e) {
    if (!container) return;

    if (isDragging) {
      const dx = e.clientX - dragLastX;
      const dy = e.clientY - dragLastY;
      dragLastX = e.clientX;
      dragLastY = e.clientY;

      userRotationY += dx * 0.0085;
      userRotationX = Math.max(-0.35, Math.min(0.35, userRotationX + dy * 0.005));
      return;
    }

    if (prefersReducedMotion) return;

    const rect = container.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const normX = Math.max(-1, Math.min(1, (e.clientX - centerX) / (window.innerWidth / 2)));
    const normY = Math.max(-1, Math.min(1, (e.clientY - centerY) / (window.innerHeight / 2)));

    targetTiltY = normX * 0.16;
    targetTiltX = normY * 0.08;
  }

  function onWindowResize() {
    if (!container || !camera || !renderer) return;
    const width = container.clientWidth || 460;
    const height = container.clientHeight || 520;

    camera.aspect = width / height;
    camera.position.z = getResponsiveCameraDistance(width, height);
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
  }

  function setupVisibilityObserver() {
    if ('IntersectionObserver' in window && container) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isIntersecting = entry.isIntersecting;
            if (isIntersecting) {
              lastFrameTime = null;
            }
            checkAnimationLoopState();
          });
        },
        { threshold: 0 }
      );
      observer.observe(container);
    }
  }

  function checkAnimationLoopState() {
    const shouldRender = isIntersecting && isDocumentVisible;
    if (shouldRender && !isRenderingActive) {
      isRenderingActive = true;
      lastFrameTime = null;
      startAnimationLoop();
    } else if (!shouldRender && isRenderingActive) {
      isRenderingActive = false;
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    }
  }

  function startAnimationLoop() {
    isRenderingActive = true;
    if (animationFrameId !== null) return;

    function loop(now) {
      if (!isRenderingActive) {
        animationFrameId = null;
        return;
      }

      if (lastFrameTime === null) {
        lastFrameTime = now;
      }
      const dt = Math.max(0.001, Math.min(0.20, (now - lastFrameTime) * 0.001));
      lastFrameTime = now;

      renderFrame(dt);
      animationFrameId = requestAnimationFrame(loop);
    }

    animationFrameId = requestAnimationFrame(loop);
  }

  function renderFrame(dt) {
    if (!renderer || !scene || !camera) return;

    const time = performance.now() * 0.001;

    // Continuous 360-degree rotation (~26 seconds per full revolution), enabled by default
    if (autoRotateEnabled && !isDragging && dt > 0) {
      autoRotateAngle = (autoRotateAngle + dt * ROTATION_SPEED) % (Math.PI * 2);
      // Gently relax vertical drag tilt back to upright once user releases
      userRotationX *= Math.pow(0.2, dt);
    }

    // Smooth damping for subtle hover parallax
    currentTiltY += (targetTiltY - currentTiltY) * 0.05;
    currentTiltX += (targetTiltX - currentTiltX) * 0.05;

    // Gentle floating levitation
    const floatY = Math.sin(time * 0.95) * 0.055;

    if (bottleGroup) {
      bottleGroup.position.y = floatY;
      bottleGroup.rotation.y = autoRotateAngle + userRotationY + currentTiltY;
      bottleGroup.rotation.x = userRotationX + currentTiltX;
    }

    if (baseGlowMesh) {
      const shadowScale = 1 - floatY * 0.35;
      baseGlowMesh.scale.set(shadowScale, shadowScale, 1);
    }

    if (particleSystem && particleSystem.geometry && dt > 0) {
      const positions = particleSystem.geometry.attributes.position.array;
      const speeds = particleSystem.userData.speeds;
      const phases = particleSystem.userData.phases;
      const count = particleSystem.userData.particleCount;

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        positions[i3 + 1] += speeds[i] * dt;
        positions[i3] += Math.cos(time * 0.8 + phases[i]) * 0.09 * dt;
        positions[i3 + 2] += Math.sin(time * 0.8 + phases[i]) * 0.09 * dt;

        if (positions[i3 + 1] > 3.8) {
          positions[i3 + 1] = -3.6;
        }
      }
      particleSystem.geometry.attributes.position.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }

  return {
    init: init,
    getState: function () {
      return {
        autoRotateEnabled: autoRotateEnabled,
        isRenderingActive: isRenderingActive,
        isDragging: isDragging,
        autoRotateAngle: autoRotateAngle,
        rotationY: bottleGroup ? bottleGroup.rotation.y : 0,
        positionY: bottleGroup ? bottleGroup.position.y : 0
      };
    }
  };
})();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', Wine3DModule.init);
} else {
  setTimeout(Wine3DModule.init, 0);
}
