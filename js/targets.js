/**
 * CYBER RANGE 2099 - SISTEMA DE BLANCOS HOLOGRÁFICOS (MODO PRÁCTICA)
 * Gestiona la aparición, física, movimiento dinámico, niveles y destrucción de objetos.
 */

class TargetManager {
  constructor(scene) {
    this.scene = scene;
    this.targets = [];
    this.particles = [];
    this.active = false;

    // Configuración del Nivel en Modo Práctica
    this.currentLevel = 1;
    this.targetsDestroyedInLevel = 0;
    this.targetsRequiredForNextLevel = 10;
    this.score = 0;
    this.totalKills = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;

    // Multiplicadores por nivel
    this.speedMultiplier = 1.0;
    this.maxConcurrentTargets = 7;

    // Límites espaciales de la galería de tiro (área de spawn)
    this.bounds = {
      minX: -14,
      maxX: 14,
      minY: 1.8,
      maxY: 8.5,
      minZ: -32,
      maxZ: -12
    };

    // Materiales reutilizables con brillo emisivo
    this.materials = {
      cyanWire: new THREE.MeshBasicMaterial({ color: 0x00f3ff, wireframe: true }),
      pinkWire: new THREE.MeshBasicMaterial({ color: 0xff0055, wireframe: true }),
      amberWire: new THREE.MeshBasicMaterial({ color: 0xffaa00, wireframe: true }),
      goldWire: new THREE.MeshBasicMaterial({ color: 0xffdd00, wireframe: true }),
      greenWire: new THREE.MeshBasicMaterial({ color: 0x00ff88, wireframe: true }),
      coreCyan: new THREE.MeshStandardMaterial({
        color: 0x00f3ff,
        emissive: 0x00f3ff,
        emissiveIntensity: 1.4,
        roughness: 0.2
      }),
      corePink: new THREE.MeshStandardMaterial({
        color: 0xff0055,
        emissive: 0xff0055,
        emissiveIntensity: 1.6,
        roughness: 0.2
      }),
      coreGold: new THREE.MeshStandardMaterial({
        color: 0xffaa00,
        emissive: 0xffaa00,
        emissiveIntensity: 2.0,
        roughness: 0.1
      }),
      explosiveRed: new THREE.MeshStandardMaterial({
        color: 0xff2200,
        emissive: 0xff1100,
        emissiveIntensity: 1.8
      })
    };
  }

  start(level = 1) {
    this.clearAll();
    this.active = true;
    this.currentLevel = level;
    this.targetsDestroyedInLevel = 0;
    this.applyLevelParameters();

    // Spawneo inicial de blancos
    for (let i = 0; i < this.maxConcurrentTargets; i++) {
      this.spawnTarget();
    }
  }

  stop() {
    this.active = false;
    this.clearAll();
  }

  clearAll() {
    this.targets.forEach(t => {
      this.scene.remove(t.group);
    });
    this.targets = [];

    this.particles.forEach(p => {
      this.scene.remove(p.mesh);
    });
    this.particles = [];
  }

  applyLevelParameters() {
    // Parámetros escalables de dificultad por nivel infinito
    this.targetsRequiredForNextLevel = 10 + (this.currentLevel - 1) * 4;
    this.speedMultiplier = 1.0 + (this.currentLevel - 1) * 0.35;
    this.maxConcurrentTargets = Math.min(14, 7 + Math.floor((this.currentLevel - 1) * 0.8));
    this.levelTimer = 0;
    this.timeDifficultyTier = 0;
  }

  // Generación aleatoria de tipos de blancos
  spawnTarget() {
    if (!this.active) return;

    // Probabilidades según nivel
    const rand = Math.random();
    let type = "cube";

    if (this.currentLevel >= 2 && rand < 0.28) {
      type = "drone"; // Dron rápido con movimiento zig-zag
    } else if (this.currentLevel >= 3 && rand > 0.82) {
      type = "explosive"; // Barril de plasma explosivo
    } else if (rand > 0.7) {
      type = "bonus_orb"; // Orbe dorado de alta puntuación
    } else if (rand > 0.4) {
      type = "octahedron"; // Octaedro giratorio
    } else if (this.currentLevel >= 2 && rand < 0.15) {
      type = "armored"; // Objetivo blindado (2 golpes)
    }

    const group = new THREE.Group();
    let points = 100;
    let hitPoints = 1;
    let radius = 0.9;
    let isBonus = false;
    let isExplosive = false;

    // Construcción procedural 3D según el tipo
    switch (type) {
      case "cube": {
        points = 100;
        const boxGeo = new THREE.BoxGeometry(1.3, 1.3, 1.3);
        const innerGeo = new THREE.BoxGeometry(0.8, 0.8, 0.8);
        const outer = new THREE.Mesh(boxGeo, this.materials.cyanWire);
        const inner = new THREE.Mesh(innerGeo, this.materials.coreCyan);
        group.add(outer);
        group.add(inner);
        radius = 0.9;
        break;
      }

      case "octahedron": {
        points = 150;
        const octGeo = new THREE.OctahedronGeometry(1.2, 0);
        const inGeo = new THREE.OctahedronGeometry(0.7, 0);
        const outer = new THREE.Mesh(octGeo, this.materials.pinkWire);
        const inner = new THREE.Mesh(inGeo, this.materials.corePink);
        group.add(outer);
        group.add(inner);
        radius = 0.85;
        break;
      }

      case "drone": {
        points = 250;
        // Dron futurista con anillo giroscópico y ojo LED
        const ringGeo = new THREE.TorusGeometry(0.9, 0.08, 8, 24);
        const ring = new THREE.Mesh(ringGeo, this.materials.amberWire);
        const eyeGeo = new THREE.SphereGeometry(0.45, 16, 16);
        const eye = new THREE.Mesh(eyeGeo, this.materials.coreGold);
        group.add(ring);
        group.add(eye);
        radius = 0.8;
        break;
      }

      case "bonus_orb": {
        points = 300;
        isBonus = true;
        const orbGeo = new THREE.IcosahedronGeometry(0.9, 1);
        const orb = new THREE.Mesh(orbGeo, this.materials.coreGold);
        const haloGeo = new THREE.RingGeometry(1.2, 1.35, 24);
        const halo = new THREE.Mesh(haloGeo, this.materials.goldWire);
        group.add(orb);
        group.add(halo);
        radius = 0.75;
        break;
      }

      case "armored": {
        points = 200;
        hitPoints = 2;
        const shieldGeo = new THREE.DodecahedronGeometry(1.3, 0);
        const shield = new THREE.Mesh(shieldGeo, this.materials.greenWire);
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 12), this.materials.coreCyan);
        group.add(shield);
        group.add(core);
        radius = 1.0;
        break;
      }

      case "explosive": {
        points = 180;
        isExplosive = true;
        const cylGeo = new THREE.CylinderGeometry(0.65, 0.65, 1.4, 16);
        const cyl = new THREE.Mesh(cylGeo, this.materials.explosiveRed);
        const bandGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.3, 16);
        const band = new THREE.Mesh(bandGeo, this.materials.amberWire);
        group.add(cyl);
        group.add(band);
        radius = 0.95;
        break;
      }
    }

    // Posición inicial aleatoria dentro de la galería
    const x = THREE.MathUtils.randFloat(this.bounds.minX, this.bounds.maxX);
    const y = THREE.MathUtils.randFloat(this.bounds.minY, this.bounds.maxY);
    const z = THREE.MathUtils.randFloat(this.bounds.minZ, this.bounds.maxZ);
    group.position.set(x, y, z);

    // Vector de velocidad y oscilación
    const baseSpeed = 1.8 * this.speedMultiplier;
    const vx = THREE.MathUtils.randFloatSpread(baseSpeed);
    const vy = THREE.MathUtils.randFloatSpread(baseSpeed * 0.5);

    // Marcador de datos en el grupo
    group.userData = {
      isTarget: true,
      targetType: type,
      points: points,
      hitPoints: hitPoints,
      maxHitPoints: hitPoints,
      radius: radius,
      isBonus: isBonus,
      isExplosive: isExplosive,
      velocity: new THREE.Vector3(vx, vy, 0),
      rotationSpeed: new THREE.Vector3(
        THREE.MathUtils.randFloat(-1.5, 1.5),
        THREE.MathUtils.randFloat(-2.0, 2.0),
        THREE.MathUtils.randFloat(-1.0, 1.0)
      ),
      initialY: y,
      bobOffset: Math.random() * Math.PI * 2,
      bobSpeed: THREE.MathUtils.randFloat(1.5, 3.0) * this.speedMultiplier
    };

    this.scene.add(group);
    this.targets.push(group);
  }

  // Comprobar impacto con raycasting
  checkHit(raycaster, damage = 50, splashRadius = 0) {
    if (!this.active || this.targets.length === 0) return null;

    // Colección de mallas hijas para intersectar
    const intersectableObjects = [];
    this.targets.forEach(t => {
      t.traverse(child => {
        if (child.isMesh) {
          child.userData.parentTarget = t;
          intersectableObjects.push(child);
        }
      });
    });

    const intersects = raycaster.intersectObjects(intersectableObjects, false);

    if (intersects.length > 0) {
      const hitObj = intersects[0].object;
      const targetGroup = hitObj.userData.parentTarget;

      if (targetGroup && this.targets.includes(targetGroup)) {
        const point = intersects[0].point;
        const result = this.damageTarget(targetGroup, damage, point);

        // Si el arma tiene daño de área (Cañón de Iones)
        if (splashRadius > 0) {
          this.applySplashDamage(point, splashRadius, damage * 0.8, targetGroup);
        }

        return {
          hit: true,
          point: point,
          targetGroup: targetGroup,
          destroyed: result.destroyed,
          points: result.points,
          isCritical: result.isCritical
        };
      }
    }

    return null;
  }

  damageTarget(targetGroup, damage, hitPoint) {
    const data = targetGroup.userData;
    data.hitPoints -= (damage >= 50 ? 1 : 0.5);

    // Audio de impacto
    const isCritical = data.isBonus || (hitPoint && Math.abs(hitPoint.y - targetGroup.position.y) < 0.2);
    if (window.gameAudio) {
      window.gameAudio.playTargetHit(isCritical);
    }

    // Efecto de parpadeo de daño
    targetGroup.scale.set(1.25, 1.25, 1.25);

    if (data.hitPoints <= 0) {
      // Destrucción
      const pointsEarned = data.points * (isCritical ? 1.5 : 1);
      this.destroyTarget(targetGroup, hitPoint, data.isExplosive);

      return {
        destroyed: true,
        points: Math.round(pointsEarned),
        isCritical: isCritical
      };
    } else {
      // El blanco fue dañado pero aún vive (armored)
      return {
        destroyed: false,
        points: 25,
        isCritical: false
      };
    }
  }

  // Daño de área por explosión
  applySplashDamage(centerPoint, radius, damage, excludeTarget = null) {
    this.targets.forEach(t => {
      if (t !== excludeTarget) {
        const dist = t.position.distanceTo(centerPoint);
        if (dist <= radius) {
          this.damageTarget(t, damage, t.position);
        }
      }
    });
  }

  destroyTarget(targetGroup, hitPoint = null, triggerExplosion = false) {
    const idx = this.targets.indexOf(targetGroup);
    if (idx === -1) return;

    const pos = targetGroup.position.clone();
    const data = targetGroup.userData;

    // Remover de la escena
    this.scene.remove(targetGroup);
    this.targets.splice(idx, 1);

    // Reproducir sonido de explosión
    if (window.gameAudio) {
      window.gameAudio.playTargetExplosion(data.isBonus);
    }

    // Generar partículas de desintegración poligonales
    this.createExplosionParticles(pos, data.targetType);

    // Si era barril explosivo, provoca daño a objetivos cercanos
    if (triggerExplosion) {
      this.applySplashDamage(pos, 5.5, 200, targetGroup);
    }

    this.targetsDestroyedInLevel++;
    this.totalKills++;

    // Re-spawneo continuo para mantener el ritmo
    setTimeout(() => {
      if (this.active && this.targets.length < this.maxConcurrentTargets) {
        this.spawnTarget();
      }
    }, 400);
  }

  // Sistema de partículas de fragmentación poliédrica en Three.js
  createExplosionParticles(position, type) {
    const count = 18;
    const colorHex = (type === "bonus_orb") ? 0xffdd00 :
                     (type === "octahedron") ? 0xff0055 :
                     (type === "drone") ? 0xffaa00 :
                     (type === "explosive") ? 0xff2200 : 0x00f3ff;

    const geom = new THREE.TetrahedronGeometry(0.18, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending
    });

    for (let i = 0; i < count; i++) {
      const pMesh = new THREE.Mesh(geom, mat.clone());
      pMesh.position.copy(position);

      const velocity = new THREE.Vector3(
        THREE.MathUtils.randFloatSpread(8),
        THREE.MathUtils.randFloatSpread(8),
        THREE.MathUtils.randFloatSpread(8)
      );

      this.scene.add(pMesh);
      this.particles.push({
        mesh: pMesh,
        velocity: velocity,
        life: 0.65,
        maxLife: 0.65,
        rotSpeed: THREE.MathUtils.randFloatSpread(10)
      });
    }
  }

  // Actualización por cuadro de la física y movimiento de los blancos
  update(delta) {
    if (!this.active) return;

    // Aumento de dificultad continuo cada 25 segundos
    this.levelTimer = (this.levelTimer || 0) + delta;
    const tier = Math.floor(this.levelTimer / 25);
    if (tier > (this.timeDifficultyTier || 0)) {
      this.timeDifficultyTier = tier;
      this.speedMultiplier += 0.28;
      if (window.game) window.game.showHitPopup(`¡DIFICULTAD AUMENTADA! OLEADA ${tier + 1}`);
      if (window.gameAudio) window.gameAudio.playComboChime(4);
    }

    const time = performance.now() * 0.001;

    // Actualizar objetivos activos
    this.targets.forEach(t => {
      const data = t.userData;

      // 1. Movimiento horizontal y vertical
      t.position.x += data.velocity.x * delta;
      t.position.y += data.velocity.y * delta;

      // Movimiento ondulatorio seno
      t.position.y = data.initialY + Math.sin(time * data.bobSpeed + data.bobOffset) * 0.6;

      // Rebote en los límites de la galería
      if (t.position.x < this.bounds.minX || t.position.x > this.bounds.maxX) {
        data.velocity.x *= -1;
        t.position.x = THREE.MathUtils.clamp(t.position.x, this.bounds.minX, this.bounds.maxX);
      }

      // 2. Rotación continua 3D
      t.rotation.x += data.rotationSpeed.x * delta;
      t.rotation.y += data.rotationSpeed.y * delta;
      t.rotation.z += data.rotationSpeed.z * delta;

      // 3. Regresar escala suave tras impacto
      t.scale.lerp(new THREE.Vector3(1, 1, 1), delta * 8);
    });

    // Actualizar partículas
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= delta;

      p.mesh.position.addScaledVector(p.velocity, delta);
      p.velocity.y -= 9.8 * delta * 0.5; // Gravedad leve
      p.mesh.rotation.x += p.rotSpeed * delta;
      p.mesh.rotation.y += p.rotSpeed * delta;

      // Fade out
      p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  // Comprobar si se completó el objetivo del nivel
  isLevelComplete() {
    return this.targetsDestroyedInLevel >= this.targetsRequiredForNextLevel;
  }
}

window.TargetManager = TargetManager;
