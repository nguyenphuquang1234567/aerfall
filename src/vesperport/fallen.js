// A fallen citizen has a torso and head plus four two-link chains. Use the
// authored limb lengths so the physical wrists and ankles match the mesh.
// The hinge planes trade shoulder twist for stability in a full collapse.
import R from '@dimforge/rapier3d-compat'
import { Vector3 as V, Quaternion as Q } from 'three'

const hinge = new V(1, 0, 0)
const group = 0x00020001 // world contacts, no internal or inter-ragdoll snags
const inv = new Q()
const rel = new Q()

// Approximate measurements are only needed for headless city simulations.
export function proportions(scale) {
  return {
    center: 1.09 * scale,
    head: 0.4 * scale,
    shoulder: 0.16 * scale,
    pelvis: 0.085 * scale,
    armY: 0.2 * scale,
    legY: -0.24 * scale,
    arm: 0.245 * scale,
    forearm: 0.224 * scale,
    thigh: 0.426 * scale,
    shin: 0.395 * scale,
  }
}

export function collapse(world, p) {
  const m = p.measurements || proportions(p.scale)
  const base = p.body
  const center = p.start.clone().setY(m.center + p.floorY)
  const velocity = new V().copy(base.linvel())
  const spin = new V().copy(base.angvel())
  base.setTranslation(center, true)
  p.col.setShape(new R.Capsule(Math.max(0.07, (m.armY - m.legY) * 0.5 - 0.075 * p.scale), 0.15 * p.scale))
  p.col.setCollisionGroups(group)
  p.col.setMass(30)
  const head = world.createCollider(
    R.ColliderDesc.ball(0.119 * p.scale)
      .setTranslation(0, m.head, 0)
      .setCollisionGroups(group)
      .setMass(5),
    base,
  )
  const links = {}
  // The same velocity field is applied to every segment, including the
  // tangential velocity from the torso's initial spin.
  function segment(key, parent, anchor, len, radius, mass, angle, lo, hi, rest) {
    radius *= p.scale
    const rot = new Q().copy(parent.rotation())
    const at = anchor.clone().applyQuaternion(rot).add(parent.translation())
    rot.multiply(new Q().setFromAxisAngle(hinge, angle))
    const jointEnd = new V(0, len * 0.5, 0)
    at.sub(jointEnd.clone().applyQuaternion(rot))
    const v = spin.clone().cross(at.clone().sub(center)).add(velocity)
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(at.x, at.y, at.z)
        .setRotation(rot)
        .setLinvel(v.x, v.y, v.z)
        .setAngvel(spin)
        .setLinearDamping(0.46)
        .setAngularDamping(2.18),
    )
    world.createCollider(
      R.ColliderDesc.capsule(Math.max(0.015, len * 0.5 - radius * 0.65), radius)
        .setMass(mass)
        .setFriction(0.88)
        .setCollisionGroups(group),
      body,
    )
    const joint = world.createImpulseJoint(
      R.JointData.revolute(anchor, jointEnd, hinge),
      parent,
      body,
      true,
    )
    joint.setContactsEnabled(false)
    joint.setLimits(lo, hi)
    joint.configureMotorPosition(rest, 5, 2.8)
    links[key] = { parent, body, angle }
    return body
  }
  for (const side of ['left', 'right']) {
    const s = side === 'left' ? 1 : -1
    const stride = Math.cos(p.phase) * s
    const arm = segment(
      side + 'UpperArm',
      base,
      new V(m.shoulder * s, m.armY, 0),
      m.arm,
      0.058,
      1.9,
      -0.18 + 0.46 * stride,
      -2.48,
      1.06,
      0.07,
    )
    segment(
      side + 'LowerArm',
      arm,
      new V(0, -m.arm / 2, 0),
      m.forearm,
      0.052,
      1.4,
      -0.74 - 0.21 * s,
      -2.22,
      0.035,
      -0.24,
    )
    const leg = segment(
      side + 'UpperLeg',
      base,
      new V(m.pelvis * s, m.legY, 0),
      m.thigh,
      0.082,
      6.6,
      -0.33 - 0.35 * stride,
      -1.75,
      0.45,
      -0.15,
    )
    segment(
      side + 'LowerLeg',
      leg,
      new V(0, -m.thigh / 2, 0),
      m.shin,
      0.068,
      4.6,
      0.51 + 0.2 * stride,
      -0.03,
      2.35,
      0.24,
    )
  }
  p.fallen = { center: m.center, head, links, list: Object.values(links) }
}

export function readJoints(p) {
  if (p.body.isSleeping() && p.fallen.atRest) return
  p.fallen.atRest = p.body.isSleeping()
  for (const link of p.fallen.list) {
    inv.copy(link.parent.rotation()).invert()
    rel.copy(link.body.rotation()).premultiply(inv)
    link.angle = 2 * Math.atan2(rel.x * Math.sign(rel.w || 1), Math.abs(rel.w))
  }
}
export function toss(p, gravity, velocity) {
  for (const { body } of p.fallen.list) {
    body.setGravityScale(gravity, true)
    if (velocity) body.setLinvel(velocity, true)
  }
  p.body.setGravityScale(gravity, true)
  if (velocity) p.body.setLinvel(velocity, true)
}
export function reassemble(world, p) {
  for (const { body } of p.fallen.list) world.removeRigidBody(body)
  world.removeCollider(p.fallen.head, true)
  p.fallen = null
  p.col.setShape(new R.Capsule(p.chest - p.radius, p.radius))
  p.col.setMass(64)
  p.col.setCollisionGroups(0xffffffff)
}
