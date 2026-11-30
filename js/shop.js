/**
 * CYBER RANGE 2099 - TIENDA DE ARMAS Y SUMINISTROS (CYBER ARSENAL SHOP)
 * Gestiona monedas, desbloqueo de armas, compra de granadas, balas y potenciadores.
 */

class ShopManager {
  constructor(game, weaponSystem) {
    this.game = game;
    this.weaponSystem = weaponSystem;
    this.storageKey = "cyber_shop_data";

    // Cargar datos guardados o iniciales
    this.data = this.loadShopData();

    // Sincronizar desbloqueo con el sistema de armas
    this.syncWeaponsWithShop();
  }

  loadShopData() {
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn("No se pudo cargar la tienda:", e);
    }

    // Estado inicial: El jugador SOLO comienza con la pistola (id 0)
    return {
      coins: 100, // Monedas iniciales de bienvenida
      unlockedWeapons: [0], // Solo la pistola Blaster Alfa desbloqueada
      grenades: 1, // 1 granada de regalo inicial
      ammoBoostLevel: 0,
      extraAmmoPct: 0
    };
  }

  saveShopData() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.data));
    } catch (e) {
      console.warn("No se pudo guardar la tienda:", e);
    }
    this.syncWeaponsWithShop();
    this.updateShopUI();
    this.game.updateHUD();
  }

  syncWeaponsWithShop() {
    if (!this.weaponSystem || !this.weaponSystem.weapons) return;
    this.weaponSystem.weapons.forEach(w => {
      w.unlocked = this.data.unlockedWeapons.includes(w.id);
    });
  }

  getCoins() {
    return this.data.coins;
  }

  addCoins(amount) {
    this.data.coins += amount;
    this.saveShopData();
  }

  spendCoins(amount) {
    if (this.data.coins >= amount) {
      this.data.coins -= amount;
      this.saveShopData();
      return true;
    }
    return false;
  }

  // Comprar armas
  buyWeapon(weaponId, price) {
    if (this.data.unlockedWeapons.includes(weaponId)) return false;
    if (this.spendCoins(price)) {
      this.data.unlockedWeapons.push(weaponId);
      this.saveShopData();
      if (window.gameAudio) window.gameAudio.playLevelUp();
      this.weaponSystem.switchWeapon(weaponId);
      if (this.game) {
        const w = this.weaponSystem.weapons[weaponId];
        const wName = w ? w.name : "ARMA";
        this.game.showHitPopup(`¡${wName} ADQUIRIDA Y EQUIPADA! 🔫`);
      }
      return true;
    } else {
      if (this.game) {
        this.game.showHitPopup("¡MONEDAS INSUFICIENTES! Supera niveles para ganar más 🪙");
      }
      if (window.gameAudio) window.gameAudio.playShieldHit();
    }
    return false;
  }

  // Comprar granadas de plasma (pack de 2)
  buyGrenades(price = 150) {
    if (this.spendCoins(price)) {
      this.data.grenades += 2;
      this.saveShopData();
      if (window.gameAudio) window.gameAudio.playReload();
      if (this.game) {
        this.game.showHitPopup(`¡+2 GRANADAS DE PLASMA ADQUIRIDAS! (Total: ${this.data.grenades}) 💣`);
      }
      return true;
    } else {
      if (this.game) {
        this.game.showHitPopup("¡MONEDAS INSUFICIENTES! Supera niveles para ganar más 🪙");
      }
      if (window.gameAudio) window.gameAudio.playShieldHit();
    }
    return false;
  }

  // Comprar botiquín de nanites
  buyHealthPack(price = 80) {
    if (this.spendCoins(price)) {
      this.game.soldierManager.playerHealth = 100;
      this.game.soldierManager.updatePlayerHUD();
      this.saveShopData();
      if (window.gameAudio) window.gameAudio.playCivilianRescued();
      if (this.game) {
        this.game.showHitPopup("¡SALUD RESTAURADA AL 100%! 💉");
      }
      return true;
    } else {
      if (this.game) {
        this.game.showHitPopup("¡MONEDAS INSUFICIENTES! 🪙");
      }
    }
    return false;
  }

  // Comprar sobrecarga de escudo (+50 escudo extra)
  buyShieldOvercharge(price = 120) {
    if (this.spendCoins(price)) {
      this.game.soldierManager.playerShield = Math.min(150, this.game.soldierManager.playerShield + 50);
      this.game.soldierManager.updatePlayerHUD();
      this.saveShopData();
      if (window.gameAudio) window.gameAudio.playShieldHit();
      if (this.game) {
        this.game.showHitPopup("¡ESCUDO SOBRECARGADO (+50)! 🛡️");
      }
      return true;
    } else {
      if (this.game) {
        this.game.showHitPopup("¡MONEDAS INSUFICIENTES! 🪙");
      }
    }
    return false;
  }

  // Comprar cargador de munición expandido
  buyAmmoUpgrade(price = 140) {
    if (this.spendCoins(price)) {
      this.data.ammoBoostLevel++;
      this.data.extraAmmoPct += 0.25; // +25% de balas a todas las armas
      this.weaponSystem.weapons.forEach(w => {
        if (!w.isMelee && w.id !== 0) {
          w.maxAmmo = Math.round(w.maxAmmo * 1.25);
          w.currentAmmo = w.maxAmmo;
        }
      });
      this.saveShopData();
      if (window.gameAudio) window.gameAudio.playReload();
      if (this.game) {
        this.game.showHitPopup("¡BATERÍA DE BALAS AMPLIADA +25%! 🔋");
      }
      return true;
    } else {
      if (this.game) {
        this.game.showHitPopup("¡MONEDAS INSUFICIENTES! 🪙");
      }
    }
    return false;
  }

  openShopModal() {
    const modal = document.getElementById("shop-modal");
    if (!modal) return;
    this.updateShopUI();
    modal.classList.remove("hidden");
  }

  closeShopModal() {
    const modal = document.getElementById("shop-modal");
    if (modal) modal.classList.add("hidden");
  }

  updateShopUI() {
    // Actualizar contadores de monedas
    const coinEls = document.querySelectorAll(".shop-coins-val");
    coinEls.forEach(el => el.innerText = this.data.coins);

    const grenadeEls = document.querySelectorAll(".hud-grenades-val");
    grenadeEls.forEach(el => el.innerText = this.data.grenades);

    // Actualizar botones de armas según estado (comprado o precio)
    const weaponsInfo = [
      { id: 1, price: 250, btnId: "btn-buy-w1" },
      { id: 2, price: 650, btnId: "btn-buy-w2" },
      { id: 3, price: 400, btnId: "btn-buy-w3" },
      { id: 4, price: 900, btnId: "btn-buy-w4" },
      { id: 5, price: 1200, btnId: "btn-buy-w5" }
    ];

    weaponsInfo.forEach(w => {
      const btn = document.getElementById(w.btnId);
      const card = document.getElementById(`weapon-card-${w.id}`);
      const isUnlocked = this.data.unlockedWeapons.includes(w.id);

      if (btn) {
        if (isUnlocked) {
          btn.innerText = "ADQUIRIDA ✓";
          btn.classList.add("purchased");
          btn.disabled = true;
        } else {
          btn.innerText = `COMPRAR 🪙 ${w.price}`;
          btn.classList.remove("purchased");
          btn.disabled = (this.data.coins < w.price);
        }
      }

      if (card) {
        if (isUnlocked) {
          card.classList.remove("locked-weapon");
        } else {
          card.classList.add("locked-weapon");
        }
      }
    });

    // Actualizar botones de suministros según saldo
    const btnGrenades = document.getElementById("btn-buy-grenades");
    if (btnGrenades) btnGrenades.disabled = (this.data.coins < 150);

    const btnMedkit = document.getElementById("btn-buy-medkit");
    if (btnMedkit) btnMedkit.disabled = (this.data.coins < 80);

    const btnShield = document.getElementById("btn-buy-shield");
    if (btnShield) btnShield.disabled = (this.data.coins < 120);

    const btnAmmo = document.getElementById("btn-buy-ammo");
    if (btnAmmo) btnAmmo.disabled = (this.data.coins < 140);
  }
}

window.ShopManager = ShopManager;
