/* ==========================================
   CORRALES — SISTEMA DE INVENTARIO V3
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
  let refreshing = false;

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

  /* MOSTRAR U OCULTAR ELEMENTOS */

  function setVisible(element, visible) {

    if (!element) return;

    element.hidden = !visible;

    if (visible) {

      element.style.removeProperty("display");

    } else {

      element.style.setProperty(
        "display",
        "none",
        "important"
      );

    }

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

      return new URL(url, window.location.href)
        .pathname
        .split("/")
        .pop()
        .replace(/\.html$/i, "");

    } catch (error) {

      return "";

    }

  }

  /* ETIQUETA DE VENDIDO */

  function updateBadge(container, sold) {

    if (!container) return;

    let badge =
      container.querySelector(".sold-badge");

    if (sold) {

      if (!badge) {

        badge = document.createElement("span");
        badge.className = "sold-badge";

        container.appendChild(badge);

      }

      setText(badge, "Vendido", "Sold");
      setVisible(badge, true);

    } else if (badge) {

      setVisible(badge, false);

    }

  }

  /* ACTUALIZAR CATÁLOGO */

  function updateArchive() {

    if (!inventoryReady) return;

    document
      .querySelectorAll(".archive-card")
      .forEach(function (card) {

        const imageLink =
          card.querySelector(".archive-image-link");

        if (!imageLink) return;

        const id =
          card.dataset.artworkId ||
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

        setVisible(price, available);

        setText(
          status,
          available ? "Disponible" : "Vendido",
          available ? "Available" : "Sold"
        );

        updateBadge(imageLink, !available);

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

  /* ESTILOS DE ETIQUETA INDIVIDUAL */

  function installArtworkStyles() {

    if (
      document.getElementById(
        "corrales-inventory-styles"
      )
    ) return;

    const style =
      document.createElement("style");

    style.id = "corrales-inventory-styles";

    style.textContent = `

      .artwork-image-inner {
        position: relative;
      }

      .artwork-image-inner .sold-badge {
        position: absolute;
        left: 18px;
        bottom: 18px;
        z-index: 2;
        padding: 12px 24px;
        border-radius: 12px;
        background: #d00000;
        color: #ffffff;
        font-family: "DM Sans", sans-serif;
        font-size: 22px;
        font-weight: 400;
        letter-spacing: .08em;
        line-height: 1.2;
        pointer-events: none;
      }

      .artwork-meta-value.sold-status { color: #b40000; font-weight: 600; }
      .artwork-sold-notice { margin-top: 30px; padding: 22px 24px; border: 1px solid var(--line, #c8c3ba); background: #e9e3da; }
      .artwork-sold-notice p { margin: 0; font-size: .92rem; line-height: 1.7; color: #4f4a43; }
      @media (max-width: 800px) {
        .artwork-sold-notice { padding: 18px; }
        .artwork-sold-notice p { font-size: .88rem; }
      }

      [hidden] {
        display: none !important;
      }

      @media (max-width: 800px) {

        .artwork-image-inner .sold-badge {
          left: 12px;
          bottom: 12px;
          padding: 10px 18px;
          border-radius: 10px;
          font-size: 18px;
        }

      }

    `;

    document.head.appendChild(style);

  }

  /* ACTUALIZAR FICHA INDIVIDUAL */

  function updateArtwork() {

    const artworkMeta =
      document.querySelector(".artwork-meta");

    if (!artworkMeta) return;

    const main =
      document.querySelector("main[data-artwork-id]");

    const id =
      main
        ? main.dataset.artworkId
        : getArtworkId(window.location.href);

    const verified =
      inventoryReady &&
      inventory.has(id) &&
      typeof inventory.get(id) === "boolean";

    const available =
      verified &&
      inventory.get(id) === true;

    const sold =
      verified &&
      inventory.get(id) === false;

    /* DATOS TÉCNICOS */

    document
      .querySelectorAll(".artwork-meta-row")
      .forEach(function (row) {

        const label =
          row.querySelector(".artwork-meta-label");

        const value =
          row.querySelector(".artwork-meta-value");

        if (!label) return;

        const spanish =
          label.getAttribute("data-es");

        if (spanish === "Estado") {
          if (value) value.classList.toggle("sold-status", sold);

          if (sold) {

            setText(value, "Vendido", "Sold");

          } else if (available) {

            setText(
              value,
              "Disponible",
              "Available"
            );

          } else {

            setText(
              value,
              "Disponibilidad por confirmar",
              "Availability unconfirmed"
            );

          }

        }

        if (
          spanish === "Precio" ||
          spanish === "Envío"
        ) {

          setVisible(row, available);

        }

      });

    /* BOTÓN DE COMPRA */

    document
      .querySelectorAll(".artwork-purchase")
      .forEach(function (purchase) {

        setVisible(purchase, available);
        let notice = purchase.nextElementSibling;
        if (!notice || !notice.classList.contains("artwork-sold-notice")) {
          notice = document.createElement("div");
          notice.className = "artwork-sold-notice";
          notice.setAttribute("role", "status");
          notice.hidden = true;
          notice.appendChild(document.createElement("p"));
          purchase.insertAdjacentElement("afterend", notice);
        }
        setText(notice.querySelector("p"),
          "Esta obra ha sido vendida y ya no se encuentra disponible para adquisición.",
          "This artwork has been sold and is no longer available for purchase.");
        setVisible(notice, sold);

      });

    /* CONSULTAR DISPONIBILIDAD */

    const acquisition =
      document.getElementById(
        "artworkAcquisition"
      );

    setVisible(acquisition, !sold);

    /* ETIQUETA SOBRE LA FOTOGRAFÍA */

    const imageContainer =
      document.querySelector(
        ".artwork-image-inner"
      );

    installArtworkStyles();

    updateBadge(imageContainer, sold);

  }

  /* APLICAR INVENTARIO */

  function applyInventory() {

    updateArchive();
    updateArtwork();

  }

  /* SINCRONIZAR CON SUPABASE */

  async function refreshInventory() {

    if (refreshing) return;

    refreshing = true;

    try {

      await loadInventory();

      applyInventory();

      console.info(
        "CORRALES: inventario sincronizado."
      );

    } catch (error) {

      inventoryReady = false;

      updateArtwork();

      console.error(
        "CORRALES: error de inventario.",
        error
      );

    } finally {

      refreshing = false;

    }

  }

  /* INICIAR SISTEMA */

  function initialize() {

    updateArtwork();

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
