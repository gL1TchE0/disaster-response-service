// =====================================================================
// CONFIGURATION — Update this URL after deploying your Function App
// =====================================================================
const FUNCTION_APP_URL =
    "https://disaster-ml-api-a8bab2eqhtg7afas.eastasia-01.azurewebsites.net/api/predict_disaster";

// If your function uses a Function-level auth key, add it here:
const FUNCTION_KEY = "";  // not needed with ANONYMOUS auth

// =====================================================================
// State
// =====================================================================
let selectedRainfall = "medium";
let selectedPopulation = "medium";

// =====================================================================
// DOM References
// =====================================================================
const form = document.getElementById("predictionForm");
const waterSlider = document.getElementById("waterLevel");
const waterValueDisplay = document.getElementById("waterLevelValue");
const submitBtn = document.getElementById("submitBtn");
const placeholderState = document.getElementById("placeholderState");
const resultsContent = document.getElementById("resultsContent");
const predictionCard = document.getElementById("predictionCard");
const predictionValue = document.getElementById("predictionValue");
const predictionMeta = document.getElementById("predictionMeta");
const summaryGrid = document.getElementById("summaryGrid");
const actionsList = document.getElementById("actionsList");

// =====================================================================
// Background Particles
// =====================================================================
(function initParticles() {
    const container = document.getElementById("particles");
    for (let i = 0; i < 30; i++) {
        const p = document.createElement("div");
        p.className = "particle";
        p.style.left = Math.random() * 100 + "%";
        p.style.animationDuration = 8 + Math.random() * 12 + "s";
        p.style.animationDelay = Math.random() * 10 + "s";
        p.style.width = p.style.height = 1 + Math.random() * 2.5 + "px";
        container.appendChild(p);
    }
})();

// =====================================================================
// Slider interaction
// =====================================================================
waterSlider.addEventListener("input", () => {
    waterValueDisplay.textContent = parseFloat(waterSlider.value).toFixed(1);
});

// =====================================================================
// Select-button interaction
// =====================================================================
document.querySelectorAll(".select-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
        const field = btn.dataset.field;
        const value = btn.dataset.value;

        // Deactivate siblings
        btn.parentElement.querySelectorAll(".select-btn").forEach((b) =>
            b.classList.remove("active")
        );
        btn.classList.add("active");

        if (field === "rainfall") selectedRainfall = value;
        if (field === "population") selectedPopulation = value;
    });
});

// =====================================================================
// Recommended actions per priority level
// =====================================================================
const ACTIONS = {
    Critical: [
        { icon: "🚨", title: "Evacuate Immediately", desc: "Initiate emergency evacuation for all residents in affected zones." },
        { icon: "🚁", title: "Deploy Emergency Services", desc: "Dispatch rescue teams, medical units, and relief helicopters." },
        { icon: "📢", title: "Issue Public Alert", desc: "Broadcast emergency warnings via SMS, radio, and public PA systems." },
        { icon: "🏥", title: "Activate Emergency Shelters", desc: "Open designated shelters and begin accepting displaced residents." },
        { icon: "🔒", title: "Restrict Zone Access", desc: "Set up barricades and restrict entry to high-risk areas." },
    ],
    Medium: [
        { icon: "⚠️", title: "Issue Advisory Warning", desc: "Notify residents to prepare for possible evacuation." },
        { icon: "🛣️", title: "Prepare Evacuation Routes", desc: "Clear and mark primary and secondary evacuation corridors." },
        { icon: "👮", title: "Alert Local Authorities", desc: "Brief police, fire, and medical services for potential deployment." },
        { icon: "📦", title: "Stage Relief Supplies", desc: "Pre-position food, water, and medical kits at staging areas." },
    ],
    Low: [
        { icon: "📊", title: "Continue Monitoring", desc: "Maintain sensor monitoring and satellite imagery analysis." },
        { icon: "📋", title: "Update Situation Report", desc: "Log current readings for trend analysis and forecasting." },
        { icon: "🔔", title: "Routine Status Update", desc: "Share periodic status updates with relevant departments." },
    ],
};

// =====================================================================
// Form submission
// =====================================================================
form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = {
        water_level: parseFloat(waterSlider.value),
        rainfall: selectedRainfall,
        population_density: selectedPopulation,
    };

    // UI loading state
    submitBtn.classList.add("loading");

    try {
        let url = FUNCTION_APP_URL;
        if (FUNCTION_KEY) {
            url += (url.includes("?") ? "&" : "?") + "code=" + FUNCTION_KEY;
        }

        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(errText || `Server error ${response.status}`);
        }

        const result = await response.json();
        displayResults(payload, result.prediction);
    } catch (err) {
        showError(err.message || "Failed to reach the prediction service.");
    } finally {
        submitBtn.classList.remove("loading");
    }
});

// =====================================================================
// Display results
// =====================================================================
function displayResults(input, prediction) {
    // Hide placeholder, show results
    placeholderState.style.display = "none";
    resultsContent.style.display = "block";

    // Force re-trigger animations
    resultsContent.style.animation = "none";
    void resultsContent.offsetHeight;
    resultsContent.style.animation = "";

    // Priority class
    const level = prediction.toLowerCase();
    predictionCard.className = "prediction-card " + level;
    predictionValue.textContent = prediction.toUpperCase();

    const now = new Date();
    predictionMeta.textContent =
        "Assessed at " +
        now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) +
        " — " +
        now.toLocaleDateString();

    // Summary grid
    summaryGrid.innerHTML = `
        <div class="summary-item">
            <div class="label">Water Level</div>
            <div class="value">${input.water_level.toFixed(1)}</div>
        </div>
        <div class="summary-item">
            <div class="label">Rainfall</div>
            <div class="value">${input.rainfall}</div>
        </div>
        <div class="summary-item">
            <div class="label">Population</div>
            <div class="value">${input.population_density}</div>
        </div>
    `;

    // Actions
    const actions = ACTIONS[prediction] || ACTIONS["Low"];
    actionsList.innerHTML = actions
        .map(
            (a) => `
        <div class="action-item ${level}">
            <span class="action-icon">${a.icon}</span>
            <div class="action-text">
                <div class="title">${a.title}</div>
                <div class="desc">${a.desc}</div>
            </div>
        </div>
    `
        )
        .join("");
}

// =====================================================================
// Error toast
// =====================================================================
function showError(message) {
    let toast = document.querySelector(".error-toast");
    if (!toast) {
        toast = document.createElement("div");
        toast.className = "error-toast";
        document.body.appendChild(toast);
    }
    toast.textContent = "⚠ " + message;
    requestAnimationFrame(() => toast.classList.add("visible"));
    setTimeout(() => toast.classList.remove("visible"), 5000);
}
