/**
 * CYBER RANGE 2099 - GESTOR DE ARMAS Y GRANADAS DE PLASMA
 * Sistema de armas bloqueadas (comenzando solo con la pistola), selector y física de granadas.
 */

class WeaponSystem {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // Arsenal: Solo el Blaster Alfa (id 0) está desbloqueado por defecto
    this.weapons = [
      {
        id: 0,
        name: "BLASTER ALFA",
        type: "PISTOLA DE PLASMA",
        damage: 60,
        fireRate: 220,
        maxAmmo: 15,
        currentAmmo: 15,
        reloadTime: 1100,
        auto: false,
        beamColor: 0x00f3ff,
        flashColor: 0x00f3ff,
        splashRadius: 0,
        recoilForce: 0.12,
        coreColor: 0x00f3ff,
        isMelee: false,
        pellets: 1,
        unlocked: true // Arma inicial del jugador
      },
      {
        id: 1,
        name: "FUSIL NEUTRÓN",
        type: "RÁFAGA LÁSER AUTOMÁTICA",
        damage: 35,
        fireRate: 105,
        maxAmmo: 36,
        currentAmmo: 36,
        reloadTime: 1500,
        auto: true,
        beamColor: 0xff0088,
        flashColor: 0xff00aa,
        splashRadius: 0,
        recoilForce: 0.08,
        coreColor: 0xff0088,
        isMelee: false,
        pellets: 1,
        unlocked: false
      },
      {
        id: 2,
        name: "CAÑÓN DE IONES",
        type: "IMPACTO PESADO DE ÁREA",
        damage: 190,
        fireRate: 750,
        maxAmmo: 6,
        currentAmmo: 6,
        reloadTime: 2200,
        auto: false,
        beamColor: 0xffaa00,
        flashColor: 0xffaa00,
        splashRadius: 4.5,
        recoilForce: 0.28,
        coreColor: 0xffaa00,
        isMelee: false,
        pellets: 1,
        unlocked: false
      },
      {
        id: 3,
        name: "ESCOPETA VULCANO",
        type: "DISPERSIÓN TÉRMICA",
        damage: 25,
        fireRate: 480,
        maxAmmo: 8,
        currentAmmo: 8,
        reloadTime: 1800,
        auto: false,
        beamColor: 0xff3300,
        flashColor: 0xff5500,
        splashRadius: 0,
        recoilForce: 0.24,
        coreColor: 0xff4400,
        isMelee: false,
        pellets: 6,
        spread: 0.08,
        unlocked: false
      },
      {
        id: 4,
        name: "RIFLE GAUSS",
        type: "RAILGUN ELECTROMAGNÉTICO",
        damage: 260,
        fireRate: 1100,
        maxAmmo: 4,
        currentAmmo: 4,
        reloadTime: 2400,
        auto: false,
        beamColor: 0x38bdf8,
        flashColor: 0x0284c7,
        splashRadius: 1.5,
        recoilForce: 0.35,
        coreColor: 0x00f3ff,
        isMelee: false,
        pellets: 1,
        unlocked: false
      },
      {
        id: 5,
        name: "CIBER-KATANA",
        type: "HOJA DE PLASMA CORTANTE",
        damage: 180,
        fireRate: 350,
        maxAmmo: 999,
        currentAmmo: 999,
        reloadTime: 0,
        auto: false,
        beamColor: 0x00ff88,
        flashColor: 0x00ff88,
        splashRadius: 2.5,
        recoilForce: -0.15,
        coreColor: 0x00ff88,
        isMelee: true,
        pellets: 1,
        unlocked: false
      }
    ];

    this.currentWeaponIndex = 0;
    this.lastFireTime = 0;
    this.isReloading = false;
    this.reloadStartTime = 0;

    // Granadas activas en vuelo
    this.activeGrenades = [];

    // Contenedor 3D del arma en primera persona
    this.gunGroup = new THREE.Group();
    this.camera.add(this.gunGroup);

    this.flashLight = new THREE.PointLight(0x00f3ff, 0, 10);
    this.flashLight.position.set(0.28, -0.16, -0.75);
    this.camera.add(this.flashLight);

    this.basePosition = new THREE.Vector3(0.28, -0.25, -0.55);
    this.baseRotation = new THREE.Euler(0.04, -0.06, 0.02);

    this.gunGroup.position.copy(this.basePosition);
    this.gunGroup.rotation.copy(this.baseRotation);

    this.recoilOffset = 0;
    this.recoilRotOffset = 0;
    this.swayX = 0;
    this.swayY = 0;

    this.laserTracers = [];
    this.weaponModels = [];

    this.createWeaponModels();
    this.switchWeapon(0);
  }

  createWeaponModels() {
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.25 });
    const silverMetalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.2 });

    this.weapons.forEach((w, idx) => {
      const model = new THREE.Group();
      const glowingCoreMat = new THREE.MeshStandardMaterial({
        color: w.coreColor,
        emissive: w.coreColor,
        emissiveIntensity: 2.0,
        roughness: 0.1
      });

      if (idx === 0) {
        // 0. BLASTER ALFA
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.32), darkMetalMat);
        model.add(body);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 16), silverMetalMat);
        barrel.geometry.rotateX(Math.PI / 2);
        barrel.position.set(0, 0.035, -0.1);
        model.add(barrel);
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 16), glowingCoreMat);
        core.geometry.rotateX(Math.PI / 2);
        core.position.set(0, 0.035, -0.04);
        model.add(core);
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.08), darkMetalMat);
        grip.position.set(0, -0.1, 0.06);
        grip.rotation.x = -0.3;
        model.add(grip);

      } else if (idx === 1) {
        // 1. FUSIL NEUTRÓN
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.52), darkMetalMat);
        model.add(body);
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 16), silverMetalMat);
        b1.geometry.rotateX(Math.PI / 2);
        b1.position.set(-0.022, 0.035, -0.22);
        model.add(b1);
        const b2 = b1.clone();
        b2.position.x = 0.022;
        model.add(b2);
        for (let i = 0; i < 4; i++) {
          const coil = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 24), glowingCoreMat);
          coil.position.set(0, 0.035, -0.06 - i * 0.07);
          model.add(coil);
        }
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.15, 0.08), darkMetalMat);
        grip.position.set(0, -0.11, 0.12);
        grip.rotation.x = -0.35;
        model.add(grip);

      } else if (idx === 2) {
        // 2. CAÑÓN DE IONES
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.45, 8), darkMetalMat);
        body.geometry.rotateX(Math.PI / 2);
        model.add(body);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 12, 32), glowingCoreMat);
        ring.position.set(0, 0, -0.24);
        model.add(ring);
        const ventLeft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.25), glowingCoreMat);
        ventLeft.position.set(-0.08, 0.03, -0.02);
        model.add(ventLeft);
        const ventRight = ventLeft.clone();
        ventRight.position.x = 0.08;
        model.add(ventRight);

      } else if (idx === 3) {
        // 3. ESCOPETA VULCANO
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.48), darkMetalMat);
        model.add(body);
        const barrelLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.35, 16), silverMetalMat);
        barrelLeft.geometry.rotateX(Math.PI / 2);
        barrelLeft.position.set(-0.035, 0.04, -0.2);
        model.add(barrelLeft);
        const barrelRight = barrelLeft.clone();
        barrelRight.position.x = 0.035;
        model.add(barrelRight);
        const heatVent = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.22), glowingCoreMat);
        heatVent.position.set(0, -0.04, -0.1);
        model.add(heatVent);

      } else if (idx === 4) {
        // 4. RIFLE GAUSS
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.75), darkMetalMat);
        model.add(body);
        const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.6), silverMetalMat);
        railTop.position.set(0, 0.05, -0.25);
        model.add(railTop);
        const railBottom = railTop.clone();
        railBottom.position.y = -0.02;
        model.add(railBottom);
        const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 12), glowingCoreMat);
        beamCore.geometry.rotateX(Math.PI / 2);
        beamCore.position.set(0, 0.015, -0.25);
        model.add(beamCore);

      } else {
        // 5. CIBER-KATANA
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.22, 12), darkMetalMat);
        hilt.geometry.rotateX(Math.PI / 3);
        hilt.position.set(0, -0.05, 0.08);
        model.add(hilt);
        const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 16), silverMetalMat);
        guard.geometry.rotateX(Math.PI / 3);
        guard.position.set(0, 0.02, 0.02);
        model.add(guard);
        const bladeGeo = new THREE.BoxGeometry(0.02, 0.04, 0.75);
        const blade = new THREE.Mesh(bladeGeo, glowingCoreMat);
        blade.position.set(0, 0.15, -0.32);
        blade.rotation.x = -0.3;
        model.add(blade);
      }

      model.visible = false;
      this.gunGroup.add(model);
      this.weaponModels.push(model);
    });
  }

  // Cambio de arma (solo si está desbloqueada)
  switchWeapon(index) {
    if (index < 0 || index >= this.weapons.length) return false;
    const targetW = this.weapons[index];

    // Verificar si está desbloqueada
    if (!targetW.unlocked) {
      if (window.game) {
        window.game.showHitPopup(`¡${targetW.name} BLOQUEADA! Cómprala en la Tienda [🛒]`);
      }
      if (window.gameAudio) window.gameAudio.playShieldHit();
      return false;
    }

    this.currentWeaponIndex = index;
    this.isReloading = false;

    this.weaponModels.forEach((mod, idx) => {
      mod.visible = (idx === index);
    });

    this.flashLight.color.setHex(targetW.flashColor);
    this.recoilOffset = 0.06;

    this.updateHUD();
    return true;
  }

  getCurrentWeapon() {
    return this.weapons[this.currentWeaponIndex];
  }

  canShoot() {
    const w = this.getCurrentWeapon();
    const now = performance.now();
    if (this.isReloading) return false;
    if (now - this.lastFireTime < w.fireRate) return false;
    if (!w.isMelee && w.currentAmmo <= 0) {
      this.startReload();
      return false;
    }
    return true;
  }

  shoot(targetIntersectionPoint) {
    if (!this.canShoot()) return null;

    const w = this.getCurrentWeapon();
    this.lastFireTime = performance.now();

    if (!w.isMelee) {
      w.currentAmmo--;
    }

    if (window.gameAudio) {
      if (w.id === 0 || w.id === 1) window.gameAudio.playLaserShot(w.id);
      else if (w.id === 2) window.gameAudio.playLaserShot(2);
      else if (w.id === 3) window.gameAudio.playShotgun();
      else if (w.id === 4) window.gameAudio.playRailgun();
      else if (w.id === 5) window.gameAudio.playKatanaSlash();
    }

    this.recoilOffset += w.recoilForce;
    this.recoilRotOffset += w.recoilForce * 0.45;

    if (!w.isMelee) {
      this.flashLight.intensity = (w.id === 4) ? 6.0 : 4.0;
    }

    if (w.pellets > 1) {
      for (let p = 0; p < w.pellets; p++) {
        const spreadTarget = targetIntersectionPoint.clone().add(
          new THREE.Vector3(
            THREE.MathUtils.randFloatSpread(1.8),
            THREE.MathUtils.randFloatSpread(1.8),
            0
          )
        );
        this.spawnLaserTracer(spreadTarget, w.beamColor, 0.02);
      }
    } else if (!w.isMelee) {
      this.spawnLaserTracer(targetIntersectionPoint, w.beamColor, (w.id === 4 ? 0.05 : 0.025));
    }

    this.updateHUD();

    if (!w.isMelee && w.currentAmmo === 0) {
      this.startReload();
    }

    return {
      weapon: w,
      damage: w.damage,
      splashRadius: w.splashRadius,
      isMelee: w.isMelee,
      pellets: w.pellets
    };
  }

  spawnLaserTracer(targetPoint, colorHex, radius = 0.025) {
    const muzzleWorldPos = new THREE.Vector3();
    this.gunGroup.getWorldPosition(muzzleWorldPos);
    muzzleWorldPos.y += 0.02;
    muzzleWorldPos.z -= 0.3;

    const dir = new THREE.Vector3().subVectors(targetPoint, muzzleWorldPos);
    const distance = dir.length();

    const geom = new THREE.CylinderGeometry(radius, radius, distance, 8);
    geom.rotateX(Math.PI / 2);

    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending
    });

    const beamMesh = new THREE.Mesh(geom, mat);
    beamMesh.position.copy(muzzleWorldPos).add(dir.clone().multiplyScalar(0.5));
    beamMesh.lookAt(targetPoint);

    this.scene.add(beamMesh);

    this.laserTracers.push({
      mesh: beamMesh,
      mat: mat,
      life: 0.08,
      initialLife: 0.08
    });
  }

  // Lanzar granada de plasma [G]
  throwPlasmaGrenade(originPos, forwardDir, onExplodeCallback) {
    const grenadeGeo = new THREE.SphereGeometry(0.2, 12, 12);
    const grenadeMat = new THREE.MeshStandardMaterial({
      color: 0x00ff88,
      emissive: 0x00ff88,
      emissiveIntensity: 2.5
    });

    const grenadeMesh = new THREE.Mesh(grenadeGeo, grenadeMat);
    grenadeMesh.position.copy(originPos);
    this.scene.add(grenadeMesh);

    const velocity = forwardDir.clone().multiplyScalar(22).add(new THREE.Vector3(0, 4.5, 0));

    this.activeGrenades.push({
      mesh: grenadeMesh,
      velocity: velocity,
      life: 1.3,
      onExplode: onExplodeCallback
    });

    if (window.gameAudio) window.gameAudio.playReload();
  }

  startReload() {
    const w = this.getCurrentWeapon();
    if (w.isMelee || this.isReloading || w.currentAmmo === w.maxAmmo) return;

    this.isReloading = true;
    this.reloadStartTime = performance.now();

    if (window.gameAudio) window.gameAudio.playReload();
    this.recoilRotOffset = -0.3;
  }

  update(delta, mouseDeltaX = 0, mouseDeltaY = 0) {
    const w = this.getCurrentWeapon();
    const now = performance.now();

    if (this.isReloading) {
      const elapsed = now - this.reloadStartTime;
      const progress = Math.min(1.0, elapsed / w.reloadTime);

      const reloadBar = document.getElementById("reload-bar");
      if (reloadBar) {
        reloadBar.style.width = `${progress * 100}%`;
      }

      if (progress >= 1.0) {
        w.currentAmmo = w.maxAmmo;
        this.isReloading = false;
        if (reloadBar) reloadBar.style.width = "0%";
        this.updateHUD();
      }
    }

    if (this.flashLight.intensity > 0) {
      this.flashLight.intensity = Math.max(0, this.flashLight.intensity - delta * 35);
    }

    this.recoilOffset = THREE.MathUtils.lerp(this.recoilOffset, 0, delta * 14);
    this.recoilRotOffset = THREE.MathUtils.lerp(this.recoilRotOffset, 0, delta * 12);

    this.swayX = THREE.MathUtils.lerp(this.swayX, -mouseDeltaX * 0.0003, delta * 10);
    this.swayY = THREE.MathUtils.lerp(this.swayY, mouseDeltaY * 0.0003, delta * 10);

    this.gunGroup.position.set(
      this.basePosition.x + this.swayX,
      this.basePosition.y + this.swayY,
      this.basePosition.z + this.recoilOffset
    );

    this.gunGroup.rotation.set(
      this.baseRotation.x + this.recoilRotOffset,
      this.baseRotation.y + this.swayX * 1.5,
      this.baseRotation.z + this.swayX * 0.8
    );

    // Trazadores láser
    for (let i = this.laserTracers.length - 1; i >= 0; i--) {
      const t = this.laserTracers[i];
      t.life -= delta;
      t.mat.opacity = (t.life / t.initialLife);

      if (t.life <= 0) {
        this.scene.remove(t.mesh);
        t.mesh.geometry.dispose();
        t.mat.dispose();
        this.laserTracers.splice(i, 1);
      }
    }

    // Granadas activas
    for (let i = this.activeGrenades.length - 1; i >= 0; i--) {
      const g = this.activeGrenades[i];
      g.life -= delta;
      g.mesh.position.addScaledVector(g.velocity, delta);
      g.velocity.y -= 18 * delta; // Gravedad de granada

      if (g.mesh.position.y <= 0.2) {
        g.mesh.position.y = 0.2;
        g.velocity.x *= 0.5;
        g.velocity.z *= 0.5;
        g.velocity.y *= -0.3; // Rebote
      }

      if (g.life <= 0) {
        if (g.onExplode) g.onExplode(g.mesh.position.clone());
        this.scene.remove(g.mesh);
        g.mesh.geometry.dispose();
        this.activeGrenades.splice(i, 1);
      }
    }
  }

  updateHUD() {
    const w = this.getCurrentWeapon();

    const ammoCurrentEl = document.getElementById("ammo-current");
    const ammoMaxEl = document.getElementById("ammo-max");
    const reloadHint = document.getElementById("reload-hint");

    if (ammoCurrentEl) ammoCurrentEl.innerText = w.isMelee ? "∞" : w.currentAmmo;
    if (ammoMaxEl) ammoMaxEl.innerText = w.isMelee ? "PLASMA" : w.maxAmmo;

    if (reloadHint) {
      if (w.isMelee) {
        reloadHint.classList.remove("active");
        reloadHint.innerText = "HOJA ENERGIZADA";
      } else if (w.currentAmmo === 0) {
        reloadHint.classList.add("active");
        reloadHint.innerText = "¡RECARGANDO!";
      } else {
        reloadHint.classList.remove("active");
        reloadHint.innerText = "[R] RECARGAR";
      }
    }

    for (let i = 0; i < this.weapons.length; i++) {
      const card = document.getElementById(`weapon-card-${i}`);
      const wep = this.weapons[i];
      if (card) {
        if (i === this.currentWeaponIndex) {
          card.classList.add("active");
        } else {
          card.classList.remove("active");
        }

        if (wep.unlocked) {
          card.classList.remove("locked-weapon");
        } else {
          card.classList.add("locked-weapon");
        }
      }
    }
  }
}

window.WeaponSystem = WeaponSystem;
