import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { generators } from "@sparkjsdev/spark";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020208); // 짙은 우주 배경

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 5.5;
controls.maxDistance = 15;

const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);
const directionalLight = new THREE.DirectionalLight(0xffffff, 2.0);
directionalLight.position.set(10, 5, 5);
scene.add(directionalLight);

const radius = 5;
const textureLoader = new THREE.TextureLoader();
const earthGeo = new THREE.SphereGeometry(radius, 64, 64);
const earthMat = new THREE.MeshStandardMaterial({
    map: textureLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg'),
    roughness: 0.6,
    metalness: 0.1,
    emissive: new THREE.Color(0x111122),
    emissiveIntensity: 0.5
});
const globe = new THREE.Mesh(earthGeo, earthMat);
// 23.5도 지구 기울기 복구
globe.rotation.z = 23.5 * Math.PI / 180;
scene.add(globe);

const wireGeo = new THREE.EdgesGeometry(new THREE.SphereGeometry(radius + 0.01, 32, 32));
const wireMat = new THREE.LineBasicMaterial({ color: 0x112244, transparent: true, opacity: 0.1 });
const wireGlobe = new THREE.LineSegments(wireGeo, wireMat);
globe.add(wireGlobe);

// --- 4. 한반도 정확한 좌표 (math 수정) ---
const lat = 24 * (Math.PI / 180);
const lon = 116 * (Math.PI / 180);

// 가장 처음 사용했던 완벽히 매칭되는 구면 좌표계 변환을 복구합니다.
// (Three.js의 Equirectangular 텍스처 그리니치 중앙 매핑과 일치)
const koreaPosLocal = new THREE.Vector3(
    radius * Math.cos(lat) * Math.cos(lon),
    radius * Math.sin(lat),
    -radius * Math.cos(lat) * Math.sin(lon)
);

globe.updateMatrixWorld();
const offset = koreaPosLocal.clone().normalize().multiplyScalar(4.5);
camera.position.copy(koreaPosLocal).add(offset);
controls.target.copy(koreaPosLocal);
controls.update();

const up = new THREE.Vector3(0, 1, 0);
const normal = koreaPosLocal.clone().normalize();
const surfaceRotation = new THREE.Quaternion().setFromUnitVectors(up, normal);

// --- 5. 진짜 오로라 (GLSL Shader Material) ---
const auroraVertexShader = `
    varying vec2 vUv;
    varying vec3 vPosition;
    uniform float time;
    
    void main() {
        vUv = uv;
        vPosition = position;
        
        vec3 pos = position;
        float wave = sin(pos.x * 3.0 + time * 1.5) * 0.1 
                   + cos(pos.z * 2.0 + time * 1.0) * 0.1;

        vec2 dir = normalize(pos.xz);
        pos.x += dir.x * wave * vUv.y;
        pos.z += dir.y * wave * vUv.y;
        
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
`;

const auroraFragmentShader = `
    varying vec2 vUv;
    varying vec3 vPosition;
    uniform float time;
    
    void main() {
        float yFade = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.4, vUv.y);
        
        float streak1 = sin(vUv.x * 60.0 + time * 2.0) * 0.5 + 0.5;
        float streak2 = sin(vUv.x * 150.0 - time * 1.0) * 0.5 + 0.5;
        float streaks = pow(streak1 * streak2, 1.5); 
        
        float waveAlpha = sin(vUv.x * 12.0 + time * 0.8) * 0.5 + 0.5;
        
        vec3 colorBottom = vec3(0.0, 1.0, 0.6); 
        vec3 colorTop    = vec3(0.7, 0.2, 1.0); 
        vec3 auroraColor = mix(colorBottom, colorTop, vUv.y);
        auroraColor += vec3(0.3, 0.9, 1.0) * streaks * 1.5;
        
        float alpha = (0.2 + streaks * 0.8) * waveAlpha * yFade;
        gl_FragColor = vec4(auroraColor, alpha * 2.0); 
    }
`;

const auroraUniforms = { time: { value: 0.0 } };

const auroraMat = new THREE.ShaderMaterial({
    vertexShader: auroraVertexShader,
    fragmentShader: auroraFragmentShader,
    uniforms: auroraUniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
});

const radiusAurora = 1.2;
const heightAurora = 1.5;

// ★핵심 해결 포인트★
// 이전엔 X축을 벗어난 곡면의 중심축이 피벗이라서, '아크(호)' 부분이 옆으로 1.2만큼,
// 즉 지구 표면에서 무려 1500km나 옆(중국)으로 밀려나게 렌더링되고 있었습니다.
// 따라서 -0.15~0.15로 곡면을 생성한 뒤 꼭 translate(-radiusAurora, 0, 0)을 해줘야 호가 0축에 붙습니다!
const ribbonGeo = new THREE.CylinderGeometry(
    radiusAurora, radiusAurora, heightAurora,
    128, 16, true,
    -Math.PI * 0.15, Math.PI * 0.3 // 0을 중심으로 대칭되게 호를 그림
);
ribbonGeo.translate(-radiusAurora, 0, 0); // 아크(커튼)를 피벗 좌표(기준점)으로 이동

const auroraMesh = new THREE.Mesh(ribbonGeo, auroraMat);

const heightAboveSurfaceA = heightAurora / 2 + 0.1;
const auroraCenterLocalA = koreaPosLocal.clone().normalize().multiplyScalar(radius + heightAboveSurfaceA);

auroraMesh.position.copy(auroraCenterLocalA);
auroraMesh.quaternion.copy(surfaceRotation);
// 한반도의 동서축으로 뻗게 회전
auroraMesh.rotateY(Math.PI / 4);

globe.add(auroraMesh);


// --- 6. Spark.js 스플랫 적용 ---
const auroraParticlesControls = generators.snowBox({
    box: new THREE.Box3(
        new THREE.Vector3(-1.0, -0.6, -0.3),
        new THREE.Vector3(1.0, 0.6, 0.3)
    ),
    minY: Number.NEGATIVE_INFINITY,
    numSplats: 8000,
    density: 80,
    anisoScale: new THREE.Vector3(0.1, 0.4, 0.1),
    minScale: 0.02,
    maxScale: 0.08,
    fallDirection: new THREE.Vector3(0, 0, 0),
    fallVelocity: 0.0,
    wanderScale: 0.15,
    wanderVariance: 2.0,
    color1: new THREE.Color(0x00ff88),
    color2: new THREE.Color(0xa742f5),
    opacity: 0.3,
});

const splatMesh = auroraParticlesControls.snow;
const heightAboveSurfaceB = heightAurora / 2;
const auroraCenterLocalB = koreaPosLocal.clone().normalize().multiplyScalar(radius + heightAboveSurfaceB);

splatMesh.position.copy(auroraCenterLocalB);
splatMesh.quaternion.copy(surfaceRotation);
splatMesh.rotateY(Math.PI / 4);
globe.add(splatMesh);


// --- 7. 렌더 루프 및 리사이즈 처리 ---
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
    const time = clock.getElapsedTime();
    controls.update();

    globe.rotation.y += 0.0005;

    auroraUniforms.time.value = time;

    if (auroraParticlesControls.onFrame) {
        auroraParticlesControls.onFrame();
    }

    auroraMesh.position.copy(auroraCenterLocalA).addTarget(
        normal.clone().multiplyScalar(Math.sin(time) * 0.05), auroraMesh.position
    );

    renderer.render(scene, camera);
});

THREE.Vector3.prototype.addTarget = function (v, out) {
    out.x = this.x + v.x;
    out.y = this.y + v.y;
    out.z = this.z + v.z;
    return out;
};
