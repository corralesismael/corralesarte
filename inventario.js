/* ==========================================
   CORRALES — SISTEMA DE INVENTARIO
   Supabase + GitHub Pages
========================================== */

(function () {

  "use strict";

  const SUPABASE_URL =
    "https://vjmenrimlxhzfaqhwctw.supabase.co";

  const SUPABASE_KEY =
    "sb_publishable_X4wpU6z8fxZblultzUqZlA_ZPAlpvIy";

  let inventory = new Map();
  let inventoryReady = false;

  /* IDIOMA ACTUAL */

  function currentLanguage() {
    return window.CorralesLanguage
      ? window.CorralesLanguage.detect()
      : document.documentElement.lang || "es";
  }

  /* TEXTOS BILINGÜES */

  function setText(element, spanish, english) {

    if (!element) return;

    element.setAttribute("data-es", spanish);
    element.setAttribute("data-en", english);

    element.textContent =
      currentLanguage() === "en"
        ? english
        : spanish;

  }

  /* CONSULTAR SUPABASE */

  async function loadInventory() {

    const response = await fetch(
      SUPABASE_URL +
      "/rest/v1/artworks?select=id,available",
      {
        method: "GET",
        headers: {
          "apikey": SUPABASE_KEY,
          "Accept": "application/json"
        },
        cache: "no-store"
      }
    );

    if (!response.ok) {
      throw new Error(
        "Inventory API: " + response.status
      );
    }

    const artworks = await response.json();

    inventory = new Map(
      artworks.map(function (artwork) {
        return [
          artwork.id,
          artwork.available
        ];
      })
    );

    inventoryReady = true;

  }

  /* IDENTIFICAR PINTURA */

  function getArtworkId(url) {

    try {

      const pathname =
        new URL(url, window.location.href)
          .pathname;

      return pathname
        .split("/")
        .pop()
        .replace(/\.html$/i, "");

    } catch (error) {

      return "";

    }

  }

  /* ACTUALIZAR CATÁLOGO */

  function updateArchive() {

    if (!inventoryReady) return;

    document
      .querySelectorAll(".archive-card")
      .forEach(function (card) {

        const imageLink =
          card.querySelector(
            ".archive-image-link"
          );

        if (!imageLink) return;

        const id =
          getArtworkId(imageLink.href);

        if (!inventory.has(id)) return;

        const available =
          inventory.get(id) === true;

        card.dataset.available =
          String(available);

        const status =
          card.querySelector(".archive-status");

        const price =
          card.querySelector(".archive-price");

        let badge =
          card.querySelector(".sold-badge");

        if (!available) {

          if (price) {
            price.hidden = true;
            price.style.display = "none";
          }

          setText(
            status,
            "Vendido",
            "Sold"
          );

          if (!badge) {

            badge =
              document.createElement("span");

            badge.className = "sold-badge";

            imageLink.appendChild(badge);

          }

          setText(
            badge,
            "Vendido",
            "Sold"
          );

        } else {

          if (price) {
            price.hidden = false;
            price.style.removeProperty("display");
          }

          if (badge) badge.remove();

          setText(
            status,
            "Disponible",
            "Available"
          );

        }

      });

    updateActiveFilter();

  }

  /* ACTUALIZAR FILTRO */

  function updateActiveFilter() {

    const activeFilter =
      document.querySelector(
        ".archive-filter.active"
      );

    if (!activeFilter) return;

    const availableOnly =
      activeFilter.dataset.filter === "available";

    document
      .querySelectorAll(".archive-card")
      .forEach(function (card) {

        card.hidden =
          availableOnly &&
          card.dataset.available !== "true";

      });

  }

  /* ACTUALIZAR FICHA INDIVIDUAL */

  function updateArtwork() {

    if (!inventoryReady) return;

    const id =
      getArtworkId(window.location.href);

    if (!inventory.has(id)) return;

    const available =
      inventory.get(id) === true;

    const rows =
      document.querySelectorAll(
        ".artwork-meta-row"
      );

    rows.forEach(function (row) {

      const label =
        row.querySelector(
          ".artwork-meta-label"
        );

      const value =
        row.querySelector(
          ".artwork-meta-value"
        );

      if (!label) return;

      const spanish =
        label.getAttribute("data-es");

      if (spanish === "Estado") {

        setText(
          value,
          available
            ? "Disponible"
            : "Vendido",
          available
            ? "Available"
            : "Sold"
        );

      }

      if (spanish === "Precio") {

        row.hidden = !available;

        if (!available) {
          row.style.display = "none";
        } else {
          row.style.removeProperty("display");
        }

      }

    });

    document
      .querySelectorAll(".artwork-purchase")
      .forEach(function (purchase) {

        purchase.hidden = !available;

        if (!available) {
          purchase.style.setProperty(
            "display",
            "none",
            "important"
          );
        } else {
          purchase.style.removeProperty(
            "display"
          );
        }

      });

  }

  /* PROTEGER COMPRA SI NO HAY INVENTARIO */

  function disablePurchase() {

    const id =
      getArtworkId(window.location.href);

    if (!document.querySelector(".artwork-meta")) {
      return;
    }

    if (inventoryReady && inventory.has(id)) {
      return;
    }

    document
      .querySelectorAll(".artwork-purchase")
      .forEach(function (purchase) {

        purchase.style.setProperty(
          "display",
          "none",
          "important"
        );

      });

  }

  /* APLICAR INVENTARIO */

  function applyInventory() {

    updateArchive();
    updateArtwork();
    disablePurchase();

  }

  /* SINCRONIZAR */

  async function refreshInventory() {

    try {

      await loadInventory();

      applyInventory();

      console.info(
        "CORRALES: inventario sincronizado."
      );

    } catch (error) {

      inventoryReady = false;

      disablePurchase();

      console.error(
        "CORRALES: error de inventario.",
        error
      );

    }

  }

  /* INICIAR SISTEMA */

  function initialize() {

    disablePurchase();

    refreshInventory();

    window.addEventListener(
      "corrales:languagechange",
      applyInventory
    );

    window.addEventListener(
      "pageshow",
      refreshInventory
    );

    document.addEventListener(
      "visibilitychange",
      function () {

        if (!document.hidden) {
          refreshInventory();
        }

      }
    );

    setInterval(
      refreshInventory,
      30000
    );

  }

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      initialize
    );

  } else {

    initialize();

  }

})();
