/**
 * CYBER RANGE 2099 - GESTOR DE SOLDADOS ROBÓTICOS Y CIVILES REHENES
 * Modelos 3D de robots androides, IA enemiga, proyectiles y sistema de rehenes/civiles para rescate.
 */

class SoldierManager {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.soldiers = [];
    this.civilians = [];
    this.enemyProjectiles = [];
    this.debrisParticles = [];
    this.active = false;

    // Configuración del Nivel
    this.currentLevel = 1;
    this.soldiersKilledInLevel = 0;
    this.soldiersRequiredForNextLevel = 5;
    this.soldiersSpawnedInLevel = 0;
    this.maxConcurrentEnemies = 4;

    // Estadísticas del Jugador (Salud y Escudo)
    this.playerHealth = 100;
    this.maxHealth = 100;
    this.playerShield = 100;
    this.maxShield = 100;
    this.lastDamageTime = 0;
    this.shieldRegenDelay = 3500;

    // Puntos de spawn tácticos ampliados por todo el mapa
    this.spawnPoints = [
      { x: -18, y: 0.5, z: -25, hasCover: true },
      { x: -8,  y: 0.5, z: -35, hasCover: false },
      { x: 0,   y: 0.5, z: -28, hasCover: true },
      { x: 12,  y: 0.5, z: -32, hasCover: false },
      { x: 20,  y: 0.5, z: -22, hasCover: true },
      { x: -25, y: 0.5, z: -55, hasCover: true },
      { x: 25,  y: 0.5, z: -55, hasCover: true },
      { x: 0,   y: 0.5, z: -65, hasCover: false },
      // Plataformas elevadas para francotiradores
      { x: -15, y: 6.0, z: -40, hasCover: true, isSniperSpot: true },
      { x: 15,  y: 6.0, z: -40, hasCover: true, isSniperSpot: true },
      { x: 0,   y: 6.0, z: -70, hasCover: true, isSniperSpot: true }
    ];

    // Materiales sci-fi robóticos
    this.materials = {
      robotChassis: new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.95,
        roughness: 0.2
      }),
      robotArmorWhite: new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.8,
        roughness: 0.3
      }),
      cyclopsEyeRed: new THREE.MeshBasicMaterial({ color: 0xff0044 }),
      cyclopsEyeYellow: new THREE.MeshBasicMaterial({ color: 0xffaa00 }),
      cyclopsEyeBlue: new THREE.MeshBasicMaterial({ color: 0x00f3ff }),
      robotThruster: new THREE.MeshStandardMaterial({
        color: 0x00f3ff,
        emissive: 0x00f3ff,
        emissiveIntensity: 2.5
      }),
      robotCore: new THREE.MeshStandardMaterial({
        color: 0xff0055,
        emissive: 0xff0055,
        emissiveIntensity: 2.2
      }),
      energyShield: new THREE.MeshStandardMaterial({
        color: 0x00f3ff,
        emissive: 0x00aaff,
        emissiveIntensity: 1.4,
        transparent: true,
        opacity: 0.55
      }),
      // Materiales para Civiles Rehenes
      civilianSuit: new THREE.MeshStandardMaterial({
        color: 0xf97316, // Traje naranja de protección civil
        roughness: 0.4
      }),
      civilianHelmet: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.7,
        roughness: 0.2
      }),
      stasisCage: new THREE.MeshStandardMaterial({
        color: 0x00f3ff,
        wireframe: true,
        transparent: true,
        opacity: 0.75
      })
    };
  }

  start(level = 1) {
    this.clearAll();
    this.active = true;
    this.currentLevel = level;
    this.soldiersKilledInLevel = 0;
    this.soldiersSpawnedInLevel = 0;
    this.playerHealth = 100;
    this.playerShield = 100;

    this.applyLevelParameters();

    const initialCount = Math.min(this.maxConcurrentEnemies, this.soldiersRequiredForNextLevel);
    for (let i = 0; i < initialCount; i++) {
      this.spawnSoldier();
    }

    this.updatePlayerHUD();
  }

  stop() {
    this.active = false;
    this.clearAll();
  }

  clearAll() {
    this.soldiers.forEach(s => {
      this.scene.remove(s.group);
      if (s.aimLaserMesh) this.scene.remove(s.aimLaserMesh);
    });
    this.soldiers = [];

    this.civilians.forEach(c => {
      this.scene.remove(c.group);
      if (c.cageMesh) this.scene.remove(c.cageMesh);
    });
    this.civilians = [];

    this.enemyProjectiles.forEach(p => {
      this.scene.remove(p.mesh);
    });
    this.enemyProjectiles = [];

    this.debrisParticles.forEach(d => {
      this.scene.remove(d.mesh);
    });
    this.debrisParticles = [];
  }

  applyLevelParameters() {
    this.soldiersRequiredForNextLevel = 5 + (this.currentLevel - 1) * 3;
    this.maxConcurrentEnemies = Math.min(10, 3 + Math.floor(this.currentLevel * 0.9));
    this.aimTimeBase = Math.max(0.65, 2.2 - (this.currentLevel - 1) * 0.18);
    this.combatTimer = 0;
    this.timeDifficultyTier = 0;
  }

  // =====================================================================
  // CONSTRUCCIÓN DEL MODELO 3D DE ROBOT ANDROIDE
  // =====================================================================
  createRobotModel(type = "trooper") {
    const group = new THREE.Group();

    // 1. Torso Robótico con Placas y Turbinas
    const torsoGeo = new THREE.BoxGeometry(0.75, 0.95, 0.5);
    const torso = new THREE.Mesh(torsoGeo, this.materials.robotChassis);
    torso.position.y = 1.4;
    group.add(torso);

    // Placa pectoral blindada
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.5, 0.15), this.materials.robotArmorWhite);
    chestPlate.position.set(0, 1.55, 0.22);
    group.add(chestPlate);

    // Núcleo reactor de energía en el pecho
    const coreGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.1, 16);
    coreGeo.rotateX(Math.PI / 2);
    const core = new THREE.Mesh(coreGeo, this.materials.robotCore);
    core.position.set(0, 1.55, 0.27);
    group.add(core);

    // 2. Cabeza Robótica Mecánica con Ojo Cíclope Láser
    const headGeo = new THREE.BoxGeometry(0.44, 0.42, 0.46);
    const head = new THREE.Mesh(headGeo, this.materials.robotChassis);
    head.position.y = 2.12;
    group.add(head);

    // Hendidura del visor / sensor óptico cíclope horizontal
    const eyeGeo = new THREE.BoxGeometry(0.38, 0.08, 0.08);
    const eye = new THREE.Mesh(eyeGeo, this.materials.cyclopsEyeBlue.clone());
    eye.position.set(0, 2.12, 0.24);
    group.add(eye);

    // Antenas de radar en la cabeza
    const antGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.35, 8);
    const antL = new THREE.Mesh(antGeo, this.materials.robotArmorWhite);
    antL.position.set(-0.2, 2.45, -0.05);
    antL.rotation.z = 0.2;
    group.add(antL);

    const antR = antL.clone();
    antR.position.x = 0.2;
    antR.rotation.z = -0.2;
    group.add(antR);

    // 3. Propulsores Jet en la espalda
    const thrusterGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.4, 12);
    const jetL = new THREE.Mesh(thrusterGeo, this.materials.robotChassis);
    jetL.position.set(-0.25, 1.45, -0.32);
    group.add(jetL);

    const jetR = jetL.clone();
    jetR.position.x = 0.25;
    group.add(jetR);

    const flameL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 8), this.materials.robotThruster);
    flameL.position.set(-0.25, 1.2, -0.32);
    flameL.rotation.x = Math.PI;
    group.add(flameL);

    const flameR = flameL.clone();
    flameR.position.x = 0.25;
    group.add(flameR);

    // 4. Brazos Robóticos y Servomotores
    const armGeo = new THREE.BoxGeometry(0.18, 0.72, 0.18);
    const leftArm = new THREE.Mesh(armGeo, this.materials.robotArmorWhite);
    leftArm.position.set(-0.52, 1.3, 0.05);
    leftArm.rotation.x = -0.4;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, this.materials.robotArmorWhite);
    rightArm.position.set(0.52, 1.3, 0.05);
    rightArm.rotation.x = -0.7;
    group.add(rightArm);

    // Rifle de plasma robótico
    const gunGeo = new THREE.BoxGeometry(0.12, 0.16, 0.95);
    const gun = new THREE.Mesh(gunGeo, this.materials.robotChassis);
    gun.position.set(0.28, 1.15, 0.55);
    group.add(gun);

    // 5. Piernas Mecánicas con Servos de Rodilla
    const legGeo = new THREE.BoxGeometry(0.24, 0.95, 0.24);
    const leftLeg = new THREE.Mesh(legGeo, this.materials.robotChassis);
    leftLeg.position.set(-0.24, 0.48, 0);
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, this.materials.robotChassis);
    rightLeg.position.set(0.24, 0.48, 0);
    group.add(rightLeg);

    // 6. Escudo holográfico para unidades pesadas
    let shieldMesh = null;
    if (type === "heavy") {
      const shieldGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.06, 6);
      shieldGeo.rotateX(Math.PI / 2);
      shieldMesh = new THREE.Mesh(shieldGeo, this.materials.energyShield.clone());
      shieldMesh.position.set(0, 1.4, 0.85);
      group.add(shieldMesh);
    }

    return {
      group: group,
      head: head,
      eye: eye,
      core: core,
      shield: shieldMesh,
      flames: [flameL, flameR]
    };
  }

  // =====================================================================
  // SPAWN DE SOLDADOS ROBÓTICOS
  // =====================================================================
  spawnSoldier() {
    if (!this.active) return;
    if (this.soldiersSpawnedInLevel >= this.soldiersRequiredForNextLevel) return;
    if (this.soldiers.length >= this.maxConcurrentEnemies) return;

    const occupied = this.soldiers.map(s => s.spawnIndex);
    const available = this.spawnPoints
      .map((p, idx) => ({ ...p, index: idx }))
      .filter(p => !occupied.includes(p.index));

    if (available.length === 0) return;
    const spawn = available[Math.floor(Math.random() * available.length)];

    let type = "trooper";
    let health = 90;
    let shieldHP = 0;
    let points = 220;

    if (spawn.isSniperSpot && this.currentLevel >= 2) {
      type = "sniper";
      health = 70;
      points = 350;
    } else if (this.currentLevel >= 3 && Math.random() < 0.35) {
      type = "heavy";
      health = 180;
      shieldHP = 90;
      points = 450;
    } else if (this.currentLevel >= 2 && Math.random() < 0.4) {
      type = "elite";
      health = 125;
      points = 280;
    }

    const modelObj = this.createRobotModel(type);
    const group = modelObj.group;
    group.position.set(spawn.x, spawn.y, spawn.z);

    const aimLaserGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -1)
    ]);
    const aimLaserMat = new THREE.LineBasicMaterial({
      color: 0xffaa00,
      transparent: true,
      opacity: 0
    });
    const aimLaserMesh = new THREE.Line(aimLaserGeo, aimLaserMat);
    this.scene.add(aimLaserMesh);

    this.createSpawnBeam(group.position);

    const soldier = {
      group: group,
      modelObj: modelObj,
      spawnIndex: spawn.index,
      type: type,
      health: health,
      maxHealth: health,
      shieldHP: shieldHP,
      points: points,
      aimLaserMesh: aimLaserMesh,
      state: "COVER",
      stateTimer: THREE.MathUtils.randFloat(0.5, 1.8),
      aimDuration: (type === "sniper") ? 2.5 : this.aimTimeBase,
      aimElapsed: 0,
      hasCover: spawn.hasCover,
      baseY: spawn.y
    };

    group.traverse(child => {
      if (child.isMesh) {
        child.userData.parentSoldier = soldier;
        child.userData.isHead = (child === modelObj.head || child === modelObj.eye);
        child.userData.isShield = (child === modelObj.shield);
        child.userData.isCore = (child === modelObj.core);
      }
    });

    this.scene.add(group);
    this.soldiers.push(soldier);
    this.soldiersSpawnedInLevel++;
  }

  createSpawnBeam(pos) {
    const geo = new THREE.CylinderGeometry(0.85, 0.85, 4.0, 16);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00f3ff,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    });
    const beam = new THREE.Mesh(geo, mat);
    beam.position.set(pos.x, pos.y + 2.0, pos.z);
    this.scene.add(beam);

    const fade = () => {
      mat.opacity -= 0.08;
      if (mat.opacity <= 0) {
        this.scene.remove(beam);
        geo.dispose();
        mat.dispose();
      } else {
        requestAnimationFrame(fade);
      }
    };
    fade();
  }

  // =====================================================================
  // SISTEMA DE CIVILES REHENES (MODO HISTORIA)
  // =====================================================================
  spawnCivilian(position, id = 1) {
    const group = new THREE.Group();

    // 1. Cuerpo del Civil (Traje de protección naranja)
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.35), this.materials.civilianSuit);
    body.position.y = 1.0;
    group.add(body);

    // Casco y visor
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), this.materials.civilianHelmet);
    head.position.y = 1.62;
    group.add(head);

    // Piernas
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.25), this.materials.civilianSuit);
    legs.position.y = 0.35;
    group.add(legs);

    // 2. Jaula de Contención / Campo de Éxtasis Holográfico
    const cageGeo = new THREE.CylinderGeometry(0.9, 0.9, 2.2, 8);
    const cage = new THREE.Mesh(cageGeo, this.materials.stasisCage);
    cage.position.set(position.x, position.y + 1.1, position.z);
    this.scene.add(cage);

    group.position.copy(position);
    this.scene.add(group);

    const civilian = {
      id: id,
      group: group,
      cageMesh: cage,
      position: position.clone(),
      rescued: false,
      isEvacuating: false,
      evacTarget: new THREE.Vector3(0, 0.5, 5) // Zona de extracción
    };

    this.civilians.push(civilian);
    return civilian;
  }

  // Comprobar si el jugador está cerca de un civil para rescatarlo con [E]
  checkCivilianInteraction(playerPos) {
    for (let i = 0; i < this.civilians.length; i++) {
      const c = this.civilians[i];
      if (!c.rescued) {
        const dist = playerPos.distanceTo(c.position);
        if (dist <= 4.0) {
          return c;
        }
      }
    }
    return null;
  }

  rescueCivilian(civilian) {
    if (!civilian || civilian.rescued) return;
    civilian.rescued = true;
    civilian.isEvacuating = true;

    // Remover campo de fuerza
    if (civilian.cageMesh) {
      this.scene.remove(civilian.cageMesh);
    }

    if (window.gameAudio) {
      window.gameAudio.playCivilianRescued();
    }

    // Efecto de desvanecimiento hacia la nave de rescate
    civilian.group.position.y += 0.4;
  }

  // =====================================================================
  // COMBATE Y DAÑO
  // =====================================================================
  checkHit(raycaster, damage = 50, splashRadius = 0) {
    if (!this.active || this.soldiers.length === 0) return null;

    const intersectables = [];
    this.soldiers.forEach(s => {
      s.group.traverse(c => {
        if (c.isMesh) intersectables.push(c);
      });
    });

    const intersects = raycaster.intersectObjects(intersectables, false);

    if (intersects.length > 0) {
      const hitObj = intersects[0].object;
      const soldier = hitObj.userData.parentSoldier;

      if (soldier && this.soldiers.includes(soldier)) {
        const isHead = hitObj.userData.isHead;
        const isCore = hitObj.userData.isCore;
        const isShield = hitObj.userData.isShield;

        let actualDamage = damage;
        let isCritical = false;

        if (isHead) {
          actualDamage *= 2.4;
          isCritical = true;
        } else if (isCore) {
          actualDamage *= 1.8;
          isCritical = true;
        }

        const point = intersects[0].point;
        const result = this.damageSoldier(soldier, actualDamage, isShield, isCritical, point);

        if (splashRadius > 0) {
          this.applySplashDamage(point, splashRadius, damage * 0.7, soldier);
        }

        return {
          hit: true,
          point: point,
          destroyed: result.destroyed,
          points: result.points,
          isCritical: isCritical
        };
      }
    }

    return null;
  }

  damageSoldier(soldier, damage, isShieldHit = false, isCritical = false, hitPoint = null) {
    if (soldier.shieldHP > 0) {
      soldier.shieldHP -= damage;
      if (window.gameAudio) window.gameAudio.playShieldHit();

      if (soldier.shieldHP <= 0) {
        if (soldier.modelObj.shield) {
          soldier.modelObj.shield.visible = false;
        }
      }
      return { destroyed: false, points: 30, isCritical: false };
    }

    soldier.health -= damage;

    if (window.gameAudio) {
      window.gameAudio.playTargetHit(isCritical);
    }

    soldier.group.position.y = soldier.baseY - 0.2;
    setTimeout(() => {
      soldier.group.position.y = soldier.baseY;
    }, 120);

    if (soldier.health <= 0) {
      this.killSoldier(soldier, isCritical);
      return {
        destroyed: true,
        points: Math.round(soldier.points * (isCritical ? 1.5 : 1)),
        isCritical: isCritical
      };
    }

    return { destroyed: false, points: 20, isCritical: false };
  }

  applySplashDamage(centerPoint, radius, damage, excludeSoldier = null) {
    this.soldiers.forEach(s => {
      if (s !== excludeSoldier) {
        const dist = s.group.position.distanceTo(centerPoint);
        if (dist <= radius) {
          this.damageSoldier(s, damage * (1 - dist / radius), false, false, s.group.position);
        }
      }
    });
  }

  killSoldier(soldier, isCritical = false) {
    const idx = this.soldiers.indexOf(soldier);
    if (idx === -1) return;

    const pos = soldier.group.position.clone();
    pos.y += 1.2;

    if (soldier.aimLaserMesh) this.scene.remove(soldier.aimLaserMesh);
    this.scene.remove(soldier.group);
    this.soldiers.splice(idx, 1);

    if (window.gameAudio) {
      window.gameAudio.playTargetExplosion(isCritical);
      window.gameAudio.playRobotGlitchVoice();
    }

    this.createRobotDebris(pos);
    this.soldiersKilledInLevel++;

    setTimeout(() => {
      if (this.active && this.soldiersSpawnedInLevel < this.soldiersRequiredForNextLevel) {
        this.spawnSoldier();
      }
    }, 600);
  }

  createRobotDebris(position) {
    const count = 20;
    const geom = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.9,
      roughness: 0.2
    });

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geom, mat.clone());
      mesh.position.copy(position);

      const vel = new THREE.Vector3(
        THREE.MathUtils.randFloatSpread(8),
        THREE.MathUtils.randFloat(2, 9),
        THREE.MathUtils.randFloatSpread(8)
      );

      this.scene.add(mesh);
      this.debrisParticles.push({
        mesh: mesh,
        velocity: vel,
        life: 0.85,
        maxLife: 0.85
      });
    }
  }

  fireSoldierPlasma(soldier) {
    if (!this.active) return;

    const startPos = soldier.group.position.clone();
    startPos.y += 1.35;
    startPos.z += 0.5;

    const targetPos = this.camera.position.clone();
    targetPos.x += THREE.MathUtils.randFloatSpread(0.4);
    targetPos.y += THREE.MathUtils.randFloatSpread(0.4);

    const dir = new THREE.Vector3().subVectors(targetPos, startPos).normalize();

    const geo = new THREE.SphereGeometry(0.22, 8, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff0044,
      blending: THREE.AdditiveBlending
    });
    const plasmaMesh = new THREE.Mesh(geo, mat);
    plasmaMesh.position.copy(startPos);
    this.scene.add(plasmaMesh);

    if (window.gameAudio) {
      window.gameAudio.playEnemyFire();
    }

    this.enemyProjectiles.push({
      mesh: plasmaMesh,
      velocity: dir.multiplyScalar(22),
      damage: (soldier.type === "sniper") ? 35 : (soldier.type === "heavy") ? 25 : 16,
      life: 3.5
    });
  }

  damagePlayer(amount) {
    this.lastDamageTime = performance.now();

    if (this.playerShield > 0) {
      this.playerShield -= amount;
      if (this.playerShield < 0) {
        this.playerHealth += this.playerShield;
        this.playerShield = 0;
      }
    } else {
      this.playerHealth -= amount;
    }

    this.playerHealth = Math.max(0, this.playerHealth);
    this.playerShield = Math.max(0, this.playerShield);

    if (window.gameAudio) {
      window.gameAudio.playPlayerHurt();
    }

    const damageOverlay = document.getElementById("damage-overlay");
    if (damageOverlay) {
      damageOverlay.classList.remove("active");
      void damageOverlay.offsetWidth;
      damageOverlay.classList.add("active");
    }

    const criticalOverlay = document.getElementById("critical-overlay");
    if (criticalOverlay) {
      if (this.playerHealth <= 35 && this.playerHealth > 0) {
        criticalOverlay.classList.add("active");
      } else {
        criticalOverlay.classList.remove("active");
      }
    }

    this.updatePlayerHUD();
    return this.playerHealth <= 0;
  }

  // =====================================================================
  // ACTUALIZACIÓN POR CUADRO
  // =====================================================================
  update(delta) {
    if (!this.active) return;
    const now = performance.now();

    // Aumento continuo de dificultad por tiempo (cada 25 segundos)
    this.combatTimer = (this.combatTimer || 0) + delta;
    const tier = Math.floor(this.combatTimer / 25);
    if (tier > (this.timeDifficultyTier || 0)) {
      this.timeDifficultyTier = tier;
      this.aimTimeBase = Math.max(0.55, this.aimTimeBase - 0.12);
      this.maxConcurrentEnemies = Math.min(12, this.maxConcurrentEnemies + 1);
      if (window.game) window.game.showHitPopup(`¡REFUERZOS ENEMIGOS! OLEADA ${tier + 1}`);
      if (window.gameAudio) window.gameAudio.playRobotGlitchVoice();
      if (this.soldiers.length < this.maxConcurrentEnemies) this.spawnSoldier();
    }

    // 1. Regeneración de escudo
    if (now - this.lastDamageTime > this.shieldRegenDelay && this.playerShield < this.maxShield) {
      this.playerShield = Math.min(this.maxShield, this.playerShield + delta * 25);
      this.updatePlayerHUD();
    }

    // 2. IA de Soldados Robots
    this.soldiers.forEach(s => {
      s.group.lookAt(this.camera.position.x, s.group.position.y + 1.3, this.camera.position.z);
      s.stateTimer -= delta;

      if (s.state === "COVER") {
        if (s.hasCover) {
          s.group.position.y = THREE.MathUtils.lerp(s.group.position.y, s.baseY - 0.7, delta * 6);
        }
        s.modelObj.eye.material.color.setHex(0x00f3ff);
        if (s.aimLaserMesh) s.aimLaserMesh.material.opacity = 0;

        if (s.stateTimer <= 0) {
          s.state = "AIMING";
          s.aimElapsed = 0;
          s.stateTimer = s.aimDuration;
        }
      } else if (s.state === "AIMING") {
        s.group.position.y = THREE.MathUtils.lerp(s.group.position.y, s.baseY, delta * 8);
        s.aimElapsed += delta;
        const progress = Math.min(1.0, s.aimElapsed / s.aimDuration);

        if (progress > 0.65) {
          s.modelObj.eye.material.color.setHex(0xff0044);
        } else {
          s.modelObj.eye.material.color.setHex(0xffaa00);
        }

        if (s.aimLaserMesh) {
          const gunWorldPos = new THREE.Vector3();
          s.group.getWorldPosition(gunWorldPos);
          gunWorldPos.y += 1.35;

          const points = [gunWorldPos, this.camera.position];
          s.aimLaserMesh.geometry.setFromPoints(points);
          s.aimLaserMesh.material.color.setHex(progress > 0.65 ? 0xff0044 : 0xffaa00);
          s.aimLaserMesh.material.opacity = progress * 0.75;
        }

        if (s.stateTimer <= 0) {
          this.fireSoldierPlasma(s);
          s.state = "COVER";
          s.stateTimer = THREE.MathUtils.randFloat(1.2, 2.5);
          if (s.aimLaserMesh) s.aimLaserMesh.material.opacity = 0;
        }
      }
    });

    // 3. Proyectiles enemigos
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const p = this.enemyProjectiles[i];
      p.life -= delta;
      p.mesh.position.addScaledVector(p.velocity, delta);

      const distToPlayer = p.mesh.position.distanceTo(this.camera.position);
      if (distToPlayer < 1.0) {
        this.damagePlayer(p.damage);
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (p.life <= 0 || p.mesh.position.z > 15) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.enemyProjectiles.splice(i, 1);
      }
    }

    // 4. Civiles evacuando
    this.civilians.forEach(c => {
      if (c.isEvacuating) {
        const dir = new THREE.Vector3().subVectors(c.evacTarget, c.group.position).normalize();
        c.group.position.addScaledVector(dir, delta * 4.5);
        c.group.lookAt(c.evacTarget);

        if (c.group.position.distanceTo(c.evacTarget) < 1.5) {
          c.isEvacuating = false;
          c.group.visible = false;
        }
      } else if (c.cageMesh) {
        c.cageMesh.rotation.y += delta * 0.8;
      }
    });

    // 5. Escombros de robots destruidos
    for (let i = this.debrisParticles.length - 1; i >= 0; i--) {
      const d = this.debrisParticles[i];
      d.life -= delta;
      d.mesh.position.addScaledVector(d.velocity, delta);
      d.velocity.y -= 12 * delta;
      d.mesh.rotation.x += 4 * delta;
      d.mesh.rotation.y += 4 * delta;

      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        d.mesh.geometry.dispose();
        d.mesh.material.dispose();
        this.debrisParticles.splice(i, 1);
      }
    }
  }

  updatePlayerHUD() {
    const shieldBar = document.getElementById("shield-bar");
    const shieldVal = document.getElementById("shield-val");
    const healthBar = document.getElementById("health-bar");
    const healthVal = document.getElementById("health-val");

    if (shieldBar) shieldBar.style.width = `${(this.playerShield / this.maxShield) * 100}%`;
    if (shieldVal) shieldVal.innerText = Math.round(this.playerShield);

    if (healthBar) healthBar.style.width = `${(this.playerHealth / this.maxHealth) * 100}%`;
    if (healthVal) healthVal.innerText = Math.round(this.playerHealth);
  }

  isLevelComplete() {
    return this.soldiersKilledInLevel >= this.soldiersRequiredForNextLevel;
  }
}

window.SoldierManager = SoldierManager;
