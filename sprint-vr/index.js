import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GUI } from "three/addons/libs/lil-gui.module.min.js";
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { OculusHandModel } from 'three/addons/webxr/OculusHandModel.js';
import { OculusHandPointerModel } from 'three/addons/webxr/OculusHandPointerModel.js';
import loadVideoOnScene, { createCube } from "./utils.js";
import { createText } from 'three/addons/webxr/Text2D.js';

const canvas = document.querySelector("#c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.xr.enabled = true;
document.body.appendChild(VRButton.createButton(renderer));

let camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, .1, 50);
camera.position.set(0, 1.6, 0);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd9e2ec);

let controls = new OrbitControls(camera, renderer.domElement);
const gui = new GUI();

const tmpVector1 = new THREE.Vector3();
const tmpVector2 = new THREE.Vector3();
let intersectingEntity = null;

// controllers

let controller1 = renderer.xr.getController(1);
scene.add(controller1);

let controller2 = renderer.xr.getController(1);
scene.add(controller2);

const controllerModelFactory = new XRControllerModelFactory();

// Hand 1
let controllerGrip1 = renderer.xr.getControllerGrip(0);
controllerGrip1.add(controllerModelFactory.createControllerModel(controllerGrip1));
scene.add(controllerGrip1);

let hand1 = renderer.xr.getHand(0);
hand1.addEventListener('pinchstart', onPinchStartLeft);
hand1.addEventListener('pinchend', () => scaling.active = false);
hand1.add(new OculusHandModel(hand1));
const handPointer1 = new OculusHandPointerModel(hand1, controller1);
hand1.add(handPointer1);
scene.add( hand1 );

// Hand 2
let controllerGrip2 = renderer.xr.getControllerGrip( 1 );
controllerGrip2.add(controllerModelFactory.createControllerModel(controllerGrip2));
scene.add(controllerGrip2);

let hand2 = renderer.xr.getHand( 1 );
hand2.addEventListener('pinchstart', onPinchStartRight);
hand2.addEventListener('pinchend', onPinchEndRight);
hand2.add(new OculusHandModel(hand2));
const handPointer2 = new OculusHandPointerModel(hand2, controller2);
hand2.add(handPointer2);
scene.add(hand2);

let grabbing = false;
const scaling = {
  active: false,
  initialDistance: 0,
  object: null,
  initialScale: 1
};
const cube = createCube();
let plan;

function onPinchStartLeft(event) {
  const controller = event.target;

  if (grabbing) {
    const indexTip = controller.joints['index-finger-tip'];
    const object1 = collideObject(indexTip);

    if (object1) {
      const object2 = hand2.userData.selected;
      if (object1 === object2) {
        scaling.active = true;
        scaling.object = object1;
        scaling.initialScale = object1.scale.x;
        scaling.initialDistance = indexTip.position.distanceTo(hand2.joints['index-finger-tip'].position);
        return;
      }
    }
  }
}

function collideObject(indexTip) {
  const distanceCube = indexTip.getWorldPosition(tmpVector1).distanceTo(cube.getWorldPosition(tmpVector2));
  const distancePlan = indexTip.getWorldPosition(tmpVector1).distanceTo(plan.getWorldPosition(tmpVector2));

  if ( distanceCube < cube.geometry.boundingSphere.radius * cube.scale.x ) {
    return cube;
  } else if ( distancePlan < plan.geometry.boundingSphere.radius * plan.scale.x ) {
    return plan;
  } else if (intersectingEntity) {
    return intersectingEntity;
  }
  return null;
}

function onPinchStartRight(event) {
  const controller = event.target;
  const indexTip = controller.joints['index-finger-tip'];
  const object = collideObject(indexTip);


  if (object) {
    grabbing = true;
    indexTip.attach(object);
    controller.userData.selected = object;
  }
}

function onPinchEndRight(event) {
  const controller = event.target;

  if (controller.userData.selected !== undefined) {
    const object = controller.userData.selected;
    scene.attach(object);

    controller.userData.selected = undefined;
    grabbing = false;
  }

  scaling.active = false;
}

function setCursorDistanceRight(intersectableEntities) {
  let distance = null;

  intersectableEntities.forEach(entity => {
    const intersections = handPointer2.intersectObject(entity, false);

    if (intersections && intersections.length > 0) {
      if (distance == null || intersections[0].distance < distance) {
        distance = intersections[0].distance;
        intersectingEntity = entity;
      }
    }

    if (distance) {
      handPointer2.setCursor(distance);

      if (handPointer2.isPinched() && !handPointer2.isAttached()) {
        intersectingEntity.scale.set(intersectingEntity.scale.x + 0.1, intersectingEntity.scale.y + 0.1, intersectingEntity.scale.z + 0.1);
        handPointer2.setAttached(true);
      } else if (!handPointer2.isPinched() && handPointer2.isAttached()) {
        handPointer2.setAttached(false);
        intersectingEntity.scale.set(intersectingEntity.scale.x - 0.1, intersectingEntity.scale.y - 0.1, intersectingEntity.scale.z - 0.1);
        intersectingEntity = null;
      }
    } else {
      intersectingEntity = null;
      handPointer2.setCursor(1.5);
    }
  });
}

function setCursorDistanceLeft(intersectableEntities) {
  let distance = null;

    intersectableEntities.forEach(entity => {
      const intersections = handPointer1.intersectObject(entity, false);

    if (intersections && intersections.length > 0) {
      if (distance == null || intersections[0].distance < distance) {
        distance = intersections[0].distance;
      }
    }

    if (distance) {
      handPointer1.setCursor(distance);

      if (handPointer1.isPinched() && !handPointer1.isAttached()) {
        handPointer1.setAttached(true);
      } else if (!handPointer1.isPinched() && handPointer1.isAttached()) {
        handPointer1.setAttached(false);
      }
    } else {
      handPointer1.setCursor(1.5);
    }
  });
}

scene.add(cube);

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

  setCursorDistanceLeft([cube, plan]);
  setCursorDistanceRight([cube, plan]);
  controls.update();

  if (scaling.active) {
    const indexTip1Pos = hand1.joints['index-finger-tip'].position;
    const indexTip2Pos = hand2.joints['index-finger-tip'].position;
    const distance = indexTip1Pos.distanceTo(indexTip2Pos);
    const newScale = scaling.initialScale + distance / scaling.initialDistance - 1;
    scaling.object.scale.setScalar(newScale);
  }
  renderer.render(scene, camera);
}

renderer.setAnimationLoop(render);
