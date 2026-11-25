"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { VoiceIndicatorState } from "./voice-indicator";

type MotionState = VoiceIndicatorState;
type Interaction = { current: { pressed: boolean; hovered: boolean; age: number; origin: { x: number; y: number }; pointer: { x: number; y: number } } };
type LiquidProps = { state: MotionState; input: number; output: number; error: boolean; reducedMotion: boolean; interaction: Interaction; onReady: (ready: boolean) => void };

/** A soft envelope follows phrases without snapping at each syllable. */
export function advanceVoiceLevel(previous: number, target: number, delta: number) {
  return THREE.MathUtils.damp(previous, target, target > previous ? 12 : 6, Math.min(delta, .04));
}

/** Internal graphics view. State, audio measurements and application actions remain caller-owned. */
export default function VoiceIndicatorLiquid({ state, input, output, error, reducedMotion, interaction, onReady }: LiquidProps) {
  const phase = state === "speaking" ? 1 : state === "listening" ? 0.66 : state === "thinking" ? 0.36 : 0.12;
  return <Canvas className="ui-voice-indicator__canvas" style={{ position: "absolute", inset: 0 }} frameloop={reducedMotion ? "demand" : "always"} dpr={[1, 1.6]} camera={{ position: [0, 0, 4.2], fov: 38 }} gl={{ alpha: true, antialias: true, powerPreference: "low-power" }} fallback={null}>
    <LiquidSphere state={state} input={input} output={output} error={error} phase={phase} reducedMotion={reducedMotion} interaction={interaction} onReady={onReady} />
  </Canvas>;
}

function LiquidSphere({ state, input, output, error, phase, reducedMotion, interaction, onReady }: { state: MotionState; input: number; output: number; error: boolean; phase: number; reducedMotion: boolean; interaction: Interaction; onReady: (ready: boolean) => void }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const invalidate = useThree(scene => scene.invalidate);
  const gl = useThree(scene => scene.gl);
  const painted = useRef(false);
  useEffect(() => {
    const lost = () => { painted.current = false; onReady(false); };
    const restored = () => { painted.current = false; invalidate(); };
    gl.domElement.addEventListener("webglcontextlost", lost);
    gl.domElement.addEventListener("webglcontextrestored", restored);
    return () => { gl.domElement.removeEventListener("webglcontextlost", lost); gl.domElement.removeEventListener("webglcontextrestored", restored); };
  }, [gl, invalidate, onReady]);
  useEffect(() => {
    // Demand mode draws each new state once; voice and pointer motion stay suppressed.
    if (reducedMotion) invalidate();
  }, [state, error, reducedMotion, invalidate]);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uInput: { value: 0 }, uOutput: { value: 0 }, uPhase: { value: phase }, uError: { value: error ? 1 : 0 },
    uModes: { value: new THREE.Vector3(state === "listening" ? 1 : 0, state === "thinking" ? 1 : 0, state === "speaking" ? 1 : 0) },
    uConnecting: { value: Number(state === "connecting") },
    uMotion: { value: reducedMotion ? 0 : 1 },
    uPress: { value: 0 }, uTapAge: { value: 5 }, uTouch: { value: new THREE.Vector2() }, uPointer: { value: new THREE.Vector2() },
  }), []);
  useFrame((_, delta) => {
    const u = material.current?.uniforms;
    if (!u) return;
    const dt = Math.min(delta, 0.04), current = interaction.current;
    u.uError.value = reducedMotion ? Number(error) : THREE.MathUtils.damp(u.uError.value, Number(error), 12, dt);
    u.uInput.value = reducedMotion || state !== "listening" ? 0 : advanceVoiceLevel(u.uInput.value, input, dt);
    u.uOutput.value = reducedMotion || state !== "speaking" ? 0 : advanceVoiceLevel(u.uOutput.value, output, dt);
    u.uPhase.value = reducedMotion ? phase : THREE.MathUtils.damp(u.uPhase.value, phase, 14, dt);
    const modes = u.uModes.value as THREE.Vector3;
    modes.x = reducedMotion ? Number(state === "listening") : THREE.MathUtils.damp(modes.x, Number(state === "listening"), 14, dt);
    modes.y = reducedMotion ? Number(state === "thinking") : THREE.MathUtils.damp(modes.y, Number(state === "thinking"), 14, dt);
    modes.z = reducedMotion ? Number(state === "speaking") : THREE.MathUtils.damp(modes.z, Number(state === "speaking"), 14, dt);
    u.uConnecting.value = Number(state === "connecting");
    // Integrate speed. Multiplying elapsed time by a changing mode would jump the wave phase.
    if (!reducedMotion) u.uTime.value += dt * (0.52 + u.uPhase.value * 0.28) * (state === "muted" ? .35 : 1);
    u.uMotion.value = reducedMotion ? 0 : 1;
    if (reducedMotion) current.age = 5;
    else current.age = Math.min(5, current.age + dt);
    u.uPress.value = reducedMotion ? 0 : THREE.MathUtils.damp(u.uPress.value, current.pressed ? 1 : 0, 8, dt);
    u.uTapAge.value = current.age;
    u.uTouch.value.set(current.origin.x, current.origin.y);
    if (reducedMotion) u.uPointer.value.set(0, 0);
    else {
      u.uPointer.value.x = THREE.MathUtils.damp(u.uPointer.value.x, current.hovered ? current.pointer.x : 0, 6, dt);
      u.uPointer.value.y = THREE.MathUtils.damp(u.uPointer.value.y, current.hovered ? current.pointer.y : 0, 6, dt);
    }
    if (mesh.current) {
      const t = u.uTime.value, breath = Math.sin(t * 0.72) * 0.008 + Math.sin(t * 1.04 + 0.7) * 0.004;
      const bounce = Math.sin(current.age * 9) * Math.exp(-current.age * 3.6) * 0.025;
      const size = 1 + (reducedMotion ? 0 : breath * (1 - modes.z)) + u.uOutput.value * .025 - u.uInput.value * .012;
      const lift = modes.x * .07 + u.uInput.value * .035;
      const spread = modes.z * .02 + u.uOutput.value * .008;
      const rest = state === "connecting" ? .82 : state === "muted" ? .88 : 1 - modes.y * .06;
      mesh.current.scale.set(reducedMotion ? 1 + spread : size + spread + u.uPress.value * 0.035 - bounce,
        reducedMotion ? 1 + lift : size + lift - spread * 0.22 - u.uPress.value * 0.055 + bounce, 1);
      mesh.current.scale.multiplyScalar(rest);
    }
  });
  return <mesh ref={mesh} onAfterRender={() => {
    if (!painted.current) { painted.current = true; onReady(true); }
  }}>
    <icosahedronGeometry args={[1, 6]} />
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader={liquidVertex} fragmentShader={liquidFragment} transparent depthWrite={false} />
  </mesh>;
}

const liquidVertex = /* glsl */ `
uniform float uError;
uniform float uTime;
uniform float uInput;
uniform float uOutput;
uniform float uPhase;
uniform vec3 uModes;
uniform float uMotion;
uniform float uPress;
uniform float uTapAge;
uniform vec2 uTouch;
varying vec3 vNormal;
varying vec3 vPosition;
float wave(vec3 p, float t) {
  return sin(p.x * 2.4 + t * 0.68) * cos(p.y * 2.0 - t * 0.53)
       + sin(p.z * 2.8 - t * 0.42 + p.x * 1.1) * 0.48
       + cos(p.y * 3.0 + p.z * 1.6 + t * 0.31) * 0.26;
}
void main() {
  float t = uTime * uMotion;
  float n = wave(normal, t);
  float voice = uInput * .012 + uOutput * .008;
  float distanceToTouch = length(position.xy - uTouch);
  float ripple = sin(distanceToTouch * 9.0 - uTapAge * 9.0) * exp(-uTapAge * 3.4) * exp(-distanceToTouch * 0.7);
  float breathing = sin(position.y * 2.4 + t * 0.65) * cos(position.x * 2.0 - t * 0.40) * 0.012;
  float thought = sin(position.y * 2.1 - t * .54) * cos(position.x * 1.8 + t * .36) * uModes.y * .018;
  float crown = max(normal.y, 0.0) * uModes.x * 0.014;
  vec3 displaced = position + normal * ((n * (.012 + voice) + breathing * (1.0 - uModes.z) + ripple * 0.07 - uPress * max(normal.z, 0.0) * 0.025) * uMotion + thought + crown);
  displaced.xy += vec2(sin(position.y * 4.0 + position.x) * 0.045, cos(position.x * 3.0) * 0.018) * uError;
  vNormal = normalize(normal + vec3(sin(t + position.y), cos(t * 0.7 + position.z), sin(t * 0.8 + position.x)) * (0.08 + voice) + vec3(ripple * 0.2 * uMotion));
  vPosition = displaced;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}`;

const liquidFragment = /* glsl */ `
uniform float uError;
uniform float uTime;
uniform float uInput;
uniform float uOutput;
uniform float uPhase;
uniform vec3 uModes;
uniform float uConnecting;
uniform float uMotion;
uniform float uTapAge;
uniform vec2 uTouch;
uniform vec2 uPointer;
varying vec3 vNormal;
varying vec3 vPosition;
void main() {
  vec3 n = normalize(vNormal);
  vec3 view = normalize(vec3(0.0, 0.0, 3.0) - vPosition);
  float fresnel = pow(1.0 - max(dot(n, view), 0.0), 2.25);
  float t = uTime * uMotion;
  vec2 p = vPosition.xy;
  float idle = max(0.0, 1.0 - uModes.x - uModes.y - uModes.z);
  vec2 drift = vec2(cos(t * 0.47), sin(t * 0.63));
  vec2 lightA = (vec2(-0.10, 0.08) + drift * 0.16) * idle
    + (vec2(-0.08, 0.46) + drift * 0.05) * uModes.x
    + vec2(sin(t * 0.36) * 0.38, cos(t * 0.28) * 0.30) * uModes.y
    + (vec2(-0.12, 0.10) + drift * (.10 + uOutput * .03)) * uModes.z
    + uPointer * 0.13 * uMotion;
  vec2 lightB = vec2(sin(t * 0.34 + 1.4) * 0.5, cos(t * 0.53 + 0.8) * 0.42) * (1.0 - uModes.x * 0.45);
  float lightWidth = 4.0 + uModes.y * 0.6 - uModes.x * 0.35 - uModes.z * (0.35 + uOutput * 0.25);
  float innerLight = exp(-length((p - lightA) * vec2(1.0, 1.7)) * lightWidth);
  float innerLight2 = exp(-length((p - lightB) * vec2(1.25, 1.35)) * 5.5);
  float angle = atan(p.y, p.x);
  // Broad curved reflections suggest clear water without a repeating surface pattern.
  float presence = 0.60;
  vec3 deep = vec3(0.055, 0.21, 0.48);
  vec3 blue = vec3(.38, .69, .85);
  vec3 ice = mix(vec3(0.61, 0.83, 1.0), vec3(1.0, .20, .24), uError);
  float pool = 1.0 - smoothstep(-.55, .35, p.y + n.x * .12 + drift.y * .035);
  float upperReflection = exp(-pow((p.y - .32 + p.x * p.x * .22 + drift.x * .035) * 3.0, 2.0));
  vec3 color = mix(blue, vec3(.83, .95, 1.0), pool * .65);
  color = mix(color, deep, upperReflection * .42);
  color += ice * (idle * .045 + uModes.x * .025);
  color += ice * (innerLight * .24 + innerLight2 * .12 + fresnel * .58);
  float connection = pow(max(0.0, sin(angle * 4.0 - t * 2.4)), 8.0) * fresnel * uConnecting;
  color += ice * connection * .5;
  vec3 keyDirection = normalize(vec3(-0.45, 0.56, 0.9) * idle
    + vec3(-0.12, 0.92, 0.75) * uModes.x
    + vec3(sin(t * 0.36) * 0.65, cos(t * 0.28) * 0.55, 0.9) * uModes.y
    + vec3(-0.30, 0.22, 1.1) * uModes.z);
  float gloss = 48.0 * idle + 62.0 * uModes.x + 54.0 * uModes.y + 48.0 * uModes.z;
  float keyStrength = 0.72 * idle + 0.9 * uModes.x + uModes.y + 0.95 * uModes.z;
  float highlight = pow(max(dot(reflect(-view, n), keyDirection), 0.0), gloss);
  color += mix(vec3(0.7, 0.88, 1.0), vec3(1.0, .12, .18), uError) * highlight * (0.65 + presence) * keyStrength;
  float rippleLight = exp(-pow(length(p - uTouch) - uTapAge * 1.6, 2.0) * 35.0) * exp(-uTapAge * 3.5) * uMotion;
  color += ice * rippleLight * 0.38;
  color *= 0.92 + presence * 0.32;
  float lowerRim = fresnel * smoothstep(.0, .65, -p.y);
  color = mix(color, vec3(.20, .50, .68), lowerRim * .55);
  float errorLight = smoothstep(.08, .65, innerLight + innerLight2 + highlight);
  vec3 errorReflection = mix(vec3(.58, .035, .10), vec3(1.0, .28, .26), clamp(innerLight + highlight, 0.0, 1.0));
  color = mix(color, errorReflection, uError * errorLight * .95);
  float alpha = .65 + fresnel * .28 + upperReflection * .08;
  gl_FragColor = vec4(color, alpha);
}`;
