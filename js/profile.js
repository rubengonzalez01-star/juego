/**
 * CYBER RANGE 2099 - GESTOR DE PERFIL Y AUTENTICACIÓN INICIAL
 * Terminal de inicio de sesión obligatoria, avatares tácticos, bienvenida y almacenamiento persistente.
 */

class ProfileManager {
  constructor() {
    this.storageKey = "cyber_operative_profile";
    this.hasAuthenticatedThisSession = false;
    this.profile = this.loadProfile();
  }

  getDefaultProfile() {
    return {
      name: "CYBER-OPERADOR 07",
      avatar: "⚡",
      avatarClass: "avatar-soldier",
      rankTitle: "RECLUTA CIBERNÉTICO",
      level: 1,
      exp: 0,
      credits: 500,
      civiliansRescued: 0,
      missionsCompleted: 0,
      createdAt: new Date().toISOString()
    };
  }

  loadProfile() {
    try {
      const data = localStorage.getItem(this.storageKey);
      if (data) {
        return { ...this.getDefaultProfile(), ...JSON.parse(data) };
      }
    } catch (e) {
      console.warn("No se pudo cargar el perfil local:", e);
    }
    return this.getDefaultProfile();
  }

  saveProfile() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.profile));
    } catch (e) {
      console.warn("No se pudo guardar el perfil:", e);
    }
    this.updateUI();
  }

  updateOperative(name, avatar, avatarClass) {
    if (name && name.trim().length > 0) {
      this.profile.name = name.trim().toUpperCase().substring(0, 18);
    }
    if (avatar) {
      this.profile.avatar = avatar;
      this.profile.avatarClass = avatarClass || "avatar-soldier";
    }
    this.saveProfile();
  }

  addExp(amount) {
    this.profile.exp += amount;
    this.checkRankUp();
    this.saveProfile();
  }

  addRescuedCivilian() {
    this.profile.civiliansRescued++;
    this.profile.credits += 250;
    this.addExp(350);
    this.saveProfile();
  }

  addCompletedMission() {
    this.profile.missionsCompleted++;
    this.profile.credits += 1000;
    this.addExp(800);
    this.saveProfile();
  }

  checkRankUp() {
    const ranks = [
      { exp: 0, title: "RECLUTA CIBERNÉTICO", lvl: 1 },
      { exp: 800, title: "AGENTE DE ASALTO", lvl: 2 },
      { exp: 2200, title: "ESPECIALISTA TÁCTICO", lvl: 3 },
      { exp: 4500, title: "COMANDANTE CYBORG", lvl: 4 },
      { exp: 8000, title: "MAESTRO DE LA RED", lvl: 5 }
    ];

    for (let i = ranks.length - 1; i >= 0; i--) {
      if (this.profile.exp >= ranks[i].exp) {
        this.profile.rankTitle = ranks[i].title;
        this.profile.level = ranks[i].lvl;
        break;
      }
    }
  }

  updateUI() {
    const nameEls = document.querySelectorAll(".profile-display-name");
    nameEls.forEach(el => el.innerText = this.profile.name);

    const rankEls = document.querySelectorAll(".profile-display-rank");
    rankEls.forEach(el => el.innerText = `NIVEL ${this.profile.level} - ${this.profile.rankTitle}`);

    const avatarEls = document.querySelectorAll(".profile-display-avatar");
    avatarEls.forEach(el => {
      el.innerText = this.profile.avatar;
      el.className = `profile-avatar-icon ${this.profile.avatarClass || ''}`;
    });

    const rescueEls = document.querySelectorAll(".profile-civilians-count");
    rescueEls.forEach(el => el.innerText = this.profile.civiliansRescued);
  }

  // Muestra la pantalla de bienvenida holográfica tras iniciar sesión
  showWelcomeModal() {
    const welcomeModal = document.getElementById("welcome-modal");
    if (!welcomeModal) return;

    document.getElementById("welcome-agent-name").innerText = this.profile.name;
    document.getElementById("welcome-agent-avatar").innerText = this.profile.avatar;
    document.getElementById("welcome-agent-rank").innerText = this.profile.rankTitle;
    document.getElementById("welcome-agent-rescues").innerText = this.profile.civiliansRescued;
    document.getElementById("welcome-agent-missions").innerText = this.profile.missionsCompleted;

    welcomeModal.classList.remove("hidden");

    if (window.gameAudio) {
      window.gameAudio.playLevelUp();
    }
  }

  // Volver a mostrar el panel de inicio de sesión
  showLoginScreen() {
    const loginGate = document.getElementById("initial-login-gate");
    const mainMenu = document.getElementById("main-menu");
    const welcomeModal = document.getElementById("welcome-modal");

    if (mainMenu) mainMenu.classList.add("hidden");
    if (welcomeModal) welcomeModal.classList.add("hidden");
    if (loginGate) {
      loginGate.classList.remove("hidden");
      const nameInput = document.getElementById("initial-agent-name");
      if (nameInput) nameInput.value = this.profile.name;
    }
  }
}

window.ProfileManager = ProfileManager;
