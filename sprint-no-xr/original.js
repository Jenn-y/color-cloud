import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GUI } from "three/addons/libs/lil-gui.module.min.js";
import loadVideoOnScene, { createCube } from "./utils.js";

const canvas = document.querySelector("#c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });

let camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, .1, 50);
camera.position.z = 3;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd9e2ec);

let controls = new OrbitControls(camera, renderer.domElement);
const gui = new GUI();

const cube = createCube();
scene.add(cube);
let plan;
let colorSpaceShader = "RGBVertexShader";
let shadowShader = "RGBShadowVertexShader";
let fragmentShader = "FragmentShader";
let sceneElements = await loadVideoOnScene(colorSpaceShader, shadowShader, fragmentShader);
cube.add(sceneElements.points);
cube.add(sceneElements.shadow);
plan = sceneElements.plan;
scene.add(plan);

const placeholder = { value: 'RGB' };
const colorSpaceController = gui.add(placeholder, "value").options(["RGB", "CIExyY", "CIELAB"]).name("Color Space");
const checkbox = { value: false };
const densityController = gui.add(checkbox, "value").name("Density");

colorSpaceController.onChange(async function (value) {
  const points = cube.getObjectByName("points");
  cube.remove(points);
  cube.remove(sceneElements.shadow);
  sceneElements.video.remove();
  scene.remove(sceneElements.plan);

  switch (value) {
    case "RGB":
      colorSpaceShader = "RGBVertexShader";
      shadowShader = "RGBShadowVertexShader";
      break;
    case "CIExyY":
      colorSpaceShader = "CIExyYVertexShader";
      shadowShader = "CIExyYShadowVertexShader";
      break;
    case "CIELAB":
      colorSpaceShader = "CIELABVertexShader";
      shadowShader = "CIELABShadowVertexShader";
      break;
  }

  sceneElements = await loadVideoOnScene(colorSpaceShader, shadowShader, fragmentShader);
  cube.add(sceneElements.points);
  cube.add(sceneElements.shadow);
  scene.add(sceneElements.plan);
});

densityController.onChange(async function (value) {
  const points = cube.getObjectByName("points");
  cube.remove(points);
  cube.remove(sceneElements.shadow);
  sceneElements.video.remove();
  scene.remove(sceneElements.plan);

  if (value) {
    fragmentShader = "DensityFragmentShader";
  } else {
    fragmentShader = "FragmentShader";
  }
  
  sceneElements = await loadVideoOnScene(colorSpaceShader, shadowShader, fragmentShader);
  cube.add(sceneElements.points);
  cube.add(sceneElements.shadow);
  scene.add(sceneElements.plan);
});

function resizeRendererToDisplaySize(renderer) {
  const canvas = renderer.domElement;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const needResize = canvas.width !== width || canvas.height !== height;
  if (needResize) {
    renderer.setSize(width, height, false);
  }
  return needResize;
}

function render() {
  if (resizeRendererToDisplaySize(renderer)) {
    const canvas = renderer.domElement;
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
  }

  controls.update();

  renderer.render(scene, camera);

  requestAnimationFrame(render);
}

requestAnimationFrame(render);
