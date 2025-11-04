import * as THREE from "three";

async function loadVideoOnScene(
  colorSpaceShader,
  shadowShader,
  fragmentShader
) {
  return new Promise((resolve) => {
    let video, videoTexture;
    video = document.createElement("video");
    video.src = "video.mp4";
    video.id = "video" + Math.random();
    video.load();
    video.muted = true;
    video.loop = true;

    video.onloadeddata = function () {
      videoTexture = new THREE.VideoTexture(video);
      videoTexture.minFilter = THREE.NearestFilter;
      videoTexture.magFilter = THREE.NearestFilter;
      videoTexture.generateMipmaps = false;
      videoTexture.format = THREE.RGBAFormat;
      let cloudMaterial;

      if (fragmentShader === "FragmentShader") {
        cloudMaterial = new THREE.ShaderMaterial({
          uniforms: {
            tex: { type: "t", value: videoTexture },
          },
          vertexShader: document.getElementById(colorSpaceShader).text,
          fragmentShader: document.getElementById("FragmentShader").text,
          glslVersion: THREE.GLSL3,
        });
      } else {
        cloudMaterial = new THREE.ShaderMaterial({
          uniforms: {
            tex: { type: "t", value: videoTexture },
          },
          vertexShader: document.getElementById(colorSpaceShader).text,
          fragmentShader: document.getElementById("FragmentShader").text,
          glslVersion: THREE.GLSL3,
          blending: THREE.AdditiveBlending,
          transparent: true
        });
      }

      let shadowMaterial = new THREE.ShaderMaterial({
        uniforms: {
          tex: { type: "t", value: videoTexture },
        },
        vertexShader: document.getElementById(shadowShader).text,
        fragmentShader: document.getElementById("ShadowFragmentShader").text,
        glslVersion: THREE.GLSL3,
      });


      const geometry = new THREE.BufferGeometry();
      const positions = [];
      for (let i = 0; i < video.videoHeight; i++)
        for (let j = 0; j < video.videoWidth; j++) {
          const x = (i + 0.5) / video.videoHeight;
          const y = (j + 0.5) / video.videoWidth;
          const z = 0;

          positions.push(x, y, z);
        }

      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3)
      );
      geometry.computeBoundingSphere();

      const points = new THREE.Points(geometry, cloudMaterial);
      points.name = "points";
      const shadowPoints = new THREE.Points(geometry, shadowMaterial);

      let planeGeometry = new THREE.PlaneGeometry(
        1,
        video.videoHeight / video.videoWidth
      );
      var material = new THREE.MeshBasicMaterial({
        map: videoTexture,
        side: THREE.DoubleSide,
      });
      let plan = new THREE.Mesh(planeGeometry, material);
      plan.receiveShadow = false;
      plan.castShadow = false;
      plan.position.z = -1;
      plan.scale.set(2, 2, 2)

      video.play();
      const sceneElements = {
        points: points,
        shadow: shadowPoints,
        plan: plan,
        video: video,
      };
      resolve(sceneElements);
    };
  });
}

export function createCube() {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const cube = new THREE.Mesh(geometry, material);
  cube.material.transparent = true;
  cube.material.opacity = 0.05;

  const grid = new THREE.GridHelper(1, 10, 0xffffff, 0xffffff);
  grid.position.y = -0.5;
  cube.add(grid);

  const cylinderGeometry = new THREE.CylinderGeometry(0.005, 0.005, 1, 32);
  const red = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  const xAxis = new THREE.Mesh(cylinderGeometry, red);
  xAxis.rotation.z = Math.PI / 2;
  xAxis.position.y = -0.5;
  xAxis.position.z = -0.5;
  cube.add(xAxis);

  const green = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
  const yAxis = new THREE.Mesh(cylinderGeometry, green);
  yAxis.position.z = -0.5;
  yAxis.position.x = -0.5;
  cube.add(yAxis);

  const blue = new THREE.MeshBasicMaterial({ color: 0x0000ff });
  const zAxis = new THREE.Mesh(cylinderGeometry, blue);
  zAxis.rotation.z = Math.PI / 2;
  zAxis.rotation.y = Math.PI / 2;
  zAxis.position.y = -0.5;
  zAxis.position.x = -0.5;
  cube.add(zAxis);

  return cube;
}

export default loadVideoOnScene;
