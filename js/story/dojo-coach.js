var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var jab_exports = {};
__export(jab_exports, {
  move: () => move
});
var JOINT = {
  nose: 0,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28
};
var MISSING = { x: 0, y: 0, z: 0, visibility: 0 };
var HISTORY_MS = 1e3;
var BASELINE_FRAMES = 20;
function joint(list, index) {
  return list[index] ?? MISSING;
}
var SEEN = 0.3;
function bothNewest(history, read) {
  return Math.min(...history.frames.slice(-2).map((frame) => read([frame])));
}
function meanOf(frames, read) {
  return frames.length === 0 ? 0 : frames.reduce((sum, frame) => sum + read(frame), 0) / frames.length;
}
function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}
function distance2d(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function latest(history) {
  return history.frames.at(-1) ?? null;
}
function recent(history, ms) {
  const now4 = latest(history)?.t ?? 0;
  return history.frames.filter((frame) => now4 - frame.t <= ms);
}
function shoulderWidth(frame) {
  return distance2d(joint(frame.image, JOINT.leftShoulder), joint(frame.image, JOINT.rightShoulder));
}
function shoulderCenter(frame) {
  const left = joint(frame.image, JOINT.leftShoulder);
  const right = joint(frame.image, JOINT.rightShoulder);
  return { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
}
function headOffset(frame) {
  const width = shoulderWidth(frame);
  return width === 0 ? 0 : (joint(frame.image, JOINT.nose).x - shoulderCenter(frame).x) / width;
}
function headHeight(frame) {
  const width = shoulderWidth(frame);
  return width === 0 ? 0 : (shoulderCenter(frame).y - joint(frame.image, JOINT.nose).y) / width;
}
function arm(frame, side) {
  const left = side === "left";
  return [
    joint(frame.world, left ? JOINT.leftShoulder : JOINT.rightShoulder),
    joint(frame.world, left ? JOINT.leftElbow : JOINT.rightElbow),
    joint(frame.world, left ? JOINT.leftWrist : JOINT.rightWrist)
  ];
}
function elbowAngle(frame, side) {
  const [shoulder, elbow2, wrist2] = arm(frame, side);
  const a = [shoulder.x - elbow2.x, shoulder.y - elbow2.y, shoulder.z - elbow2.z];
  const b = [wrist2.x - elbow2.x, wrist2.y - elbow2.y, wrist2.z - elbow2.z];
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const lengths = Math.hypot(...a) * Math.hypot(...b);
  return lengths === 0 ? 180 : Math.acos(Math.min(1, Math.max(-1, dot / lengths))) * 180 / Math.PI;
}
function between(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
function middle(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, visibility: Math.min(a.visibility, b.visibility) };
}
function shoulderWidth3d(frame) {
  return between(joint(frame.world, JOINT.leftShoulder), joint(frame.world, JOINT.rightShoulder));
}
function torsoLength3d(frame) {
  const shoulders = middle(joint(frame.world, JOINT.leftShoulder), joint(frame.world, JOINT.rightShoulder));
  const hips = middle(joint(frame.world, JOINT.leftHip), joint(frame.world, JOINT.rightHip));
  return between(shoulders, hips);
}
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[half] ?? 0 : ((sorted[half - 1] ?? 0) + (sorted[half] ?? 0)) / 2;
}
function baselineOf(frames) {
  const count = frames.length;
  const sum = frames.reduce(
    (total, frame) => {
      const center = shoulderCenter(frame);
      return { x: total.x + center.x, y: total.y + center.y, w: total.w + shoulderWidth(frame) };
    },
    { x: 0, y: 0, w: 0 }
  );
  return {
    centerX: sum.x / count,
    shoulderY: sum.y / count,
    shoulderWidth: sum.w / count,
    shoulderWidth3d: median(frames.map(shoulderWidth3d)),
    torsoLength3d: median(frames.map(torsoLength3d))
  };
}
var EMPTY_HISTORY = { frames: [], baseline: null };
function pushFrame(history, frame) {
  const frames = [...history.frames, frame].filter((old) => frame.t - old.t <= HISTORY_MS);
  const baseline = history.baseline ?? (frames.length >= BASELINE_FRAMES ? baselineOf(frames) : null);
  return { frames, baseline };
}
function calibrated(ruler) {
  return ruler !== void 0 && ruler > 0 ? ruler : null;
}
function bodyWidth(frame, baseline) {
  return calibrated(baseline?.shoulderWidth3d) ?? shoulderWidth3d(frame);
}
function torsoLength(frame, baseline) {
  return calibrated(baseline?.torsoLength3d) ?? torsoLength3d(frame);
}
var SHOULDER_HEIGHT = 0.6;
function fistLevel(frame, side, baseline) {
  const left = side === "left";
  const shoulder = joint(frame.world, left ? JOINT.leftShoulder : JOINT.rightShoulder);
  const fist = joint(frame.world, left ? JOINT.leftWrist : JOINT.rightWrist);
  return Math.abs(fist.y - shoulder.y) < SHOULDER_HEIGHT * torsoLength(frame, baseline);
}
function armOut(frame, side, baseline) {
  return elbowAngle(frame, side) > 145 && fistLevel(frame, side, baseline);
}
function otherSide(side) {
  return side === "left" ? "right" : "left";
}
function wrist(frame, side) {
  return joint(frame.image, side === "left" ? JOINT.leftWrist : JOINT.rightWrist);
}
function wristRise(frame, side) {
  const width = shoulderWidth(frame);
  return width === 0 ? 0 : (shoulderCenter(frame).y - wrist(frame, side).y) / width;
}
function wristOut(frame, side) {
  const width = shoulderWidth(frame);
  if (width === 0) return 0;
  const offset3 = wrist(frame, side).x - shoulderCenter(frame).x;
  return (side === "right" ? offset3 : -offset3) / width;
}
function wristGap(frame) {
  const width = shoulderWidth(frame);
  return width === 0 ? 0 : distance2d(wrist(frame, "left"), wrist(frame, "right")) / width;
}
var RISE_LOW = 0.1;
var RISE_HIGH = 1.6;
var LOW_START = -0.3;
var RISE_BY = 0.6;
var RISE_MS = 450;
var ELBOW_LOW = 60;
var UPPERCUT_BEND = 155;
var RISING_PALM_BEND = 170;
function risingHand(history, side, bentBelow) {
  const frame = latest(history);
  if (!frame) return false;
  const rise = wristRise(frame, side);
  if (rise < RISE_LOW || rise > RISE_HIGH || wristOut(frame, side) > 1.2 || elbowAngle(frame, side) > bentBelow) return false;
  if (upperArmLift(frame, side) > ELBOW_LOW || armOpening(history, side) || sweptAcross(history, side)) return false;
  const before = recent(history, RISE_MS);
  if (!before.some((old) => wristRise(old, side) < LOW_START && rise - wristRise(old, side) >= RISE_BY)) return false;
  const other = otherSide(side);
  const otherNow = wristRise(frame, other);
  return !before.some((old) => wristRise(old, other) < LOW_START && otherNow - wristRise(old, other) >= RISE_BY / 2);
}
var STRAIGHT = 145;
var BENT = 115;
var SNAP_MS = 200;
var OPENING_MS = 100;
var OPENING_DEGREES = 20;
function handWasOverhead(history, side, ms) {
  return recent(history, ms).some((old) => wrist(old, side).y < joint(old.image, JOINT.nose).y);
}
function armOpening(history, side) {
  const frame = latest(history);
  if (!frame) return false;
  const tightest = Math.min(...recent(history, OPENING_MS).map((old) => elbowAngle(old, side)));
  return elbowAngle(frame, side) - tightest > OPENING_DEGREES;
}
function flungWide(frame, side) {
  return wristOut(frame, side) > 1.2;
}
var SEEN2 = 0.3;
function seen(frame, index) {
  return joint(frame.image, index).visibility >= SEEN2;
}
function armJoints(side) {
  return side === "left" ? { shoulder: JOINT.leftShoulder, elbow: JOINT.leftElbow, wrist: JOINT.leftWrist } : { shoulder: JOINT.rightShoulder, elbow: JOINT.rightElbow, wrist: JOINT.rightWrist };
}
function heightRuler(frame, baseline) {
  return seen(frame, JOINT.leftHip) && seen(frame, JOINT.rightHip) ? torsoLength(frame, baseline) : 1.25 * bodyWidth(frame, baseline);
}
function upperArmLift(frame, side) {
  const ids = armJoints(side);
  const shoulder = joint(frame.world, ids.shoulder);
  const elbow2 = joint(frame.world, ids.elbow);
  const length = Math.hypot(elbow2.x - shoulder.x, elbow2.y - shoulder.y, elbow2.z - shoulder.z);
  if (length === 0) return 0;
  return Math.acos(Math.min(1, Math.max(-1, (elbow2.y - shoulder.y) / length))) * 180 / Math.PI;
}
function upperArmSideways(frame, side) {
  const ids = armJoints(side);
  const shoulder = joint(frame.world, ids.shoulder);
  const elbow2 = joint(frame.world, ids.elbow);
  const length = Math.hypot(elbow2.x - shoulder.x, elbow2.y - shoulder.y, elbow2.z - shoulder.z);
  return length === 0 ? 0 : (side === "left" ? -1 : 1) * (elbow2.x - shoulder.x) / length;
}
var FORWARD = 0.25;
function forward(frame, side, index) {
  const shoulder = joint(frame.world, armJoints(side).shoulder);
  const at = joint(frame.world, index);
  return shoulder.z - at.z >= FORWARD * Math.hypot(at.x - shoulder.x, at.y - shoulder.y, at.z - shoulder.z);
}
var PUNCH_HEIGHT = 1;
var PUNCH_LIFT = 30;
var SIDE_ON = 0.75;
var PUNCH_WIDE = 1.6;
var OPEN_FROM = 90;
var OPEN_TO = 110;
var LIFT_FROM = 50;
var LIFT_TO = 70;
var LIFT_BENT = 90;
var SETTLED = 12;
var FIST_UP = 0.4;
function armReach(frame, side, baseline, settled2) {
  const ids = armJoints(side);
  if (!seen(frame, ids.shoulder)) return 0;
  const lift = upperArmLift(frame, side);
  if (lift > 140 || lift < PUNCH_LIFT || upperArmSideways(frame, side) > SIDE_ON) return 0;
  if (!forward(frame, side, seen(frame, ids.wrist) ? ids.wrist : ids.elbow)) return 0;
  if (seen(frame, ids.wrist)) {
    const shoulder = joint(frame.world, ids.shoulder);
    const fist = joint(frame.world, ids.wrist);
    if (Math.abs(fist.y - shoulder.y) > PUNCH_HEIGHT * heightRuler(frame, baseline)) return 0;
    if (wristOut(frame, side) > PUNCH_WIDE) return 0;
    const bend = elbowAngle(frame, side);
    const open = clamp01((bend - OPEN_FROM) / (OPEN_TO - OPEN_FROM));
    const elbow2 = joint(frame.world, ids.elbow);
    const fistUp = elbow2.y - fist.y >= FIST_UP * Math.hypot(fist.x - elbow2.x, fist.y - elbow2.y, fist.z - elbow2.z);
    const lifted = settled2 && fistUp && bend >= LIFT_BENT;
    return Math.max(open, lifted ? clamp01((lift - LIFT_FROM) / (LIFT_TO - LIFT_FROM)) : 0);
  }
  if (!seen(frame, ids.elbow)) return 0;
  return clamp01((lift - LIFT_FROM) / (LIFT_TO - LIFT_FROM));
}
var THROW_MS = 250;
var ARM_MS = 400;
var THROW_DEGREES = 20;
var SIDEWAYS = 0.8;
function throwDegrees(history, side) {
  const frame = latest(history);
  if (!frame) return -Infinity;
  const bend = elbowAngle(frame, side);
  const lift = upperArmLift(frame, side);
  return Math.max(...recent(history, ARM_MS).map((old) => Math.max(bend - elbowAngle(old, side), lift - upperArmLift(old, side))));
}
function thrown(history, side) {
  return throwDegrees(history, side) >= THROW_DEGREES;
}
function overBand(frame, side, baseline) {
  const ids = armJoints(side);
  return joint(frame.world, ids.shoulder).y - joint(frame.world, ids.wrist).y > PUNCH_HEIGHT * heightRuler(frame, baseline) || upperArmLift(frame, side) > 150;
}
function cameFromOverhead(history, side) {
  return recent(history, 500).some((old) => overBand(old, side, history.baseline));
}
function heldReach(history, side) {
  const [earlier, before, frame] = history.frames.slice(-3);
  if (!frame) return 0;
  const settled2 = (at, previous) => !previous || upperArmLift(at, side) - upperArmLift(previous, side) < SETTLED;
  const now4 = armReach(frame, side, history.baseline, settled2(frame, before));
  if (!before || frame.t - before.t > 150) return now4;
  return Math.min(now4, armReach(before, side, history.baseline, settled2(before, earlier)));
}
var FOLD_MS = 150;
var FOLDED = 15;
var DROPPED = 8;
function folding(history, side) {
  const frame = latest(history);
  return !!frame && recent(history, FOLD_MS).some((old) => elbowAngle(old, side) - elbowAngle(frame, side) >= FOLDED || upperArmLift(old, side) - upperArmLift(frame, side) >= DROPPED);
}
function sidewaysTravel(history, side) {
  const { across, up } = travel(history, side, THROW_MS);
  return Math.abs(across) >= up ? Math.abs(across) : 0;
}
function strike(history, side) {
  const reach3 = heldReach(history, side);
  if (reach3 === 0 || !thrown(history, side) || cameFromOverhead(history, side) || folding(history, side)) return 0;
  return sidewaysTravel(history, side) >= SIDEWAYS ? 0 : reach3;
}
function otherThrowing(history, side) {
  const frame = latest(history);
  const other = otherSide(side);
  return !!frame && (armOpening(history, other) || thrown(history, other) && armReach(frame, other, history.baseline, true) > 0);
}
function travel(history, side, ms) {
  const frame = latest(history);
  const first = recent(history, ms)[0];
  if (!frame || !first) return { across: 0, up: 0 };
  return { across: wristOut(first, side) - wristOut(frame, side), up: wristRise(frame, side) - wristRise(first, side) };
}
var SWEPT = 0.35;
function sweptAcross(history, side, windows = [THROW_MS, THROW_MS / 2]) {
  return windows.some((ms) => {
    const { across, up } = travel(history, side, ms);
    return across >= SWEPT && across >= up;
  });
}
var COVER_MS = 500;
var FOLLOW_MS = 300;
var RISING_BEND = { left: RISING_PALM_BEND, right: UPPERCUT_BEND };
function straightPunch(history, side) {
  const other = otherSide(side);
  if (otherThrowing(history, side) || sweptAcross(history, side) || sweptAcross(history, other, [THROW_MS, COVER_MS])) return 0;
  return risingHand(history, side, RISING_BEND[side]) ? 0 : strike(history, side);
}
function punchedJustNow(history, side) {
  const now4 = latest(history)?.t ?? 0;
  return history.frames.some((old, i) => now4 - old.t <= FOLLOW_MS && straightPunch({ ...history, frames: history.frames.slice(0, i + 1) }, side) >= 0.7);
}
var MOVED_WRIST = 0.3;
var MOVED_ELBOW = 30;
var MOVED_LIFT = 22;
var MOVED_MS = 500;
var OTHER_SHARE = 0.75;
function armMovedBy(frame, first, side) {
  const ids = armJoints(side);
  const bendLift = seen(frame, ids.elbow) && seen(first, ids.elbow) ? Math.max(Math.abs(elbowAngle(frame, side) - elbowAngle(first, side)) / MOVED_ELBOW, Math.abs(upperArmLift(frame, side) - upperArmLift(first, side)) / MOVED_LIFT) : 0;
  if (!seen(frame, ids.wrist) || !seen(first, ids.wrist)) return bendLift;
  const wrist2 = Math.hypot(wristOut(frame, side) - wristOut(first, side), wristRise(frame, side) - wristRise(first, side)) / MOVED_WRIST;
  return Math.max(wrist2, bendLift);
}
function armMoved(history, side) {
  const w = steadyWindow(history, MOVED_MS);
  if (!w) return 0;
  const by = (frame, arm3) => armMovedBy(frame, w.first, arm3);
  return by(w.now, side) >= 1 && by(w.before, side) >= 1 && by(w.now, otherSide(side)) <= OTHER_SHARE * by(w.now, side) ? 1 : 0;
}
function meanFrame(frames) {
  const average = (pick) => (frames[0] ? pick(frames[0]) : []).map((_, i) => ({
    x: meanOf(frames, (f) => joint(pick(f), i).x),
    y: meanOf(frames, (f) => joint(pick(f), i).y),
    z: meanOf(frames, (f) => joint(pick(f), i).z),
    visibility: meanOf(frames, (f) => joint(pick(f), i).visibility)
  }));
  return { t: frames.at(-1)?.t ?? 0, image: average((f) => f.image), world: average((f) => f.world) };
}
var AVERAGED = 3;
function sized(frame, like) {
  const l = joint(frame.image, JOINT.leftShoulder);
  const r = joint(frame.image, JOINT.rightShoulder);
  const w = shoulderWidth(like);
  const dy = (l.y - r.y) / 2;
  const half = Math.sqrt(Math.max(0, (w / 2) ** 2 - dy * dy)) * Math.sign(l.x - r.x || 1);
  const cx = (l.x + r.x) / 2;
  return { ...frame, image: frame.image.map((p, k) => k === JOINT.leftShoulder ? { ...p, x: cx + half } : k === JOINT.rightShoulder ? { ...p, x: cx - half } : p) };
}
function steadyWindow(history, ms) {
  const frames = recent(history, ms);
  if (frames.length < 2 * AVERAGED) return null;
  const first = meanFrame(frames.slice(0, AVERAGED));
  const now4 = meanFrame(frames.slice(-AVERAGED));
  const before = meanFrame(frames.slice(-AVERAGED - 1, -1));
  return shoulderWidth(first) === 0 || shoulderWidth(now4) === 0 || shoulderWidth(before) === 0 ? null : { first, now: sized(now4, first), before: sized(before, first) };
}
var WINDOW_MS = 400;
var FULL_SPEED = 11;
var MIN_VISIBILITY = 0.5;
var MIN_SPAN_MS = 100;
var MAX_SPAN_MS = 250;
var BENT2 = 90;
var STRAIGHT2 = 170;
function peakSpeed(history, side) {
  const joints = side === "left" ? JOINT.leftWrist : JOINT.rightWrist;
  const frames = recent(history, WINDOW_MS).filter(
    (frame) => [joints, JOINT.leftShoulder, JOINT.rightShoulder].every((index) => joint(frame.image, index).visibility >= MIN_VISIBILITY)
  );
  let peak = 0;
  for (const [i, b] of frames.entries()) {
    for (const a of frames.slice(0, i)) {
      const dt = (b.t - a.t) / 1e3;
      const width = shoulderWidth(b);
      if (dt * 1e3 < MIN_SPAN_MS || dt * 1e3 > MAX_SPAN_MS || width === 0) continue;
      peak = Math.max(peak, distance2d(joint(a.image, joints), joint(b.image, joints)) / width / dt);
    }
  }
  return peak;
}
function mean(values) {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}
function strikeQuality(history, shape) {
  const frame = latest(history);
  if (!frame || shape.sides.length === 0) return 0;
  const { rise = 0, tolerance = 0.8, straight = true } = shape;
  const speed = clamp01(mean(shape.sides.map((side) => peakSpeed(history, side))) / FULL_SPEED);
  const aim2 = clamp01(1 - mean(shape.sides.map((side) => Math.abs(wristRise(frame, side) - rise))) / tolerance);
  const reach3 = clamp01((mean(shape.sides.map((side) => elbowAngle(frame, side))) - BENT2) / (STRAIGHT2 - BENT2));
  const score = straight ? 0.5 * speed + 0.3 * reach3 + 0.2 * aim2 : 0.7 * speed + 0.3 * aim2;
  return Number.isFinite(score) ? clamp01(score) : 0;
}
var move = {
  id: "jab",
  name: "Jab",
  kind: "strike",
  prompt: "JAB",
  hint: "Punch straight out with your left fist",
  key: "j",
  diagram: { leftElbow: [28, 30], leftWrist: [14, 26], rightElbow: [62, 42], rightWrist: [57, 26] },
  teaches: "A fast hand straight out in front holds someone at arm's length so they cannot crowd you",
  detect(history) {
    return straightPunch(history, "left");
  },
  detectAsked(history) {
    return Math.max(straightPunch(history, "left"), armMoved(history, "left"));
  },
  quality(history) {
    return strikeQuality(history, { sides: ["left"] });
  }
};
var DEFEND_ON = 0.5;
var ASK_GRACE_MS = 250;
var aegisPush_exports = {};
__export(aegisPush_exports, {
  CHEST_MS: () => CHEST_MS,
  FULL_REACH: () => FULL_REACH,
  MAX_GAP: () => MAX_GAP,
  PUSH_ELBOW: () => PUSH_ELBOW,
  atChest: () => atChest,
  move: () => move2,
  reach: () => reach
});
var MAX_GAP = 0.9;
var CHEST_REACH = 0.5;
var FULL_REACH = 0.9;
var PUSH_ELBOW = 120;
var CHEST_MS = 600;
function reach(frame, side, baseline) {
  const width = bodyWidth(frame, baseline);
  if (width === 0) return 0;
  const left = side === "left";
  const shoulder = joint(frame.world, left ? JOINT.leftShoulder : JOINT.rightShoulder);
  return (shoulder.z - joint(frame.world, left ? JOINT.leftWrist : JOINT.rightWrist).z) / width;
}
function handsUp(frame, baseline) {
  const left = joint(frame.world, JOINT.leftWrist).y - joint(frame.world, JOINT.leftShoulder).y;
  const right = joint(frame.world, JOINT.rightWrist).y - joint(frame.world, JOINT.rightShoulder).y;
  const limit = SHOULDER_HEIGHT * torsoLength(frame, baseline);
  return Math.abs(left) < limit && Math.abs(right) < limit;
}
function atChest(frame, baseline) {
  if (!handsUp(frame, baseline)) return false;
  if (reach(frame, "left", baseline) >= CHEST_REACH || reach(frame, "right", baseline) >= CHEST_REACH) return false;
  return elbowAngle(frame, "left") < 110 && elbowAngle(frame, "right") < 110;
}
var move2 = {
  id: "aegis_push",
  name: "Aegis push",
  kind: "strike",
  prompt: "AEGIS PUSH",
  hint: "Push both open palms straight out from your chest",
  key: "3",
  diagram: { leftElbow: [30, 44], leftWrist: [40, 36], rightElbow: [70, 44], rightWrist: [60, 36] },
  teaches: "An open-palm push makes space to get away and is kinder to your hands than a fist.",
  detect(history) {
    const frame = latest(history);
    const baseline = history.baseline;
    if (!frame || !handsUp(frame, baseline)) return 0;
    if (elbowAngle(frame, "left") < PUSH_ELBOW || elbowAngle(frame, "right") < PUSH_ELBOW) return 0;
    if (wristGap(frame) >= MAX_GAP) return 0;
    if (!recent(history, CHEST_MS).some((old) => atChest(old, baseline))) return 0;
    return clamp01(Math.min(reach(frame, "left", baseline), reach(frame, "right", baseline)) / FULL_REACH);
  },
  quality(history) {
    return strikeQuality(history, { sides: ["left", "right"] });
  }
};
var block_exports = {};
__export(block_exports, {
  STEADY_MS: () => STEADY_MS,
  guard: () => guard,
  move: () => move3
});
var SIDES = ["left", "right"];
var KICK_IDS = ["front_kick", "knee"];
var LEG_JOINTS = [JOINT.leftKnee, JOINT.rightKnee, JOINT.leftAnkle, JOINT.rightAnkle];
var SEEN3 = 0.5;
function legsVisible(frame) {
  return LEG_JOINTS.every((index) => {
    const point = joint(frame.image, index);
    return point.visibility >= SEEN3 && point.x > 0 && point.x < 1 && point.y > 0 && point.y < 1;
  });
}
function leg(list, side) {
  const left = side === "left";
  return [
    joint(list, left ? JOINT.leftHip : JOINT.rightHip),
    joint(list, left ? JOINT.leftKnee : JOINT.rightKnee),
    joint(list, left ? JOINT.leftAnkle : JOINT.rightAnkle)
  ];
}
function kneeLift(frame, side) {
  const width = shoulderWidth(frame);
  return width === 0 ? 0 : (leg(frame.image, otherSide(side))[1].y - leg(frame.image, side)[1].y) / width;
}
function footLift(frame, side) {
  const width = shoulderWidth(frame);
  return width === 0 ? 0 : (leg(frame.image, otherSide(side))[2].y - leg(frame.image, side)[2].y) / width;
}
function kneeAngle(frame, side) {
  const [hip, knee2, ankle] = leg(frame.world, side);
  const a = [hip.x - knee2.x, hip.y - knee2.y, hip.z - knee2.z];
  const b = [ankle.x - knee2.x, ankle.y - knee2.y, ankle.z - knee2.z];
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const lengths = Math.hypot(...a) * Math.hypot(...b);
  return lengths === 0 ? 180 : Math.acos(Math.min(1, Math.max(-1, dot / lengths))) * 180 / Math.PI;
}
var WINDOW_MS2 = 500;
var TRAVEL = 0.3;
var OTHER_SHARE2 = 0.75;
var OPENED = 10;
var TOWARD_CAMERA = 0.5;
var TOGETHER_SHARE = 0.5;
var KNEE_RISE = 0.3;
var FOOT_RISE = 0.5;
var NOT_FALLING = 0.1;
var NOT_SIDEWAYS = 0.2;
var BODY_MOVE = 0.45;
var BODY_OFF = 0.3;
var BODY_WITHIN = 0.15;
var window = (history) => steadyWindow(history, WINDOW_MS2);
function wristSeen(frame, side) {
  return joint(frame.image, side === "left" ? JOINT.leftWrist : JOINT.rightWrist).visibility >= 0.3;
}
function atCamera(frame, side) {
  const left = side === "left";
  const elbow2 = joint(frame.world, left ? JOINT.leftElbow : JOINT.rightElbow);
  const wrist2 = joint(frame.world, left ? JOINT.leftWrist : JOINT.rightWrist);
  const length = Math.hypot(wrist2.x - elbow2.x, wrist2.y - elbow2.y, wrist2.z - elbow2.z);
  return length > 0 && (elbow2.z - wrist2.z) / length >= TOWARD_CAMERA;
}
function arrived(first, frame, side, way) {
  if (armMovedBy(frame, first, side) < 1) return false;
  const opened = Math.max(elbowAngle(frame, side) - elbowAngle(first, side), upperArmLift(frame, side) - upperArmLift(first, side));
  const seen2 = wristSeen(frame, side) && wristSeen(first, side);
  const out3 = seen2 ? wristOut(frame, side) - wristOut(first, side) : 0;
  const up = seen2 ? wristRise(frame, side) - wristRise(first, side) : 0;
  const rose = up >= TRAVEL && up >= Math.abs(out3) && !atCamera(frame, side);
  const fell = -up >= TRAVEL && -up >= Math.abs(out3);
  const across = -out3 >= TRAVEL && -out3 >= Math.abs(up);
  const outward2 = out3 >= TRAVEL && out3 >= Math.abs(up);
  switch (way) {
    case "up":
      return rose;
    case "down":
      return fell;
    case "across":
      return across;
    case "out":
      return outward2;
    case "forward":
      return opened >= OPENED && !rose && -up <= NOT_FALLING && Math.abs(out3) <= NOT_SIDEWAYS;
  }
}
function went(history, side, way) {
  const w = window(history);
  return !!w && arrived(w.first, w.now, side, way) && arrived(w.first, w.before, side, way);
}
function armWent(history, side, way) {
  const w = window(history);
  if (!w || !went(history, side, way)) return 0;
  return armMovedBy(w.now, w.first, otherSide(side)) <= OTHER_SHARE2 * armMovedBy(w.now, w.first, side) ? 1 : 0;
}
function armsWent(history, way) {
  const w = window(history);
  if (!w) return 0;
  const left = armMovedBy(w.now, w.first, "left");
  const right = armMovedBy(w.now, w.first, "right");
  if (Math.min(left, right) < 1 || Math.min(left, right) < TOGETHER_SHARE * Math.max(left, right)) return 0;
  return way === void 0 || went(history, "left", way) && went(history, "right", way) ? 1 : 0;
}
function legRoseBy(first, frame, side) {
  if (!legsVisible(first) || !legsVisible(frame)) return false;
  return kneeLift(frame, side) - kneeLift(first, side) >= KNEE_RISE || footLift(frame, side) - footLift(first, side) >= FOOT_RISE;
}
function legRose(history, side) {
  const w = window(history);
  if (!w) return 0;
  const sides = side === void 0 ? ["left", "right"] : [side];
  return sides.some((s) => legRoseBy(w.first, w.now, s) && legRoseBy(w.first, w.before, s)) ? 1 : 0;
}
function bodyAt(frame) {
  const centre = shoulderCenter(frame);
  const nose = joint(frame.image, JOINT.nose);
  return { x: (centre.x + nose.x) / 2, y: (centre.y + nose.y) / 2, z: 0, visibility: 1 };
}
function bodyArrived(first, frame, way, baseline) {
  const width = shoulderWidth(first);
  const from = bodyAt(first);
  const to = bodyAt(frame);
  const dx = (to.x - from.x) / width;
  const dy = (to.y - from.y) / width;
  const along = way === "left" ? -dx : way === "right" ? dx : way === "down" ? dy : -dy;
  const across = way === "left" || way === "right" ? dy : dx;
  if (along < (baseline ? BODY_WITHIN : BODY_MOVE) || along < Math.abs(across)) return false;
  if (!baseline || baseline.shoulderWidth <= 0) return true;
  const centre = shoulderCenter(frame);
  const off = way === "left" ? baseline.centerX - centre.x : way === "right" ? centre.x - baseline.centerX : way === "down" ? centre.y - baseline.shoulderY : baseline.shoulderY - centre.y;
  return off / baseline.shoulderWidth >= BODY_OFF;
}
function bodyWent(history, way) {
  const w = window(history);
  return w && latest(history) && bodyArrived(w.first, w.now, way, history.baseline) && bodyArrived(w.first, w.before, way, history.baseline) ? 1 : 0;
}
var STEADY_MS = 200;
var NEAR = 1;
var FAR = 1.4;
var LOW = -0.4;
var HIGH = -0.2;
var FLAT = 0.35;
var UPRIGHT = 0.65;
var ELBOW_LOW2 = -0.8;
var ELBOW_HIGH = -0.6;
function ramp(value, zero, one3) {
  return clamp01((value - zero) / (one3 - zero));
}
function reach2(frames, wrist2) {
  return Math.hypot(
    meanOf(frames, (frame) => joint(frame.image, wrist2).x - joint(frame.image, JOINT.nose).x),
    meanOf(frames, (frame) => joint(frame.image, wrist2).y - joint(frame.image, JOINT.nose).y)
  );
}
function armUp(frames, wrist2, elbow2) {
  const width = meanOf(frames, shoulderWidth);
  if (width === 0) return 0;
  const seen2 = (index) => meanOf(frames, (frame) => joint(frame.image, index).visibility) >= SEEN;
  const shoulders = meanOf(frames, (frame) => shoulderCenter(frame).y);
  const elbowY = meanOf(frames, (frame) => joint(frame.image, elbow2).y);
  if (!seen2(wrist2)) return seen2(elbow2) ? ramp((shoulders - elbowY) / width, ELBOW_LOW2, ELBOW_HIGH) : 0;
  const wristY = meanOf(frames, (frame) => joint(frame.image, wrist2).y);
  const near = ramp(reach2(frames, wrist2) / width, FAR, NEAR);
  const high = ramp((shoulders - wristY) / width, LOW, HIGH);
  const upright = seen2(elbow2) ? ramp((elbowY - wristY) / width, FLAT, UPRIGHT) : 1;
  return Math.min(near, high, upright);
}
function guard(frames) {
  if (frames.length === 0) return 0;
  return Math.min(armUp(frames, JOINT.leftWrist, JOINT.leftElbow), armUp(frames, JOINT.rightWrist, JOINT.rightElbow));
}
var move3 = {
  id: "block",
  name: "Block",
  kind: "defend",
  prompt: "BLOCK",
  hint: "Bring both fists up to cover your face",
  key: " ",
  diagram: { leftElbow: [40, 40], leftWrist: [44, 22], rightElbow: [60, 40], rightWrist: [56, 22] },
  teaches: "Hands high protects your head while you look for a way out",
  detect(history) {
    if (!latest(history)) return 0;
    return Math.max(bothNewest(history, guard), guard(recent(history, STEADY_MS)));
  },
  detectAsked(history) {
    return Math.max(move3.detect(history), armsWent(history, "up"));
  }
};
var chainPunch_exports = {};
__export(chainPunch_exports, {
  move: () => move5
});
var cross_exports = {};
__export(cross_exports, {
  armWentForward: () => armWentForward,
  move: () => move4
});
var NOT_FALLING2 = 0.1;
var NOT_SIDEWAYS2 = 0.2;
function armWentForward(history, side) {
  const first = recent(history, 500)[0];
  const now4 = latest(history);
  if (!first || !now4) return 0;
  if (wristRise(now4, side) - wristRise(first, side) < -NOT_FALLING2) return 0;
  if (Math.abs(wristOut(now4, side) - wristOut(first, side)) > NOT_SIDEWAYS2) return 0;
  return armWent(history, side, "forward");
}
var move4 = {
  id: "cross",
  name: "Cross",
  kind: "strike",
  prompt: "CROSS",
  hint: "Punch straight out with your right fist",
  key: "k",
  diagram: { leftElbow: [38, 42], leftWrist: [43, 26], rightElbow: [72, 30], rightWrist: [86, 26] },
  teaches: "Your back hand is your power hand: drive it from the hip, then get your guard back up",
  detect(history) {
    return straightPunch(history, "right");
  },
  detectAsked(history) {
    return Math.max(move4.detect(history), armWentForward(history, "right"));
  },
  quality(history) {
    return strikeQuality(history, { sides: ["right"] });
  }
};
var FOLLOW_MS2 = 700;
function followsOther(history, side) {
  const frame = latest(history);
  const other = otherSide(side);
  if (!frame || strike(history, side) < 0.7 || armReach(frame, other, history.baseline, true) >= 0.5) return false;
  return recent(history, FOLLOW_MS2).some((old) => armReach(old, other, history.baseline, true) >= 0.5);
}
var move5 = {
  id: "chain_punch",
  name: "Chain punch",
  kind: "strike",
  prompt: "CHAIN PUNCH",
  hint: "Punch straight with one fist, then the other right behind it",
  key: "c",
  diagram: { leftElbow: [28, 30], leftWrist: [14, 26], rightElbow: [66, 44], rightWrist: [56, 36] },
  teaches: "Straight is quicker than a swing, so hands kept in front of you can hold off a rush",
  detect(history) {
    return followsOther(history, "left") || followsOther(history, "right") ? 1 : 0;
  },
  /** Asked for: either arm opening forward. */
  detectAsked(history) {
    return Math.max(move5.detect(history), armWentForward(history, "left"), armWentForward(history, "right"));
  },
  quality(history) {
    const frame = latest(history);
    return strikeQuality(history, { sides: [frame && armOut(frame, "left", history.baseline) ? "left" : "right"] });
  }
};
var dodgeLeft_exports = {};
__export(dodgeLeft_exports, {
  move: () => move6,
  shiftOver: () => shiftOver,
  sideStep: () => sideStep
});
var STEADY_MS2 = 200;
var SMALLEST = 0.75;
var HEAD = 0.5;
var FULL = 0.45;
function shiftOver(frames, baseline) {
  if (frames.length === 0 || baseline.shoulderWidth <= 0) return 0;
  const centre = meanOf(frames, (frame) => shoulderCenter(frame).x);
  const size = Math.min(1, Math.max(SMALLEST, meanOf(frames, shoulderWidth) / baseline.shoulderWidth));
  const shoulders = (centre - baseline.centerX) / (baseline.shoulderWidth * size);
  return shoulders + HEAD * meanOf(frames, headOffset);
}
function sideStep(history, side) {
  const baseline = history.baseline;
  if (!latest(history) || !baseline) return 0;
  const quick = bothNewest(history, (frames) => side * shiftOver(frames, baseline));
  const steady = side * shiftOver(recent(history, STEADY_MS2), baseline);
  return clamp01(Math.max(quick, steady) / FULL);
}
var move6 = {
  id: "dodge_left",
  name: "Dodge left",
  kind: "defend",
  prompt: "DODGE LEFT",
  hint: "Step off the line to your left",
  key: "ArrowLeft",
  diagram: { leftElbow: [34, 46], leftWrist: [33, 60], rightElbow: [66, 46], rightWrist: [67, 60], shiftX: -14 },
  teaches: "Step off the line of a rush: a moving target is hard to reach and free to get away",
  detect(history) {
    return sideStep(history, -1);
  },
  detectAsked(history) {
    return Math.max(sideStep(history, -1), bodyWent(history, "left"));
  }
};
var dodgeRight_exports = {};
__export(dodgeRight_exports, {
  move: () => move7
});
var move7 = {
  id: "dodge_right",
  name: "Dodge right",
  kind: "defend",
  prompt: "DODGE RIGHT",
  hint: "Step off the line to your right",
  key: "ArrowRight",
  diagram: { leftElbow: [34, 46], leftWrist: [33, 60], rightElbow: [66, 46], rightWrist: [67, 60], shiftX: 14 },
  teaches: "Moving sideways, not straight back, takes you out of an attack's path so you can get away",
  detect(history) {
    return sideStep(history, 1);
  },
  detectAsked(history) {
    return Math.max(sideStep(history, 1), bodyWent(history, "right"));
  }
};
var doublePalm_exports = {};
__export(doublePalm_exports, {
  move: () => move8
});
var move8 = {
  id: "double_palm",
  name: "Double palm",
  kind: "strike",
  prompt: "DOUBLE PALM",
  hint: "Push both open palms straight forward, side by side",
  key: "p",
  diagram: { leftElbow: [34, 40], leftWrist: [46, 29], rightElbow: [66, 40], rightWrist: [54, 29] },
  teaches: "A firm push with both open hands opens a gap, and a gap is your chance to leave",
  detect(history) {
    const frame = latest(history);
    if (!frame || strike(history, "left") < 0.7 || strike(history, "right") < 0.7) return 0;
    return wristGap(frame) < 1.1 ? 1 : 0;
  },
  /** Asked for: both arms pushed forward together. */
  detectAsked(history) {
    return Math.max(move8.detect(history), armsWent(history, "forward"));
  },
  quality(history) {
    return strikeQuality(history, { sides: ["left", "right"] });
  }
};
var duck_exports = {};
__export(duck_exports, {
  move: () => move9
});
var STEADY_MS3 = 200;
var FULL_DROP = 0.55;
var HEAD_TOP = 0.45;
var HEAD_RANGE = 0.5;
var SIDEWAYS2 = 0.2;
var SIDEWAYS_RANGE = 0.2;
function crouch(frames, baseline) {
  const drop = (meanOf(frames, (frame) => shoulderCenter(frame).y) - baseline.shoulderY) / baseline.shoulderWidth;
  const headDown = (HEAD_TOP - meanOf(frames, headHeight)) / HEAD_RANGE;
  return clamp01(Math.max(drop / FULL_DROP, headDown));
}
var move9 = {
  id: "duck",
  name: "Duck",
  kind: "defend",
  prompt: "DUCK",
  hint: "Bend your knees to drop under the swing",
  key: "ArrowDown",
  diagram: { leftElbow: [34, 46], leftWrist: [33, 60], rightElbow: [66, 46], rightWrist: [67, 60], shiftY: 16 },
  teaches: "Bend your knees, not your waist, to drop under a swing and still see what is coming",
  detect(history) {
    const baseline = history.baseline;
    if (!latest(history) || !baseline || baseline.shoulderWidth <= 0) return 0;
    const sideways = clamp01((Math.abs(meanOf(recent(history, STEADY_MS3), headOffset)) - SIDEWAYS2) / SIDEWAYS_RANGE);
    return bothNewest(history, (frames) => crouch(frames, baseline)) * (1 - sideways);
  },
  detectAsked(history) {
    return Math.max(move9.detect(history), bodyWent(history, "down"));
  }
};
var frontKick_exports = {};
__export(frontKick_exports, {
  CHAMBER_BEND: () => CHAMBER_BEND,
  CHAMBER_LIFT: () => CHAMBER_LIFT,
  CHAMBER_MS: () => CHAMBER_MS,
  KICK_LIFT: () => KICK_LIFT,
  KICK_STRAIGHT: () => KICK_STRAIGHT,
  chambered: () => chambered,
  move: () => move10
});
var CHAMBER_MS = 500;
var CHAMBER_LIFT = 0.25;
var CHAMBER_BEND = 110;
var KICK_LIFT = 0.5;
var KICK_STRAIGHT = 120;
function chambered(frame, side) {
  return legsVisible(frame) && kneeLift(frame, side) >= CHAMBER_LIFT && kneeAngle(frame, side) < CHAMBER_BEND;
}
function extended(frame, side) {
  return legsVisible(frame) && footLift(frame, side) >= KICK_LIFT && kneeAngle(frame, side) >= KICK_STRAIGHT;
}
function kickingSide(history) {
  const frame = latest(history);
  if (!frame) return void 0;
  const frames = recent(history, CHAMBER_MS);
  return SIDES.find((side) => extended(frame, side) && frames.some((old) => chambered(old, side)));
}
var move10 = {
  id: "front_kick",
  name: "Front kick",
  kind: "strike",
  prompt: "FRONT KICK",
  hint: "Lift your knee, then snap your foot straight out in front of you",
  key: "f",
  diagram: {
    leftElbow: [38, 42],
    leftWrist: [43, 26],
    rightElbow: [62, 42],
    rightWrist: [57, 26],
    rightKnee: [62, 64],
    rightFoot: [78, 58]
  },
  teaches: "A front kick keeps someone at leg length, further away than their hands can reach.",
  detect(history) {
    return kickingSide(history) ? 1 : 0;
  },
  /** Asked for: a leg rising. The knee strike reads the same way: the pose cannot cheaply tell them apart. */
  detectAsked(history) {
    return Math.max(move10.detect(history), legRose(history));
  },
  /** Better the higher the foot goes, the straighter the leg ends up and the faster it snaps out of the chamber. */
  quality(history) {
    const frame = latest(history);
    const side = kickingSide(history);
    if (!frame || !side) return 0;
    const chamber = recent(history, CHAMBER_MS).filter((old) => chambered(old, side)).at(-1);
    const height = clamp01((footLift(frame, side) - KICK_LIFT) / 1);
    const straight = clamp01((kneeAngle(frame, side) - KICK_STRAIGHT) / 35);
    const speed = chamber ? clamp01(1 - (frame.t - chamber.t - 100) / (CHAMBER_MS - 100)) : 0;
    return clamp01(0.4 + 0.2 * height + 0.2 * straight + 0.2 * speed);
  }
};
var hammerFist_exports = {};
__export(hammerFist_exports, {
  move: () => move11
});
var move11 = {
  id: "hammer_fist",
  name: "Hammer fist",
  kind: "strike",
  prompt: "HAMMER FIST",
  hint: "Raise your left fist above your head, then bring it straight down",
  key: "m",
  diagram: { leftElbow: [30, 20], leftWrist: [36, 6], rightElbow: [62, 42], rightWrist: [57, 26] },
  teaches: "The padded bottom of your fist is safer for your hand than knuckles if you must break free",
  detect(history) {
    const frame = latest(history);
    if (!frame || wristRise(frame, "left") > 0) return 0;
    return recent(history, 700).some((old) => wristRise(old, "left") > 0.85) ? 1 : 0;
  },
  detectAsked(history) {
    return Math.max(move11.detect(history), armWent(history, "left", "down"));
  },
  quality(history) {
    return strikeQuality(history, { sides: ["left"], rise: -0.6, tolerance: 1 });
  }
};
var hook_exports = {};
__export(hook_exports, {
  HOOK_BENT: () => HOOK_BENT,
  HOOK_FLAT: () => HOOK_FLAT,
  HOOK_HEIGHT: () => HOOK_HEIGHT,
  HOOK_LIFT: () => HOOK_LIFT,
  HOOK_STRAIGHT: () => HOOK_STRAIGHT,
  SWEEP_FROM: () => SWEEP_FROM,
  SWEEP_SPAN: () => SWEEP_SPAN,
  hook: () => hook,
  hookOn: () => hookOn,
  move: () => move12
});
var HOOK_BENT = 30;
var HOOK_STRAIGHT = 165;
var HOOK_HEIGHT = 1.3;
var HOOK_LIFT = 40;
var SWEEP_FROM = 0.2;
var SWEEP_SPAN = 0.35;
var HOOK_FLAT = 2;
function hookOn(history, side) {
  const frame = latest(history);
  if (!frame) return 0;
  const bend = elbowAngle(frame, side);
  if (bend < HOOK_BENT || bend > HOOK_STRAIGHT || Math.abs(wristRise(frame, side)) > HOOK_HEIGHT) return 0;
  if (upperArmLift(frame, side) < HOOK_LIFT || cameFromOverhead(history, side)) return 0;
  if (recent(history, THROW_MS).some((old) => elbowAngle(old, side) > HOOK_STRAIGHT)) return 0;
  const { across, up } = travel(history, side, THROW_MS);
  return up * HOOK_FLAT > across || punchedJustNow(history, side) ? 0 : clamp01((across - SWEEP_FROM) / SWEEP_SPAN);
}
function hook(history) {
  return Math.max(...SIDES.map((side) => hookOn(history, side)));
}
var move12 = {
  id: "hook",
  name: "Hook",
  kind: "strike",
  prompt: "HOOK",
  hint: "Swing a bent arm across your body, either hand",
  key: "l",
  diagram: { leftElbow: [26, 32], leftWrist: [42, 28], rightElbow: [62, 42], rightWrist: [57, 26] },
  teaches: "Swings curl round from the side, out of view, so keep your hands up to guard your face",
  detect: hook,
  detectAsked(history) {
    return Math.max(hook(history), ...SIDES.map((side) => armWent(history, side, "across")));
  },
  quality(history) {
    const side = SIDES.find((each) => hookOn(history, each) >= 0.7) ?? "left";
    return strikeQuality(history, { sides: [side], straight: false, tolerance: 1 });
  }
};
var jump_exports = {};
__export(jump_exports, {
  move: () => move13
});
var move13 = {
  id: "jump",
  name: "Jump",
  kind: "defend",
  prompt: "JUMP",
  hint: "Hop straight up off both feet",
  key: "ArrowUp",
  diagram: { leftElbow: [30, 42], leftWrist: [24, 54], rightElbow: [70, 42], rightWrist: [76, 54], shiftY: -8 },
  teaches: "Getting your feet off the line of a low sweep keeps you standing.",
  detect(history) {
    const frame = latest(history);
    const standing = history.baseline;
    if (!frame || !standing || standing.shoulderWidth <= 0) return 0;
    let ground = -Infinity;
    let headGround = -Infinity;
    let peak = Infinity;
    let headPeak = Infinity;
    for (const old of history.frames) {
      const age = frame.t - old.t;
      const y = shoulderCenter(old).y;
      const head = joint(old.image, JOINT.nose).y;
      if (age > 500) {
        ground = Math.max(ground, y);
        headGround = Math.max(headGround, head);
      } else if (age <= 350) {
        peak = Math.min(peak, y);
        headPeak = Math.min(headPeak, head);
      }
    }
    const rise = (ground === -Infinity ? standing.shoulderY : Math.min(ground, standing.shoulderY)) - peak;
    const headRise = headGround === -Infinity ? rise : headGround - headPeak;
    return clamp01(Math.min(rise, headRise) / standing.shoulderWidth / 0.35);
  },
  detectAsked(history) {
    return Math.max(move13.detect(history), bodyWent(history, "up"));
  }
};
var knee_exports = {};
__export(knee_exports, {
  HOLD_MS: () => HOLD_MS,
  KNEE_BEND: () => KNEE_BEND,
  KNEE_LIFT: () => KNEE_LIFT,
  RISE_MS: () => RISE_MS2,
  grounded: () => grounded,
  move: () => move14,
  raised: () => raised
});
var RISE_MS2 = 700;
var HOLD_MS = 120;
var KNEE_LIFT = 0.5;
var KNEE_BEND = 125;
var GROUNDED_LIFT = 0.2;
function raised(frame, side) {
  return legsVisible(frame) && kneeLift(frame, side) >= KNEE_LIFT && kneeAngle(frame, side) < KNEE_BEND;
}
function grounded(frame, side) {
  return legsVisible(frame) && Math.abs(kneeLift(frame, side)) < GROUNDED_LIFT;
}
function drive(history, side) {
  const frames = recent(history, RISE_MS2);
  const now4 = frames.at(-1);
  if (!now4 || !raised(now4, side)) return null;
  let start = frames.length - 1;
  for (let i = start - 1; i >= 0; i--) {
    const earlier = frames[i];
    if (!earlier || !raised(earlier, side)) break;
    start = i;
  }
  const top = frames[start];
  const from = frames.slice(0, start).filter((frame) => grounded(frame, side)).at(-1);
  return top && from && now4.t - top.t >= HOLD_MS ? { from, top, now: now4 } : null;
}
function best(history) {
  for (const side of SIDES) {
    const found = drive(history, side);
    if (found) return { side, found };
  }
  return null;
}
var move14 = {
  id: "knee",
  name: "Knee strike",
  kind: "strike",
  prompt: "KNEE",
  hint: "Drive one knee up high toward your hands and keep your foot tucked under it",
  key: "n",
  diagram: {
    leftElbow: [40, 44],
    leftWrist: [48, 54],
    rightElbow: [60, 44],
    rightWrist: [54, 54],
    rightKnee: [58, 56],
    rightFoot: [56, 74]
  },
  teaches: "Held close with no room to swing an arm, a knee can still make the space to get away.",
  detect(history) {
    return best(history) ? 1 : 0;
  },
  /** Asked for: a leg rising. The front kick reads the same way: the pose cannot cheaply tell them apart. */
  detectAsked(history) {
    return Math.max(move14.detect(history), legRose(history));
  },
  /** Better the higher the knee goes, the tighter the leg stays folded and the faster the knee comes up. */
  quality(history) {
    const hit = best(history);
    if (!hit) return 0;
    const { from, top, now: now4 } = hit.found;
    const height = clamp01((kneeLift(now4, hit.side) - KNEE_LIFT) / 0.6);
    const folded = clamp01((KNEE_BEND - kneeAngle(now4, hit.side)) / 45);
    const speed = clamp01(1 - (top.t - from.t - 100) / (RISE_MS2 - HOLD_MS - 100));
    return clamp01(0.4 + 0.2 * height + 0.2 * folded + 0.2 * speed);
  }
};
var knifeHand_exports = {};
__export(knifeHand_exports, {
  move: () => move15
});
var move15 = {
  id: "knife_hand",
  name: "Knife hand",
  kind: "strike",
  prompt: "KNIFE HAND",
  hint: "Bring your right hand across to your left shoulder, then chop it out to the right at neck height",
  key: "h",
  diagram: { leftElbow: [34, 44], leftWrist: [42, 30], rightElbow: [77, 31], rightWrist: [93, 30] },
  teaches: "A sweep of your open hand across and out knocks a reaching arm aside before it lands",
  detect(history) {
    const frame = latest(history);
    if (!frame) return 0;
    const out3 = wristOut(frame, "right") > 0.8 && Math.abs(wristRise(frame, "right")) < 0.9 && elbowAngle(frame, "right") > 100;
    if (!out3) return 0;
    const chambered2 = recent(history, 550).some(
      (old) => wristOut(old, "right") < 0.4 && wristRise(old, "right") > -0.9
    );
    return chambered2 ? 1 : 0;
  },
  detectAsked(history) {
    return Math.max(move15.detect(history), armWent(history, "right", "out"));
  },
  quality(history) {
    return strikeQuality(history, { sides: ["right"], rise: 0, tolerance: 0.9 });
  }
};
var moonArrow_exports = {};
__export(moonArrow_exports, {
  DRAW_ELBOW: () => DRAW_ELBOW,
  DRAW_MS: () => DRAW_MS,
  DRAW_REACH: () => DRAW_REACH,
  RELEASE: () => RELEASE,
  drawn: () => drawn,
  handToShoulder: () => handToShoulder,
  move: () => move16
});
function handToShoulder(frame, side) {
  const left = side === "left";
  const wrist2 = joint(frame.image, left ? JOINT.leftWrist : JOINT.rightWrist);
  return distance2d(wrist2, joint(frame.image, left ? JOINT.leftShoulder : JOINT.rightShoulder)) / shoulderWidth(frame);
}
var DRAW_REACH = 0.65;
var DRAW_ELBOW = 115;
var RELEASE = 0.75;
var DRAW_MS = 100;
function drawn(frame, bow, pull, baseline) {
  return armOut(frame, bow, baseline) && handToShoulder(frame, pull) < DRAW_REACH && elbowAngle(frame, pull) < DRAW_ELBOW;
}
function released(history, bow, pull) {
  const frame = latest(history);
  if (!frame || !armOut(frame, bow, history.baseline) || handToShoulder(frame, pull) < RELEASE) return false;
  let since3 = null;
  for (const old of recent(history, 500)) {
    if (!drawn(old, bow, pull, history.baseline)) {
      since3 = null;
    } else {
      since3 ??= old.t;
      if (old.t - since3 >= DRAW_MS) return true;
    }
  }
  return false;
}
var move16 = {
  id: "moon_arrow",
  name: "Moon arrow",
  kind: "strike",
  prompt: "MOON ARROW",
  hint: "Aim one arm out, draw the other hand to your shoulder, then drop it",
  key: "5",
  diagram: { leftElbow: [24, 31], leftWrist: [10, 30], rightElbow: [78, 36], rightWrist: [65, 30] },
  teaches: "A long guard arm keeps your distance while you set your feet and pick your moment.",
  detect(history) {
    return released(history, "left", "right") || released(history, "right", "left") ? 1 : 0;
  },
  quality() {
    return 0.8;
  }
};
var overheadStrike_exports = {};
__export(overheadStrike_exports, {
  move: () => move17
});
var CHOP_MS = 300;
var move17 = {
  id: "overhead_strike",
  name: "Overhead strike",
  kind: "strike",
  prompt: "OVERHEAD STRIKE",
  hint: "Raise your right hand over your head, then chop down",
  key: "i",
  diagram: { leftElbow: [38, 42], leftWrist: [43, 26], rightElbow: [70, 20], rightWrist: [64, 6] },
  teaches: "An arm raised over your head shields you from a blow coming down from above",
  detect(history) {
    const frame = latest(history);
    if (!frame) return 0;
    const below2 = joint(frame.image, JOINT.rightWrist).y > joint(frame.image, JOINT.rightShoulder).y;
    return below2 && handWasOverhead(history, "right", CHOP_MS) ? 1 : 0;
  },
  /** Asked for: the right wrist coming down. */
  detectAsked(history) {
    return Math.max(move17.detect(history), armWent(history, "right", "down"));
  },
  quality(history) {
    return strikeQuality(history, { sides: ["right"], rise: -0.6, tolerance: 1 });
  }
};
var reversePunch_exports = {};
__export(reversePunch_exports, {
  move: () => move18
});
var move18 = {
  id: "reverse_punch",
  name: "Reverse punch",
  kind: "strike",
  prompt: "REVERSE PUNCH",
  hint: "Punch straight out with your right fist while you pull your left fist back to your hip",
  key: "r",
  diagram: { leftElbow: [30, 46], leftWrist: [39, 56], rightElbow: [72, 30], rightWrist: [86, 26] },
  teaches: "Knees a little bent and back straight give you a steady base, so you stay on your feet",
  detect(history) {
    const frame = latest(history);
    if (!frame || strike(history, "right") < 0.7) return 0;
    return wristRise(frame, "left") < -0.75 && elbowAngle(frame, "left") < 135 ? 1 : 0;
  },
  detectAsked(history) {
    return Math.max(move18.detect(history), armWentForward(history, "right"));
  },
  quality(history) {
    return strikeQuality(history, { sides: ["right"] });
  }
};
var risingPalm_exports = {};
__export(risingPalm_exports, {
  move: () => move19
});
var move19 = {
  id: "rising_palm",
  name: "Rising palm",
  kind: "strike",
  prompt: "RISING PALM",
  hint: "Drive the heel of your left hand up from your waist to chin height",
  key: "g",
  diagram: { leftElbow: [30, 42], leftWrist: [41, 17], rightElbow: [62, 42], rightWrist: [57, 26] },
  teaches: "The heel of your open hand, pushed up and in, can loosen a grip so you can get away",
  detect(history) {
    return risingHand(history, "left", 170) ? 1 : 0;
  },
  /** Asked for: the left arm going up. */
  detectAsked(history) {
    return Math.max(move19.detect(history), armWent(history, "left", "up"));
  },
  quality(history) {
    return strikeQuality(history, { sides: ["left"], straight: false, rise: 0.5 });
  }
};
var spearThrust_exports = {};
__export(spearThrust_exports, {
  move: () => move20
});
var move20 = {
  id: "spear_thrust",
  name: "Spear thrust",
  kind: "strike",
  prompt: "SPEAR THRUST",
  hint: "Drive both hands straight forward together",
  key: "u",
  diagram: { leftElbow: [28, 30], leftWrist: [14, 26], rightElbow: [72, 30], rightWrist: [86, 26] },
  teaches: "Two open hands out front keep someone at arm's length while you back away",
  detect(history) {
    const frame = latest(history);
    if (frame && flungWide(frame, "left") && flungWide(frame, "right")) return 0;
    return Math.min(strike(history, "left"), strike(history, "right"));
  },
  /** Asked for: one or both arms opening forward. */
  detectAsked(history) {
    return Math.max(move20.detect(history), armsWent(history, "forward"), armWentForward(history, "left"), armWentForward(history, "right"));
  },
  quality(history) {
    return strikeQuality(history, { sides: ["left", "right"] });
  }
};
var stakeThrust_exports = {};
__export(stakeThrust_exports, {
  DRIVEN_DROP: () => DRIVEN_DROP,
  DRIVEN_ELBOW: () => DRIVEN_ELBOW,
  GRIP: () => GRIP,
  WINDUP_MS: () => WINDUP_MS,
  handsDrop: () => handsDrop,
  loaded: () => loaded,
  move: () => move21
});
var WINDUP_MS = 700;
var GRIP = 0.9;
var DRIVEN_DROP = 0.8;
var DRIVEN_ELBOW = 125;
function handsTogether(frame) {
  const gap = distance2d(joint(frame.image, JOINT.leftWrist), joint(frame.image, JOINT.rightWrist));
  return gap < shoulderWidth(frame) * GRIP;
}
function handsDrop(frame) {
  const width = shoulderWidth(frame);
  if (width === 0) return 0;
  const hands = (joint(frame.image, JOINT.leftWrist).y + joint(frame.image, JOINT.rightWrist).y) / 2;
  return (hands - shoulderCenter(frame).y) / width;
}
function loaded(frame) {
  const drop = handsDrop(frame);
  return handsTogether(frame) && drop > -0.5 && drop < 1.1 && elbowAngle(frame, "left") < 120 && elbowAngle(frame, "right") < 120;
}
function driven(frame) {
  return handsTogether(frame) && handsDrop(frame) > DRIVEN_DROP && elbowAngle(frame, "left") > DRIVEN_ELBOW && elbowAngle(frame, "right") > DRIVEN_ELBOW;
}
var move21 = {
  id: "stake_thrust",
  name: "Stake thrust",
  kind: "strike",
  prompt: "DRIVE THE STAKE",
  hint: "Grip both hands together at your chest, then drive them forward and down",
  key: "t",
  diagram: { leftElbow: [36, 48], leftWrist: [47, 66], rightElbow: [64, 48], rightWrist: [53, 66], shiftY: 2 },
  teaches: "Use your body weight, not just arm strength, to break a grip and get free",
  detect(history) {
    const frame = latest(history);
    if (!frame || !driven(frame)) return 0;
    return recent(history, WINDUP_MS).some(loaded) ? 1 : 0;
  },
  /** Asked for: both hands driven forward or down together. */
  detectAsked(history) {
    return Math.max(move21.detect(history), armsWent(history, "forward"), armsWent(history, "down"));
  },
  /** Better the straighter the arms end up, the lower the hands are driven and the faster it goes from chest to finish. */
  quality(history) {
    const frame = latest(history);
    if (!frame) return 0;
    const windup = recent(history, WINDUP_MS).filter(loaded).at(-1);
    const straight = clamp01((Math.min(elbowAngle(frame, "left"), elbowAngle(frame, "right")) - 135) / 35);
    const depth = clamp01((handsDrop(frame) - 0.9) / 0.8);
    const speed = windup ? clamp01(1 - (frame.t - windup.t - 150) / (WINDUP_MS - 150)) : 0;
    return clamp01(0.4 + 0.2 * straight + 0.2 * depth + 0.2 * speed);
  }
};
var sunBurst_exports = {};
__export(sunBurst_exports, {
  FLUNG_ELBOW: () => FLUNG_ELBOW,
  TOGETHER_MS: () => TOGETHER_MS,
  WIDE: () => WIDE,
  move: () => move22
});
var WIDE = 0.6;
var TOGETHER_MS = 650;
var FLUNG_ELBOW = 115;
function wide(frame, side, baseline) {
  const left = side === "left";
  const shoulder = joint(frame.world, left ? JOINT.leftShoulder : JOINT.rightShoulder);
  const wrist2 = joint(frame.world, left ? JOINT.leftWrist : JOINT.rightWrist);
  const out3 = left ? shoulder.x - wrist2.x : wrist2.x - shoulder.x;
  const level2 = Math.abs(wrist2.y - shoulder.y) < SHOULDER_HEIGHT * torsoLength(frame, baseline);
  return elbowAngle(frame, side) > FLUNG_ELBOW && level2 && out3 > WIDE * bodyWidth(frame, baseline);
}
function handsTogether2(frame) {
  const apart = distance2d(joint(frame.image, JOINT.leftWrist), joint(frame.image, JOINT.rightWrist));
  return apart < shoulderWidth(frame) * 0.8;
}
var move22 = {
  id: "sun_burst",
  name: "Sun burst",
  kind: "strike",
  prompt: "SUN BURST",
  hint: "Bring your hands together at your chest, then fling both arms wide",
  key: "6",
  diagram: { leftElbow: [23, 28], leftWrist: [8, 24], rightElbow: [77, 28], rightWrist: [92, 24] },
  teaches: "Bursting both arms out from your chest breaks a front grab and opens space to leave.",
  detect(history) {
    const frame = latest(history);
    if (!frame || !wide(frame, "left", history.baseline) || !wide(frame, "right", history.baseline)) return 0;
    return recent(history, TOGETHER_MS).some(handsTogether2) ? 1 : 0;
  },
  quality(history) {
    return strikeQuality(history, { sides: ["left", "right"] });
  }
};
var swiftDash_exports = {};
__export(swiftDash_exports, {
  move: () => move23
});
var move23 = {
  id: "swift_dash",
  name: "Swift dash",
  kind: "strike",
  prompt: "SWIFT DASH",
  hint: "Take one fast step to either side",
  key: "4",
  diagram: { leftElbow: [28, 42], leftWrist: [20, 52], rightElbow: [58, 46], rightWrist: [52, 58], shiftX: 18 },
  teaches: "One quick step off the line gets you out of the way faster than backing straight up.",
  detect(history) {
    const frame = latest(history);
    const earlier = recent(history, 250)[0];
    if (!frame || !earlier || !history.baseline || history.baseline.shoulderWidth <= 0) return 0;
    const moved = Math.abs(shoulderCenter(frame).x - shoulderCenter(earlier).x) / history.baseline.shoulderWidth;
    return clamp01(moved / 0.6 * 0.7);
  },
  quality() {
    return 0.8;
  }
};
var thunderbolt_exports = {};
__export(thunderbolt_exports, {
  RAISED_MS: () => RAISED_MS,
  move: () => move24
});
var RAISED_MS = 700;
function thrown2(history, wrist2, shoulder) {
  const frame = latest(history);
  if (!frame || joint(frame.image, wrist2).y <= joint(frame.image, shoulder).y) return false;
  return recent(history, RAISED_MS).some((old) => joint(old.image, wrist2).y < joint(old.image, JOINT.nose).y);
}
var move24 = {
  id: "thunderbolt",
  name: "Thunderbolt",
  kind: "strike",
  prompt: "THUNDERBOLT",
  hint: "Raise either hand over your head, then throw it down",
  key: "1",
  diagram: { leftElbow: [34, 46], leftWrist: [33, 60], rightElbow: [72, 18], rightWrist: [70, 4] },
  teaches: "A downward strike gets its force from gravity and your body weight, not arm strength.",
  detect(history) {
    const left = thrown2(history, JOINT.leftWrist, JOINT.leftShoulder);
    return left || thrown2(history, JOINT.rightWrist, JOINT.rightShoulder) ? 1 : 0;
  },
  quality(history) {
    return Math.max(
      strikeQuality(history, { sides: ["left"], rise: -0.6, tolerance: 1 }),
      strikeQuality(history, { sides: ["right"], rise: -0.6, tolerance: 1 })
    );
  }
};
var tridentSweep_exports = {};
__export(tridentSweep_exports, {
  HIPS_BELOW: () => HIPS_BELOW,
  SIDE: () => SIDE,
  TRAVEL: () => TRAVEL2,
  hipsY: () => hipsY,
  move: () => move25
});
function offset(frame, wrist2) {
  return joint(frame.image, wrist2).x - shoulderCenter(frame).x;
}
var HIPS_BELOW = 1.9;
var SIDE = 0.2;
var TRAVEL2 = 0.6;
function hipsY(frame) {
  const left = joint(frame.image, JOINT.leftHip);
  const right = joint(frame.image, JOINT.rightHip);
  if (Math.min(left.visibility, right.visibility) >= SEEN) return (left.y + right.y) / 2;
  return shoulderCenter(frame).y + HIPS_BELOW * shoulderWidth(frame);
}
function level(frame) {
  const head = joint(frame.image, JOINT.nose).y;
  const hips = hipsY(frame);
  const left = joint(frame.image, JOINT.leftWrist).y;
  const right = joint(frame.image, JOINT.rightWrist).y;
  return Math.min(left, right) >= head && Math.max(left, right) <= hips;
}
var move25 = {
  id: "trident_sweep",
  name: "Trident sweep",
  kind: "strike",
  prompt: "TRIDENT SWEEP",
  hint: "Sweep both arms across your body like pushing a wave",
  key: "2",
  diagram: { leftElbow: [24, 40], leftWrist: [10, 36], rightElbow: [48, 44], rightWrist: [30, 42] },
  teaches: "Sweeping across your body moves a grab or a reaching arm off your center line.",
  detect(history) {
    const frame = latest(history);
    const earlier = recent(history, 350)[0];
    if (!frame || !earlier || !level(frame) || !level(earlier)) return 0;
    const width = history.baseline?.shoulderWidth ?? shoulderWidth(frame);
    if (width <= 0) return 0;
    const left = offset(frame, JOINT.leftWrist) - offset(earlier, JOINT.leftWrist);
    const right = offset(frame, JOINT.rightWrist) - offset(earlier, JOINT.rightWrist);
    if (left * right <= 0) return 0;
    const from = (offset(earlier, JOINT.leftWrist) + offset(earlier, JOINT.rightWrist)) / 2 / width;
    const to = (offset(frame, JOINT.leftWrist) + offset(frame, JOINT.rightWrist)) / 2 / width;
    if (from * to >= 0 || Math.min(Math.abs(from), Math.abs(to)) < SIDE) return 0;
    return clamp01(Math.min(Math.abs(left), Math.abs(right)) / width / TRAVEL2 * 0.7);
  },
  quality(history) {
    return strikeQuality(history, { sides: ["left", "right"], tolerance: 1, straight: false });
  }
};
var uppercut_exports = {};
__export(uppercut_exports, {
  move: () => move26
});
var move26 = {
  id: "uppercut",
  name: "Uppercut",
  kind: "strike",
  prompt: "UPPERCUT",
  hint: "Drop your right fist to your waist, then punch upward with your elbow bent",
  key: "b",
  diagram: { leftElbow: [38, 42], leftWrist: [43, 26], rightElbow: [70, 42], rightWrist: [59, 17] },
  teaches: "Up close a blow can come up from below, out of sight, so keep your chin down and hands up",
  detect(history) {
    return risingHand(history, "right", UPPERCUT_BEND) ? 1 : 0;
  },
  detectAsked(history) {
    return Math.max(move26.detect(history), armWent(history, "right", "up"));
  },
  quality(history) {
    return strikeQuality(history, { sides: ["right"], straight: false, rise: 0.5 });
  }
};
var modules = { "./defs/aegisPush.ts": aegisPush_exports, "./defs/block.ts": block_exports, "./defs/chainPunch.ts": chainPunch_exports, "./defs/cross.ts": cross_exports, "./defs/dodgeLeft.ts": dodgeLeft_exports, "./defs/dodgeRight.ts": dodgeRight_exports, "./defs/doublePalm.ts": doublePalm_exports, "./defs/duck.ts": duck_exports, "./defs/frontKick.ts": frontKick_exports, "./defs/hammerFist.ts": hammerFist_exports, "./defs/hook.ts": hook_exports, "./defs/jab.ts": jab_exports, "./defs/jump.ts": jump_exports, "./defs/knee.ts": knee_exports, "./defs/knifeHand.ts": knifeHand_exports, "./defs/moonArrow.ts": moonArrow_exports, "./defs/overheadStrike.ts": overheadStrike_exports, "./defs/reversePunch.ts": reversePunch_exports, "./defs/risingPalm.ts": risingPalm_exports, "./defs/spearThrust.ts": spearThrust_exports, "./defs/stakeThrust.ts": stakeThrust_exports, "./defs/sunBurst.ts": sunBurst_exports, "./defs/swiftDash.ts": swiftDash_exports, "./defs/thunderbolt.ts": thunderbolt_exports, "./defs/tridentSweep.ts": tridentSweep_exports, "./defs/uppercut.ts": uppercut_exports };
var MOVES = new Map(
  Object.values(modules).map((module) => [module.move.id, module.move])
);
var STRIKE_DAMAGE = 12;
var POWER_DAMAGE = STRIKE_DAMAGE * 3;
function readMeasure(measure, history) {
  if ("anyOf" in measure) {
    const parts = measure.anyOf.map((part2) => readMeasure(part2, history));
    const best2 = parts.reduce((a, b) => b.margin > a.margin || b.passed && !a.passed ? b : a);
    return { ...best2, name: `${measure.name}: ${best2.name}` };
  }
  const value = measure.read(history);
  const past2 = measure.need === "min" ? value - measure.threshold : measure.threshold - value;
  const margin = Number.isNaN(past2) ? -Infinity : past2 / (measure.scale ?? Math.abs(measure.threshold)) * 100;
  const strict = measure.strict ?? false;
  return { name: measure.name, need: measure.need, value, threshold: measure.threshold, strict, margin, passed: strict ? past2 > 0 : past2 >= 0 };
}
var atLeast = (name, threshold, read, scale) => ({ name, need: "min", threshold, read, ...scale !== void 0 && { scale } });
var atMost = (name, threshold, read, scale) => ({ name, need: "max", threshold, read, ...scale !== void 0 && { scale } });
var over = (name, threshold, read, scale) => ({ ...atLeast(name, threshold, read, scale), strict: true });
var under = (name, threshold, read, scale) => ({ ...atMost(name, threshold, read, scale), strict: true });
var now = (read) => (history) => {
  const frame = latest(history);
  return frame ? read(frame, history.baseline) : NaN;
};
var since = (seen2) => (history) => {
  const frame = latest(history);
  const last = history.frames.filter((old) => seen2(old, history.baseline)).at(-1);
  return frame && last ? frame.t - last.t : Infinity;
};
var ago = (ms, read) => (history) => {
  const frame = latest(history);
  const earlier = recent(history, ms)[0];
  return frame && earlier ? read(frame, earlier, history) : NaN;
};
var ON = 0.7;
var wristOf = (side) => side === "left" ? JOINT.leftWrist : JOINT.rightWrist;
var shoulderOf = (side) => side === "left" ? JOINT.leftShoulder : JOINT.rightShoulder;
var elbow = (side) => (frame) => elbowAngle(frame, side);
var both = (read, pick) => (frame, baseline) => pick(read("left")(frame, baseline), read("right")(frame, baseline));
var offLevel = (side) => (frame, baseline) => Math.abs(joint(frame.world, wristOf(side)).y - joint(frame.world, shoulderOf(side)).y) / torsoLength(frame, baseline);
var below = (side, under2) => (frame) => (joint(frame.image, wristOf(side)).y - joint(frame.image, under2).y) / shoulderWidth(frame);
var overNose = (side) => (frame) => below(side, JOINT.nose)(frame, null) < 0;
var ARM_STRAIGHT = 145;
var out = (side) => [
  over(`${side} elbow straight, degrees`, ARM_STRAIGHT, now(elbow(side))),
  under(`${side} fist off shoulder height, torso lengths`, SHOULDER_HEIGHT, now(offLevel(side)))
];
var not = (name, check) => atMost(`${name} (1 yes, 0 no)`, 0, (history) => check(history) ? 1 : 0, 1);
var strike2 = (side) => [
  atLeast(`${side} arm out on this frame and the one before, 0 to 1`, ON, (history) => heldReach(history, side)),
  atLeast(`${side} elbow opened or upper arm rose in ${String(ARM_MS)} ms, degrees`, THROW_DEGREES, (history) => throwDegrees(history, side)),
  over(`ms since ${side} hand was over the punching band`, 500, since((frame, baseline) => overBand(frame, side, baseline))),
  under(
    `${side} fist's sideways travel in ${String(THROW_MS)} ms, when not mostly up, shoulder widths`,
    SIDEWAYS,
    (history) => sidewaysTravel(history, side)
  ),
  not(`${side} arm folding up or dropping in the last 150 ms (a hand coming to the face)`, (history) => folding(history, side))
];
var oneHanded = (side, bentBelow) => [
  not(`${otherSide(side)} arm on its way out too`, (history) => otherThrowing(history, side)),
  not(`${side} hand rising with the elbow low (an uppercut or rising palm)`, (history) => risingHand(history, side, bentBelow)),
  not(`${side} fist swept across (a hook's path)`, (history) => sweptAcross(history, side)),
  not(
    `${otherSide(side)} fist swept across just now, in ${String(THROW_MS)} or ${String(COVER_MS)} ms (this hand is the cover after a hook)`,
    (history) => sweptAcross(history, otherSide(side), [THROW_MS, COVER_MS])
  ),
  ...strike2(side)
];
var risen = (side, from) => (history) => {
  const rise = now((frame) => wristRise(frame, side))(history);
  const rises = recent(history, RISE_MS).filter((old) => from(wristRise(old, side))).map((old) => rise - wristRise(old, side));
  return Math.max(-Infinity, ...rises);
};
var rising = (side, bentBelow) => [
  atLeast(`${side} wrist above the shoulder line, shoulder widths`, RISE_LOW, now((frame) => wristRise(frame, side)), 1),
  atMost(`${side} wrist above the shoulder line, shoulder widths`, RISE_HIGH, now((frame) => wristRise(frame, side))),
  atMost(`${side} wrist out to its side, shoulder widths`, 1.2, now((frame) => wristOut(frame, side))),
  atMost(`${side} elbow bent, degrees`, bentBelow, now(elbow(side))),
  atMost(`${side} upper arm lifted from hanging, degrees`, ELBOW_LOW, now((frame) => upperArmLift(frame, side))),
  not(`${side} elbow opening fast`, (history) => armOpening(history, side)),
  not(`${side} fist swept across`, (history) => sweptAcross(history, side)),
  atLeast(
    `${side} wrist's rise in ${String(RISE_MS)} ms from under ${String(LOW_START)}, shoulder widths`,
    RISE_BY,
    risen(side, (rise) => rise < LOW_START)
  ),
  under(
    `${otherSide(side)} wrist's rise in ${String(RISE_MS)} ms from under ${String(LOW_START)} (both rising is a guard), shoulder widths`,
    RISE_BY / 2,
    risen(otherSide(side), (rise) => rise < LOW_START)
  )
];
var chop = (down, wasUp, ms, up) => [down, atMost(`ms since ${wasUp}`, ms, since(up))];
var kick = (side) => [
  atLeast("legs in view (1 yes, 0 no)", 1, now((frame) => legsVisible(frame) ? 1 : 0)),
  atLeast(`${side} foot above the other, shoulder widths`, KICK_LIFT, now((frame) => footLift(frame, side))),
  atLeast(`${side} knee straight, degrees`, KICK_STRAIGHT, now((frame) => kneeAngle(frame, side))),
  atMost(`ms since ${side} knee was chambered`, CHAMBER_MS, since((frame) => chambered(frame, side)))
];
var kneeHeld = (side) => (history) => {
  const frames = recent(history, RISE_MS2);
  let top;
  for (let i = frames.length - 1; i >= 0; i--) {
    const frame = frames[i];
    if (!frame || !raised(frame, side)) break;
    top = frame;
  }
  return top ? (frames.at(-1)?.t ?? top.t) - top.t : 0;
};
var knee = (side) => [
  atLeast("legs in view (1 yes, 0 no)", 1, now((frame) => legsVisible(frame) ? 1 : 0)),
  atLeast(`${side} knee above the other, shoulder widths`, KNEE_LIFT, now((frame) => kneeLift(frame, side))),
  under(`${side} knee folded, degrees`, KNEE_BEND, now((frame) => kneeAngle(frame, side))),
  atLeast(`ms ${side} knee has stayed up`, HOLD_MS, kneeHeld(side)),
  atMost(`ms since ${side} foot was on the floor`, RISE_MS2, since((frame) => grounded(frame, side)))
];
var drawnFor = (bow) => (history) => {
  let from = null;
  let longest = 0;
  for (const old of recent(history, 500)) {
    if (!drawn(old, bow, otherSide(bow), history.baseline)) from = null;
    else longest = Math.max(longest, old.t - (from ??= old.t));
  }
  return longest;
};
var arrow = (bow) => [
  ...out(bow),
  atLeast(`${otherSide(bow)} hand from its shoulder, shoulder widths`, RELEASE, now((frame) => handToShoulder(frame, otherSide(bow)))),
  atLeast(`ms the draw was held (${bow} arm out, other hand at its shoulder)`, DRAW_MS, drawnFor(bow))
];
var chain = (side) => [
  ...strike2(side),
  atMost(`${otherSide(side)} arm reach now, 0 to 1`, 0.5, now((frame, baseline) => armReach(frame, otherSide(side), baseline, true)), 1),
  atMost(`ms since ${otherSide(side)} arm was out`, 700, since((frame, baseline) => armReach(frame, otherSide(side), baseline, true) >= 0.5))
];
var dodge = (way) => [atLeast("side step confidence (0.5 is 0.25 shoulder widths off the baseline, half the head's lean added)", DEFEND_ON, (history) => sideStep(history, way))];
var offset2 = (frame, wrist2) => joint(frame.image, wrist2).x - shoulderCenter(frame).x;
var inBand = (frame) => {
  const hips = hipsY(frame);
  const left = joint(frame.image, JOINT.leftWrist).y;
  const right = joint(frame.image, JOINT.rightWrist).y;
  return Math.min(Math.min(left, right) - joint(frame.image, JOINT.nose).y, hips - Math.max(left, right)) / shoulderWidth(frame);
};
var sweep = (read) => ago(350, (frame, earlier, history) => {
  const width = history.baseline?.shoulderWidth ?? shoulderWidth(frame);
  const side = (wrist2) => [offset2(earlier, wrist2) / width, offset2(frame, wrist2) / width];
  return read(side(JOINT.leftWrist), side(JOINT.rightWrist));
});
var one = (...measures9) => [measures9];
var eitherSide = (build2) => SIDES.map(build2);
var MEASURES = {
  jab: one(...oneHanded("left", RISING_PALM_BEND)),
  cross: one(...oneHanded("right", UPPERCUT_BEND)),
  spear_thrust: one(
    not("both arms flung out to their sides (a sun burst)", (history) => {
      const frame = latest(history);
      return !!frame && flungWide(frame, "left") && flungWide(frame, "right");
    }),
    ...strike2("left"),
    ...strike2("right")
  ),
  double_palm: one(...strike2("left"), ...strike2("right"), under("gap between the wrists, shoulder widths", 1.1, now(wristGap))),
  chain_punch: eitherSide(chain),
  reverse_punch: one(
    ...strike2("right"),
    under("left wrist above the shoulder line, shoulder widths", -0.75, now((frame) => wristRise(frame, "left"))),
    under("left elbow bent, degrees", 135, now(elbow("left")))
  ),
  hook: eitherSide((side) => [
    atLeast(`${side} elbow bend, degrees`, HOOK_BENT, now(elbow(side))),
    atMost(`${side} elbow bend, degrees`, HOOK_STRAIGHT, now(elbow(side))),
    atMost(`${side} fist off the shoulder line, shoulder widths`, HOOK_HEIGHT, now((frame) => Math.abs(wristRise(frame, side)))),
    atLeast(`${side} upper arm lifted from hanging, degrees`, HOOK_LIFT, now((frame) => upperArmLift(frame, side))),
    over(`ms since ${side} hand was over the punching band`, 500, since((frame, baseline) => overBand(frame, side, baseline))),
    atMost(`widest ${side} elbow in ${String(THROW_MS)} ms, degrees`, HOOK_STRAIGHT, (history) => Math.max(...recent(history, THROW_MS).map((old) => elbowAngle(old, side)))),
    atLeast(`${side} fist's swing across in ${String(THROW_MS)} ms, more than ${String(HOOK_FLAT)} times up, shoulder widths`, 0, (history) => {
      const { across, up } = travel(history, side, THROW_MS);
      return across - HOOK_FLAT * up;
    }, 1),
    atLeast(
      `${side} fist's swing across in ${String(THROW_MS)} ms, confidence (0 at ${String(SWEEP_FROM)}, 1 at ${String(SWEEP_FROM + SWEEP_SPAN)} shoulder widths)`,
      ON,
      (history) => clamp01((travel(history, side, THROW_MS).across - SWEEP_FROM) / SWEEP_SPAN)
    ),
    not(`${side} punched straight in the last ${String(FOLLOW_MS)} ms (the fist carried on in after a punch)`, (history) => punchedJustNow(history, side))
  ]),
  uppercut: one(...rising("right", UPPERCUT_BEND)),
  rising_palm: one(...rising("left", RISING_PALM_BEND)),
  hammer_fist: one(...chop(
    atMost("left wrist above the shoulder line, shoulder widths", 0, now((frame) => wristRise(frame, "left")), 1),
    "left wrist was 0.85 above the shoulder line",
    700,
    (frame) => wristRise(frame, "left") > 0.85
  )),
  overhead_strike: one(...chop(
    over("right wrist below its shoulder, shoulder widths", 0, now(below("right", JOINT.rightShoulder)), 1),
    "right hand was over the nose",
    300,
    overNose("right")
  )),
  thunderbolt: eitherSide((side) => chop(
    over(`${side} wrist below its shoulder, shoulder widths`, 0, now(below(side, shoulderOf(side))), 1),
    `${side} hand was over the nose`,
    RAISED_MS,
    overNose(side)
  )),
  knife_hand: one(
    over("right wrist out to its side, shoulder widths", 0.8, now((frame) => wristOut(frame, "right"))),
    under("right wrist off the shoulder line, shoulder widths", 0.9, now((frame) => Math.abs(wristRise(frame, "right")))),
    over("right elbow open, degrees", 100, now(elbow("right"))),
    atMost(
      "ms since right hand was across the body at chest height",
      550,
      since((frame) => wristOut(frame, "right") < 0.4 && wristRise(frame, "right") > -0.9)
    )
  ),
  aegis_push: one(
    under("hand furthest off shoulder height, torso lengths", SHOULDER_HEIGHT, now(both(offLevel, Math.max))),
    atLeast("less straight elbow, degrees", PUSH_ELBOW, now(both(elbow, Math.min))),
    under("gap between the wrists, shoulder widths", MAX_GAP, now(wristGap)),
    atMost("ms since both hands were at the chest, elbows bent", CHEST_MS, since(atChest)),
    atLeast(
      "nearer wrist's reach forward, 3D shoulder widths",
      ON * FULL_REACH,
      now(both((side) => (frame, baseline) => reach(frame, side, baseline), Math.min))
    )
  ),
  sun_burst: one(
    over("less straight elbow, degrees", FLUNG_ELBOW, now(both(elbow, Math.min))),
    under("hand furthest off shoulder height, torso lengths", SHOULDER_HEIGHT, now(both(offLevel, Math.max))),
    over("nearer wrist out to its side of its shoulder, 3D shoulder widths", WIDE, now(both((side) => (frame, baseline) => {
      const across = joint(frame.world, wristOf(side)).x - joint(frame.world, shoulderOf(side)).x;
      return (side === "left" ? -across : across) / bodyWidth(frame, baseline);
    }, Math.min))),
    atMost("ms since the hands were together (under 0.8 shoulder widths)", TOGETHER_MS, since((frame) => wristGap(frame) < 0.8))
  ),
  moon_arrow: eitherSide(arrow),
  stake_thrust: one(
    under("gap between the wrists, shoulder widths", GRIP, now(wristGap)),
    over("hands below the shoulders, shoulder widths", DRIVEN_DROP, now(handsDrop)),
    over("less straight elbow, degrees", DRIVEN_ELBOW, now(both(elbow, Math.min))),
    atMost("ms since the hands were loaded at the chest", WINDUP_MS, since(loaded))
  ),
  trident_sweep: one(
    atLeast("wrists inside head-to-hip height now, shoulder widths", 0, now(inBand), 1),
    atLeast("wrists inside head-to-hip height 350 ms ago, shoulder widths", 0, ago(350, (_, earlier) => inBand(earlier, null)), 1),
    atLeast("hands' distance from the chest line, start and end on opposite sides, shoulder widths", SIDE, sweep((left, right) => {
      const from = (left[0] + right[0]) / 2;
      const to = (left[1] + right[1]) / 2;
      return from * to < 0 ? Math.min(Math.abs(from), Math.abs(to)) : 0;
    })),
    atLeast("slower wrist's travel in 350 ms, both the same way, shoulder widths", TRAVEL2, sweep((left, right) => {
      const [a, b] = [left[1] - left[0], right[1] - right[0]];
      return a * b > 0 ? Math.min(Math.abs(a), Math.abs(b)) : 0;
    }))
  ),
  swift_dash: one(atLeast("shoulders moved sideways in 250 ms, baseline shoulder widths", 0.6, ago(250, (frame, earlier, history) => history.baseline ? Math.abs(shoulderCenter(frame).x - shoulderCenter(earlier).x) / history.baseline.shoulderWidth : NaN))),
  front_kick: eitherSide(kick),
  knee: eitherSide(knee),
  block: one(
    atLeast("guard confidence (1 is both fists within 1 shoulder width of the nose, 0.2 below the shoulder line or higher, forearms standing)", DEFEND_ON, (history) => latest(history) ? Math.max(bothNewest(history, guard), guard(recent(history, STEADY_MS))) : NaN)
  ),
  duck: one(atLeast("crouch confidence (0.5 is shoulders 0.3 baseline shoulder widths down, or the nose 0.2 above the shoulder line)", DEFEND_ON, (history) => move9.detect(history))),
  dodge_left: one(...dodge(-1)),
  dodge_right: one(...dodge(1)),
  jump: one(atLeast("hop confidence (0.5 is shoulders and head up 0.18 shoulder widths)", DEFEND_ON, (history) => move13.detect(history)))
};
var boxer_exports = {};
__export(boxer_exports, {
  style: () => style
});
var style = {
  id: "boxer",
  name: "Boxer",
  blurb: "The way of Polydeuces, whom Homer calls good with his fists. He out-boxed the giant king Amycus.",
  strikes: ["jab", "cross", "hook", "uppercut"]
};
var jiuJitsu_exports = {};
__export(jiuJitsu_exports, {
  style: () => style2
});
var style2 = {
  id: "jiu_jitsu",
  name: "Jiu-jitsu",
  blurb: "The way of Theseus, who out-wrestled the strongman Cercyon by skill, not strength. Jiu-jitsu is known for technique that lets a smaller person break free.",
  strikes: ["double_palm", "rising_palm", "knife_hand"]
};
var karate_exports = {};
__export(karate_exports, {
  style: () => style3
});
var style3 = {
  id: "karate",
  name: "Karate",
  blurb: "The way of Heracles. Karate means empty hand: no weapon could pierce the Nemean lion, so he beat it bare-handed.",
  strikes: ["reverse_punch", "knife_hand", "hammer_fist"]
};
var kungFu_exports = {};
__export(kungFu_exports, {
  style: () => style4
});
var style4 = {
  id: "kung_fu",
  name: "Kung Fu",
  blurb: "The way of Proteus, the Old Man of the Sea, who fights by flowing from lion to serpent to leopard to running water.",
  strikes: ["double_palm", "chain_punch", "rising_palm"]
};
var taekwondo_exports = {};
__export(taekwondo_exports, {
  style: () => style5
});
var style5 = {
  id: "taekwondo",
  name: "Taekwondo",
  blurb: "The way of Achilles, whom Homer calls swift-footed. Taekwondo is known for fast kicks that keep an attacker at leg length.",
  strikes: ["front_kick", "knee", "hammer_fist", "uppercut"]
};
var modules2 = { "./defs/boxer.ts": boxer_exports, "./defs/jiuJitsu.ts": jiuJitsu_exports, "./defs/karate.ts": karate_exports, "./defs/kungFu.ts": kungFu_exports, "./defs/taekwondo.ts": taekwondo_exports };
var STYLES = Object.values(modules2).map((module) => module.style);
var UNIT = 0.028;
var SHOULDER_HALF = 0.2;
var SHOULDER_Y = 1.42;
var HIP_Y = 0.95;
var HIP_HALF = 0.1;
var HEAD_Y = 1.64;
var LEAN = 0.025;
var CROUCH = 0.025;
var SHOULDER_BOX = { left: [38, 32], right: [62, 32] };
var HIP_BOX = [50, 62];
function arm2(shoulder, box, point) {
  return [shoulder[0] + (point[0] - box[0]) * UNIT, shoulder[1] - (point[1] - box[1]) * UNIT, shoulder[2]];
}
function raised2(hip, point) {
  return [hip[0], hip[1] - (point[1] - HIP_BOX[1]) * UNIT, hip[2] - (point[0] - HIP_BOX[0]) * UNIT];
}
function ghostJoints(diagram) {
  const lean = (diagram.shiftX ?? 0) * LEAN;
  const drop = -(diagram.shiftY ?? 0) * CROUCH;
  const leftShoulder = [-SHOULDER_HALF + lean, SHOULDER_Y + drop, 0];
  const rightShoulder = [SHOULDER_HALF + lean, SHOULDER_Y + drop, 0];
  const leftHip = [-HIP_HALF + lean / 2, HIP_Y + drop * 0.6, 0];
  const rightHip = [HIP_HALF + lean / 2, HIP_Y + drop * 0.6, 0];
  const legOf = (hip, knee2, foot) => {
    const footAt = foot ? raised2(hip, foot) : [hip[0] - lean / 2, Math.max(drop, 0), hip[2]];
    const kneeAt = knee2 ? raised2(hip, knee2) : [(hip[0] + footAt[0]) / 2, (hip[1] + footAt[1]) / 2, (hip[2] + footAt[2]) / 2];
    return { knee: kneeAt, foot: footAt };
  };
  const left = legOf(leftHip, diagram.leftKnee, diagram.leftFoot);
  const right = legOf(rightHip, diagram.rightKnee, diagram.rightFoot);
  return {
    head: [lean, HEAD_Y + drop, 0],
    leftShoulder,
    rightShoulder,
    leftElbow: arm2(leftShoulder, SHOULDER_BOX.left, diagram.leftElbow),
    leftWrist: arm2(leftShoulder, SHOULDER_BOX.left, diagram.leftWrist),
    rightElbow: arm2(rightShoulder, SHOULDER_BOX.right, diagram.rightElbow),
    rightWrist: arm2(rightShoulder, SHOULDER_BOX.right, diagram.rightWrist),
    leftHip,
    rightHip,
    leftKnee: left.knee,
    rightKnee: right.knee,
    leftFoot: left.foot,
    rightFoot: right.foot
  };
}
var UNIT2 = 0.028;
var HIP_BOX2 = [50, 62];
var LOOP_MS = 960;
var GUARD = { leftElbow: [33, 47], leftWrist: [44, 40], rightElbow: [67, 47], rightWrist: [56, 40] };
var HANDS_DOWN = { leftElbow: [34, 46], leftWrist: [33, 60], rightElbow: [66, 46], rightWrist: [67, 60] };
function poseOf(diagram, forward2 = {}) {
  const joints = ghostJoints(diagram);
  const flat = ([x, y]) => [x, y];
  const leg2 = (hip, point, standing) => point ? [hip[0] + (point[0] - HIP_BOX2[0]) * UNIT2, hip[1] - (point[1] - HIP_BOX2[1]) * UNIT2] : standing;
  const leftHip = flat(joints.leftHip);
  const rightHip = flat(joints.rightHip);
  const pose = {
    head: flat(joints.head),
    leftShoulder: flat(joints.leftShoulder),
    rightShoulder: flat(joints.rightShoulder),
    leftElbow: flat(joints.leftElbow),
    rightElbow: flat(joints.rightElbow),
    leftWrist: flat(joints.leftWrist),
    rightWrist: flat(joints.rightWrist),
    leftHip,
    rightHip,
    leftKnee: leg2(leftHip, diagram.leftKnee, flat(joints.leftKnee)),
    rightKnee: leg2(rightHip, diagram.rightKnee, flat(joints.rightKnee)),
    leftFoot: leg2(leftHip, diagram.leftFoot, flat(joints.leftFoot)),
    rightFoot: leg2(rightHip, diagram.rightFoot, flat(joints.rightFoot))
  };
  for (const side of SIDES) {
    const sign = side === "left" ? -1 : 1;
    const limbs = [[`${side}Wrist`, `${side}Elbow`, `${side}Shoulder`], [`${side}Foot`, `${side}Knee`, `${side}Hip`]];
    for (const [end, middle2, root] of limbs) {
      const offset3 = forward2[end];
      if (!offset3) continue;
      const [x, y] = pose[root];
      pose[end] = [x + sign * offset3[0], y + offset3[1]];
      pose[middle2] = [x + sign * offset3[0] / 2, y + offset3[1] / 2];
    }
  }
  return pose;
}
var L = ["leftWrist"];
var R = ["rightWrist"];
var BOTH = ["leftWrist", "rightWrist"];
var BODY = ["head"];
var OUT = [0.13, 0.05];
var both2 = (offset3) => ({ leftWrist: offset3, rightWrist: offset3 });
var AT_CHEST = { leftElbow: [30, 48], leftWrist: [45, 42], rightElbow: [70, 48], rightWrist: [55, 42] };
var GUIDES = {
  jab: { how: "Keep them back: left fist out", moving: L, forward: { leftWrist: OUT } },
  cross: { how: "Power hand: right fist out", moving: R, forward: { rightWrist: OUT } },
  spear_thrust: { how: "Hold them off: both hands out", moving: BOTH, forward: both2(OUT) },
  double_palm: { how: "Push both palms: make space", moving: BOTH, forward: both2([-0.1, 0.04]) },
  chain_punch: {
    how: "Left punch, then right punch",
    moving: BOTH,
    forward: { leftWrist: OUT },
    thenForward: { rightWrist: OUT },
    then: { leftElbow: GUARD.leftElbow, leftWrist: GUARD.leftWrist }
  },
  reverse_punch: { how: "Right fist out, left to hip", moving: BOTH, forward: { rightWrist: OUT } },
  hook: {
    how: "Round the guard: swing bent arm",
    moving: L,
    forward: { leftWrist: null },
    before: { leftElbow: [24, 34], leftWrist: [20, 20] },
    times: [0.2, 0.52, 0.8]
  },
  uppercut: { how: "Up close: right fist upward", moving: R, before: { rightElbow: [70, 50], rightWrist: [64, 62] } },
  rising_palm: { how: "Break a grip: palm up", moving: L, before: { leftElbow: [30, 50], leftWrist: [36, 62] } },
  hammer_fist: { how: "Break free: fist up, hammer down", moving: L, then: { leftElbow: [30, 42], leftWrist: [40, 52] } },
  overhead_strike: { how: "Raise right hand, chop down", moving: R, then: { rightElbow: [70, 42], rightWrist: [60, 52] } },
  thunderbolt: { how: "Raise a hand, throw down", moving: R, then: { rightElbow: [70, 44], rightWrist: [62, 58] } },
  knife_hand: { how: "Sweep a reaching arm aside", moving: R, before: { rightElbow: [60, 44], rightWrist: [42, 31] } },
  aegis_push: { how: "Make space: push both palms", moving: BOTH, forward: both2([-0.08, -0.05]), before: AT_CHEST },
  sun_burst: { how: "Break a grab: fling arms wide", moving: BOTH, before: AT_CHEST },
  moon_arrow: { how: "Draw the bow, let go", moving: R, then: { rightElbow: [72, 44], rightWrist: [78, 56] }, times: [0.24, 0.52, 0.68] },
  stake_thrust: { how: "Hands together, drive down forward", moving: BOTH, forward: both2([-0.16, -0.4]), before: AT_CHEST },
  trident_sweep: {
    how: "Clear a grab: sweep across",
    moving: BOTH,
    before: { leftElbow: [52, 44], leftWrist: [70, 42], rightElbow: [76, 40], rightWrist: [90, 36] }
  },
  swift_dash: { how: "Off the line: one fast step", moving: BODY },
  front_kick: {
    how: "Kick out to keep distance",
    moving: ["rightFoot"],
    forward: { rightFoot: [0.08, -0.06] },
    before: { rightKnee: [58, 60], rightFoot: [56, 78] }
  },
  knee: { how: "Drive one knee up high", moving: ["rightKnee"], forward: { rightKnee: null } },
  block: { how: "Cover your head: fists up", moving: BOTH },
  duck: { how: "Under the swing: bend knees", moving: BODY },
  dodge_left: { how: "Step off the line: left", moving: BODY },
  dodge_right: { how: "Step off the line: right", moving: BODY },
  jump: { how: "Clear a low sweep: hop up", moving: BODY }
};
var kindOf = (measure) => "anyOf" in measure ? "anyOf" : measure.need;
function conditionKey(name) {
  return name.replace(/\s*\([^)]*\)/g, "").replace(/-?\d+(?:\.\d+)?/g, "#").trim();
}
var min = (key, label, rank = 1) => ({ key, kind: "min", label, rank });
var max = (key, label, rank = 1) => ({ key, kind: "max", label, rank });
var group = (key, label, rank = 1) => ({ key, kind: "anyOf", label, rank });
var cap = (side) => side === "left" ? "Left" : "Right";
var out2 = (side, rank = 1) => [
  min(`${side} elbow straight`, `${cap(side)} arm straight`, rank),
  max(`${side} fist off shoulder height`, `${cap(side)} fist shoulder high`, rank + 1)
];
var thrust = (side, rank = 1) => [...out2(side, rank), max(`ms since ${side} elbow was bent under #`, `Snap ${side} arm out fast`, rank + 2)];
var punch = (side, chop3 = "Not a chop from overhead") => [...thrust(side), min(`ms since ${side} hand was over the nose`, chop3, 0)];
var oneHanded2 = (side) => [
  group(`${otherSide(side)} arm not out`, `Keep ${otherSide(side)} arm back`, 0),
  max(`${otherSide(side)} elbow opening in # ms`, `Keep ${otherSide(side)} arm still`, 0),
  max(`${side} fist out to its side`, "Punch forward, not sideways", 0),
  ...punch(side),
  max(`${otherSide(side)} arm on its way out too`, `Keep ${otherSide(side)} arm back`, 0),
  max(`${side} hand rising with the elbow low`, "Lift elbow, don't scoop up", 0),
  min(`${side} arm out on this frame and the one before`, `${cap(side)} arm out`),
  min(`${side} elbow opened or upper arm rose in # ms`, `Snap ${side} arm out fast`, 2),
  min(`ms since ${side} hand was over the punching band`, "Not a chop from overhead", 0),
  max(`${side} fist's sideways travel in # ms`, "Punch forward, not sideways", 0),
  max(`${side} fist swept across`, "Straight, not a hook", 0),
  max(`${otherSide(side)} fist swept across just now`, "Not straight after a hook", 0),
  max(`${side} arm folding up or dropping in the last # ms`, "Fist going out, not back", 0)
];
var strike3 = (side, snap = 2) => [
  min(`${side} arm out on this frame and the one before`, `${cap(side)} arm out`),
  min(`${side} elbow opened or upper arm rose in # ms`, `Snap ${side} arm out fast`, snap),
  min(`ms since ${side} hand was over the punching band`, `No ${side} chop from overhead`, 0),
  max(`${side} fist's sideways travel in # ms`, `${cap(side)} hand forward, not wide`, 0),
  max(`${side} arm folding up or dropping in the last # ms`, `${cap(side)} hand out, not back`, 0)
];
var rising2 = (side, hand) => [
  min(`${side} wrist above the shoulder line`, `${cap(side)} ${hand} up to chin`),
  max(`${side} wrist above the shoulder line`, "Not above your head", 0),
  max(`${side} wrist out to its side`, "Hand close to your body", 0),
  max(`${side} elbow bent`, `Keep ${side} elbow bent`, 2),
  max(`${side} elbow opening in # ms`, "Don't snap the arm straight", 0),
  max(`ms since ${side} wrist was at the waist`, "Start from your waist"),
  group(`${otherSide(side)} hand not coming up too`, `Keep ${otherSide(side)} hand down`, 0),
  max(`${side} upper arm lifted from hanging`, `Keep ${side} elbow low`, 2),
  max(`${side} elbow opening fast`, "Drive up, don't punch out", 0),
  max(`${side} fist swept across`, "Straight up, not across", 0),
  min(`${side} wrist's rise in # ms from under #`, "Start from your waist"),
  max(`${otherSide(side)} wrist's rise in # ms from under #`, `Keep ${otherSide(side)} hand down`, 0)
];
var chain2 = (side) => [
  ...thrust(side),
  ...strike3(side),
  max(`${otherSide(side)} arm reach now`, `Pull ${otherSide(side)} fist back`, 2),
  max(`ms since ${otherSide(side)} arm was out`, `${cap(otherSide(side))} punch goes first`)
];
var thrown3 = (side) => [
  min(`${side} wrist below its shoulder`, `Throw ${side} hand down`),
  max(`ms since ${side} hand was over the nose`, `${cap(side)} hand over head first`)
];
var arrow2 = (bow) => [
  ...out2(bow),
  min(`${otherSide(bow)} hand from its shoulder`, `Let go: drop ${otherSide(bow)} hand`),
  min("ms the draw was held", "Hold the draw a moment")
];
var kick2 = (side) => [
  min("legs in view", "Whole body in view", 3),
  min(`${side} foot above the other`, `Lift ${side} foot high`),
  min(`${side} knee straight`, `Snap ${side} leg straight`),
  max(`ms since ${side} knee was chambered`, "Lift your knee first", 2)
];
var kneeUp = (side) => [
  min("legs in view", "Whole body in view", 3),
  min(`${side} knee above the other`, `${cap(side)} knee up high`),
  max(`${side} knee folded`, "Foot tucked under knee", 2),
  min(`ms ${side} knee has stayed up`, "Hold it up a moment", 2),
  max(`ms since ${side} foot was on the floor`, "Start with foot on floor", 0)
];
var eitherSide2 = (build2) => SIDES.flatMap(build2);
var roundhouse = (side) => [
  min("legs in view", "Whole body in view", 3),
  max(`ms since ${side} knee was up and out to the side`, "Knee up and out first"),
  min(`${side} foot lifted high`, `Lift ${side} foot hip high`),
  min(`${side} leg snapped straight`, `Snap ${side} leg straight`, 2),
  max(`${side} foot round to the front`, "Bring foot round to front", 0)
];
var sideKick = (side) => [
  min("legs in view", "Whole body in view", 3),
  max(`ms since ${side} knee was lifted and folded`, "Lift your knee first"),
  min(`${side} foot out to the side`, `Push ${side} foot out sideways`),
  min(`${side} foot off the floor`, `Lift ${side} foot higher`, 0),
  min(`${side} leg pushed straight`, `Push ${side} leg straight`, 2)
];
var lowKick = (side) => [
  min("legs in view", "Whole body in view", 3),
  min(`${side} foot off the floor`, `Lift ${side} foot off floor`, 0),
  max(`${side} foot kept low`, "Keep it at shin height", 2),
  min(`${side} leg kept straight`, `Keep ${side} leg straight`),
  min(`${side} foot out in front`, `Flick ${side} foot forward`),
  max(`ms since ${side} foot was on the floor`, "Make it one quick flick", 0),
  min(`ms since ${side} knee was lifted high`, "Don't lift your knee high", 0)
];
var highBlock = (side) => [
  min(`${side} wrist up at your forehead`, `${cap(side)} hand up to forehead`),
  min(`${side} elbow up and out`, `${cap(side)} elbow up and out`),
  min(`${side} forearm lying across`, "Forearm across, not upright", 2),
  max(`${side} forearm kept level`, "Keep forearm level", 2),
  max(`${otherSide(side)} hand kept down`, `Keep ${otherSide(side)} hand down`, 0),
  min(`ms ${side} forearm has stayed up`, "Hold it up a beat", 0)
];
var lowBlock = (side) => [
  max(`ms since ${side} hand was across at the other shoulder`, "Start at other shoulder"),
  max(`${side} hand swept down low`, `Sweep ${side} hand down low`),
  min(`${side} hand out past its hip`, `Finish past your ${side} hip`, 2),
  min(`${side} arm ends straight`, `End with ${side} arm straight`, 2)
];
var palmHeel = (side) => [
  min(`${side} arm pushed out`, `Push ${side} palm out`),
  min(`${side} hand at face height`, `${cap(side)} palm at face height`),
  max(`${side} hand below head top`, "Not above your head", 0),
  max(`${side} hand in front`, "Straight ahead, not wide", 0),
  min(`${side} upper arm lifted`, "Lift your elbow as you push", 0),
  min(`${side} arm's snap out in # ms`, `Snap ${side} palm out fast`, 2),
  group(`${otherSide(side)} hand not pushing too`, `Keep ${otherSide(side)} hand back`, 0),
  min(`ms since ${side} hand was over the head`, "Not a chop from overhead", 0)
];
var elbowStrike = (side) => [
  max(`${side} arm folded tight`, `Fold ${side} arm tight`),
  min(`${side} elbow up at shoulder height`, `${cap(side)} elbow shoulder high`),
  min(`${side} elbow swung across in # ms`, `Swing ${side} elbow across`, 2),
  max(`${side} elbow in front of the chest`, "Finish in front of chest", 2)
];
var wristRelease = (side) => [
  min(`ms ${side} arm stayed out first`, `Hold ${side} arm out first`),
  max(`${side} elbow folded`, `Fold ${side} elbow tight`),
  max(`${side} hand in at its shoulder`, `${cap(side)} hand to your shoulder`, 2),
  min(`${side} elbow pointing forward`, "Point elbow forward", 2),
  max(`ms since ${side} arm was held out in front`, "Then fold in quickly", 0)
];
var LABELS = {
  jab: eitherSide2(oneHanded2),
  cross: eitherSide2(oneHanded2),
  spear_thrust: [
    group("arms not both flung out to their sides", "Thrust forward, not wide", 0),
    max("both arms flung out to their sides", "Thrust forward, not wide", 0),
    ...punch("left", "No left chop from overhead"),
    ...punch("right", "No right chop from overhead"),
    ...strike3("left"),
    ...strike3("right")
  ],
  double_palm: [...thrust("left"), ...thrust("right"), ...strike3("left", 3), ...strike3("right", 3), max("gap between the wrists", "Hands close together", 2)],
  chain_punch: eitherSide2(chain2),
  reverse_punch: [
    ...thrust("right"),
    ...strike3("right"),
    max("left wrist above the shoulder line", "Left fist back at hip"),
    max("left elbow bent", "Left elbow bent back", 0)
  ],
  hook: eitherSide2((side) => [
    min(`${side} elbow bend`, "Don't fold arm too tight", 0),
    max(`${side} elbow bend`, `Keep ${side} elbow bent`),
    max(`widest ${side} elbow in # ms`, "Arm bent the whole way", 0),
    max(`${side} punched straight in the last # ms`, "Not right after a punch", 0),
    max(`${side} fist off the shoulder line`, "Fist between head and chest", 2),
    min(`${side} upper arm lifted from hanging`, `${cap(side)} elbow up and out`, 3),
    min(`ms since ${side} hand was over the punching band`, "Not a chop from overhead", 0),
    min(`${side} fist's swing across in # ms, more than # times up`, "Swing flat, not upward", 0),
    min(`${side} fist's swing across in # ms, confidence`, "Swing fist across fast")
  ]),
  uppercut: rising2("right", "fist"),
  rising_palm: rising2("left", "palm"),
  hammer_fist: [
    max("left wrist above the shoulder line", "Bring left fist down"),
    max("ms since left wrist was # above the shoulder line", "Left fist over head first")
  ],
  overhead_strike: [
    min("right wrist below its shoulder", "Chop right hand down"),
    max("ms since right hand was over the nose", "Right hand over head first")
  ],
  thunderbolt: eitherSide2(thrown3),
  knife_hand: [
    min("right wrist out to its side", "Right hand out to the side"),
    max("right wrist off the shoulder line", "Hand at neck height", 2),
    min("right elbow open", "Right arm opened out", 2),
    max("ms since right hand was across the body at chest height", "Start across your chest")
  ],
  aegis_push: [
    max("hand furthest off shoulder height", "Hands at shoulder height", 2),
    min("less straight elbow", "Both arms straight"),
    max("gap between the wrists", "Hands close together", 3),
    max("ms since both hands were at the chest", "Start at your chest", 2),
    min("nearer wrist's reach forward", "Push toward the camera")
  ],
  sun_burst: [
    min("less straight elbow", "Both arms straight"),
    max("hand furthest off shoulder height", "Arms at shoulder height", 2),
    min("nearer wrist out to its side of its shoulder", "Arms flung wide"),
    max("ms since the hands were together", "Start with hands together")
  ],
  moon_arrow: eitherSide2(arrow2),
  stake_thrust: [
    max("gap between the wrists", "Hands together"),
    min("hands below the shoulders", "Hands down low"),
    min("less straight elbow", "Arms straight"),
    max("ms since the hands were loaded at the chest", "Start at your chest")
  ],
  trident_sweep: [
    min("wrists inside head-to-hip height now", "Hands between head and hips", 0),
    min("wrists inside head-to-hip height # ms ago", "Start hands at chest height", 0),
    min("hands' distance from the chest line", "Finish on the other side"),
    min("slower wrist's travel in # ms", "Both hands sweep far, fast")
  ],
  swift_dash: [min("shoulders moved sideways in # ms", "Step sideways, fast")],
  front_kick: eitherSide2(kick2),
  knee: eitherSide2(kneeUp),
  block: [min("guard confidence", "Both fists up by your face")],
  duck: [min("crouch confidence", "Drop your shoulders lower")],
  dodge_left: [min("side step confidence", "Move your body left")],
  dodge_right: [min("side step confidence", "Move your body right")],
  jump: [min("hop confidence", "Hop up off the floor")],
  roundhouse_kick: eitherSide2(roundhouse),
  side_kick: eitherSide2(sideKick),
  low_kick: eitherSide2(lowKick),
  high_block: eitherSide2(highBlock),
  low_block: eitherSide2(lowBlock),
  palm_heel: eitherSide2(palmHeel),
  elbow_strike: eitherSide2(elbowStrike),
  wrist_release: eitherSide2(wristRelease)
};
function entryOf(entries, measure) {
  const key = conditionKey(measure.name);
  const kind = kindOf(measure);
  return entries.filter((entry) => entry.kind === kind && (key === entry.key || key.startsWith(`${entry.key},`))).reduce((best2, entry) => !best2 || entry.key.length > best2.key.length ? entry : best2, void 0);
}
var tip = (part2, line) => ({ part: part2, tip: line });
var min2 = (key, part2, line) => ({ key, kind: "min", part: part2, tip: line });
var max2 = (key, part2, line) => ({ key, kind: "max", part: part2, tip: line });
var group2 = (key, part2, line) => ({ key, kind: "anyOf", part: part2, tip: line });
var eitherSide3 = (build2) => SIDES.flatMap(build2);
var FEET = min2("legs in view", "feet in view", "I cannot see your feet. Step back until your whole body is in the picture.");
var COACHING = {
  jab: {
    well: "Straight, fast, and back to your guard.",
    whole: tip("whole jab", "Snap your left fist straight out from your chin to shoulder height, then straight back.")
  },
  cross: {
    well: "Straight down the middle with a full reach.",
    whole: tip("whole cross", "Drive your right fist straight out from your chin to shoulder height, then back.")
  },
  hook: {
    well: "Elbow bent, and a fast swing across.",
    whole: tip("whole hook", "Lift your elbow to shoulder height, keep it bent, and swing the fist across.")
  },
  uppercut: {
    well: "Up from the waist with your elbow bent.",
    whole: tip("whole uppercut", "Drop your right fist to your waist, then drive it up to chin height, elbow bent.")
  },
  front_kick: {
    well: "Knee up first, then a straight leg.",
    whole: tip("whole kick", "Lift your knee to hip height, snap your foot straight out, then pull it back.")
  },
  knee: {
    well: "Knee high, with your foot tucked under it.",
    whole: tip("whole knee strike", "Drive one knee up to hip height, foot tucked under it, and hold it a beat.")
  },
  block: {
    well: "Both fists high, and you held them there.",
    whole: tip("whole block", "Bring both fists up beside your cheeks, elbows in, and hold them there a beat.")
  },
  duck: {
    well: "Low enough, with your knees doing the work.",
    whole: tip("whole duck", "Bend your knees and drop straight down until your head would clear a swing.")
  },
  dodge_left: {
    well: "Your whole body moved off the line.",
    whole: tip("whole dodge", "Take one clear step to your left with your whole body, and stay there a moment.")
  },
  dodge_right: {
    well: "Your whole body moved off the line.",
    whole: tip("whole dodge", "Take one clear step to your right with your whole body, and stay there a moment.")
  },
  spear_thrust: {
    well: "Both hands out together, straight and fast.",
    whole: tip("whole thrust", "Drive both hands straight forward together to shoulder height, then back.")
  },
  overhead_strike: {
    well: "Right over your head, then all the way down.",
    whole: tip("whole strike", "Lift your right hand over your head, then chop it down below your shoulder.")
  },
  reverse_punch: {
    well: "Right fist out as the left pulled back.",
    whole: tip("whole punch", "Punch your right fist straight out as you pull your left fist back to your hip.")
  },
  knife_hand: {
    well: "From the far shoulder, out wide at neck height.",
    whole: tip("whole sweep", "Bring your right hand to your left shoulder, then sweep it out at neck height.")
  },
  hammer_fist: {
    well: "Raised high, then straight down.",
    whole: tip("whole strike", "Lift your left fist above your head, then bring it straight down past your shoulder.")
  },
  double_palm: {
    well: "Both palms out side by side.",
    whole: tip("whole push", "Push both open palms straight forward, side by side, at shoulder height.")
  },
  chain_punch: {
    well: "Two straight punches, one right behind the other.",
    whole: tip("whole chain", "Punch straight with your left, then your right straight after as the left comes back.")
  },
  rising_palm: {
    well: "Up from the waist to the chin, elbow bent.",
    whole: tip("whole strike", "Drop your left hand to your waist, then drive the palm up to chin height.")
  },
  roundhouse_kick: {
    well: "Knee out first, then the foot swung round.",
    whole: tip("whole kick", "Lift your knee out to the side, swing your foot round to the front, then snap it back."),
    faults: eitherSide3((side) => [
      FEET,
      max2(`ms since ${side} knee was up and out to the side`, "knee out first", "No wind-up. Lift your knee up and out to the side first, then swing the foot round."),
      min2(`${side} foot lifted high`, "height", "Kick too low. Lift your knee to hip height so the foot swings round at hip height."),
      min2(`${side} leg snapped straight`, "leg", "Leg still bent. Snap your foot out until the leg is straight, then pull it back."),
      max2(`${side} foot round to the front`, "swing", "Foot stayed out wide. Swing it round until it is in front of your body.")
    ])
  },
  side_kick: {
    well: "Knee up, then a straight push to the side.",
    whole: tip("whole kick", "Lift your knee, then push your foot straight out to the side until the leg is straight."),
    faults: eitherSide3((side) => [
      FEET,
      max2(`ms since ${side} knee was lifted and folded`, "knee lift", "No knee lift. Bring your knee up first, then push your foot out to the side."),
      min2(`${side} foot out to the side`, "reach", "Kick too short. Push your foot further out to the side, away from your hip."),
      min2(`${side} foot off the floor`, "height", "Foot too low. Keep it up at knee height as you push it out."),
      min2(`${side} leg pushed straight`, "leg", "Leg still bent. Push out until your leg is straight, then pull it back.")
    ])
  },
  low_kick: {
    well: "Low, quick, and your leg stayed straight.",
    whole: tip("whole kick", "Keep your leg straight and flick your foot forward at shin height, then straight back."),
    faults: eitherSide3((side) => [
      FEET,
      min2(`ms since ${side} knee was lifted high`, "low", "Knee came up too high. Keep this one low: no knee lift, a flick from the floor."),
      min2(`${side} foot off the floor`, "lift", "Foot stayed down. Lift it off the floor and flick it forward at shin height."),
      max2(`${side} foot kept low`, "low", "Kick too high. Keep your foot at shin height: this one is aimed at the leg."),
      min2(`${side} leg kept straight`, "leg", "Knee bent. Keep your leg straight and swing it forward from the hip."),
      min2(`${side} foot out in front`, "reach", "Kick too short. Flick your foot further forward, out in front of your hip."),
      max2(`ms since ${side} foot was on the floor`, "speed", "Too slow. Make it one quick flick from the floor and straight back.")
    ])
  },
  high_block: {
    well: "Forearm level above your head, and held.",
    whole: tip("whole block", "Lift one forearm level above your forehead, elbow out to the side, and hold it a beat."),
    faults: eitherSide3((side) => [
      min2(`${side} wrist up at your forehead`, "height", "Arm too low. Lift your forearm until your hand is above your forehead."),
      min2(`${side} elbow up and out`, "elbow", "Elbow too low. Lift your elbow up and out to the side, as high as your shoulder."),
      min2(`${side} forearm lying across`, "forearm", "Forearm upright. Lay it across above your head like a roof, elbow out to the side."),
      max2(`${side} forearm kept level`, "forearm", "Forearm tilted. Keep it level from elbow to hand so a blow slides off it."),
      max2(`${otherSide(side)} hand kept down`, "other hand", "Both hands came up. Block with one forearm and keep the other hand down."),
      min2(`ms ${side} forearm has stayed up`, "hold", "Down too soon. Hold the block above your head for a beat.")
    ])
  },
  low_block: {
    well: "From the far shoulder, down and out past your hip.",
    whole: tip("whole block", "Bring one hand up to your other shoulder, then sweep it down and out past your hip."),
    faults: eitherSide3((side) => [
      max2(`ms since ${side} hand was across at the other shoulder`, "start", "No wind-up. Start with your hand up at your other shoulder, then sweep it down."),
      max2(`${side} hand swept down low`, "depth", "Sweep too high. Bring your hand all the way down to hip height."),
      min2(`${side} hand out past its hip`, "sweep", "Sweep too short. Finish with your hand out past your own hip, clear of your body."),
      min2(`${side} arm ends straight`, "arm", "Arm still bent. Straighten your arm as the sweep finishes.")
    ])
  },
  palm_heel: {
    well: "Straight out to face height, and fast.",
    whole: tip("whole strike", "Push the heel of one open hand straight out to face height, then bring it back."),
    faults: eitherSide3((side) => [
      min2(`ms since ${side} hand was over the head`, "path", "That was a chop from above. Push the palm straight out from your chest."),
      min2(`${side} arm pushed out`, "reach", "Arm not straight. Push your palm all the way out, then bring it back."),
      min2(`${side} hand at face height`, "height", "Palm too low. Aim higher: finish with your hand at face height."),
      max2(`${side} hand below head top`, "height", "Palm too high. Finish at face height, not above your head."),
      max2(`${side} hand in front`, "aim", "Palm went wide. Push it straight ahead, in front of your own shoulder."),
      min2(`${side} upper arm lifted`, "elbow", "Elbow stayed low. Lift your elbow as you push so the palm goes forward, not up."),
      min2(`${side} arm's snap out in # ms`, "speed", "Too slow. Snap your palm out fast from a bent arm, then straight back."),
      group2(`${otherSide(side)} hand not pushing too`, "other hand", "Both hands went out. Push with one palm and keep the other hand by your chin.")
    ])
  },
  elbow_strike: {
    well: "Arm folded tight, elbow swung across at shoulder height.",
    whole: tip("whole strike", "Fold your arm tight, lift the elbow to shoulder height, and swing it across your chest."),
    faults: eitherSide3((side) => [
      max2(`${side} arm folded tight`, "fold", "Arm too open. Fold it tight, hand by your chest, so the elbow leads."),
      min2(`${side} elbow up at shoulder height`, "height", "Elbow too low. Lift it to shoulder height before you swing."),
      min2(`${side} elbow swung across in # ms`, "swing", "Swing too short. Turn your shoulders and whip the elbow across fast."),
      max2(`${side} elbow in front of the chest`, "finish", "Stopped short. Carry your elbow across until it is in front of your chest.")
    ])
  },
  wrist_release: {
    well: "Arm out, then a fast fold with the elbow forward.",
    whole: tip("whole release", "Hold your arm out, then fold the elbow forward so your hand comes to your shoulder."),
    faults: eitherSide3((side) => [
      min2(`ms ${side} arm stayed out first`, "start", "No start. Hold your arm out in front for a moment first, as if it were grabbed."),
      max2(`${side} elbow folded`, "fold", "Arm not folded. Bend your elbow all the way so your forearm comes right back."),
      max2(`${side} hand in at its shoulder`, "finish", "Hand stopped short. Bring it all the way in to your own shoulder."),
      min2(`${side} elbow pointing forward`, "elbow", "Elbow went out to the side. Drive it forward, in front of your shoulder."),
      max2(`ms since ${side} arm was held out in front`, "speed", "Too slow. Fold in with one quick move straight from the held-out arm.")
    ])
  }
};
function praiseFor(moveId) {
  return COACHING[moveId]?.well ?? null;
}
var NEARLY = 0.95;
var MOVED = 0.25;
var LIMBS = [
  JOINT.leftElbow,
  JOINT.rightElbow,
  JOINT.leftWrist,
  JOINT.rightWrist,
  JOINT.leftKnee,
  JOINT.rightKnee,
  JOINT.leftAnkle,
  JOINT.rightAnkle
];
function moving(frame, first) {
  const width = shoulderWidth(first);
  if (width === 0) return false;
  return LIMBS.some((index) => {
    const [from, to] = [joint(first.image, index), joint(frame.image, index)];
    return Math.hypot(to.x - from.x, to.y - from.y) / width >= MOVED;
  });
}
function faultOf(moveId, options, frames, baseline = null) {
  const faults = COACHING[moveId]?.faults;
  if (!faults) return null;
  let best2 = null;
  let history = { frames: [], baseline };
  const timed2 = frames.filter((frame) => Number.isFinite(frame.t));
  const first = timed2[0];
  const anyMoving = first !== void 0 && timed2.some((frame) => moving(frame, first));
  for (const frame of timed2) {
    history = pushFrame(history, frame);
    if (anyMoving && first && !moving(frame, first)) continue;
    for (const measures9 of options) {
      const reads = measures9.map((measure) => readMeasure(measure, history));
      const score = reads.reduce((sum, read) => {
        const near = Number.isNaN(read.margin) ? 0 : Math.min(NEARLY, Math.max(0, 1 + read.margin / 100));
        return sum + (read.passed ? 2 : near);
      }, 0);
      if (!best2 || score >= best2.score) best2 = { score, failed: measures9.filter((_, index) => !reads[index]?.passed) };
    }
  }
  if (!best2) return null;
  const failed = best2.failed.map((measure) => entryOf(faults, measure));
  const worst = faults.find((fault) => failed.includes(fault));
  return worst ? { part: worst.part, tip: worst.tip } : null;
}
var elbowStrike_exports = {};
__export(elbowStrike_exports, {
  FOLDED: () => FOLDED2,
  IN_FRONT: () => IN_FRONT,
  LIFTED: () => LIFTED,
  SWING: () => SWING,
  SWING_MS: () => SWING_MS,
  WOUND_BEND: () => WOUND_BEND,
  WOUND_LIFT: () => WOUND_LIFT,
  measures: () => measures,
  move: () => move27
});
var atLeast2 = (name, threshold, read, scale) => ({ name, need: "min", threshold, read, ...scale !== void 0 && { scale } });
var atMost2 = (name, threshold, read, scale) => ({ name, need: "max", threshold, read, ...scale !== void 0 && { scale } });
var now2 = (read) => (history) => {
  const frame = latest(history);
  return frame ? read(frame, history.baseline) : NaN;
};
var since2 = (seen2) => (history) => {
  const frame = latest(history);
  const last = history.frames.filter((old) => seen2(old, history.baseline)).at(-1);
  return frame && last ? frame.t - last.t : Infinity;
};
var heldFor = (ok) => (history) => {
  const frames = history.frames;
  const frame = frames.at(-1);
  if (!frame || !ok(frame, history.baseline)) return NaN;
  let start = frame;
  for (let i = frames.length - 2; i >= 0; i--) {
    const old = frames[i];
    if (!old || !ok(old, history.baseline)) break;
    start = old;
  }
  return frame.t - start.t;
};
var lastRun = (ok) => (history) => {
  const flags = history.frames.map((frame) => ok(frame, history.baseline));
  const end = flags.lastIndexOf(true);
  if (end < 0) return NaN;
  let start = end;
  while (start > 0 && flags[start - 1]) start--;
  return (history.frames[end]?.t ?? 0) - (history.frames[start]?.t ?? 0);
};
var yes = (ok) => ok ? 1 : 0;
function met(conditions, history) {
  return history.frames.length > 0 && conditions.every((condition) => readMeasure(condition, history).passed);
}
function eitherSide4(build2) {
  const measures9 = SIDES.map(build2);
  return { measures: measures9, side: (history) => SIDES.find((_, index) => met(measures9[index] ?? [], history)) };
}
function limb(side) {
  return side === "left" ? { shoulder: JOINT.leftShoulder, elbow: JOINT.leftElbow, wrist: JOINT.leftWrist, hip: JOINT.leftHip, knee: JOINT.leftKnee, ankle: JOINT.leftAnkle } : { shoulder: JOINT.rightShoulder, elbow: JOINT.rightElbow, wrist: JOINT.rightWrist, hip: JOINT.rightHip, knee: JOINT.rightKnee, ankle: JOINT.rightAnkle };
}
var outward = (side) => side === "right" ? 1 : -1;
function outFrom(frame, index, from, side) {
  const width = shoulderWidth(frame);
  return width === 0 ? NaN : outward(side) * (joint(frame.image, index).x - from) / width;
}
function kneeOut(frame, side) {
  return outFrom(frame, limb(side).knee, joint(frame.image, limb(side).hip).x, side);
}
function ankleOut(frame, side) {
  return outFrom(frame, limb(side).ankle, joint(frame.image, limb(side).hip).x, side);
}
function elbowOut(frame, side) {
  return outFrom(frame, limb(side).elbow, shoulderCenter(frame).x, side);
}
function elbowRise(frame, side) {
  const width = shoulderWidth(frame);
  return width === 0 ? NaN : (shoulderCenter(frame).y - joint(frame.image, limb(side).elbow).y) / width;
}
function wristOverNose(frame, side) {
  const width = shoulderWidth(frame);
  return width === 0 ? NaN : (joint(frame.image, JOINT.nose).y - joint(frame.image, limb(side).wrist).y) / width;
}
function handToShoulder2(frame, side) {
  const width = shoulderWidth(frame);
  const ids = limb(side);
  return width === 0 ? NaN : distance2d(joint(frame.image, ids.wrist), joint(frame.image, ids.shoulder)) / width;
}
function toward(frame, index, from, baseline) {
  const width = bodyWidth(frame, baseline);
  return width === 0 ? NaN : (joint(frame.world, from).z - joint(frame.world, index).z) / width;
}
function handForward(frame, side, baseline) {
  return toward(frame, limb(side).wrist, limb(side).shoulder, baseline);
}
function elbowForward(frame, side, baseline) {
  return toward(frame, limb(side).elbow, limb(side).shoulder, baseline);
}
function footForward(frame, side, baseline) {
  return toward(frame, limb(side).ankle, limb(side).hip, baseline);
}
var FOLDED2 = 80;
var LIFTED = 60;
var SWING_MS = 300;
var WOUND_BEND = 110;
var WOUND_LIFT = 45;
var SWING = 0.5;
var IN_FRONT = 0.6;
function swing(history, side) {
  const frame = latest(history);
  const wound = recent(history, SWING_MS).filter((old) => elbowAngle(old, side) <= WOUND_BEND && upperArmLift(old, side) >= WOUND_LIFT);
  if (!frame || wound.length === 0) return NaN;
  return Math.max(...wound.map((old) => elbowOut(old, side))) - elbowOut(frame, side);
}
var strike4 = eitherSide4((side) => [
  atMost2(`${side} arm folded tight, degrees at the elbow`, FOLDED2, now2((frame) => elbowAngle(frame, side))),
  atLeast2(`${side} elbow up at shoulder height, degrees the upper arm is lifted`, LIFTED, now2((frame) => upperArmLift(frame, side))),
  atLeast2(`${side} elbow swung across in ${String(SWING_MS)} ms, shoulder widths`, SWING, (history) => swing(history, side)),
  atMost2(`${side} elbow in front of the chest, shoulder widths out from the centre line`, IN_FRONT, now2((frame) => elbowOut(frame, side)))
]);
var measures = strike4.measures;
var move27 = {
  id: "elbow_strike",
  name: "Elbow strike",
  kind: "strike",
  prompt: "ELBOW",
  hint: "Fold one arm tight, lift the elbow to shoulder height, and swing it across in front of your chest",
  key: "e",
  diagram: { leftElbow: [47, 33], leftWrist: [38, 29], rightElbow: [62, 42], rightWrist: [57, 26] },
  teaches: "Too close to swing a fist, your elbow is a hard point that can make room to leave.",
  detect(history) {
    return strike4.side(history) ? 1 : 0;
  },
  detectAsked(history) {
    return Math.max(armWent(history, "left", "across"), armWent(history, "right", "across"));
  },
  quality(history) {
    const side = strike4.side(history);
    return side ? strikeQuality(history, { sides: [side], straight: false, tolerance: 1 }) : 0;
  }
};
var highBlock_exports = {};
__export(highBlock_exports, {
  ACROSS: () => ACROSS,
  ELBOW_UP: () => ELBOW_UP,
  TILT: () => TILT,
  UP_MS: () => UP_MS,
  WRIST_UP: () => WRIST_UP,
  measures: () => measures2,
  move: () => move28
});
var WRIST_UP = -0.1;
var ELBOW_UP = -0.1;
var ACROSS = 0.5;
var TILT = 1.2;
var UP_MS = 60;
function forearm(frame, side) {
  const width = shoulderWidth(frame);
  const elbow2 = joint(frame.image, limb(side).elbow);
  const wrist2 = joint(frame.image, limb(side).wrist);
  const run = Math.abs(wrist2.x - elbow2.x);
  return { across: width === 0 ? NaN : run / width, tilt: run === 0 ? Infinity : Math.abs(wrist2.y - elbow2.y) / run };
}
var block = eitherSide4((side) => {
  const shape = [
    atLeast2(`${side} wrist up at your forehead, shoulder widths above the nose`, WRIST_UP, now2((frame) => wristOverNose(frame, side)), 0.5),
    atLeast2(`${side} elbow up and out, shoulder widths above the shoulder line`, ELBOW_UP, now2((frame) => elbowRise(frame, side)), 0.5),
    atLeast2(`${side} forearm lying across, shoulder widths from elbow to wrist`, ACROSS, now2((frame) => forearm(frame, side).across)),
    atMost2(`${side} forearm kept level, rise for each step across`, TILT, now2((frame) => forearm(frame, side).tilt)),
    atMost2(`${otherSide(side)} hand kept down, shoulder widths above the shoulder line`, 0, now2((frame) => wristRise(frame, otherSide(side))), 0.5)
  ];
  return [...shape, atLeast2(`ms ${side} forearm has stayed up`, UP_MS, heldFor((frame, baseline) => met(shape, { frames: [frame], baseline })))];
});
var measures2 = block.measures;
var move28 = {
  id: "high_block",
  name: "High block",
  kind: "defend",
  prompt: "HIGH BLOCK",
  hint: "Lift one forearm level above your forehead, elbow out to the side, other hand down",
  key: "y",
  diagram: { leftElbow: [26, 20], leftWrist: [45, 11], rightElbow: [66, 46], rightWrist: [67, 60] },
  teaches: "A forearm raised level with your forehead takes a blow coming at your head.",
  detect(history) {
    return block.side(history) ? 1 : 0;
  },
  detectAsked(history) {
    return Math.max(armWent(history, "left", "up"), armWent(history, "right", "up"));
  }
};
var lowBlock_exports = {};
__export(lowBlock_exports, {
  CLEAR: () => CLEAR,
  LOW: () => LOW2,
  SWEEP_MS: () => SWEEP_MS,
  SWEPT_STRAIGHT: () => SWEPT_STRAIGHT,
  measures: () => measures3,
  move: () => move29
});
var LOW2 = -0.9;
var CLEAR = 0.9;
var SWEPT_STRAIGHT = 140;
var SWEEP_MS = 500;
var block2 = eitherSide4((side) => [
  atMost2(`ms since ${side} hand was across at the other shoulder`, SWEEP_MS, since2((frame) => wristOut(frame, side) < 0.1 && wristRise(frame, side) > -0.6)),
  atMost2(`${side} hand swept down low, shoulder widths above the shoulder line`, LOW2, now2((frame) => wristRise(frame, side))),
  atLeast2(`${side} hand out past its hip, shoulder widths from the centre line`, CLEAR, now2((frame) => wristOut(frame, side))),
  atLeast2(`${side} arm ends straight, degrees at the elbow`, SWEPT_STRAIGHT, now2((frame) => elbowAngle(frame, side)))
]);
var measures3 = block2.measures;
var move29 = {
  id: "low_block",
  name: "Low block",
  kind: "defend",
  prompt: "LOW BLOCK",
  hint: "Bring one hand up to your other shoulder, then sweep it down and out past your hip",
  key: "x",
  diagram: { leftElbow: [38, 42], leftWrist: [43, 26], rightElbow: [70, 47], rightWrist: [79, 60] },
  teaches: "An arm swept down and out moves a low kick aside before it reaches you.",
  detect(history) {
    return block2.side(history) ? 1 : 0;
  },
  detectAsked(history) {
    return Math.max(armWent(history, "left", "down"), armWent(history, "right", "down"));
  }
};
var lowKick_exports = {};
__export(lowKick_exports, {
  FLICK_MS: () => FLICK_MS,
  LOW_FORWARD: () => LOW_FORWARD,
  LOW_FROM: () => LOW_FROM,
  LOW_STRAIGHT: () => LOW_STRAIGHT,
  LOW_TO: () => LOW_TO,
  SETTLE_MS: () => SETTLE_MS,
  measures: () => measures4,
  move: () => move30
});
var LOW_FROM = 0.25;
var LOW_TO = 0.75;
var LOW_STRAIGHT = 150;
var LOW_FORWARD = 0.5;
var FLICK_MS = 400;
var GROUNDED = 0.15;
var SETTLE_MS = 600;
var kick3 = eitherSide4((side) => [
  atLeast2("legs in view", 1, now2((frame) => yes(legsVisible(frame)))),
  atLeast2(`${side} foot off the floor, shoulder widths above the other`, LOW_FROM, now2((frame) => footLift(frame, side))),
  atMost2(`${side} foot kept low, shoulder widths above the other`, LOW_TO, now2((frame) => footLift(frame, side))),
  atLeast2(`${side} leg kept straight, degrees`, LOW_STRAIGHT, now2((frame) => kneeAngle(frame, side))),
  atLeast2(`${side} foot out in front, 3D shoulder widths ahead of its hip`, LOW_FORWARD, now2((frame, baseline) => footForward(frame, side, baseline))),
  atMost2(`ms since ${side} foot was on the floor`, FLICK_MS, since2((frame) => legsVisible(frame) && Math.abs(footLift(frame, side)) < GROUNDED)),
  atLeast2(`ms since ${side} knee was lifted high`, SETTLE_MS, since2((frame) => kneeLift(frame, side) >= CHAMBER_LIFT || footLift(frame, side) >= KICK_LIFT))
]);
var measures4 = kick3.measures;
var move30 = {
  id: "low_kick",
  name: "Low kick",
  kind: "strike",
  prompt: "LOW KICK",
  hint: "Keep your leg straight and flick your foot forward at shin height, then put it straight back",
  key: "w",
  diagram: {
    leftElbow: [38, 42],
    leftWrist: [43, 26],
    rightElbow: [62, 42],
    rightWrist: [57, 26],
    rightKnee: [58, 76],
    rightFoot: [66, 88]
  },
  teaches: "A low, quick kick to the shin is hard to catch, and you can snap your foot straight back.",
  detect(history) {
    return kick3.side(history) ? 1 : 0;
  },
  detectAsked(history) {
    return Math.max(move30.detect(history), legRose(history));
  },
  /** Better the straighter the leg and the further forward the foot. */
  quality(history) {
    const frame = latest(history);
    const side = kick3.side(history);
    if (!frame || !side) return 0;
    const straight = clamp01((kneeAngle(frame, side) - LOW_STRAIGHT) / 25);
    const forward2 = clamp01((footForward(frame, side, history.baseline) - LOW_FORWARD) / 0.7);
    return clamp01(0.5 + 0.25 * straight + 0.25 * forward2);
  }
};
var palmHeel_exports = {};
__export(palmHeel_exports, {
  FACE_HIGH: () => FACE_HIGH,
  FACE_LOW: () => FACE_LOW,
  NOT_A_CHOP_MS: () => NOT_A_CHOP_MS,
  PALM_LIFT: () => PALM_LIFT,
  PALM_OPEN: () => PALM_OPEN,
  PALM_SNAP: () => PALM_SNAP,
  PALM_WIDE: () => PALM_WIDE,
  measures: () => measures5,
  move: () => move31
});
var PALM_OPEN = 120;
var FACE_LOW = 0.3;
var FACE_HIGH = 1.3;
var PALM_WIDE = 1;
var PALM_LIFT = 50;
var PALM_SNAP = 35;
var NOT_A_CHOP_MS = 500;
var strike5 = eitherSide4((side) => {
  const other = otherSide(side);
  return [
    atLeast2(`${side} arm pushed out, degrees at the elbow`, PALM_OPEN, now2((frame) => elbowAngle(frame, side))),
    atLeast2(`${side} hand at face height, shoulder widths above the shoulder line`, FACE_LOW, now2((frame) => wristRise(frame, side))),
    atMost2(`${side} hand below head top, shoulder widths above the shoulder line`, FACE_HIGH, now2((frame) => wristRise(frame, side))),
    atMost2(`${side} hand in front, shoulder widths out to its side`, PALM_WIDE, now2((frame) => wristOut(frame, side))),
    atLeast2(`${side} upper arm lifted, degrees from hanging`, PALM_LIFT, now2((frame) => upperArmLift(frame, side))),
    atLeast2(`${side} arm's snap out in 250 ms, degrees`, PALM_SNAP, (history) => throwDegrees(history, side)),
    {
      name: `${other} hand not pushing too`,
      anyOf: [
        atMost2(`${other} elbow bent, degrees`, PALM_OPEN, now2((frame) => elbowAngle(frame, other))),
        atMost2(`${other} hand under the chest, shoulder widths above the shoulder line`, -0.5, now2((frame) => wristRise(frame, other)))
      ]
    },
    atLeast2(`ms since ${side} hand was over the head`, NOT_A_CHOP_MS, since2((frame) => wristOverNose(frame, side) > 0))
  ];
});
var measures5 = strike5.measures;
var move31 = {
  id: "palm_heel",
  name: "Palm heel strike",
  kind: "strike",
  prompt: "PALM HEEL",
  hint: "Push the heel of one open hand straight out to face height, fingers back, then bring it back",
  key: "a",
  diagram: { leftElbow: [38, 42], leftWrist: [43, 26], rightElbow: [70, 26], rightWrist: [78, 16] },
  teaches: "The heel of your open hand is sturdier than your knuckles and less likely to get hurt.",
  detect(history) {
    return strike5.side(history) ? 1 : 0;
  },
  detectAsked(history) {
    return Math.max(armWentForward(history, "left"), armWentForward(history, "right"));
  },
  quality(history) {
    const side = strike5.side(history);
    return side ? strikeQuality(history, { sides: [side], rise: 0.6, tolerance: 0.9 }) : 0;
  }
};
var roundhouseKick_exports = {};
__export(roundhouseKick_exports, {
  FOOT_IN: () => FOOT_IN,
  KNEE_OUT: () => KNEE_OUT,
  measures: () => measures6,
  move: () => move32
});
var KNEE_OUT = 0.6;
var FOOT_IN = 1.2;
var kick4 = eitherSide4((side) => [
  atLeast2("legs in view", 1, now2((frame) => yes(legsVisible(frame)))),
  atMost2(`ms since ${side} knee was up and out to the side`, CHAMBER_MS, since2((frame) => chambered(frame, side) && kneeOut(frame, side) >= KNEE_OUT)),
  atLeast2(`${side} foot lifted high, shoulder widths above the other`, KICK_LIFT, now2((frame) => footLift(frame, side))),
  atLeast2(`${side} leg snapped straight, degrees`, KICK_STRAIGHT, now2((frame) => kneeAngle(frame, side))),
  atMost2(`${side} foot round to the front, shoulder widths out to its side`, FOOT_IN, now2((frame) => ankleOut(frame, side)))
]);
var measures6 = kick4.measures;
var move32 = {
  id: "roundhouse_kick",
  name: "Roundhouse kick",
  kind: "strike",
  prompt: "ROUNDHOUSE KICK",
  hint: "Lift your knee out to the side, then swing your foot round to the front and snap it back",
  key: "o",
  diagram: {
    leftElbow: [38, 42],
    leftWrist: [43, 26],
    rightElbow: [62, 42],
    rightWrist: [57, 26],
    rightKnee: [66, 58],
    rightFoot: [84, 56]
  },
  teaches: "A kick swung in from the side reaches low while you stay out of hand range.",
  detect(history) {
    return kick4.side(history) ? 1 : 0;
  },
  detectAsked(history) {
    return Math.max(move32.detect(history), legRose(history));
  },
  /** Better the higher the foot goes and the straighter the leg ends up. */
  quality(history) {
    const frame = latest(history);
    const side = kick4.side(history);
    if (!frame || !side) return 0;
    const height = clamp01((footLift(frame, side) - KICK_LIFT) / 1);
    const straight = clamp01((kneeAngle(frame, side) - KICK_STRAIGHT) / 35);
    return clamp01(0.5 + 0.25 * height + 0.25 * straight);
  }
};
var sideKick_exports = {};
__export(sideKick_exports, {
  FOOT_OUT: () => FOOT_OUT,
  SIDE_LIFT: () => SIDE_LIFT,
  measures: () => measures7,
  move: () => move33
});
var FOOT_OUT = 1.2;
var SIDE_LIFT = 0.6;
var kick5 = eitherSide4((side) => [
  atLeast2("legs in view", 1, now2((frame) => yes(legsVisible(frame)))),
  atMost2(`ms since ${side} knee was lifted and folded`, CHAMBER_MS, since2((frame) => chambered(frame, side))),
  atLeast2(`${side} foot out to the side, shoulder widths from its hip`, FOOT_OUT, now2((frame) => ankleOut(frame, side))),
  atLeast2(`${side} foot off the floor, shoulder widths above the other`, SIDE_LIFT, now2((frame) => footLift(frame, side))),
  atLeast2(`${side} leg pushed straight, degrees`, KICK_STRAIGHT, now2((frame) => kneeAngle(frame, side)))
]);
var measures7 = kick5.measures;
var move33 = {
  id: "side_kick",
  name: "Side kick",
  kind: "strike",
  prompt: "SIDE KICK",
  hint: "Lift your knee, then push your foot straight out to the side until the leg is straight",
  key: "d",
  diagram: {
    leftElbow: [38, 42],
    leftWrist: [43, 26],
    rightElbow: [62, 42],
    rightWrist: [57, 26],
    rightKnee: [68, 62],
    rightFoot: [88, 60]
  },
  teaches: "A kick out to the side keeps someone at leg length without stepping in closer.",
  detect(history) {
    return kick5.side(history) ? 1 : 0;
  },
  detectAsked(history) {
    return Math.max(move33.detect(history), legRose(history));
  },
  /** Better the further out the foot goes and the straighter the leg ends up. */
  quality(history) {
    const frame = latest(history);
    const side = kick5.side(history);
    if (!frame || !side) return 0;
    const far = clamp01((ankleOut(frame, side) - FOOT_OUT) / 0.8);
    const straight = clamp01((kneeAngle(frame, side) - KICK_STRAIGHT) / 35);
    return clamp01(0.5 + 0.25 * far + 0.25 * straight);
  }
};
var wristRelease_exports = {};
__export(wristRelease_exports, {
  ELBOW_FORWARD: () => ELBOW_FORWARD,
  FOLDED: () => FOLDED3,
  FOLD_MS: () => FOLD_MS2,
  HAND_IN: () => HAND_IN,
  OUT_MS: () => OUT_MS,
  heldOut: () => heldOut,
  measures: () => measures8,
  move: () => move34
});
var FOLDED3 = 90;
var HAND_IN = 1;
var ELBOW_FORWARD = 0.3;
var FOLD_MS2 = 300;
var OUT_MS = 200;
var OUT_STRAIGHT = 130;
var OUT_REACH = 0.6;
function heldOut(frame, side, baseline) {
  const rise = wristRise(frame, side);
  return elbowAngle(frame, side) >= OUT_STRAIGHT && handForward(frame, side, baseline) >= OUT_REACH && rise <= 0 && rise >= -1.5;
}
var release = eitherSide4((side) => [
  atLeast2(`ms ${side} arm stayed out first`, OUT_MS, lastRun((frame, baseline) => heldOut(frame, side, baseline))),
  atMost2(`ms since ${side} arm was held out in front`, FOLD_MS2, since2((frame, baseline) => heldOut(frame, side, baseline))),
  atMost2(`${side} elbow folded, degrees`, FOLDED3, now2((frame) => elbowAngle(frame, side))),
  atMost2(`${side} hand in at its shoulder, shoulder widths away`, HAND_IN, now2((frame) => handToShoulder2(frame, side))),
  atLeast2(`${side} elbow pointing forward, 3D shoulder widths ahead of its shoulder`, ELBOW_FORWARD, now2((frame, baseline) => elbowForward(frame, side, baseline)))
]);
var measures8 = release.measures;
var move34 = {
  id: "wrist_release",
  name: "Wrist release",
  kind: "strike",
  prompt: "WRIST RELEASE",
  hint: "Hold one arm out in front, then fold your elbow forward so the hand comes in to your shoulder",
  key: "v",
  diagram: { leftElbow: [39, 45], leftWrist: [39, 31], rightElbow: [62, 42], rightWrist: [57, 26] },
  teaches: "Do not pull back from a wrist grab: fold your elbow in toward their arm instead.",
  detect(history) {
    return release.side(history) ? 1 : 0;
  },
  quality(history) {
    const side = release.side(history);
    return side ? strikeQuality(history, { sides: [side], straight: false, tolerance: 1 }) : 0;
  }
};
function build(move35, spec) {
  const begin = move35.kind === "defend" ? HANDS_DOWN : GUARD;
  const key = (share, diagram, forward2 = {}) => {
    const ends2 = Object.keys(forward2);
    return { t: Math.round(share * LOOP_MS), pose: poseOf(diagram, forward2), toward: ends2.length > 0 ? 1 : 0, forward: ends2 };
  };
  const start = key(0, begin);
  const end = (share) => key(share, move35.diagram, spec.forward);
  let keyframes;
  if (spec.before || spec.beforeForward) {
    const wind = (share) => key(share, { ...begin, ...spec.before }, spec.beforeForward);
    keyframes = spec.holdBefore ? [start, wind(0.18), wind(0.5), end(0.66)] : [start, wind(0.26), end(0.46), end(0.76)];
  } else {
    keyframes = [start, end(0.3), end(0.74)];
  }
  return { title: move35.name, how: spec.how, keyframes, loopMs: LOOP_MS, moving: spec.moving };
}
var FOOT = ["rightFoot"];
var EXTRA_GUIDES = {
  roundhouse_kick: build(move32, {
    how: "Knee out, swing foot round",
    moving: FOOT,
    forward: { rightFoot: [0.1, -0.08] },
    before: { rightKnee: [72, 62], rightFoot: [76, 76] }
  }),
  side_kick: build(move33, {
    how: "Knee up, push foot sideways",
    moving: FOOT,
    before: { rightKnee: [58, 60], rightFoot: [56, 78] }
  }),
  low_kick: build(move30, { how: "Straight leg, flick foot low", moving: FOOT, forward: { rightFoot: [0.06, -0.62] } }),
  elbow_strike: build(move27, {
    how: "Fold arm, swing elbow across",
    moving: ["leftWrist"],
    before: { leftElbow: [22, 32], leftWrist: [33, 27] }
  }),
  palm_heel: build(move31, { how: "Push open palm at face", moving: ["rightWrist"], forward: { rightWrist: [0.1, 0.2] } }),
  high_block: build(move28, { how: "One forearm up over forehead", moving: ["leftWrist"] }),
  low_block: build(move29, {
    how: "Sweep arm down and out",
    moving: ["rightWrist"],
    before: { rightElbow: [60, 44], rightWrist: [42, 31] }
  }),
  wrist_release: build(move34, {
    how: "Arm out, fold elbow in",
    moving: ["leftWrist"],
    beforeForward: { leftWrist: [0.05, -0.25] },
    holdBefore: true
  })
};
var tip2 = (part2, line) => ({ part: part2, tip: line });
var PRACTICE_TIPS = {
  camera: tip2("camera", "I cannot see you. Stand where your head and shoulders are in the picture."),
  stance: tip2("standing start", "Stand still facing the camera for a second first, so I can measure the move."),
  feet: tip2("feet in view", "I cannot see your feet. Step back until your whole body is in the picture."),
  still: tip2("no move seen", "I did not see a move. Take your time, then do it once, clearly."),
  strike: tip2("whole move", "Do it as one sharp move from your guard, then come straight back to guard."),
  defend: tip2("whole move", "Make the move bigger and do it once, clearly, while the attack is coming."),
  reach: tip2("reach", "Arm not straight. Punch all the way out, then pull your hand back to your chin."),
  height: tip2("height", "Fist off target. Finish with it level with your shoulder, not above or below."),
  aim: tip2("aim", "Punch went wide. Send it straight ahead from your chin, not out to the side."),
  snap: tip2("speed", "Too slow. Snap it out fast from a bent arm, then straight back to your guard."),
  together: tip2("hands together", "Hands too far apart. Keep both palms side by side so the push lands as one."),
  pull: tip2("pulling hand", "Left hand stayed up. Pull your left fist back to your hip as the right goes out."),
  follow: tip2("second punch", "Second punch missing. Send the other fist right behind the first, first one back."),
  hookBend: tip2("elbow bend", "Arm too straight or too tight. Keep your elbow bent like a hook the whole way."),
  hookLevel: tip2("height", "Hook too high or too low. Swing at shoulder height, fist level with your elbow."),
  hookSwing: tip2("swing", "Swing too short. Turn your hips and shoulders and whip the fist across fast."),
  drive: tip2("drive", "Started too high. Drop your hand to your waist first, then drive it up fast."),
  finish: tip2("finish", "Wrong finish. End with your hand at chin height, close in front of you."),
  riseBend: tip2("elbow bend", "Arm straightened. Keep your elbow bent and close: the hand goes up, not out."),
  raise: tip2("raise", "Not raised enough. Lift your hand right over your head, then strike down fast."),
  drop: tip2("finish", "Stopped short. Follow it all the way down, below your shoulder."),
  chamber: tip2("start", "No wind-up. Start with your hand across at the other shoulder, then sweep it out."),
  sweepOut: tip2("sweep", "Sweep too short. Carry it out past your own side to knock a reaching arm away."),
  sweepLevel: tip2("height", "Sweep off height. Keep it level with your shoulders, at neck height."),
  sweepOpen: tip2("arm", "Arm still bent. Open it out nearly straight as the sweep finishes."),
  guard: tip2("guard", "Hands too low. Bring both fists right up to your cheeks to cover your head."),
  hold: tip2("hold", "Guard dropped too soon. Keep your fists up by your face for a beat."),
  depth: tip2("depth", "Not low enough. Bend your knees until your head would clear a swing."),
  knees: tip2("knees", "You bent at the waist. Bend your knees instead, and keep your eyes up."),
  distance: tip2("distance", "Step too small. Move your whole body off the line, not only your head."),
  stay: tip2("staying off", "Back too soon. Stay off the line for a moment before you come back."),
  toLeft: tip2("direction", "Wrong way. Step to your left, off the line of the rush."),
  toRight: tip2("direction", "Wrong way. Step to your right, out of the attack's path."),
  kickChamber: tip2("knee lift", "No knee lift. Bring your knee up first, then snap your foot straight out."),
  kickHeight: tip2("height", "Kick too low. Lift your knee to hip height and send your foot out from there."),
  kickStraight: tip2("leg", "Leg still bent. Push your foot out until the leg is straight, then pull it back."),
  kneeHeight: tip2("height", "Knee too low. Drive it up to hip height, toward your hands."),
  kneeFold: tip2("tuck", "Foot swung out. Keep it tucked under your knee as the knee comes up."),
  kneeHold: tip2("hold", "Down too fast. Hold your knee up for a beat before you set your foot down.")
};
var ON2 = 0.7;
var STRONG = 0.75;
var STILL = 0.25;
var SEEN4 = 0.5;
var KNEES_SHARE = 0.5;
function past(value, line, full) {
  return clamp01(0.5 + 0.5 * (value - line) / (full - line));
}
function part(say, score) {
  return { say, timed: false, score };
}
function timed(say, score) {
  return { say, timed: true, score };
}
function now3(say, read) {
  return part(say, (history) => {
    const frame = latest(history);
    return frame ? read(frame, history.baseline) : 0;
  });
}
var least = (sides, read) => Math.min(...sides.map(read));
var wristOf2 = (side) => side === "left" ? JOINT.leftWrist : JOINT.rightWrist;
var shoulderOf2 = (side) => side === "left" ? JOINT.leftShoulder : JOINT.rightShoulder;
function offLevel2(frame, side, baseline) {
  const limit = SHOULDER_HEIGHT * torsoLength(frame, baseline);
  if (limit === 0) return 2;
  return Math.abs(joint(frame.world, wristOf2(side)).y - joint(frame.world, shoulderOf2(side)).y) / limit;
}
function sinceBent(history, side) {
  const frame = latest(history);
  const bent = history.frames.filter((old) => elbowAngle(old, side) < BENT).at(-1);
  return frame && bent ? frame.t - bent.t : null;
}
function thrust2(sides, extra = []) {
  return [
    now3(PRACTICE_TIPS.reach, (frame) => least(sides, (side) => past(elbowAngle(frame, side), STRAIGHT, 175))),
    now3(PRACTICE_TIPS.height, (frame, baseline) => least(sides, (side) => past(offLevel2(frame, side, baseline), 1, 0.4))),
    ...extra,
    timed(
      PRACTICE_TIPS.snap,
      (history) => least(sides, (side) => {
        const ms = sinceBent(history, side);
        return ms === null ? 0 : past(ms, SNAP_MS, SNAP_MS / 2);
      })
    )
  ];
}
var aim = (side) => now3(PRACTICE_TIPS.aim, (frame) => past(wristOut(frame, side), 1.2, 0.8));
function chain3(side) {
  const other = otherSide(side);
  const followed = timed(PRACTICE_TIPS.follow, (history) => {
    const frame = latest(history);
    if (!frame || armOut(frame, other, history.baseline)) return 0;
    return recent(history, 700).some((old) => armOut(old, other, history.baseline)) ? 1 : 0;
  });
  return thrust2([side], [followed]);
}
function rising3(side, bentBelow) {
  return [
    timed(
      PRACTICE_TIPS.drive,
      (history) => past(Math.min(...recent(history, 400).map((old) => wristRise(old, side))), -1, -1.5)
    ),
    now3(PRACTICE_TIPS.finish, (frame) => {
      const rise = wristRise(frame, side);
      return Math.min(past(rise, -0.15, 0.3), past(rise, 1.3, 0.85), past(wristOut(frame, side), 1, 0.6));
    }),
    now3(PRACTICE_TIPS.riseBend, (frame) => past(elbowAngle(frame, side), bentBelow, bentBelow - 40))
  ];
}
function overNose2(frame, side) {
  const width = shoulderWidth(frame);
  return width === 0 ? -1 : (joint(frame.image, JOINT.nose).y - joint(frame.image, wristOf2(side)).y) / width;
}
function underShoulder(frame, side) {
  const width = shoulderWidth(frame);
  return width === 0 ? -1 : (joint(frame.image, wristOf2(side)).y - joint(frame.image, shoulderOf2(side)).y) / width;
}
function chop2(ms, over2, under2) {
  return [
    timed(PRACTICE_TIPS.raise, (history) => past(Math.max(...recent(history, ms).map(over2)), 0, 0.4)),
    now3(PRACTICE_TIPS.drop, (frame) => past(under2(frame), 0, 0.4))
  ];
}
var stepNow = (frame, baseline, way) => sideStep({ frames: [frame], baseline }, way);
function held(history, ms, read) {
  const frames = recent(history, ms);
  const first = frames[0];
  const last = frames.at(-1);
  if (!first || !last || last.t - first.t < ms * 0.75) return 0;
  return Math.min(...frames.map(read));
}
function dodge2(way) {
  const wrong = way === -1 ? PRACTICE_TIPS.toLeft : PRACTICE_TIPS.toRight;
  return {
    options: [[
      part(PRACTICE_TIPS.distance, (history) => past(sideStep(history, way), ON2, 1)),
      timed(
        PRACTICE_TIPS.stay,
        (history) => past(held(history, STEADY_MS, (frame) => stepNow(frame, history.baseline, way)), ON2, 1)
      )
    ]],
    gate: (moments) => moments.some((history) => sideStep(history, way === 1 ? -1 : 1) >= ON2) ? wrong : null,
    wrong
  };
}
var hipY = (frame) => {
  const left = joint(frame.image, JOINT.leftHip);
  const right = joint(frame.image, JOINT.rightHip);
  return Math.min(left.visibility, right.visibility) < SEEN4 ? null : (left.y + right.y) / 2;
};
var DUCK = [
  part(PRACTICE_TIPS.depth, (history) => {
    const frame = latest(history);
    const stood = history.baseline;
    if (!frame || !stood || stood.shoulderWidth <= 0) return 0;
    return past((shoulderCenter(frame).y - stood.shoulderY) / stood.shoulderWidth / 0.6, ON2, 1);
  }),
  part(PRACTICE_TIPS.knees, (history, attempt) => {
    const frame = latest(history);
    const stood = history.baseline;
    const hips = frame ? hipY(frame) : null;
    const standing = Math.min(...attempt.map((old) => hipY(old) ?? Infinity));
    if (!frame || !stood || hips === null || !Number.isFinite(standing)) return 1;
    const dropped = shoulderCenter(frame).y - stood.shoulderY;
    if (dropped < STILL * stood.shoulderWidth) return 1;
    return past((hips - standing) / dropped, KNEES_SHARE, 0.8);
  })
];
function kick6(side) {
  const seen2 = (read) => (frame) => legsVisible(frame) ? read(frame) : 0;
  const chambered2 = seen2(
    (frame) => Math.min(past(kneeLift(frame, side), CHAMBER_LIFT, 0.8), past(kneeAngle(frame, side), CHAMBER_BEND, 80))
  );
  return [
    timed(PRACTICE_TIPS.kickChamber, (history) => Math.max(...recent(history, CHAMBER_MS).map(chambered2))),
    now3(PRACTICE_TIPS.kickHeight, seen2((frame) => past(footLift(frame, side), KICK_LIFT, 1.3))),
    now3(PRACTICE_TIPS.kickStraight, seen2((frame) => past(kneeAngle(frame, side), KICK_STRAIGHT, 170)))
  ];
}
function kneeUp2(side) {
  const raised3 = (frame) => legsVisible(frame) && kneeLift(frame, side) >= KNEE_LIFT && kneeAngle(frame, side) < KNEE_BEND;
  return [
    now3(PRACTICE_TIPS.kneeHeight, (frame) => legsVisible(frame) ? past(kneeLift(frame, side), KNEE_LIFT, 0.9) : 0),
    now3(PRACTICE_TIPS.kneeFold, (frame) => legsVisible(frame) ? past(kneeAngle(frame, side), KNEE_BEND, 85) : 0),
    timed(PRACTICE_TIPS.kneeHold, (history) => {
      const frame = latest(history);
      if (!frame) return 0;
      let since3 = frame.t;
      for (const old of [...history.frames].reverse()) {
        if (!raised3(old)) break;
        since3 = old.t;
      }
      return past(frame.t - since3, HOLD_MS, 2 * HOLD_MS);
    })
  ];
}
var one2 = (parts) => ({ options: [parts] });
var FAMILIES = {
  jab: one2(thrust2(["left"], [aim("left")])),
  cross: one2(thrust2(["right"], [aim("right")])),
  spear_thrust: one2(thrust2(["left", "right"])),
  double_palm: one2(thrust2(["left", "right"], [now3(PRACTICE_TIPS.together, (frame) => past(wristGap(frame), 0.8, 0.65))])),
  reverse_punch: one2(
    thrust2(["right"], [
      now3(
        PRACTICE_TIPS.pull,
        (frame) => Math.min(past(wristRise(frame, "left"), -0.9, -1.3), past(elbowAngle(frame, "left"), 130, 100))
      )
    ])
  ),
  chain_punch: { options: [chain3("left"), chain3("right")] },
  hook: one2([
    now3(PRACTICE_TIPS.hookBend, (frame) => {
      const bend = elbowAngle(frame, "left");
      return Math.min(past(bend, 60, 75), past(bend, 130, 115));
    }),
    now3(PRACTICE_TIPS.hookLevel, (frame) => past(Math.abs(underShoulder(frame, "left")), 0.6, 0.3)),
    timed(PRACTICE_TIPS.hookSwing, (history) => {
      const frame = latest(history);
      const earlier = recent(history, 150)[0];
      const width = frame ? shoulderWidth(frame) : 0;
      if (!frame || !earlier || width === 0) return 0;
      return past((joint(frame.image, JOINT.leftWrist).x - joint(earlier.image, JOINT.leftWrist).x) / width, ON2, 1);
    })
  ]),
  uppercut: one2(rising3("right", 135)),
  rising_palm: one2(rising3("left", 150)),
  hammer_fist: one2(chop2(500, (frame) => wristRise(frame, "left") - 1, (frame) => -wristRise(frame, "left"))),
  overhead_strike: one2(chop2(200, (frame) => overNose2(frame, "right"), (frame) => underShoulder(frame, "right"))),
  thunderbolt: {
    options: SIDES.map((side) => chop2(500, (frame) => overNose2(frame, side), (frame) => underShoulder(frame, side)))
  },
  knife_hand: one2([
    timed(PRACTICE_TIPS.chamber, (history) => {
      const across = recent(history, 550).filter((old) => wristRise(old, "right") > -0.6);
      return across.length === 0 ? 0 : past(Math.min(...across.map((old) => wristOut(old, "right"))), 0.1, -0.3);
    }),
    now3(PRACTICE_TIPS.sweepOut, (frame) => past(wristOut(frame, "right"), 1.2, 1.6)),
    now3(PRACTICE_TIPS.sweepLevel, (frame) => past(Math.abs(wristRise(frame, "right")), 0.7, 0.35)),
    now3(PRACTICE_TIPS.sweepOpen, (frame) => past(elbowAngle(frame, "right"), 125, 160))
  ]),
  block: one2([
    now3(PRACTICE_TIPS.guard, (frame) => past(guard([frame]), ON2, 1)),
    timed(PRACTICE_TIPS.hold, (history) => past(held(history, STEADY_MS, (frame) => guard([frame])), ON2, 1))
  ]),
  duck: one2(DUCK),
  dodge_left: dodge2(-1),
  dodge_right: dodge2(1),
  front_kick: { options: SIDES.map(kick6) },
  knee: { options: SIDES.map(kneeUp2) }
};
var NEEDS_STANCE = ["duck", "dodge_left", "dodge_right", "jump", "swift_dash"];
var TABLED_MOVES = Object.keys(FAMILIES);
var safe = (value) => Number.isFinite(value) ? clamp01(value) : 0;
var MET = 0.5;
function weakest(family, stops, moments, attempt) {
  let best2 = null;
  for (const parts of family.options) {
    const shape = parts.filter((each) => !each.timed);
    const read = (history) => shape.map((each) => safe(each.score(history, attempt)));
    const scores = /* @__PURE__ */ new Map();
    let floor = -1;
    let sum = -1;
    for (const history of stops) {
      const here = read(history);
      const low = Math.min(1, ...here);
      const all = here.reduce((total2, value) => total2 + value, 0);
      if (all > sum || all === sum && low > floor) {
        floor = low;
        sum = all;
        shape.forEach((each, index) => scores.set(each, here[index] ?? 0));
      }
    }
    for (const history of moments) {
      if (Math.min(1, ...read(history)) < MET) continue;
      for (const each of parts.filter((other) => other.timed)) {
        scores.set(each, Math.max(scores.get(each) ?? 0, safe(each.score(history, attempt))));
      }
    }
    const judged2 = parts.filter((each) => scores.has(each));
    const score = Math.min(...judged2.map((each) => scores.get(each) ?? 0));
    const say = judged2.find((each) => scores.get(each) === score)?.say;
    const total = judged2.reduce((all, each) => all + (scores.get(each) ?? 0), 0) / Math.max(1, judged2.length);
    if (say && (!best2 || score > best2.score || score === best2.score && total > best2.total)) best2 = { say, score, total };
  }
  return best2;
}
var MOVING = [
  JOINT.nose,
  JOINT.leftShoulder,
  JOINT.rightShoulder,
  JOINT.leftElbow,
  JOINT.rightElbow,
  JOINT.leftWrist,
  JOINT.rightWrist,
  JOINT.leftKnee,
  JOINT.rightKnee,
  JOINT.leftAnkle,
  JOINT.rightAnkle
];
function settled(frames, index) {
  const points = frames.map((frame) => joint(frame.image, index));
  if (points.length === 0 || points.some((point) => point.visibility < SEEN4)) return null;
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length
  };
}
function movedAway(attempt) {
  const first = attempt.slice(0, 5);
  const width = first.reduce((sum, frame) => sum + shoulderWidth(frame), 0) / Math.max(1, first.length);
  const from = MOVING.map((index) => settled(first, index));
  return attempt.map((_, at) => {
    if (width === 0) return false;
    const around = attempt.slice(Math.max(0, at - 1), at + 2);
    return MOVING.some((index, joined) => {
      const start = from[joined];
      const here = settled(around, index);
      return start && here ? Math.hypot(here.x - start.x, here.y - start.y) / width >= STILL : false;
    });
  });
}
var HELD = 0.05;
function step(from, to, width) {
  const width3d = shoulderWidth3d(from);
  return MOVING.flatMap((index) => {
    const a = joint(from.image, index);
    const b = joint(to.image, index);
    if (a.visibility < SEEN4 || b.visibility < SEEN4) return [];
    const a3 = joint(from.world, index);
    const b3 = joint(to.world, index);
    const body = width3d === 0 ? [0, 0, 0] : [(b3.x - a3.x) / width3d, (b3.y - a3.y) / width3d, (b3.z - a3.z) / width3d];
    return [(b.x - a.x) / width, (b.y - a.y) / width, ...body];
  });
}
function ends(attempt, index) {
  const frame = attempt[index];
  const next = attempt[index + 1];
  const before = attempt[index - 1];
  if (!frame || !next) return true;
  const width = shoulderWidth(frame);
  if (width === 0) return false;
  const onward = step(frame, next, width);
  const far = Math.hypot(...onward);
  if (far < HELD || !before) return far < HELD;
  const sofar = step(before, frame, width);
  if (sofar.length !== onward.length) return false;
  const along = sofar.reduce((sum, value, at) => sum + value * (onward[at] ?? 0), 0);
  return along <= 0 || far <= 0.5 * Math.hypot(...sofar);
}
var shouldersSeen = (frame) => joint(frame.image, JOINT.leftShoulder).visibility >= SEEN4 && joint(frame.image, JOINT.rightShoulder).visibility >= SEEN4 && shoulderWidth(frame) > 0;
var said = (counted, quality, peak, say) => ({
  counted,
  quality,
  peak,
  tip: say?.tip ?? null,
  part: say?.part ?? null
});
var SETTLE_MS2 = 300;
function judgeRep(move35, frames, baseline = null) {
  const attempt = frames.filter((frame) => Number.isFinite(frame.t));
  if (attempt.filter(shouldersSeen).length * 2 <= attempt.length) return said(false, 0, 0, PRACTICE_TIPS.camera);
  const moments = [];
  let history = { frames: [], baseline };
  let peak = 0;
  let thrown4 = null;
  let countedAt = null;
  for (const frame of attempt) {
    history = pushFrame(history, frame);
    moments.push(history);
    const confidence = safe(move35.detect(history));
    if (!countedAt && confidence >= ON2) {
      countedAt = history;
      if (move35.quality) thrown4 = safe(move35.quality(history));
    } else if (countedAt && move35.quality && frame.t - (latest(countedAt)?.t ?? frame.t) <= SETTLE_MS2) {
      thrown4 = Math.max(thrown4 ?? 0, safe(move35.quality(history)));
    }
    peak = Math.max(peak, confidence);
  }
  const counted = countedAt !== null;
  const quality = counted ? thrown4 ?? peak : 0;
  const family = FAMILIES[move35.id];
  const away = movedAway(attempt);
  const active = moments.filter((_, index) => away[index]);
  const stops = moments.filter((history2, index) => history2 === countedAt || away[index] && ends(attempt, index));
  if (!counted) {
    const lastSecond = recent(history, 1e3);
    if (NEEDS_STANCE.includes(move35.id) && !history.baseline) return said(false, 0, peak, PRACTICE_TIPS.stance);
    if (KICK_IDS.includes(move35.id) && !lastSecond.some(legsVisible)) return said(false, 0, peak, PRACTICE_TIPS.feet);
    if (active.length < 2) return said(false, 0, peak, PRACTICE_TIPS.still);
    const first = family?.gate?.(moments);
    if (first) return said(false, 0, peak, first);
  }
  if (!family) return said(counted, quality, peak, past(peak, ON2, 1) < STRONG ? PRACTICE_TIPS[move35.kind] : null);
  const weak = weakest(family, stops.length > 0 ? stops : moments, active.length > 0 ? active : moments, attempt);
  if (weak && weak.score < STRONG) return said(counted, quality, peak, weak.say);
  return said(counted, quality, peak, counted ? null : PRACTICE_TIPS[move35.kind]);
}
var KEYBOARD_REP = { counted: true, quality: 0.7, peak: 1, tip: null, part: null };
var NOT_THE_MOVE = [
  PRACTICE_TIPS.camera.part,
  PRACTICE_TIPS.stance.part,
  PRACTICE_TIPS.feet.part,
  PRACTICE_TIPS.still.part
];
var tip3 = (part2, line) => ({ part: part2, tip: line });
var EXTRA_TIPS = {
  roundhouse_kick: tip3("knee out first", "Lift your knee out to the side first, then swing your foot round and snap it back."),
  side_kick: tip3("push sideways", "Lift your knee, then push your foot straight out to the side until the leg is straight."),
  low_kick: tip3("low and straight", "Keep it low and quick: a straight leg to shin height, then your foot straight back."),
  elbow_strike: tip3("tight fold", "Fold your arm tight, lift the elbow to shoulder height, and swing it across your chest."),
  palm_heel: tip3("face height", "Push the heel of your open hand straight out to face height, then bring it back."),
  high_block: tip3("forearm level", "Lift one forearm level above your forehead, elbow out to the side, and hold it a beat."),
  low_block: tip3("sweep", "Start with the hand at your other shoulder, then sweep it down and out past your hip."),
  wrist_release: tip3("fold the elbow", "Hold your arm out, then fold the elbow forward so your hand comes to your shoulder.")
};
var EXTRA_NEEDS_LEGS = ["roundhouse_kick", "side_kick", "low_kick"];
function judgeExtraRep(move35, frames, baseline = null) {
  const result = judgeRep(move35, frames, baseline);
  const own = EXTRA_TIPS[move35.id];
  if (!own) return result;
  if (!result.counted && EXTRA_NEEDS_LEGS.includes(move35.id) && !frames.some(legsVisible)) {
    return { ...result, tip: PRACTICE_TIPS.feet.tip, part: PRACTICE_TIPS.feet.part };
  }
  return result.part === PRACTICE_TIPS[move35.kind].part ? { ...result, tip: own.tip, part: own.part } : result;
}
var ALL = [roundhouseKick_exports, sideKick_exports, lowKick_exports, elbowStrike_exports, palmHeel_exports, wristRelease_exports, highBlock_exports, lowBlock_exports];
var EXTRA_MOVES = ALL.map((each) => each.move);
var EXTRA_MEASURES = Object.fromEntries(
  ALL.map((each) => [each.move.id, each.measures])
);
function dojoMoveOf(id, extraMoves = EXTRA_MOVES) {
  return MOVES.get(id) ?? extraMoves.find((move35) => move35.id === id);
}
var DOJO_MEASURES = { ...MEASURES, ...EXTRA_MEASURES };
function dojoJudgeRep(move35, frames, baseline = null) {
  const result = MOVES.has(move35.id) ? judgeRep(move35, frames, baseline) : judgeExtraRep(move35, frames, baseline);
  const own = COACHING[move35.id];
  const general = result.part === PRACTICE_TIPS[move35.kind].part || !MOVES.has(move35.id) && result.part === EXTRA_TIPS[move35.id]?.part;
  if (!own || result.counted || !general) return result;
  const say = faultOf(move35.id, DOJO_MEASURES[move35.id] ?? [], frames, baseline) ?? own.whole;
  return { ...result, tip: say.tip, part: say.part };
}
function dojoTipFor(move35) {
  return COACHING[move35.id]?.whole.tip ?? (MOVES.has(move35.id) ? void 0 : EXTRA_TIPS[move35.id]?.tip) ?? PRACTICE_TIPS[move35.kind].tip;
}
function dojoPraiseFor(move35) {
  return praiseFor(move35.id);
}
var EXCELLENT_AT = 0.7;
var POINTS = { excellent: 150, good: 100, needs_work: 25 };
var LABELS2 = { excellent: "Excellent!", good: "Great!", needs_work: "Needs improvement" };
function gradeFor(counted, quality) {
  const tier = !counted ? "needs_work" : quality >= EXCELLENT_AT ? "excellent" : "good";
  return { tier, label: LABELS2[tier], points: POINTS[tier] };
}
var DOJO_REPS = 3;
var COUNT_FROM = 0.6;
var MAX_FRAMES = 400;
var LEAD_MS = 1e3;
var KEY_TIP = "Press the key shown for the move while the bar is running.";
var DOJO_DEFAULTS = {
  reps: DOJO_REPS,
  showMs: 2e3,
  againMs: 1e3,
  goMs: 3e3,
  settleMs: 300,
  resultMs: 1200,
  countFrom: COUNT_FROM,
  keyboard: false
};
var registry = (id) => dojoMoveOf(id);
var finite = (value) => Number.isFinite(value) ? clamp01(value) : 0;
function startDojo(config, nowMs, moveOf = registry) {
  const full = { ...DOJO_DEFAULTS, ...config, moves: config.moves.filter((id) => moveOf(id) !== void 0) };
  const reps = Math.max(1, Math.floor(Number.isFinite(full.reps) ? full.reps : DOJO_REPS));
  const empty = full.moves.length === 0;
  return {
    config: { ...full, reps },
    phase: empty ? "done" : "show",
    moveIndex: 0,
    repIndex: 0,
    phaseAtMs: nowMs,
    phaseMs: empty ? 0 : full.showMs,
    msLeft: empty ? 0 : full.showMs,
    history: EMPTY_HISTORY,
    frames: [],
    hit: null,
    reps: [],
    points: 0,
    last: null
  };
}
function currentMove(state, moveOf = registry) {
  const id = state.config.moves[state.moveIndex];
  return id === void 0 ? void 0 : moveOf(id);
}
function enter(state, phase, nowMs, phaseMs) {
  return { ...state, phase, phaseAtMs: nowMs, phaseMs, msLeft: phaseMs };
}
var NEAR_MISS_QUALITY = 0.6;
var SURE_FOR_EXCELLENT = 0.82;
var STRIKE_FOR_EXCELLENT = 0.58;
function gradedQuality(move35, result) {
  if (!result.counted) return 0;
  const quality = finite(result.quality);
  if (result === KEYBOARD_REP) return quality;
  if (move35.quality) return finite(quality + EXCELLENT_AT - STRIKE_FOR_EXCELLENT);
  if (quality < 0.7) return quality;
  return quality < SURE_FOR_EXCELLENT ? 0.5 + 0.2 * (quality - 0.7) / (SURE_FOR_EXCELLENT - 0.7) : 0.7 + 0.3 * (quality - SURE_FOR_EXCELLENT) / (1 - SURE_FOR_EXCELLENT);
}
function gradeRep(move35, result, reactMs = null, nearMiss = false) {
  const quality = nearMiss && result.counted ? Math.min(finite(result.quality), NEAR_MISS_QUALITY) : gradedQuality(move35, result);
  const grade = gradeFor(result.counted, quality);
  const tip4 = grade.tier === "needs_work" ? result.tip ?? dojoTipFor(move35) : grade.tier === "good" ? result.tip : null;
  return { moveId: move35.id, result, grade, quality, tip: tip4, reactMs: result.counted ? reactMs : null };
}
function gradeAttempt(move35, frames, baseline = null, countFrom = COUNT_FROM, hit = null) {
  const read = dojoJudgeRep(move35, frames, baseline);
  if (read.counted) return gradeRep(move35, read, hit?.reactMs ?? null);
  if (hit?.sure) return gradeRep(move35, { ...read, counted: true, quality: finite(hit.quality) }, hit.reactMs);
  if (hit || read.peak >= countFrom) return gradeRep(move35, { ...read, counted: true, quality: finite(hit?.quality ?? read.peak) }, hit?.reactMs ?? null, true);
  return gradeRep(move35, read);
}
function shown(state, rep, nowMs) {
  return { ...enter(state, "result", nowMs, state.config.resultMs), reps: [...state.reps, rep], points: state.points + rep.grade.points, last: rep, hit: null };
}
function judged(state, move35, nowMs) {
  const { config, frames, hit, history } = state;
  if (config.keyboard && frames.length === 0) {
    return shown(state, gradeRep(move35, { counted: false, quality: 0, peak: 0, tip: KEY_TIP, part: "key press" }), nowMs);
  }
  return shown(state, gradeAttempt(move35, frames, history.baseline, config.countFrom, hit && { ...hit, reactMs: hit.atMs - state.phaseAtMs }), nowMs);
}
function advance(state, nowMs) {
  const { config } = state;
  const sameMove = state.repIndex + 1 < config.reps;
  const moveIndex = sameMove ? state.moveIndex : state.moveIndex + 1;
  const next = { ...state, moveIndex, repIndex: sameMove ? state.repIndex + 1 : 0, frames: state.history.frames, hit: null };
  if (moveIndex >= config.moves.length) return { ...enter(next, "done", nowMs, 0), frames: [] };
  return enter(next, "show", nowMs, sameMove ? config.againMs : config.showMs);
}
function tickDojo(state, nowMs, frame, moveOf = registry) {
  if (state.phase === "done") return state;
  const move35 = currentMove(state, moveOf);
  if (!move35) return enter(state, "done", nowMs, 0);
  const fresh = frame !== null && Number.isFinite(frame.t) && frame.t > (state.history.frames.at(-1)?.t ?? -Infinity) ? frame : null;
  const history = fresh ? pushFrame(state.history, fresh) : state.history;
  const elapsed = Math.max(0, nowMs - state.phaseAtMs);
  const timed2 = { ...state, history, msLeft: Math.max(0, state.phaseMs - elapsed) };
  if (state.phase === "show") {
    const frames2 = fresh ? [...state.frames, fresh].filter((old) => fresh.t - old.t <= LEAD_MS) : state.frames;
    return elapsed >= state.phaseMs ? enter({ ...timed2, frames: frames2 }, "go", nowMs, state.config.goMs) : { ...timed2, frames: frames2 };
  }
  if (state.phase === "result") return elapsed >= state.phaseMs ? advance(timed2, nowMs) : timed2;
  const frames = fresh ? [...state.frames, fresh].slice(-MAX_FRAMES) : state.frames;
  let hit = state.hit;
  if (fresh && !hit) {
    const attempt = history.frames.filter((old) => fresh.t - old.t <= elapsed - ASK_GRACE_MS);
    const loose = move35.detectAsked && attempt.length >= 3 ? move35.detectAsked({ ...history, frames: attempt }) : 0;
    const confidence = finite(Math.max(move35.detect(history), loose));
    if (confidence >= state.config.countFrom) {
      const sure = move35.detect(history) >= 0.7;
      hit = { atMs: nowMs, quality: sure ? finite(move35.quality?.(history) ?? confidence) : confidence, sure };
    }
  }
  if (fresh && hit?.sure && hit.atMs !== nowMs) {
    const later = finite(move35.quality?.(history) ?? 0);
    if (later > hit.quality) hit = { ...hit, quality: later };
  }
  const going = { ...timed2, frames, hit };
  if (hit && nowMs - hit.atMs >= state.config.settleMs || elapsed >= state.phaseMs) return judged(going, move35, nowMs);
  return going;
}
export {
  dojoPraiseFor,
  elbowAngle,
  move as jab,
  startDojo,
  tickDojo
};
