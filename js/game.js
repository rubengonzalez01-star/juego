/**
 * CYBER RANGE 2099 - MOTOR PRINCIPAL DEL JUEGO AMPLIADO (v7.0)
 * Giro 360° continuo, Biomas Dinámicos, Niveles Infinitos con Dificultad Temporal,
 * Tienda de Armas y Suministros (Granadas [G], Balas), Monedas por Racha y Panel Previo.
 */

class CyberRangeGame {
  constructor() {
    this.container = document.getElementById("game-container");
    this.canvas = document.getElementById("webgl-canvas");

    this.gameState = "LOGIN";
    this.gameMode = "PRACTICE";

    this.score = 0;
    this.highScorePractice = parseInt(localStorage.getItem("cyber_hs_practice") || "0", 10);
    this.highScoreCombat = parseInt(localStorage.getItem("cyber_hs_combat") || "0", 10);
    this.currentLevel = 1;
    this.totalKills = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;

    // Racha / Combo y Racha de Victorias
    this.combo = 0;
    this.comboTimer = 0;
    this.comboMaxDuration = 2.8;
    this.maxComboInCurrentLevel = 0;
    this.victoryStreak = 0;

    // Giro 360 grados y controles
    this.pointerLockEnabled = true;
    this.sensitivity = 1.25;
    this.isMouseDown = false;
    this.isAimingDownSights = false;

    this.mouseScreenX = window.innerWidth / 2;
    this.mouseScreenY = window.innerHeight / 2;
    this.mouseNormalized = new THREE.Vector2(0, 0);

    this.pitch = 0;
    this.yaw = 0;

    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
      jump: false,
      turnLeft: false,
      turnRight: false
    };

    this.playerVelocity = new THREE.Vector3();
    this.playerHeight = 1.8;
    this.isGrounded = true;
    this.walkCycle = 0;

    this.mapBounds = {
      minX: -48,
      maxX: 48,
      minZ: -82,
      maxZ: 12
    };

    this.collisionBoxes = [];

    // Biomas futuristas que cambian en cada nivel (progresión infinita modular)
    this.biomes = [
      {
        level: 1,
        name: "LABORATORIO CYBER NEXUS",
        sector: "SECTOR ALPHA",
        bgColor: 0x02050e,
        fogDensity: 0.016,
        gridColor: 0x00f3ff,
        floorColor: 0x050c18,
        ambientColor: 0x1e293b,
        spotColor: 0x00f3ff,
        accentColor: 0x00f3ff,
        wallNeon: 0x00f3ff,
        propType: "quantum_core"
      },
      {
        level: 2,
        name: "FORJA DE PLASMA / SECTOR TÉRMICO",
        sector: "SECTOR VULCANO",
        bgColor: 0x160404,
        fogDensity: 0.018,
        gridColor: 0xff4400,
        floorColor: 0x1a0606,
        ambientColor: 0x3d1208,
        spotColor: 0xff5500,
        accentColor: 0xff2200,
        wallNeon: 0xff4400,
        propType: "plasma_forge"
      },
      {
        level: 3,
        name: "NEO-SHINJUKU CYBERPUNK",
        sector: "AZOTEA NOCTURNA",
        bgColor: 0x0e021f,
        fogDensity: 0.016,
        gridColor: 0xff00aa,
        floorColor: 0x120524,
        ambientColor: 0x270d3e,
        spotColor: 0xff0088,
        accentColor: 0x9900ff,
        wallNeon: 0xff00aa,
        propType: "hologram_globe"
      },
      {
        level: 4,
        name: "REACTOR DE MATERIA OSCURA",
        sector: "NÚCLEO TÓXICO",
        bgColor: 0x021609,
        fogDensity: 0.019,
        gridColor: 0x00ff88,
        floorColor: 0x041a0d,
        ambientColor: 0x0d3319,
        spotColor: 0x00ff66,
        accentColor: 0x33ff00,
        wallNeon: 0x00ff88,
        propType: "antimatter_singularity"
      },
      {
        level: 5,
        name: "ESTACIÓN SOLAR HELIOS",
        sector: "ESPACIO PROFUNDO",
        bgColor: 0x020308,
        fogDensity: 0.014,
        gridColor: 0xffdd00,
        floorColor: 0x0b0d18,
        ambientColor: 0x2e2718,
        spotColor: 0xffeeaa,
        accentColor: 0x00e5ff,
        wallNeon: 0xffdd00,
        propType: "solar_satellite"
      }
    ];

    this.initThree();
    this.buildExpandedMap();

    // Gestores
    this.profileManager = new ProfileManager();
    this.weaponSystem = new WeaponSystem(this.scene, this.camera);
    this.shopManager = new ShopManager(this, this.weaponSystem);
    this.targetManager = new TargetManager(this.scene);
    this.soldierManager = new SoldierManager(this.scene, this.camera);
    this.storyManager = new StoryModeManager(this, this.soldierManager);

    this.raycaster = new THREE.Raycaster();
    this.clock = new THREE.Clock();

    this.setupEventListeners();
    this.setupLoginGate();
    this.profileManager.updateUI();

    this.applyEnvironmentTheme(1);

    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x02050e);
    this.scene.fog = new THREE.FogExp2(0x02050e, 0.016);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 350);
    this.camera.position.set(0, this.playerHeight, 0);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;

    this.ambientLight = new THREE.AmbientLight(0x1e293b, 1.4);
    this.scene.add(this.ambientLight);

    this.mainSpot = new THREE.SpotLight(0x00f3ff, 2.6, 95, Math.PI / 3, 0.5, 1);
    this.mainSpot.position.set(0, 22, -20);
    this.scene.add(this.mainSpot);

    this.pinkLight = new THREE.PointLight(0xff0055, 2.2, 75);
    this.pinkLight.position.set(0, 14, -60);
    this.scene.add(this.pinkLight);

    window.addEventListener("resize", () => this.onWindowResize());
  }

  buildExpandedMap() {
    this.mapGroup = new THREE.Group();

    const floorGeo = new THREE.PlaneGeometry(110, 110);
    floorGeo.rotateX(-Math.PI / 2);
    this.floorMat = new THREE.MeshStandardMaterial({ color: 0x050c18, metalness: 0.9, roughness: 0.18 });
    const floor = new THREE.Mesh(floorGeo, this.floorMat);
    floor.position.set(0, 0, -35);
    this.mapGroup.add(floor);

    this.gridHelper = new THREE.GridHelper(110, 55, 0x00f3ff, 0x082040);
    this.gridHelper.position.set(0, 0.02, -35);
    this.mapGroup.add(this.gridHelper);

    this.wallMat = new THREE.MeshStandardMaterial({ color: 0x08111e, metalness: 0.85, roughness: 0.25 });

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(110, 18), this.wallMat);
    backWall.position.set(0, 9, -90);
    this.mapGroup.add(backWall);

    const frontWall = new THREE.Mesh(new THREE.PlaneGeometry(110, 18), this.wallMat);
    frontWall.position.set(0, 9, 20);
    frontWall.rotation.y = Math.PI;
    this.mapGroup.add(frontWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(110, 18), this.wallMat);
    leftWall.position.set(-55, 9, -35);
    leftWall.rotation.y = Math.PI / 2;
    this.mapGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(110, 18), this.wallMat);
    rightWall.position.set(55, 9, -35);
    rightWall.rotation.y = -Math.PI / 2;
    this.mapGroup.add(rightWall);

    this.neonWallStripeMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff });
    for (let i = 0; i < 10; i++) {
      const zPos = 10 - i * 10;
      const colL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 18, 0.4), this.neonWallStripeMat);
      colL.position.set(-54.8, 9, zPos);
      this.mapGroup.add(colL);

      const colR = colL.clone();
      colR.position.x = 54.8;
      this.mapGroup.add(colR);
    }

    const crateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
    const crateLocations = [
      { x: -16, z: -25, w: 4, h: 2.5, d: 8, rot: 0.2 },
      { x: 18, z: -30, w: 4, h: 2.5, d: 6, rot: -0.3 },
      { x: -28, z: -50, w: 5, h: 3.0, d: 5, rot: 0 },
      { x: 26, z: -52, w: 4, h: 2.8, d: 7, rot: 0.4 },
      { x: 0, z: -42, w: 6, h: 1.4, d: 1.2, rot: 0 },
      { x: -10, z: -68, w: 4, h: 2.5, d: 4, rot: 0.5 },
      { x: 12, z: -70, w: 5, h: 2.5, d: 4, rot: -0.2 }
    ];

    crateLocations.forEach(c => {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), crateMat);
      crate.position.set(c.x, c.h / 2, c.z);
      crate.rotation.y = c.rot;
      this.mapGroup.add(crate);

      const edge = new THREE.Mesh(new THREE.BoxGeometry(c.w + 0.05, 0.08, c.d + 0.05), this.neonWallStripeMat);
      edge.position.set(c.x, c.h, c.z);
      edge.rotation.y = c.rot;
      this.mapGroup.add(edge);

      this.collisionBoxes.push({
        minX: c.x - c.w / 2 - 0.5,
        maxX: c.x + c.w / 2 + 0.5,
        minZ: c.z - c.d / 2 - 0.5,
        maxZ: c.z + c.d / 2 + 0.5
      });
    });

    [-18, 18].forEach(x => {
      const platform = new THREE.Mesh(new THREE.BoxGeometry(8, 0.4, 12), crateMat);
      platform.position.set(x, 5.0, -45);
      this.mapGroup.add(platform);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(8, 1.0, 0.1), this.neonWallStripeMat);
      rail.position.set(x, 5.7, -39);
      this.mapGroup.add(rail);

      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 5, 8), crateMat);
      p1.position.set(x - 3.5, 2.5, -45);
      this.mapGroup.add(p1);

      const p2 = p1.clone();
      p2.position.x = x + 3.5;
      this.mapGroup.add(p2);
    });

    const evacPad = new THREE.Mesh(
      new THREE.CylinderGeometry(6, 6, 0.15, 32),
      new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.8, roughness: 0.2 })
    );
    evacPad.position.set(0, 0.08, 6);
    this.mapGroup.add(evacPad);

    const evacRingGeo = new THREE.RingGeometry(5.2, 5.6, 32);
    evacRingGeo.rotateX(-Math.PI / 2);
    const evacRing = new THREE.Mesh(evacRingGeo, new THREE.MeshBasicMaterial({ color: 0x00ff88 }));
    evacRing.position.set(0, 0.18, 6);
    this.mapGroup.add(evacRing);

    const shuttleGroup = new THREE.Group();
    const sBody = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6.5, 6), crateMat);
    sBody.rotation.x = -Math.PI / 2;
    sBody.position.set(0, 2.2, 6);
    shuttleGroup.add(sBody);
    this.mapGroup.add(shuttleGroup);

    this.biomePropGroup = new THREE.Group();
    this.biomePropGroup.position.set(0, 5, -50);
    this.mapGroup.add(this.biomePropGroup);

    const partGeo = new THREE.BufferGeometry();
    const count = 300;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      pos[i] = THREE.MathUtils.randFloatSpread(90);
      pos[i + 1] = THREE.MathUtils.randFloat(0.5, 14);
      pos[i + 2] = THREE.MathUtils.randFloat(-85, 15);
    }
    partGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.partMat = new THREE.PointsMaterial({
      color: 0x00f3ff,
      size: 0.15,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending
    });
    this.ambientParticles = new THREE.Points(partGeo, this.partMat);
    this.mapGroup.add(this.ambientParticles);

    this.scene.add(this.mapGroup);
  }

  applyEnvironmentTheme(level = 1) {
    // Ciclo infinito entre los biomas disponibles
    const biomeIndex = (level - 1) % this.biomes.length;
    const biome = this.biomes[biomeIndex];

    this.scene.background.setHex(biome.bgColor);
    this.scene.fog.color.setHex(biome.bgColor);
    this.scene.fog.density = biome.fogDensity;

    this.ambientLight.color.setHex(biome.ambientColor);
    this.mainSpot.color.setHex(biome.spotColor);
    this.pinkLight.color.setHex(biome.accentColor);

    if (this.floorMat) this.floorMat.color.setHex(biome.floorColor);
    if (this.wallMat) this.wallMat.color.setHex(biome.bgColor);
    if (this.neonWallStripeMat) this.neonWallStripeMat.color.setHex(biome.wallNeon);
    if (this.partMat) this.partMat.color.setHex(biome.gridColor);

    if (this.gridHelper) {
      this.mapGroup.remove(this.gridHelper);
      this.gridHelper.geometry.dispose();
      this.gridHelper = new THREE.GridHelper(110, 55, biome.gridColor, 0x111625);
      this.gridHelper.position.set(0, 0.02, -35);
      this.mapGroup.add(this.gridHelper);
    }

    while (this.biomePropGroup.children.length > 0) {
      const obj = this.biomePropGroup.children[0];
      this.biomePropGroup.remove(obj);
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    }

    if (biome.propType === "quantum_core") {
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(3.5, 0),
        new THREE.MeshStandardMaterial({ color: 0x00f3ff, emissive: 0x00f3ff, emissiveIntensity: 2.2, wireframe: true })
      );
      this.biomePropGroup.add(core);
    } else if (biome.propType === "plasma_forge") {
      const forge = new THREE.Mesh(
        new THREE.CylinderGeometry(3.8, 4.5, 4.0, 16),
        new THREE.MeshStandardMaterial({ color: 0xff3300, emissive: 0xff2200, emissiveIntensity: 2.5 })
      );
      this.biomePropGroup.add(forge);
    } else if (biome.propType === "hologram_globe") {
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(3.8, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0xff00aa, wireframe: true })
      );
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(4.8, 5.2, 32),
        new THREE.MeshBasicMaterial({ color: 0x00f3ff, side: THREE.DoubleSide })
      );
      ring.rotation.x = Math.PI / 3;
      this.biomePropGroup.add(globe);
      this.biomePropGroup.add(ring);
    } else if (biome.propType === "antimatter_singularity") {
      const singularity = new THREE.Mesh(
        new THREE.IcosahedronGeometry(3.2, 1),
        new THREE.MeshStandardMaterial({ color: 0x00ff88, emissive: 0x00ff66, emissiveIntensity: 2.5 })
      );
      this.biomePropGroup.add(singularity);
    } else {
      const sat = new THREE.Mesh(
        new THREE.TorusGeometry(3.5, 0.4, 16, 32),
        new THREE.MeshStandardMaterial({ color: 0xffdd00, emissive: 0xffaa00, emissiveIntensity: 2.0 })
      );
      this.biomePropGroup.add(sat);
    }

    const hudBiomeName = document.getElementById("hud-biome-name");
    const hudBiomeSub = document.getElementById("hud-biome-sub");
    if (hudBiomeName) hudBiomeName.innerText = biome.name;
    if (hudBiomeSub) hudBiomeSub.innerText = `${biome.sector} (NIVEL ${level})`;

    this.showSectorBanner(biome.name, biome.sector);
  }

  showSectorBanner(name, sector) {
    const banner = document.getElementById("hud-alert-banner");
    const bannerText = document.getElementById("hud-alert-text");
    if (banner && bannerText) {
      bannerText.innerText = `¡SECTOR MODIFICADO: ${name}!`;
      banner.classList.remove("hidden");
      setTimeout(() => banner.classList.add("hidden"), 3000);
    }
  }

  setupLoginGate() {
    const loginGate = document.getElementById("initial-login-gate");
    const btnEnter = document.getElementById("btn-initial-login");
    const nameInput = document.getElementById("initial-agent-name");

    if (nameInput) nameInput.value = this.profileManager.profile.name;

    document.querySelectorAll(".initial-avatar-opt").forEach(opt => {
      opt.addEventListener("click", () => {
        document.querySelectorAll(".initial-avatar-opt").forEach(o => o.classList.remove("selected"));
        opt.classList.add("selected");
      });
    });

    if (btnEnter) {
      btnEnter.addEventListener("click", () => {
        const val = nameInput ? nameInput.value : "";
        const selAvatar = document.querySelector(".initial-avatar-opt.selected");
        const av = selAvatar ? selAvatar.getAttribute("data-avatar") : "⚡";
        const avClass = selAvatar ? selAvatar.getAttribute("data-class") : "avatar-soldier";

        this.profileManager.updateOperative(val, av, avClass);
        this.profileManager.hasAuthenticatedThisSession = true;

        if (window.gameAudio) {
          window.gameAudio.init();
          window.gameAudio.resume();
          window.gameAudio.playLevelUp();
        }

        if (loginGate) loginGate.classList.add("hidden");
        this.profileManager.showWelcomeModal();
      });
    }

    const btnLogout = document.getElementById("btn-logout-gate");
    if (btnLogout) {
      btnLogout.addEventListener("click", () => {
        this.profileManager.showLoginScreen();
      });
    }
  }

  setupEventListeners() {
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if (k === "w") this.keys.forward = true;
      if (k === "s") this.keys.backward = true;
      if (k === "a") this.keys.left = true;
      if (k === "d") this.keys.right = true;
      if (e.key === "Shift") this.keys.sprint = true;

      // Giro 360 con teclado
      if (k === "q" || e.key === "ArrowLeft") this.keys.turnLeft = true;
      if (e.key === "ArrowRight" || k === "z") this.keys.turnRight = true;

      if (e.key === " " && this.isGrounded) {
        this.playerVelocity.y = 7.5;
        this.isGrounded = false;
      }

      // Tecla [E]: Rescatar civil
      if (k === "e" && this.gameState === "PLAYING") {
        this.interactCivilianRescue();
      }

      // Tecla [G]: Lanzar granada de plasma
      if (k === "g" && this.gameState === "PLAYING") {
        this.throwGrenade();
      }

      // Tecla [B]: Abrir tienda de suministros
      if (k === "b") {
        if (this.shopManager) this.shopManager.openShopModal();
      }

      // Teclas 1 al 6: Selección de arma
      if (k >= "1" && k <= "6") {
        this.weaponSystem.switchWeapon(parseInt(k, 10) - 1);
      }

      if (k === "r") this.weaponSystem.startReload();
      if (k === "p" || e.key === "Escape") this.togglePause();
      if (k === "l") this.togglePointerLock();
    });

    window.addEventListener("keyup", (e) => {
      const k = e.key.toLowerCase();
      if (k === "w") this.keys.forward = false;
      if (k === "s") this.keys.backward = false;
      if (k === "a") this.keys.left = false;
      if (k === "d") this.keys.right = false;
      if (e.key === "Shift") this.keys.sprint = false;
      if (k === "q" || e.key === "ArrowLeft") this.keys.turnLeft = false;
      if (e.key === "ArrowRight" || k === "z") this.keys.turnRight = false;
    });

    // Giro 360 con Ratón
    window.addEventListener("mousemove", (e) => {
      if (this.pointerLockEnabled && document.pointerLockElement === this.canvas) {
        this.yaw -= e.movementX * 0.0022 * this.sensitivity;
        this.pitch -= e.movementY * 0.0022 * this.sensitivity;
        this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
        this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
      } else {
        this.mouseScreenX = e.clientX;
        this.mouseScreenY = e.clientY;

        const crosshair = document.getElementById("crosshair-wrapper");
        if (crosshair) {
          crosshair.style.left = `${this.mouseScreenX}px`;
          crosshair.style.top = `${this.mouseScreenY}px`;
        }

        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = -(e.clientY / window.innerHeight) * 2 + 1;
        this.mouseNormalized.set(nx, ny);
      }
    });

    this.canvas.addEventListener("click", () => {
      if (this.gameState === "PLAYING" && this.pointerLockEnabled && document.pointerLockElement !== this.canvas) {
        this.canvas.requestPointerLock();
      }
    });

    window.addEventListener("click", (e) => {
      if (this.gameState === "PLAYING" && this.pointerLockEnabled && document.pointerLockElement !== this.canvas) {
        if (!e.target.closest("button") && !e.target.closest(".weapon-card") && !e.target.closest("input")) {
          this.canvas.requestPointerLock();
        }
      }
    });

    window.addEventListener("mousedown", (e) => {
      if (this.gameState !== "PLAYING") return;
      if (e.button === 0) {
        this.isMouseDown = true;
        this.fireCurrentWeapon();
      } else if (e.button === 2) {
        e.preventDefault();
        this.setADS(true);
      }
    });

    window.addEventListener("mouseup", (e) => {
      if (e.button === 0) this.isMouseDown = false;
      else if (e.button === 2) {
        e.preventDefault();
        this.setADS(false);
      }
    });

    window.addEventListener("contextmenu", (e) => e.preventDefault());

    // Botones de Modos en Menú
    document.getElementById("btn-start-practice").addEventListener("click", () => this.startGame("PRACTICE"));
    document.getElementById("btn-start-combat").addEventListener("click", () => this.startGame("COMBAT"));
    document.getElementById("btn-start-story").addEventListener("click", () => this.startGame("STORY"));

    document.getElementById("btn-enter-operations").addEventListener("click", () => {
      document.getElementById("welcome-modal").classList.add("hidden");
      document.getElementById("main-menu").classList.remove("hidden");
    });

    // Subida de nivel: Opción 1 -> Continuar de inmediato
    document.getElementById("btn-next-level").addEventListener("click", () => {
      this.advanceToNextLevel();
    });

    // Subida de nivel: Opción 2 -> Abrir Tienda antes de comenzar
    const btnShopLevelUp = document.getElementById("btn-open-shop-levelup");
    if (btnShopLevelUp) {
      btnShopLevelUp.addEventListener("click", () => {
        document.getElementById("levelup-modal").classList.add("hidden");
        this.shopManager.openShopModal();
      });
    }

    // Botón de tienda en HUD
    const btnShopQuick = document.getElementById("btn-shop-quick");
    if (btnShopQuick) {
      btnShopQuick.addEventListener("click", () => {
        this.shopManager.openShopModal();
      });
    }

    // Botón de tienda en Menú Principal
    const btnMenuShop = document.getElementById("btn-menu-shop");
    if (btnMenuShop) {
      btnMenuShop.addEventListener("click", () => {
        this.shopManager.openShopModal();
      });
    }

    // Botón de tienda en Menú de Pausa
    const btnPauseShop = document.getElementById("btn-pause-shop");
    if (btnPauseShop) {
      btnPauseShop.addEventListener("click", () => {
        this.shopManager.openShopModal();
      });
    }

    // Botones de la Tienda de Suministros
    document.getElementById("btn-close-shop").addEventListener("click", () => {
      this.shopManager.closeShopModal();
      if (this.gameState === "LEVEL_UP") {
        document.getElementById("levelup-modal").classList.remove("hidden");
      } else if (this.gameState === "PAUSED") {
        document.getElementById("pause-modal").classList.remove("hidden");
      }
    });

    document.getElementById("btn-shop-deploy").addEventListener("click", () => {
      this.shopManager.closeShopModal();
      this.advanceToNextLevel();
    });

    // Compras en Tienda
    document.getElementById("btn-buy-w1").addEventListener("click", () => this.shopManager.buyWeapon(1, 250));
    document.getElementById("btn-buy-w2").addEventListener("click", () => this.shopManager.buyWeapon(2, 650));
    document.getElementById("btn-buy-w3").addEventListener("click", () => this.shopManager.buyWeapon(3, 400));
    document.getElementById("btn-buy-w4").addEventListener("click", () => this.shopManager.buyWeapon(4, 900));
    document.getElementById("btn-buy-w5").addEventListener("click", () => this.shopManager.buyWeapon(5, 1200));

    document.getElementById("btn-buy-grenades").addEventListener("click", () => this.shopManager.buyGrenades(150));
    document.getElementById("btn-buy-medkit").addEventListener("click", () => this.shopManager.buyHealthPack(80));
    document.getElementById("btn-buy-shield").addEventListener("click", () => this.shopManager.buyShieldOvercharge(120));
    document.getElementById("btn-buy-ammo").addEventListener("click", () => this.shopManager.buyAmmoUpgrade(140));

    document.getElementById("btn-next-mission").addEventListener("click", () => {
      this.storyManager.advanceNextMission();
    });

    document.getElementById("btn-resume").addEventListener("click", () => this.togglePause());
    document.getElementById("btn-restart").addEventListener("click", () => this.startGame(this.gameMode));
    document.getElementById("btn-exit-menu").addEventListener("click", () => this.showMainMenu());
    document.getElementById("btn-retry").addEventListener("click", () => this.startGame(this.gameMode));
    document.getElementById("btn-gameover-menu").addEventListener("click", () => this.showMainMenu());

    document.getElementById("btn-pause-quick").addEventListener("click", () => this.togglePause());
    document.getElementById("btn-sound-quick").addEventListener("click", () => {
      if (window.gameAudio) {
        const act = window.gameAudio.toggleMute();
        document.getElementById("btn-sound-quick").innerText = act ? "🔊" : "🔇";
      }
    });
    document.getElementById("btn-music-quick").addEventListener("click", () => {
      if (window.gameAudio) {
        const act = window.gameAudio.toggleBackgroundMusic();
        document.getElementById("btn-music-quick").innerText = act ? "🎵" : "🔇";
      }
    });

    for (let i = 0; i < 6; i++) {
      const card = document.getElementById(`weapon-card-${i}`);
      if (card) {
        card.addEventListener("click", () => this.weaponSystem.switchWeapon(i));
      }
    }

    const btnAimToggle = document.getElementById("btn-toggle-aimmode");
    if (btnAimToggle) btnAimToggle.addEventListener("click", () => this.togglePointerLock());

    const btnPauseAim = document.getElementById("btn-pause-toggle-aim");
    if (btnPauseAim) btnPauseAim.addEventListener("click", () => this.togglePointerLock());

    const sliderSens = document.getElementById("slider-sensitivity");
    if (sliderSens) {
      sliderSens.addEventListener("input", (e) => {
        this.sensitivity = parseFloat(e.target.value);
        document.getElementById("sensitivity-value").innerText = `${this.sensitivity}x`;
      });
    }
  }

  togglePointerLock() {
    this.pointerLockEnabled = !this.pointerLockEnabled;
    const label = document.getElementById("aimmode-label");
    const crosshair = document.getElementById("crosshair-wrapper");

    if (this.pointerLockEnabled) {
      if (label) label.innerText = "Giro 360 FPS Bloqueado [L]";
      if (this.gameState === "PLAYING") this.canvas.requestPointerLock();
      if (crosshair) {
        crosshair.style.left = "50%";
        crosshair.style.top = "50%";
      }
    } else {
      if (label) label.innerText = "Puntero Libre con Teclas 360 [Q/Z]";
      if (document.exitPointerLock) document.exitPointerLock();
    }
  }

  setADS(enable) {
    this.isAimingDownSights = enable;
    this.camera.fov = enable ? 40 : 75;
    this.camera.updateProjectionMatrix();

    const crosshair = document.getElementById("crosshair-wrapper");
    if (crosshair) crosshair.classList.toggle("ads-active", enable);
  }

  // Lanzar granada táctica [G]
  throwGrenade() {
    if (!this.shopManager || this.shopManager.data.grenades <= 0) {
      this.showHitPopup("¡SIN GRANADAS! Cómpralas en la Tienda [🛒]");
      if (window.gameAudio) window.gameAudio.playShieldHit();
      return;
    }

    this.shopManager.data.grenades--;
    this.shopManager.saveShopData();

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    const origin = this.camera.position.clone().add(forward.clone().multiplyScalar(0.7));

    this.weaponSystem.throwPlasmaGrenade(origin, forward, (pos) => {
      if (window.gameAudio) window.gameAudio.playTargetExplosion(true);
      this.showHitPopup("¡IMPACTO DE GRANADA DE PLASMA! 💥");

      if (this.gameMode === "PRACTICE") {
        this.targetManager.applySplashDamage(pos, 7.5, 280);
      } else {
        this.soldierManager.applySplashDamage(pos, 7.5, 280);
      }

      this.pitch += 0.08;
    });

    this.updateHUD();
  }

  startGame(mode = "PRACTICE") {
    if (window.gameAudio) {
      window.gameAudio.init();
      window.gameAudio.resume();
      window.gameAudio.startBackgroundMusic();
    }

    this.gameState = "PLAYING";
    this.gameMode = mode;
    this.currentLevel = 1;
    this.score = 0;
    this.totalKills = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxComboInCurrentLevel = 0;
    this.victoryStreak = 0;

    this.camera.position.set(0, this.playerHeight, 0);
    this.playerVelocity.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.camera.rotation.set(0, 0, 0);

    document.getElementById("initial-login-gate").classList.add("hidden");
    document.getElementById("main-menu").classList.add("hidden");
    document.getElementById("levelup-modal").classList.add("hidden");
    document.getElementById("pause-modal").classList.add("hidden");
    document.getElementById("gameover-modal").classList.add("hidden");
    document.getElementById("mission-complete-modal").classList.add("hidden");
    document.getElementById("shop-modal").classList.add("hidden");
    document.getElementById("hud").classList.remove("hidden");

    this.applyEnvironmentTheme(1);

    const hudModeName = document.getElementById("hud-mode-name");
    const hudModeBadge = document.getElementById("hud-mode-badge");
    const playerStatusPanel = document.getElementById("player-status-panel");
    const targetLabel = document.getElementById("hud-target-label");
    const storyTracker = document.getElementById("story-tracker-panel");

    if (mode === "PRACTICE") {
      hudModeName.innerText = "PRÁCTICA";
      hudModeName.className = "hud-value neon-cyan";
      hudModeBadge.innerText = "BLANCOS INFINITOS";
      playerStatusPanel.classList.add("hidden");
      if (storyTracker) storyTracker.classList.add("hidden");
      targetLabel.innerText = "BLANCOS RESTANTES";

      this.soldierManager.stop();
      this.storyManager.stop();
      this.targetManager.start(this.currentLevel);
    } else if (mode === "COMBAT") {
      hudModeName.innerText = "COMBATE";
      hudModeName.className = "hud-value neon-pink";
      hudModeBadge.innerText = "ROBOTS INFINITOS";
      playerStatusPanel.classList.remove("hidden");
      if (storyTracker) storyTracker.classList.add("hidden");
      targetLabel.innerText = "ROBOTS RESTANTES";

      this.targetManager.stop();
      this.storyManager.stop();
      this.soldierManager.start(this.currentLevel);
    } else {
      hudModeName.innerText = "HISTORIA";
      hudModeName.className = "hud-value neon-amber";
      hudModeBadge.innerText = "CAMPAÑA INFINITA";
      playerStatusPanel.classList.remove("hidden");
      targetLabel.innerText = "OBJETIVOS DE MISIÓN";

      this.targetManager.stop();
      this.storyManager.startMission(0);
    }

    // Comenzar con la pistola (id 0)
    this.weaponSystem.switchWeapon(0);
    this.updateHUD();

    if (this.pointerLockEnabled) {
      this.canvas.requestPointerLock();
    }
  }

  interactCivilianRescue() {
    const civ = this.soldierManager.checkCivilianInteraction(this.camera.position);
    if (civ) {
      this.soldierManager.rescueCivilian(civ);
      this.score += 500;
      this.showHitPopup("¡CIVIL RESCATADO! +500 PTS");

      if (this.gameMode === "STORY") {
        this.storyManager.onCivilianRescued();
      } else if (this.profileManager) {
        this.profileManager.addRescuedCivilian();
      }
      this.updateHUD();
    }
  }

  fireCurrentWeapon() {
    if (this.gameState !== "PLAYING") return;

    let screenRayPos = this.mouseNormalized;
    if (this.pointerLockEnabled && document.pointerLockElement === this.canvas) {
      screenRayPos = new THREE.Vector2(0, 0);
    }

    this.raycaster.setFromCamera(screenRayPos, this.camera);

    const defaultDist = 60;
    const defaultImpactPoint = this.camera.position.clone().add(
      this.raycaster.ray.direction.clone().multiplyScalar(defaultDist)
    );

    const shotData = this.weaponSystem.shoot(defaultImpactPoint);
    if (!shotData) return;

    this.shotsFired++;

    let hitResult = null;
    if (this.gameMode === "PRACTICE") {
      hitResult = this.targetManager.checkHit(this.raycaster, shotData.damage, shotData.splashRadius);
    } else {
      hitResult = this.soldierManager.checkHit(this.raycaster, shotData.damage, shotData.splashRadius);
    }

    if (hitResult && hitResult.hit) {
      this.shotsHit++;
      this.handleTargetHit(hitResult);
    } else {
      this.resetCombo();
    }

    this.updateHUD();
    this.checkGameProgression();
  }

  handleTargetHit(hitResult) {
    const hitMarker = document.getElementById("hit-marker");
    if (hitMarker) {
      hitMarker.className = hitResult.isCritical ? "hit-marker-cross critical" : "hit-marker-cross";
      hitMarker.classList.remove("hidden");
      setTimeout(() => hitMarker.classList.add("hidden"), 140);
    }

    this.combo++;
    this.comboTimer = this.comboMaxDuration;

    if (this.combo > this.maxComboInCurrentLevel) {
      this.maxComboInCurrentLevel = this.combo;
    }

    const comboMultiplier = Math.min(5, 1 + Math.floor(this.combo / 3));
    const pointsGained = hitResult.points * comboMultiplier;
    this.score += pointsGained;

    if (this.gameMode === "PRACTICE" && this.score > this.highScorePractice) {
      this.highScorePractice = this.score;
      localStorage.setItem("cyber_hs_practice", this.score);
    } else if (this.gameMode === "COMBAT" && this.score > this.highScoreCombat) {
      this.highScoreCombat = this.score;
      localStorage.setItem("cyber_hs_combat", this.score);
    }

    if (hitResult.destroyed) {
      this.totalKills++;
      if (this.gameMode === "STORY") {
        this.storyManager.onSoldierKilled();
      }
    }

    if (this.combo >= 2 && window.gameAudio) {
      window.gameAudio.playComboChime(this.combo);
    }

    this.showHitPopup(`+${pointsGained} ${hitResult.isCritical ? "¡CRÍTICO!" : ""}`);
  }

  showHitPopup(text) {
    const el = document.getElementById("hit-notification");
    if (el) {
      el.innerText = text;
      el.className = "hit-text show";
      setTimeout(() => {
        el.className = "hit-text";
      }, 500);
    }
  }

  resetCombo() {
    this.combo = 0;
    this.comboTimer = 0;
    const comboEl = document.getElementById("combo-counter");
    const barWrap = document.getElementById("combo-bar-wrapper");
    if (comboEl) comboEl.classList.add("hidden");
    if (barWrap) barWrap.classList.add("hidden");
  }

  checkGameProgression() {
    if (this.gameMode === "PRACTICE") {
      if (this.targetManager.isLevelComplete()) {
        this.triggerLevelUpModal();
      }
    } else if (this.gameMode === "COMBAT") {
      if (this.soldierManager.playerHealth <= 0) {
        this.triggerGameOver();
        return;
      }
      if (this.soldierManager.isLevelComplete()) {
        this.triggerLevelUpModal();
      }
    } else {
      if (this.soldierManager.playerHealth <= 0) {
        this.triggerGameOver();
      }
    }
  }

  triggerLevelUpModal() {
    this.gameState = "LEVEL_UP";
    if (document.exitPointerLock) document.exitPointerLock();

    if (window.gameAudio) window.gameAudio.playLevelUp();

    // Racha de victorias consecutivas y multiplicador progresivo
    this.victoryStreak++;
    const victoryMultiplier = 1.0 + (this.victoryStreak - 1) * 0.5;
    const baseReward = 150 + (this.currentLevel * 50);
    const totalCoinsEarned = Math.round(baseReward * victoryMultiplier);

    if (this.shopManager) {
      this.shopManager.addCoins(totalCoinsEarned);
    }

    const nextLvl = this.currentLevel + 1;
    const nextLvlEl = document.getElementById("modal-next-level");
    if (nextLvlEl) nextLvlEl.innerText = nextLvl;

    const scoreEl = document.getElementById("modal-stat-score");
    if (scoreEl) scoreEl.innerText = this.score.toLocaleString();

    const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 100;
    const accEl = document.getElementById("modal-stat-acc");
    if (accEl) accEl.innerText = `${acc}%`;

    const comboEl = document.getElementById("modal-stat-combo");
    if (comboEl) comboEl.innerText = `x${this.maxComboInCurrentLevel}`;

    const baseEl = document.getElementById("modal-coin-base");
    if (baseEl) baseEl.innerText = `+${baseReward} 🪙`;

    const streakEl = document.getElementById("modal-coin-streak");
    if (streakEl) streakEl.innerText = `🔥 ${this.victoryStreak} ${this.victoryStreak === 1 ? "Victoria" : "Victorias"}`;

    const multEl = document.getElementById("modal-coin-mult");
    if (multEl) multEl.innerText = `⚡ x${victoryMultiplier.toFixed(1)}`;

    const totalCoinEl = document.getElementById("modal-coin-total");
    if (totalCoinEl) totalCoinEl.innerText = `+${totalCoinsEarned} 🪙`;

    const biomeIndex = (nextLvl - 1) % this.biomes.length;
    const nextBiome = this.biomes[biomeIndex];
    const descEl = document.getElementById("modal-level-desc");
    if (descEl) {
      descEl.innerText = `Accediendo al ${nextBiome.name} (${nextBiome.sector}). ¡Dificultad escalada y mayor botín!`;
    }

    document.getElementById("levelup-modal").classList.remove("hidden");
    this.updateHUD();
  }

  advanceToNextLevel() {
    this.currentLevel++;
    this.gameState = "PLAYING";
    this.maxComboInCurrentLevel = 0;
    document.getElementById("levelup-modal").classList.add("hidden");
    document.getElementById("shop-modal").classList.add("hidden");

    this.applyEnvironmentTheme(this.currentLevel);

    if (this.gameMode === "PRACTICE") {
      this.targetManager.start(this.currentLevel);
    } else {
      this.soldierManager.playerHealth = 100;
      this.soldierManager.playerShield = 100;
      this.soldierManager.start(this.currentLevel);
    }

    this.updateHUD();

    if (this.pointerLockEnabled) {
      this.canvas.requestPointerLock();
    }
  }

  triggerGameOver() {
    this.gameState = "GAME_OVER";
    if (document.exitPointerLock) document.exitPointerLock();

    // La racha de victorias se reinicia al perder
    this.victoryStreak = 0;

    document.getElementById("go-stat-level").innerText = `0${this.currentLevel}`;
    document.getElementById("go-stat-score").innerText = this.score.toLocaleString();
    document.getElementById("go-stat-kills").innerText = this.totalKills;

    const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
    document.getElementById("go-stat-acc").innerText = `${acc}%`;

    document.getElementById("gameover-modal").classList.remove("hidden");
    this.updateHUD();
  }

  togglePause() {
    if (this.gameState === "PLAYING") {
      this.gameState = "PAUSED";
      if (document.exitPointerLock) document.exitPointerLock();
      document.getElementById("pause-modal").classList.remove("hidden");
    } else if (this.gameState === "PAUSED") {
      this.gameState = "PLAYING";
      document.getElementById("pause-modal").classList.add("hidden");
      if (this.pointerLockEnabled) this.canvas.requestPointerLock();
    }
  }

  showMainMenu() {
    this.gameState = "MENU";
    if (document.exitPointerLock) document.exitPointerLock();

    this.targetManager.stop();
    this.soldierManager.stop();
    this.storyManager.stop();

    document.getElementById("hud").classList.add("hidden");
    document.getElementById("levelup-modal").classList.add("hidden");
    document.getElementById("pause-modal").classList.add("hidden");
    document.getElementById("gameover-modal").classList.add("hidden");
    document.getElementById("mission-complete-modal").classList.add("hidden");
    document.getElementById("shop-modal").classList.add("hidden");
    document.getElementById("main-menu").classList.remove("hidden");
  }

  updatePlayerMovement(delta) {
    if (this.gameState !== "PLAYING") return;

    if (this.keys.turnLeft) {
      this.yaw += 2.6 * delta;
      this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    }
    if (this.keys.turnRight) {
      this.yaw -= 2.6 * delta;
      this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    }

    if (!this.pointerLockEnabled || document.pointerLockElement !== this.canvas) {
      const edgeThreshold = 0.15;
      const nx = this.mouseScreenX / window.innerWidth;
      if (nx < edgeThreshold) {
        this.yaw += 2.4 * delta * (1 - nx / edgeThreshold);
        this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
      } else if (nx > 1 - edgeThreshold) {
        this.yaw -= 2.4 * delta * ((nx - (1 - edgeThreshold)) / edgeThreshold);
        this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
      }
    }

    const moveSpeed = (this.keys.sprint ? 14.0 : 8.5) * delta;
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const moveVector = new THREE.Vector3();
    if (this.keys.forward) moveVector.add(forward);
    if (this.keys.backward) moveVector.sub(forward);
    if (this.keys.right) moveVector.add(right);
    if (this.keys.left) moveVector.sub(right);

    if (moveVector.lengthSq() > 0) {
      moveVector.normalize().multiplyScalar(moveSpeed);
      this.camera.position.add(moveVector);

      this.walkCycle += delta * (this.keys.sprint ? 16 : 10);
      const bob = Math.sin(this.walkCycle) * 0.04;
      this.camera.position.y = this.playerHeight + bob;
    } else {
      this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, this.playerHeight, delta * 8);
    }

    this.playerVelocity.y -= 22 * delta;
    this.camera.position.y += this.playerVelocity.y * delta;

    if (this.camera.position.y <= this.playerHeight) {
      this.camera.position.y = this.playerHeight;
      this.playerVelocity.y = 0;
      this.isGrounded = true;
    }

    this.camera.position.x = THREE.MathUtils.clamp(this.camera.position.x, this.mapBounds.minX, this.mapBounds.maxX);
    this.camera.position.z = THREE.MathUtils.clamp(this.camera.position.z, this.mapBounds.minZ, this.mapBounds.maxZ);

    const rescuePrompt = document.getElementById("rescue-prompt-banner");
    if (rescuePrompt) {
      const nearCiv = this.soldierManager.checkCivilianInteraction(this.camera.position);
      if (nearCiv) {
        rescuePrompt.classList.remove("hidden");
      } else {
        rescuePrompt.classList.add("hidden");
      }
    }
  }

  updateHUD() {
    document.getElementById("hud-level-num").innerText = (this.currentLevel < 10) ? `0${this.currentLevel}` : this.currentLevel;
    document.getElementById("hud-score").innerText = this.score.toString().padStart(6, "0");

    const hs = (this.gameMode === "PRACTICE") ? this.highScorePractice : this.highScoreCombat;
    document.getElementById("hud-high-score").innerText = `RÉCORD: ${hs.toString().padStart(6, "0")}`;

    const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 100;
    document.getElementById("hud-accuracy").innerText = `PRECISIÓN: ${acc}%`;

    let currentKills = 0;
    let targetKills = 10;

    if (this.gameMode === "PRACTICE") {
      currentKills = this.targetManager.targetsDestroyedInLevel;
      targetKills = this.targetManager.targetsRequiredForNextLevel;
    } else if (this.gameMode === "COMBAT") {
      currentKills = this.soldierManager.soldiersKilledInLevel;
      targetKills = this.soldierManager.soldiersRequiredForNextLevel;
    } else {
      currentKills = this.storyManager.killsCount;
      targetKills = this.storyManager.getCurrentMission().requiredKills;
    }

    const remaining = Math.max(0, targetKills - currentKills);
    document.getElementById("hud-targets-count").innerText = `${remaining} / ${targetKills}`;

    const progressPct = Math.min(100, (currentKills / targetKills) * 100);
    const progressFill = document.getElementById("level-progress-fill");
    if (progressFill) progressFill.style.width = `${progressPct}%`;

    // Actualizar Racha de Victorias y Multiplicador
    const streakEl = document.getElementById("hud-victory-streak");
    const multEl = document.getElementById("hud-victory-mult");
    const bonusTextEl = document.getElementById("hud-streak-bonus-text");
    if (streakEl) streakEl.innerText = this.victoryStreak;
    const currentMult = (this.victoryStreak > 0) ? (1.0 + (this.victoryStreak - 1) * 0.5) : 1.0;
    if (multEl) multEl.innerText = `x${currentMult.toFixed(1)} MULT`;
    if (bonusTextEl) {
      const bonusPct = Math.round((currentMult - 1.0) * 100);
      bonusTextEl.innerText = `+${bonusPct}% Bono Dinero`;
    }

    // Actualizar monedas y granadas
    if (this.shopManager) {
      const coinEls = document.querySelectorAll(".shop-coins-val");
      coinEls.forEach(el => el.innerText = this.shopManager.getCoins());

      const grenadeEls = document.querySelectorAll(".hud-grenades-val");
      grenadeEls.forEach(el => el.innerText = this.shopManager.data.grenades);
    }
  }

  animate() {
    requestAnimationFrame(this.animate);
    const delta = Math.min(0.08, this.clock.getDelta());

    if (this.isMouseDown && this.gameState === "PLAYING") {
      const curW = this.weaponSystem.getCurrentWeapon();
      if (curW.auto) this.fireCurrentWeapon();
    }

    this.updatePlayerMovement(delta);
    this.weaponSystem.update(delta);

    if (this.gameState === "PLAYING") {
      if (this.gameMode === "PRACTICE") {
        this.targetManager.update(delta);
      } else if (this.gameMode === "COMBAT") {
        this.soldierManager.update(delta);
        if (this.soldierManager.playerHealth <= 0) {
          this.triggerGameOver();
        }
      } else {
        this.soldierManager.update(delta);
        this.storyManager.update(delta);
        if (this.soldierManager.playerHealth <= 0) {
          this.triggerGameOver();
        }
      }

      if (this.combo > 0) {
        this.comboTimer -= delta;
        const comboEl = document.getElementById("combo-counter");
        const comboNum = document.getElementById("combo-number");
        const comboBar = document.getElementById("combo-bar");
        const barWrap = document.getElementById("combo-bar-wrapper");

        if (this.comboTimer <= 0) {
          this.resetCombo();
        } else {
          if (comboEl) {
            comboEl.classList.remove("hidden");
            if (comboNum) comboNum.innerText = `x${this.combo}`;
          }
          if (barWrap) barWrap.classList.remove("hidden");
          if (comboBar) comboBar.style.width = `${(this.comboTimer / this.comboMaxDuration) * 100}%`;
        }
      }
    }

    if (this.biomePropGroup) {
      this.biomePropGroup.rotation.y += delta * 0.8;
      this.biomePropGroup.rotation.x += delta * 0.4;
    }

    if (this.ambientParticles) {
      this.ambientParticles.rotation.y += delta * 0.02;
    }

    this.renderer.render(this.scene, this.camera);
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.game = new CyberRangeGame();
});
