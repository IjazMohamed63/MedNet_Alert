// ============================================================
//  PharmaCast – LSTM Demand Prediction (TensorFlow.js)
// ============================================================

// ── Load TensorFlow.js dynamically ──────────────────────────
(function loadTF() {
  const s = document.createElement("script");
  s.src = "https://cdnjs.cloudflare.com/ajax/libs/tensorflow/4.17.0/tf.min.js";
  s.onload = () => console.log("TensorFlow.js loaded:", tf.version.tfjs);
  document.head.appendChild(s);
})();

// ── State ────────────────────────────────────────────────────
let rawData = [];
let forecastResults = [];
let chartAP, chartLoss, chartFC;

// ── Drag & Drop ──────────────────────────────────────────────
const uploadCard = document.getElementById("uploadCard");
uploadCard.addEventListener("dragover", (e) => {
  e.preventDefault();
  uploadCard.classList.add("dragover");
});
uploadCard.addEventListener("dragleave", () =>
  uploadCard.classList.remove("dragover"),
);
uploadCard.addEventListener("drop", (e) => {
  e.preventDefault();
  uploadCard.classList.remove("dragover");
  const file = e.dataTransfer.files[0];
  if (file) handleFile(file);
});

document.getElementById("csvInput").addEventListener("change", (e) => {
  if (e.target.files[0]) handleFile(e.target.files[0]);
});

// ── Handle CSV Upload ─────────────────────────────────────────
function handleFile(file) {
  document.getElementById("fileName").textContent = "✓ " + file.name;
  Papa.parse(file, {
    header: true,
    skipEmptyLines: true,
    complete: (result) => {
      rawData = result.data;
      populateMedicineSelect();
      document.getElementById("configPanel").style.display = "block";
      document
        .getElementById("configPanel")
        .scrollIntoView({ behavior: "smooth" });
    },
  });
}

function populateMedicineSelect() {
  const medicines = [
    ...new Set(rawData.map((r) => r.MedicineName).filter(Boolean)),
  ].sort();
  const sel = document.getElementById("medicineSelect");
  sel.innerHTML = medicines
    .map((m) => `<option value="${m}">${m}</option>`)
    .join("");
}

// ── Helpers ───────────────────────────────────────────────────
function getParam(id) {
  return parseFloat(document.getElementById(id).value);
}

function minMaxScale(arr) {
  const min = Math.min(...arr),
    max = Math.max(...arr);
  const scaled = arr.map((v) => (v - min) / (max - min + 1e-8));
  return { scaled, min, max };
}

function inverseScale(arr, min, max) {
  return arr.map((v) => v * (max - min + 1e-8) + min);
}

function createSequences(data, lookback) {
  const X = [],
    y = [];
  for (let i = 0; i < data.length - lookback; i++) {
    X.push(data.slice(i, i + lookback));
    y.push(data[i + lookback]);
  }
  return { X, y };
}

function addDays(dateStr, n) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
}

function setProgress(pct, label) {
  document.getElementById("progressBar").style.width = pct + "%";
  document.getElementById("progressLabel").textContent = label;
}

function addStep(text, status = "active") {
  const sl = document.getElementById("stepList");
  const div = document.createElement("div");
  div.className = "step-item " + status;
  div.id = "step_" + Date.now();
  div.textContent = (status === "done" ? "✓ " : "▶ ") + text;
  sl.appendChild(div);
  return div.id;
}

function completeStep(id) {
  const el = document.getElementById(id);
  if (el) {
    el.className = "step-item done";
    el.textContent = "✓ " + el.textContent.slice(2);
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ── MAIN LSTM PIPELINE ────────────────────────────────────────
async function runLSTM() {
  const medicine = document.getElementById("medicineSelect").value;
  const lookback = Math.round(getParam("lookback"));
  const epochs = Math.round(getParam("epochs"));
  const forecastDays = Math.round(getParam("forecastDays"));
  const trainSplit = getParam("trainSplit") / 100;
  const lstmUnits = Math.round(getParam("lstmUnits"));

  // Show progress section
  document.getElementById("progressSection").style.display = "block";
  document.getElementById("resultsSection").style.display = "none";
  document.getElementById("stepList").innerHTML = "";
  document.getElementById("runBtn").disabled = true;
  document
    .getElementById("progressSection")
    .scrollIntoView({ behavior: "smooth" });

  await sleep(100);

  // ── STEP 1: Filter & aggregate ───────────────────────────
  setProgress(5, "Step 1/6 – Preprocessing data...");
  const s1 = addStep("Filter medicine & aggregate daily sales");
  await sleep(200);

  const filtered = rawData.filter((r) => r.MedicineName === medicine);
  if (filtered.length < lookback + 5) {
    alert(
      `Not enough data rows for "${medicine}". Need at least ${lookback + 5} records.`,
    );
    document.getElementById("runBtn").disabled = false;
    return;
  }

  // Aggregate by date
  const dateMap = {};
  for (const row of filtered) {
    const date = row.Date ? row.Date.trim() : "";
    const qty = parseFloat(row.QuantitySold) || 0;
    if (!date) continue;
    dateMap[date] = (dateMap[date] || 0) + qty;
  }
  const dates = Object.keys(dateMap).sort();
  const qtySeries = dates.map((d) => dateMap[d]);

  completeStep(s1);
  setProgress(15, "Step 2/6 – Scaling & creating sequences...");
  const s2 = addStep("MinMax scaling + sliding window sequences");
  await sleep(200);

  // ── STEP 2: Scale ─────────────────────────────────────────
  const { scaled, min: sMin, max: sMax } = minMaxScale(qtySeries);
  const { X, y } = createSequences(scaled, lookback);

  const splitIdx = Math.floor(X.length * trainSplit);
  const X_train = X.slice(0, splitIdx);
  const y_train = y.slice(0, splitIdx);
  const X_test = X.slice(splitIdx);
  const y_test = y.slice(splitIdx);

  completeStep(s2);
  setProgress(25, "Step 3/6 – Building LSTM model...");
  const s3 = addStep("Build 2-layer LSTM architecture");
  await sleep(200);

  // ── STEP 3: Build model ───────────────────────────────────
  const model = tf.sequential();
  model.add(
    tf.layers.lstm({
      units: lstmUnits,
      returnSequences: true,
      inputShape: [lookback, 1],
    }),
  );
  model.add(tf.layers.dropout({ rate: 0.2 }));
  model.add(
    tf.layers.lstm({
      units: Math.max(8, Math.floor(lstmUnits / 2)),
      returnSequences: false,
    }),
  );
  model.add(tf.layers.dropout({ rate: 0.2 }));
  model.add(tf.layers.dense({ units: 1 }));
  model.compile({ optimizer: "adam", loss: "meanSquaredError" });

  completeStep(s3);
  setProgress(30, "Step 4/6 – Training LSTM...");
  const s4 = addStep(`Training ${epochs} epochs on ${X_train.length} samples`);

  // ── STEP 4: Train ─────────────────────────────────────────
  const Xt = tf.tensor3d(X_train.map((x) => x.map((v) => [v])));
  const yt = tf.tensor2d(y_train.map((v) => [v]));

  const lossHistory = [];
  const valLossHistory = [];

  await model.fit(Xt, yt, {
    epochs,
    batchSize: Math.max(4, Math.floor(X_train.length / 5)),
    validationSplit: 0.1,
    shuffle: true,
    callbacks: {
      onEpochEnd: async (epoch, logs) => {
        lossHistory.push(logs.loss);
        valLossHistory.push(logs.val_loss);
        const pct = 30 + Math.floor((epoch / epochs) * 40);
        setProgress(
          pct,
          `Step 4/6 – Training... epoch ${epoch + 1}/${epochs}  loss: ${logs.loss.toFixed(4)}`,
        );
        if (epoch % 10 === 0) await sleep(1);
      },
    },
  });
  Xt.dispose();
  yt.dispose();

  completeStep(s4);
  setProgress(72, "Step 5/6 – Evaluating on test set...");
  const s5 = addStep(`Evaluating on ${X_test.length} test samples`);
  await sleep(200);

  // ── STEP 5: Evaluate ─────────────────────────────────────
  const Xtest_t = tf.tensor3d(X_test.map((x) => x.map((v) => [v])));
  const predScaled = Array.from(model.predict(Xtest_t).dataSync());
  Xtest_t.dispose();

  const yPred = inverseScale(predScaled, sMin, sMax);
  const yTrue = inverseScale(y_test, sMin, sMax);

  const mae =
    yTrue.reduce((s, v, i) => s + Math.abs(v - yPred[i]), 0) / yTrue.length;
  const rmse = Math.sqrt(
    yTrue.reduce((s, v, i) => s + (v - yPred[i]) ** 2, 0) / yTrue.length,
  );
  const mape =
    (yTrue.reduce(
      (s, v, i) => s + Math.abs((v - yPred[i]) / (Math.abs(v) + 1e-8)),
      0,
    ) /
      yTrue.length) *
    100;
  const acc = Math.max(0, 100 - mape);

  completeStep(s5);
  setProgress(85, "Step 6/6 – Forecasting future demand...");
  const s6 = addStep(`Forecasting next ${forecastDays} days`);
  await sleep(200);

  // ── STEP 6: Forecast ─────────────────────────────────────
  let window = scaled.slice(-lookback).slice();
  const futureScaled = [];
  for (let i = 0; i < forecastDays; i++) {
    const inp = tf.tensor3d([window.slice(-lookback).map((v) => [v])]);
    const out = model.predict(inp).dataSync()[0];
    inp.dispose();
    futureScaled.push(out);
    window.push(out);
  }
  const futureQty = inverseScale(futureScaled, sMin, sMax).map((v) =>
    Math.max(0, Math.round(v)),
  );
  const futureDates = Array.from({ length: forecastDays }, (_, i) =>
    addDays(dates[dates.length - 1], i + 1),
  );

  forecastResults = futureDates.map((d, i) => ({ date: d, qty: futureQty[i] }));

  completeStep(s6);
  setProgress(100, "✓ Done!");
  await sleep(400);

  model.dispose();

  // ── RENDER RESULTS ────────────────────────────────────────
  renderResults({
    medicine,
    mae,
    rmse,
    mape,
    acc,
    testDates: dates.slice(splitIdx + lookback),
    yTrue,
    yPred,
    lossHistory,
    valLossHistory,
    futureDates,
    futureQty,
  });

  document.getElementById("runBtn").disabled = false;
}

// ── RENDER ────────────────────────────────────────────────────
function renderResults(r) {
  document.getElementById("resultsTitle").textContent =
    `📊 Results for ${r.medicine}`;
  document.getElementById("metMAE").textContent = r.mae.toFixed(2);
  document.getElementById("metRMSE").textContent = r.rmse.toFixed(2);
  document.getElementById("metMAPE").textContent = r.mape.toFixed(1) + "%";
  document.getElementById("metAcc").textContent = r.acc.toFixed(1) + "%";

  // Color accuracy
  const accEl = document.getElementById("metAcc");
  accEl.style.color =
    r.acc >= 80 ? "var(--green)" : r.acc >= 60 ? "var(--orange)" : "var(--red)";

  // Destroy old charts
  [chartAP, chartLoss, chartFC].forEach((c) => {
    if (c) c.destroy();
  });

  const chartDefaults = {
    responsive: true,
    plugins: {
      legend: {
        labels: { color: "#7c9ab5", font: { family: "JetBrains Mono" } },
      },
    },
    scales: {
      x: {
        ticks: { color: "#7c9ab5", maxTicksLimit: 10 },
        grid: { color: "rgba(255,255,255,0.04)" },
      },
      y: {
        ticks: { color: "#7c9ab5" },
        grid: { color: "rgba(255,255,255,0.04)" },
      },
    },
  };

  // Chart 1 – Actual vs Predicted
  chartAP = new Chart(document.getElementById("chartActualPred"), {
    type: "line",
    data: {
      labels: r.testDates,
      datasets: [
        {
          label: "Actual",
          data: r.yTrue,
          borderColor: "#00e5ff",
          backgroundColor: "rgba(0,229,255,0.05)",
          tension: 0.4,
          pointRadius: 2,
        },
        {
          label: "Predicted",
          data: r.yPred,
          borderColor: "#ff9100",
          backgroundColor: "rgba(255,145,0,0.05)",
          tension: 0.4,
          borderDash: [5, 3],
          pointRadius: 2,
        },
      ],
    },
    options: { ...chartDefaults },
  });

  // Chart 2 – Loss
  chartLoss = new Chart(document.getElementById("chartLoss"), {
    type: "line",
    data: {
      labels: r.lossHistory.map((_, i) => i + 1),
      datasets: [
        {
          label: "Train Loss",
          data: r.lossHistory,
          borderColor: "#00e5ff",
          tension: 0.4,
          pointRadius: 0,
        },
        {
          label: "Val Loss",
          data: r.valLossHistory,
          borderColor: "#7b5ea7",
          tension: 0.4,
          pointRadius: 0,
        },
      ],
    },
    options: { ...chartDefaults },
  });

  // Chart 3 – Forecast
  chartFC = new Chart(document.getElementById("chartForecast"), {
    type: "bar",
    data: {
      labels: r.futureDates,
      datasets: [
        {
          label: "Predicted Qty",
          data: r.futureQty,
          backgroundColor: r.futureQty.map(() => "rgba(0,229,255,0.6)"),
          borderColor: "rgba(0,229,255,1)",
          borderWidth: 1,
          borderRadius: 4,
        },
      ],
    },
    options: { ...chartDefaults },
  });

  // Forecast table
  const tbody = document.querySelector("#forecastTable tbody");
  tbody.innerHTML = forecastResults
    .map(
      (row) => `
    <tr>
      <td>${row.date}</td>
      <td><strong>${row.qty}</strong></td>
      <td>${Math.round(row.qty * 1.2)}</td>
    </tr>`,
    )
    .join("");

  document.getElementById("resultsSection").style.display = "block";
  document
    .getElementById("resultsSection")
    .scrollIntoView({ behavior: "smooth" });
}

// ── DOWNLOADS ─────────────────────────────────────────────────
function downloadForecastCSV() {
  const header = "Date,Predicted_QuantitySold,Suggested_Stock\n";
  const rows = forecastResults
    .map((r) => `${r.date},${r.qty},${Math.round(r.qty * 1.2)}`)
    .join("\n");
  triggerDownload("pharmacy_forecast.csv", "text/csv", header + rows);
}

function downloadReport() {
  const lines = [
    "=== PharmaCast LSTM Demand Prediction Report ===",
    "",
    `Medicine    : ${document.getElementById("medicineSelect").value}`,
    `MAE         : ${document.getElementById("metMAE").textContent}`,
    `RMSE        : ${document.getElementById("metRMSE").textContent}`,
    `MAPE        : ${document.getElementById("metMAPE").textContent}`,
    `Accuracy    : ${document.getElementById("metAcc").textContent}`,
    "",
    "--- Future Forecast ---",
    "Date, Predicted Qty, Suggested Stock",
    ...forecastResults.map(
      (r) => `${r.date}, ${r.qty}, ${Math.round(r.qty * 1.2)}`,
    ),
  ];
  triggerDownload("pharmacast_report.txt", "text/plain", lines.join("\n"));
}

function triggerDownload(filename, type, content) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  a.click();
}

function resetApp() {
  window.scrollTo({ top: 0, behavior: "smooth" });
  document.getElementById("resultsSection").style.display = "none";
  document.getElementById("progressSection").style.display = "none";
  document.getElementById("stepList").innerHTML = "";
}
