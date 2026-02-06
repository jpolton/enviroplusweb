/**
 * Enviro Plus Web
 * @description: Web interface for Enviro and Enviro+ sensor board plugged into a Raspberry Pi
 * @author idotj
 * @version 5.1.0
 * @url https://gitlab.com/idotj/enviroplusweb
 * @license GNU AGPLv3
 */
"use strict";

const getLocalStorageItem = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const setLocalStorageItem = (key, value) => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    console.warn(`Failed to save ${key} to localStorage`);
    return false;
  }
};

// Language
(() => {
  const savedUserLanguage = getLocalStorageItem("enviro-language");
  const pathSegments = window.location.pathname.split("/").filter(Boolean);
  const urlLanguage = pathSegments.pop() || "";

  if (savedUserLanguage && savedUserLanguage !== urlLanguage) {
    const basePath = `/${pathSegments.join("/") || "dashboard"}`;
    window.location.replace(`${basePath}/${savedUserLanguage}`);
    return;
  }

  document.documentElement.lang = urlLanguage;
})();

// Theme color
(() => {
  const savedTheme = getLocalStorageItem("enviro-color-theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");

  const systemTheme = prefersDark.matches ? "dark" : "light";
  const theme = savedTheme || systemTheme;
  document.documentElement.dataset.theme = theme;

  prefersDark.addEventListener("change", (e) => {
    if (!localStorage.getItem("enviro-color-theme")) {
      document.documentElement.dataset.theme = e.matches ? "dark" : "light";
    }
  });
})();

// Cards layout
(() => {
  const existingLayout = getLocalStorageItem("enviro-cards-layout");

  if (existingLayout === null) {
    const defaultCardsLayout = {
      desktop: [
        ["Temp", "Humi"],
        ["Pres", "Lux"],
        ...(window.enviroConfig.openweather ? [["WindDir", "WindSp"]] : []),
        ["Noise", "Noise"],
        ...(window.enviroConfig.gasSensor ? [["Gas", "Gas"]] : []),
        ...(window.enviroConfig.particulateSensor ? [["Pm", "Pm"]] : []),
      ],
      mobile: [
        "Temp",
        "Humi",
        "Pres",
        "Lux",
        ...(window.enviroConfig.openweather ? ["WindDir", "WindSp"] : []),
        "Noise",
        ...(window.enviroConfig.gasSensor ? ["Gas"] : []),
        ...(window.enviroConfig.particulateSensor ? ["Pm"] : []),
      ],
    };

    setLocalStorageItem(
      "enviro-cards-layout",
      JSON.stringify(defaultCardsLayout),
    );
  }
})();
