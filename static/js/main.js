/**
 * Enviro Plus Web
 * @description: Web interface for Enviro and Enviro+ sensor board plugged into a Raspberry Pi
 * @author idotj
 * @version 5.0.0
 * @url https://gitlab.com/idotj/enviroplusweb
 * @license GNU AGPLv3
 */
"use strict";

// Active tab/window check
let activeWindow = true;
const browserUpdates =
  document.body.dataset.browserUpdates.toLowerCase() === "true";
if (browserUpdates && typeof document.hidden !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    activeWindow = !document.hidden;
  });
  activeWindow = !document.hidden;
}

// Logo
const logoBtn = document.getElementById("logoReloadPage");
logoBtn.addEventListener("click", () => {
  location.reload();
});

// Language
const languageDropdown = document.getElementById("languageSelector");
const pathSegments = window.location.pathname.split("/").filter(Boolean);
const urlLanguage = pathSegments.pop() || "";
languageDropdown.value = urlLanguage;
languageDropdown.addEventListener("change", (event) => {
  const language = event.target.value;
  localStorage.setItem("enviro-language", language);
  window.location.href = `/dashboard/${language}`;
});

// Color theme
const colorThemeBtn = document.getElementById("colorThemeBtn");
colorThemeBtn.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme;
  const newTheme = theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = newTheme;
  localStorage.setItem("enviro-color-theme", newTheme);
});

// Cards layout
const cardsContainer = document.getElementById("cardsContainer");
const cardslocalStorageKey = "enviro-cards-layout";
let cardsLayout = JSON.parse(localStorage.getItem(cardslocalStorageKey));

const buildDesktopGrid = (layout) => {
  return layout.desktop.map((row) => `"${row.join(" ")}"`).join("\n");
};

const buildMobileGrid = (layout) => {
  return layout.mobile.map((item) => `"${item}"`).join("\n");
};

const renderCardsLayout = () => {
  if (!cardsContainer) return;
  cardsContainer.style.gridTemplateAreas = isMobile()
    ? buildMobileGrid(cardsLayout)
    : buildDesktopGrid(cardsLayout);

  document.body.classList.remove("loading-spinner");
};

const saveCardsLayout = () => {
  localStorage.setItem(cardslocalStorageKey, JSON.stringify(cardsLayout));
};

const transformToDesktop = (mobileArray, doubleSizeItems) => {
  const result = [];
  const remaining = [...mobileArray];
  let i = 1;

  while (remaining.length > 0) {
    const first = remaining.shift();

    if (i % 2 !== 0 && doubleSizeItems.includes(first)) {
      result.push([first, first]);
    } else {
      const second = remaining.shift();
      if (doubleSizeItems.includes(second)) {
        result.push([first, "."], [second, second]);
        i += 2;
      } else {
        result.push([first, second]);
      }
    }
    i += 2;
  }

  return result;
};

const moveCards = (layout, itemToMove, targetItem) => {
  const { mobile } = layout;
  const mobileIndexFrom = mobile.indexOf(itemToMove);
  const mobileIndexTo = mobile.indexOf(targetItem);

  if (mobileIndexFrom === -1 || mobileIndexTo === -1) {
    return layout;
  }

  const newMobile = [...mobile];
  newMobile.splice(mobileIndexFrom, 1);
  newMobile.splice(mobileIndexTo, 0, itemToMove);

  const doubleSizeItems = ["Noise", "Gas", "Pm"];
  const newDesktop = transformToDesktop(newMobile, doubleSizeItems);

  return {
    desktop: newDesktop,
    mobile: newMobile,
  };
};

const updatePositionSelectors = () => {
  const cards = cardsContainer.querySelectorAll(".card-wrapper");
  const totalCards = cards.length;

  cards.forEach((card, index) => {
    const selectElement = card.querySelector(".rearrange-card-select > select");
    if (!selectElement) return;

    const selectElementId = selectElement.id.replace("rearrangeTile", "");

    if (selectElement.options.length !== totalCards) {
      selectElement.innerHTML = "";
      for (let i = 1; i <= totalCards; i++) {
        const option = document.createElement("option");
        option.value = i;
        option.textContent = i;
        selectElement.appendChild(option);
      }
    }

    const currentPosition = cardsLayout.mobile.indexOf(selectElementId) + 1;
    selectElement.value = currentPosition;

    selectElement.removeEventListener("change", selectedCardPosition);
    selectElement.addEventListener("change", selectedCardPosition);
  });
};

const selectedCardPosition = (e) => {
  const cardToMove = e.target.id.replace("rearrangeTile", "");
  const targetCard = cardsLayout.mobile[e.target.value - 1];
  cardsLayout = moveCards(cardsLayout, cardToMove, targetCard);
  saveCardsLayout();
  renderCardsLayout();
  updatePositionSelectors();
};

const rearrangeCardsBtn = document.getElementById("rearrangeCardsBtn");
rearrangeCardsBtn.addEventListener("click", () => {
  rearrangeCardsBtn.classList.toggle("active");
  document.body.classList.toggle("card-rearranging-mode");

  if (rearrangeCardsBtn.classList.contains("active")) {
    updatePositionSelectors();
  }
});

document.addEventListener("DOMContentLoaded", renderCardsLayout);

// Main menu
const menuMainBtn = document.getElementById("menuHamburger");
const menuMainContainer = document.getElementById("headerMenuSettings");
menuMainBtn.addEventListener("click", (event) => {
  const btn = event.currentTarget;
  btn.classList.toggle("btn-active");
  btn.setAttribute("aria-expanded", btn.classList.contains("btn-active"));
  menuMainContainer.classList.toggle("menu-settings-open");

  const clickOutsideMenu = (outsideEvent) => {
    const isClickMenuContainer = menuMainContainer.contains(
      outsideEvent.target
    );
    const isClickMenuBtn = menuMainBtn.contains(outsideEvent.target);
    if (
      !isClickMenuContainer &&
      !isClickMenuBtn &&
      menuMainContainer.classList.contains("menu-settings-open")
    ) {
      btn.classList.toggle("btn-active");
      btn.setAttribute("aria-expanded", btn.classList.contains("btn-active"));
      menuMainContainer.classList.toggle("menu-settings-open");
      document.removeEventListener("click", clickOutsideMenu);
    }
  };

  document.addEventListener("click", clickOutsideMenu);
});

// Readings and graphs
const cssStyles = getComputedStyle(document.body);
const timeRangeSelector = document.getElementById("graphSelector");
const fanGPIO = document.body.dataset.fanGpio.toLowerCase() === "true";
const isSystemMetric = document.body.dataset.systemUnits === "metric";
const unitTemp = isSystemMetric ? "°C" : "°F";
const convertCtoF = (c) => (c * 9) / 5 + 32;
const baseTempMin = 0;
const baseTempMax = 60;
const unitPres = isSystemMetric ? "hPa" : "inHg";
const convertHPAtoINHG = (p) => p * 0.02953;
const basePresMin = 850;
const basePresMax = 1050;
const openweather = document.body.dataset.openweather.toLowerCase() === "true";
const unitWind = isSystemMetric ? "km/h" : "mph";
const gasSensor = document.body.dataset.gasSensor.toLowerCase() === "true";
const particulateSensor =
  document.body.dataset.particulateSensor.toLowerCase() === "true";
const itemsNgp = {
  temp: {
    id: "temp",
    unit: unitTemp,
    color: cssStyles.getPropertyValue("--color-temp"),
    min: isSystemMetric ? baseTempMin : convertCtoF(baseTempMin),
    max: isSystemMetric ? baseTempMax : convertCtoF(baseTempMax),
  },
  humi: {
    id: "humi",
    unit: "%",
    color: cssStyles.getPropertyValue("--color-humi"),
    min: 0,
    max: 100,
  },
  pres: {
    id: "pres",
    unit: unitPres,
    color: cssStyles.getPropertyValue("--color-pres"),
    min: isSystemMetric ? basePresMin : convertHPAtoINHG(basePresMin),
    max: isSystemMetric ? basePresMax : convertHPAtoINHG(basePresMax),
  },
  lux: {
    id: "lux",
    unit: "lux",
    color: cssStyles.getPropertyValue("--color-lux"),
    min: 0,
    max: 25000,
  },
  high: {
    id: "high",
    unit: "u",
    color: cssStyles.getPropertyValue("--color-noise-high"),
    min: 0,
    max: 600,
  },
  mid: {
    id: "mid",
    unit: "u",
    color: cssStyles.getPropertyValue("--color-noise-mid"),
    min: 0,
    max: 600,
  },
  low: {
    id: "low",
    unit: "u",
    color: cssStyles.getPropertyValue("--color-noise-low"),
    min: 0,
    max: 600,
  },
  amp: {
    id: "amp",
    unit: "u",
    color: cssStyles.getPropertyValue("--color-noise-amp"),
    min: 0,
    max: 600,
  },
};
const itemsWind = {
  windDir: {
    id: "windDir",
    unit: "°",
    color: cssStyles.getPropertyValue("--color-wind"),
    min: 0,
    max: 360,
  },
  windSp: {
    id: "windSp",
    unit: unitWind,
    color: cssStyles.getPropertyValue("--color-wind"),
    min: 0,
    max: 500,
  },
};
const itemsGas = {
  nh3: {
    id: "nh3",
    unit: "kΩ",
    color: cssStyles.getPropertyValue("--color-nh3"),
    min: 0,
    max: 1200,
  },
  red: {
    id: "red",
    unit: "kΩ",
    color: cssStyles.getPropertyValue("--color-reduc"),
    min: 0,
    max: 1200,
  },
  oxi: {
    id: "oxi",
    unit: "kΩ",
    color: cssStyles.getPropertyValue("--color-oxi"),
    min: 0,
    max: 1200,
  },
};
const itemsPm = {
  pm1: {
    id: "pm1",
    unit: "μg/m3",
    color: cssStyles.getPropertyValue("--color-pm-1"),
    min: 0,
    max: 800,
  },
  pm25: {
    id: "pm25",
    unit: "μg/m3",
    color: cssStyles.getPropertyValue("--color-pm-25"),
    min: 0,
    max: 800,
  },
  pm10: {
    id: "pm10",
    unit: "μg/m3",
    color: cssStyles.getPropertyValue("--color-pm-10"),
    min: 0,
    max: 800,
  },
};
let items;
if (particulateSensor) {
  items = { ...itemsNgp, ...itemsGas, ...itemsPm };
} else if (gasSensor) {
  items = { ...itemsNgp, ...itemsGas };
} else {
  items = itemsNgp;
}
if (openweather) {
  items = { ...items, ...itemsWind };
}
let firstRun = true;
let transformedData;
const frequencies = {
  day: { reload: 60 },
  week: { reload: 600 },
  month: { reload: 1800 },
  year: { reload: 43200 },
};
let frequency;
let lastFrequency = "";
let lastGraph = 0;
const loopInterval = 2000;
const ctxTemp = document.getElementById("graphChartTemp");
const ctxHumi = document.getElementById("graphChartHumi");
const ctxPres = document.getElementById("graphChartPres");
const windArrow = openweather
  ? document.getElementById("windDirectionArrow")
  : null;
const ctxWind = openweather ? document.getElementById("graphChartWind") : null;
const ctxLux = document.getElementById("graphChartLux");
const ctxNoise = document.getElementById("graphChartNoise");
const ctxGas = gasSensor ? document.getElementById("graphChartGas") : null;
const ctxPm = particulateSensor
  ? document.getElementById("graphChartPm")
  : null;
let graphChartTemp;
let graphChartHumi;
let graphChartPres;
let graphChartLux;
let graphChartWind;
let graphChartNoise;
let graphChartGas;
let graphChartPm;

const getReadings = async () => {
  try {
    const url = fanGPIO
      ? `readings?fan=${document.getElementById("fan").value}`
      : "readings";
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    updateHeaderReadings(data);
  } catch (error) {
    console.error("Error fetching 'readings' data:", error);
  }
};

const updateWindDir = (degrees) => {
  windArrow.style.visibility = degrees !== null ? "visible" : "hidden";
  if (degrees !== null) {
    windArrow.style.transform = `rotate(${degrees}deg)`;
  }
};

const updateHeaderReadings = (dataReadings) => {
  Object.keys(dataReadings).forEach((key) => {
    const element = document.getElementById(key);
    const value = dataReadings[key];
    if (element) {
      element.innerHTML = value !== null ? value : "-";
    }
  });
  if (openweather) updateWindDir(dataReadings.windDir);
};
document.getElementById("tempUnits").innerText = unitTemp;
document.getElementById("presUnits").innerText = unitPres;
if (openweather) {
  document.getElementById("windUnits").innerText = unitWind;
}

const getGraph = async () => {
  frequency = timeRangeSelector.value;
  const t = Date.now() / 1000;

  if (
    frequency !== lastFrequency ||
    t - lastGraph >= frequencies[frequency].reload
  ) {
    lastFrequency = frequency;
    lastGraph = t;

    try {
      const response = await fetch(`graph?time=${frequency}`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      transformedData = data.map((element) => {
        const result = {
          time: new Date(element.time).toISOString(),
          temp: element.temp,
          humi: element.humi,
          pres: element.pres,
          lux: element.lux,
          high: element.high,
          mid: element.mid,
          low: element.low,
          amp: element.amp,
        };

        if (openweather) {
          result.windDir = element.windDir;
          result.windSp = element.windSp;
        }

        if (gasSensor) {
          result.nh3 = element.nh3;
          result.red = element.red;
          result.oxi = element.oxi;
        }

        if (particulateSensor) {
          result.pm1 = element.pm1;
          result.pm25 = element.pm25;
          result.pm10 = element.pm10;
        }

        return result;
      });

      if (firstRun) {
        firstRun = false;
      } else {
        destroyAllCharts();
      }

      drawGraphs(transformedData);
    } catch (error) {
      console.error("Error fetching 'graph' data:", error);
    }
  }
};

const destroyAllCharts = () => {
  graphChartTemp?.destroy();
  graphChartHumi?.destroy();
  graphChartPres?.destroy();
  graphChartLux?.destroy();
  graphChartNoise?.destroy();
  if (openweather) graphChartWind?.destroy();
  if (gasSensor) graphChartGas?.destroy();
  if (particulateSensor) graphChartPm?.destroy();
};

const degreesToDirection = (degrees) => {
  const compassDirections = [
    "North",
    "North East",
    "East",
    "South East",
    "South",
    "South West",
    "West",
    "North West",
  ];
  const index = Math.round(degrees / 45) % 8;
  return compassDirections[index];
};

const createChart = (ctx, config, data, graphFrequency) => {
  const { datasets, yAxisConfig = {}, tooltipCallback = null } = config;

  return new Chart(ctx, {
    type: "line",
    data: {
      datasets: datasets.map((dataset) => ({
        label: items[dataset.key].id,
        data: data,
        parsing: { yAxisKey: items[dataset.key].id },
        borderColor: items[dataset.key].color,
        borderWidth: 2,
        pointBackgroundColor: items[dataset.key].color,
        pointRadius: 1,
        ...(dataset.yAxisID && { yAxisID: dataset.yAxisID }),
      })),
    },
    options: {
      cubicInterpolationMode: "monotone",
      maintainAspectRatio: false,
      scales: {
        x: {
          type: "time",
          time: { unit: graphFrequency },
        },
        ...yAxisConfig,
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          titleFont: { size: 18 },
          bodyFont: { size: 20 },
          callbacks: {
            label:
              tooltipCallback ||
              function (context) {
                return (
                  " " + context.parsed.y + " " + items[datasets[0].key].unit
                );
              },
          },
        },
      },
      parsing: { xAxisKey: "time" },
      animation: {
        onComplete: () => ctx.classList.remove("loading-spinner"),
      },
    },
  });
};

const drawGraphs = (data) => {
  const graphFrequencyMap = {
    day: "hour",
    week: "day",
    month: "day",
    year: "month",
  };
  const graphFrequency = graphFrequencyMap[frequency] || frequency;

  graphChartTemp = createChart(
    ctxTemp,
    {
      datasets: [{ key: "temp" }],
      yAxisConfig: {
        y: {
          grace: "90%",
          ticks: {
            callback: (value) => value + items.temp.unit,
          },
        },
      },
      tooltipCallback: (context) => " " + context.parsed.y + items.temp.unit,
    },
    data,
    graphFrequency
  );

  graphChartHumi = createChart(
    ctxHumi,
    {
      datasets: [{ key: "humi" }],
      yAxisConfig: {
        y: {
          grace: "90%",
          ticks: {
            callback: (value) => value + items.humi.unit,
          },
        },
      },
      tooltipCallback: (context) => " " + context.parsed.y + items.humi.unit,
    },
    data,
    graphFrequency
  );

  graphChartPres = createChart(
    ctxPres,
    {
      datasets: [{ key: "pres" }],
      yAxisConfig: {
        y: {
          min: items.pres.min,
          max: items.pres.max,
          ticks: {
            stepSize: 20,
            callback: (value) => value + " " + items.pres.unit,
          },
        },
      },
      tooltipCallback: (context) =>
        " " + context.parsed.y + " " + items.pres.unit,
    },
    data,
    graphFrequency
  );

  graphChartLux = createChart(
    ctxLux,
    {
      datasets: [{ key: "lux" }],
      yAxisConfig: {
        y: {
          beginAtZero: true,
          grace: "40%",
          ticks: {
            stepSize: 100,
            callback: (value) => value + " " + items.lux.unit,
          },
        },
      },
      tooltipCallback: (context) =>
        " " + context.parsed.y + " " + items.lux.unit,
    },
    data,
    graphFrequency
  );

  if (openweather) {
    graphChartWind = createChart(
      ctxWind,
      {
        datasets: [{ key: "windSp" }],
        yAxisConfig: {
          y: {
            beginAtZero: true,
            grace: "90%",
            ticks: {
              callback: (value) => value + " " + items.windSp.unit,
            },
          },
        },
        tooltipCallback: (context) => {
          return (
            " " +
            context.parsed.y +
            " " +
            items.windSp.unit +
            " " +
            degreesToDirection(context.raw.windDir)
          );
        },
      },
      data,
      graphFrequency
    );
  }

  graphChartNoise = createChart(
    ctxNoise,
    {
      datasets: [
        { key: "high", yAxisID: "y" },
        { key: "mid", yAxisID: "y1" },
        { key: "low", yAxisID: "y2" },
        { key: "amp", yAxisID: "y3" },
      ],
      yAxisConfig: {
        y: {
          min: items.high.min,
          max: items.high.max,
          ticks: {
            callback: (value) => value + " " + items.high.unit,
          },
        },
        y1: {
          min: items.high.min,
          max: items.high.max,
          display: false,
        },
        y2: {
          min: items.high.min,
          max: items.high.max,
          display: false,
        },
        y3: {
          min: items.high.min,
          max: items.high.max,
          display: false,
        },
      },
      tooltipCallback: (context) =>
        " " + context.parsed.y + " " + items.high.unit,
    },
    data,
    graphFrequency
  );

  if (gasSensor) {
    graphChartGas = createChart(
      ctxGas,
      {
        datasets: [
          { key: "nh3", yAxisID: "y" },
          { key: "red", yAxisID: "y1" },
          { key: "oxi", yAxisID: "y2" },
        ],
        yAxisConfig: {
          y: {
            min: items.nh3.min,
            max: items.nh3.max,
            ticks: {
              callback: (value) => value + " " + items.nh3.unit,
            },
          },
          y1: {
            min: items.red.min,
            max: items.red.max,
            display: false,
          },
          y2: {
            min: items.oxi.min,
            max: items.oxi.max,
            display: false,
          },
        },
        tooltipCallback: (context) =>
          " " + context.parsed.y + " " + items.nh3.unit,
      },
      data,
      graphFrequency
    );
  }

  if (particulateSensor) {
    graphChartPm = createChart(
      ctxPm,
      {
        datasets: [
          { key: "pm1", yAxisID: "y" },
          { key: "pm25", yAxisID: "y" },
          { key: "pm10", yAxisID: "y" },
        ],
        yAxisConfig: {
          y: {
            beginAtZero: true,
            grace: "60%",
            ticks: {
              stepSize: 5,
              callback: (value) => value + " " + items.pm1.unit,
            },
          },
        },
        tooltipCallback: (context) =>
          " " + context.parsed.y + " " + items.pm1.unit,
      },
      data,
      graphFrequency
    );
  }
};

const showLoadingSpinner = () => {
  const graphBodies = document.querySelectorAll(".card-body");
  graphBodies.forEach((graphBody) => {
    const canvas = graphBody.querySelector("canvas");
    if (canvas) {
      canvas.classList.add("loading-spinner");
    }
  });
};

timeRangeSelector.addEventListener("change", () => {
  showLoadingSpinner();
  getGraph();
});

const debounce = (func, wait) => {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

window.addEventListener(
  "resize",
  debounce(() => {
    renderCardsLayout();
    if (transformedData) {
      destroyAllCharts();
      drawGraphs(transformedData);
    }
  }, 250)
);

(async function initReadingsGraph() {
  while (true) {
    const startTime = Date.now();

    try {
      if (activeWindow) {
        await Promise.all([getReadings(), getGraph()]);
      }
    } catch (error) {
      console.error('Error initializing "getReadings" and "getGraph":', error);
    }

    const elapsed = Date.now() - startTime;
    const delay = Math.max(0, loopInterval - elapsed);
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
})();

// Dialog/Modal functionality
const dialog = document.getElementById("mainDialog");
const showDialog = (type) => {
  const validTypes = ["request", "reboot", "shutdown", "error"];
  if (validTypes.includes(type)) {
    dialog.dataset.type = type;
  }

  dialog.showModal();
};

document.getElementById("closeDialogBtn").addEventListener("click", () => {
  dialog.close();
});

// Mobile screen
const isMobile = () => {
  return window.matchMedia("(max-width: 680px)").matches;
};

// System control functions
const performSystemAction = async (action) => {
  try {
    showDialog("request");

    const fetchPromise = await fetch(`/${action}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });
    const delay = new Promise((resolve) => setTimeout(resolve, 3000));
    const [response] = await Promise.all([fetchPromise, delay]);

    const data = await response.json();

    if (response.ok && data.status === "success") {
      showDialog(action);
      setTimeout(() => dialog.close(), 10000);
    } else {
      showDialog("error");
      console.error(data.message);
    }
  } catch (error) {
    showDialog("error");
    console.error(`Network error: ${error.message}`);
  }
};

// System control button event listeners
const rebootBtn = document.getElementById("rebootBtn");
const shutdownBtn = document.getElementById("shutdownBtn");

if (rebootBtn) {
  rebootBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to reboot the system?")) {
      performSystemAction("reboot");
    }
  });
}

if (shutdownBtn) {
  shutdownBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to shutdown the system?")) {
      performSystemAction("shutdown");
    }
  });
}
