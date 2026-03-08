🌌 Aurora Globe Visualization with Spark.js
Gaussian Splatting 기술 테스트용 한반도 상공 오로라 3D 시각화 

이 프로젝트는 THREE.js와 Spark.js를 사용하여 지구본 위의 특정 좌표(한반도) 상공에 역동적으로 춤추는 오로라 현상을 리얼타임으로 렌더링합니다.  

!['샘플 이미지'](https://github.com/thlee33/aurora-globe/blob/main/example.png)


Spark.js URL   
https://github.com/sparkjsdev/spark 


✨ Features
Realistic 3D Globe: 고해상도 지형 및 대기 텍스처를 적용한 실감나는 지구본 구현.
Dynamic Aurora Curtain: 커스텀 GLSL 셰이더를 활용하여 바람에 펄럭이는 듯한 오로라의 동적 물결과 수직 빛기둥 표현.
Spark.js Integration: 15,000개 이상의 가우시안 스플릿(Gaussian Splats) 입자를 절차적으로 생성하여 오로라 주변의 신비로운 에너지 빛무리 구현.
Interactive Control: OrbitControls를 통한 자유로운 시선 회전 및 줌 인/아웃.

🛠 Tech Stack
Core: JavaScript (ES6+), HTML5, CSS3
3D Engine: Three.js
Visual Effects: Spark.js (Procedural Gaussian Splatting Library)
Shader: GLSL (Custom Vertex/Fragment Shaders)

💡 Technical Insight: Why Spark.js?
본 프로젝트에서 사용된 Spark.js는 일반적인 메쉬 기반의 입자 시스템보다 훨씬 부드럽고 풍성한 질감을 제공합니다.

Anisotropy: 가우시안 입자를 수직으로 길게 늘려 오로라 특유의 '레이저 광선' 느낌을 구현했습니다.
Lightweight: 수만 개의 스플릿 입자를 사용함에도 불구하고 저사양 환경에서도 부드러운 프레임워크를 유지합니다.
