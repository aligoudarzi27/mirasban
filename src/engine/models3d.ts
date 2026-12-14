import * as THREE from 'three';

export interface ArticulatedCharacterRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  headGroup: THREE.Group;
  heldItemMesh: THREE.Mesh;
}

export function createCharacterModel(options: {
  shirtColor: number;
  hatColor: number;
  accentColor: number;
  skinColor?: number;
  pantsColor?: number;
  isPlayer?: boolean;
}): ArticulatedCharacterRig {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: options.skinColor ?? 0xd8a882,
    roughness: 0.72,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: options.shirtColor,
    roughness: 0.85,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: options.pantsColor ?? 0x3b332b,
    roughness: 0.88,
    metalness: 0.04,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: options.hatColor,
    roughness: 0.75,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: options.accentColor,
    roughness: 0.35,
    metalness: 0.45,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e1915, roughness: 0.3 });

  // Legs (pivot at hip y = 0.72)
  const makeLeg = (xOff: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOff, 0.72, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.6, 0.24), pantsMat);
    thigh.position.y = -0.3;
    thigh.castShadow = true;
    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x261d15, roughness: 0.6 }),
    );
    boot.position.set(0, -0.65, 0.02);
    boot.castShadow = true;
    legPivot.add(thigh, boot);
    return legPivot;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  root.add(leftLeg, rightLeg);

  // Torso tunic + belt + sash
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.3), shirtMat);
  torso.position.y = 1.06;
  torso.castShadow = true;
  root.add(torso);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.32), accentMat);
  belt.position.y = 0.82;
  root.add(belt);

  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.33), accentMat);
  scarf.position.y = 1.35;
  root.add(scarf);

  // Arms (pivot at shoulder y = 1.32)
  const makeArm = (xOff: number): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOff, 1.32, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.2), shirtMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), skinMat);
    hand.position.y = -0.5;
    armPivot.add(sleeve, hand);
    return armPivot;
  };
  const leftArm = makeArm(-0.37);
  const rightArm = makeArm(0.37);

  // Held item / tool box on right hand
  const heldItemMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.2, 0.2),
    accentMat,
  );
  heldItemMesh.position.set(0, -0.55, 0.14);
  heldItemMesh.visible = Boolean(options.isPlayer);
  rightArm.add(heldItemMesh);
  root.add(leftArm, rightArm);

  // Head + Iranian traditional hat/turban + eyes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.42, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
  head.position.y = 0.21;
  head.castShadow = true;
  headGroup.add(head);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
  eyeL.position.set(-0.09, 0.24, 0.21);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.09;
  headGroup.add(eyeL, eyeR);

  // Crowned cap / turban rim
  const hatBase = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.15, 0.47), hatMat);
  hatBase.position.y = 0.44;
  hatBase.castShadow = true;
  const hatCrown = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.38), hatMat);
  hatCrown.position.y = 0.56;
  const hatBadge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.06), accentMat);
  hatBadge.position.set(0, 0.45, 0.24);
  headGroup.add(hatBase, hatCrown, hatBadge);
  root.add(headGroup);

  return {
    root,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    headGroup,
    heldItemMesh,
  };
}

// Composite Achaemenid Winged Bull (Lamassu) guardian for Gate of All Nations
export function createLamassuStatue(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xc5bba8,
    roughness: 0.78,
    metalness: 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xa48d63,
    roughness: 0.48,
    metalness: 0.25,
  });

  // Pedestal plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 2.2), stoneMat);
  plinth.position.y = 0.175;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Bull body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 1.7), stoneMat);
  body.position.set(0, 1.15, -0.05);
  body.castShadow = true;
  g.add(body);

  // 4 carved legs
  for (const lx of [-0.32, 0.32]) {
    for (const lz of [-0.65, 0.55]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.65, 0.28), stoneMat);
      leg.position.set(lx, 0.65, lz);
      leg.castShadow = true;
      g.add(leg);
    }
  }

  // Swept carved wings on sides
  for (const sx of [-0.52, 0.52]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 1.25), trimMat);
    wing.position.set(sx, 1.45, -0.25);
    wing.rotation.x = 0.18;
    wing.castShadow = true;
    g.add(wing);
  }

  // Humanoid bearded head & horned crown
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), stoneMat);
  head.position.set(0, 1.85, 0.68);
  head.castShadow = true;
  const beard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.24), trimMat);
  beard.position.set(0, 1.48, 0.82);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.35, 8), trimMat);
  crown.position.set(0, 2.25, 0.68);
  g.add(head, beard, crown);

  return g;
}

// Double-headed Achaemenid bull capital for Apadana columns
export function createBullCapital(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xd0c6b4,
    roughness: 0.7,
    metalness: 0.08,
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xb99450,
    roughness: 0.42,
    metalness: 0.45,
  });

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 0.45, 8), stoneMat);
  neck.position.y = 0.22;
  g.add(neck);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.56), stoneMat);
  saddle.position.y = 0.62;
  saddle.castShadow = true;
  g.add(saddle);

  for (const dir of [-1, 1]) {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.48, 0.48), stoneMat);
    head.position.set(dir * 0.88, 0.72, 0);
    const horns = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.44), goldTrim);
    horns.position.set(dir * 0.92, 1.0, 0);
    g.add(head, horns);
  }

  return g;
}

// Archaeological Discovery Marker
export function createDiscoveryBeacon(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 0.85 });
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xc27a4e, roughness: 0.65 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x20d4c8,
    emissive: 0x129490,
    emissiveIntensity: 0.8,
    roughness: 0.25,
    metalness: 0.3,
  });

  // Base stone ring
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.12, 12), woodMat);
  ring.position.y = 0.06;
  g.add(ring);

  // Ancient vessel / tablet relic
  const vessel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.42, 10), clayMat);
  vessel.position.y = 0.33;
  vessel.castShadow = true;
  g.add(vessel);

  // Floating survey prism
  const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glowMat);
  prism.position.y = 1.05;
  prism.name = 'beaconPrism';
  g.add(prism);

  return g;
}

// Heritage Information Plaque Stand
export function createInfoPlaqueModel(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c4732, roughness: 0.8 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc99c4a,
    roughness: 0.32,
    metalness: 0.7,
  });
  const tileMat = new THREE.MeshStandardMaterial({
    color: 0x129490,
    roughness: 0.3,
    metalness: 0.15,
  });

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 0.16), postMat);
  post.position.y = 0.5;
  post.castShadow = true;
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.1), brassMat);
  board.position.set(0, 1.05, 0);
  board.rotation.x = -0.35;
  const inset = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.11), tileMat);
  inset.position.set(0, 1.05, 0.01);
  inset.rotation.x = -0.35;

  g.add(post, board, inset);
  return g;
}

// Direct In-World Settlement Building Stations (Supply Depot, Kiln Bench, Conservation Post)
export function createBuildingStationModel(
  kind: 'storage' | 'workshop' | 'restoration_workshop',
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4b2c, roughness: 0.84 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb9aa92, roughness: 0.78 });
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xc27a4e, roughness: 0.65 });
  const accentColor =
    kind === 'storage' ? 0xd99b43 : kind === 'workshop' ? 0xe07a38 : 0x22d3ee;
  const markerMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.65,
    roughness: 0.28,
    metalness: 0.25,
  });

  if (kind === 'storage') {
    // Wooden Supply Crate + Ceramic Amphora + Canopy Posts
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 0.78), woodMat);
    crate.position.set(-0.18, 0.31, 0);
    crate.castShadow = true;
    crate.receiveShadow = true;
    const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.5, 10), stoneMat);
    sack.position.set(0.45, 0.25, 0.12);
    sack.castShadow = true;
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 10), clayMat);
    jar.position.set(-0.2, 0.84, 0);
    jar.castShadow = true;
    g.add(crate, sack, jar);
  } else if (kind === 'workshop') {
    // Brick Kiln Dome + Craft Anvil Bench
    const kilnBase = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.72, 10), clayMat);
    kilnBase.position.set(-0.22, 0.36, 0);
    kilnBase.castShadow = true;
    const kilnDome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), clayMat);
    kilnDome.position.set(-0.22, 0.72, 0);
    const ember = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.14), markerMat);
    ember.position.set(-0.22, 0.22, 0.46);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.52), woodMat);
    bench.position.set(0.48, 0.28, 0.08);
    bench.castShadow = true;
    g.add(kilnBase, kilnDome, ember, bench);
  } else {
    // Conservation & Upkeep Workbench + Scroll Tablet
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.72), woodMat);
    table.position.set(0, 0.36, 0);
    table.castShadow = true;
    table.receiveShadow = true;
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.42), stoneMat);
    tablet.position.set(-0.18, 0.76, 0);
    const toolTray = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.34), clayMat);
    toolTray.position.set(0.32, 0.78, 0.05);
    g.add(table, tablet, toolTray);
  }

  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), markerMat);
  marker.position.y = 1.48;
  marker.name = 'stationMarker';
  g.add(marker);

  return g;
}

// Persepolis Terrace Stone Sluice Gate & Hydraulic Inspection Bench
export function createEngineeringBenchModel(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xc2b8a3,
    roughness: 0.72,
    metalness: 0.08,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x6f685c,
    roughness: 0.78,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb98a3b,
    roughness: 0.35,
    metalness: 0.72,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2694ab,
    roughness: 0.18,
    metalness: 0.15,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.7,
    roughness: 0.25,
    metalness: 0.2,
  });

  // Carved Achaemenid stone pedestal base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.92), darkStoneMat);
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.56, 0.72), stoneMat);
  pedestal.position.y = 0.52;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;

  // Recessed miniature stone conduit cross-section on top of bench
  const channelRimL = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.12), darkStoneMat);
  channelRimL.position.set(0, 0.86, -0.2);
  const channelRimR = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.12), darkStoneMat);
  channelRimR.position.set(0, 0.86, 0.2);
  const waterAccent = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.05, 0.26), waterMat);
  waterAccent.position.set(0, 0.83, 0);

  // Bronze sluice axle & rotating gate wheel
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.52, 8), bronzeMat);
  axle.position.set(0.42, 0.96, 0);
  axle.rotation.x = Math.PI / 2;

  const sluiceWheelGroup = new THREE.Group();
  sluiceWheelGroup.name = 'sluiceWheel';
  sluiceWheelGroup.position.set(0.48, 0.96, 0);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 16), bronzeMat);
  rim.rotation.y = Math.PI / 2;
  const spokeA = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.04), bronzeMat);
  const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.44), bronzeMat);
  sluiceWheelGroup.add(rim, spokeA, spokeB);

  // Floating status indicator crystal
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crystalMat);
  crystal.position.set(0, 1.48, 0);
  crystal.name = 'engineeringCrystal';

  g.add(plinth, pedestal, channelRimL, channelRimR, waterAccent, axle, sluiceWheelGroup, crystal);
  return g;
}

