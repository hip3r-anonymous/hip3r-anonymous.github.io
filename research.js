const research = (() => {
  const { methods, scenes } = window.comparisonData;
  const tables = window.paperTables;
  const base = "assets/comparisons/";
  const overview = scenes.filter(s => ["drive05", "keble05", "spagna"].includes(s.id));
  const sites = scenes.filter(scene => scene.site);
  const views = [
    ["quad", "Global Overview"],
    ["error", "1 cm LiDAR Error"],
    ["detail", "4× Local Façade"],
  ];

  function choices(id, title, labels) {
    return `<div class="choices" id="${id}" role="group" aria-label="${title}">
      ${labels.map((label, i) => `<button type="button" data-index="${i}" aria-pressed="${i === 0}">${label}</button>`).join("")}
    </div>`;
  }

  function select(id, change) {
    const group = document.getElementById(id);
    group.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) return;
      for (const item of group.querySelectorAll("button")) item.setAttribute("aria-pressed", item === button);
      change(Number(button.dataset.index));
    });
  }

  function route(scene, full) {
    const prefix = scene.id + (full && scene.clipped ? "-full" : "");
    return `<article class="route">
      <header>
        <h3>${scene.name}</h3><span>${scene.frames.toLocaleString("en-US")} frames</span>
        <span class="scale">0 <i></i> ≥${scene.cap} m</span>
      </header>
      <div class="route-plots">
        ${methods.map((method, i) => `<figure>
          <h4>${method}</h4>
          <img loading="lazy" alt="${method} trajectory on ${scene.name}" width="910" height="806" src="${base}${prefix}-${i}.png">
          <figcaption>ATE <b>${scene.ate[i].toFixed(3)} m</b></figcaption>
        </figure>`).join("")}
      </div>
    </article>`;
  }

  function trajectoryPanel(selected, full = false) {
    return `<div class="route-sheet ${selected.length === 1 ? "single" : ""}">
      <div class="route-key"><span>Ground truth</span><span>3D position error (m)</span></div>
      ${selected.map(scene => route(scene, full)).join("")}
    </div>`;
  }

  function trajectories() {
    const groups = ["KITTI", "Oxford", "VBR"].map(dataset => {
      const buttons = scenes.map(({ name }, i) => name.startsWith(dataset + " ")
        ? `<button type="button" data-index="${i + 1}" aria-pressed="false" aria-label="${name}">${name.slice(dataset.length + 1)}</button>`
        : "").join("");
      return `<div class="route-group"><strong>${dataset}</strong><div>${buttons}</div></div>`;
    });
    return `<div class="choices" id="route-scenes" role="group" aria-label="Trajectory sequence">
        <button type="button" data-index="0" aria-pressed="true">All 3 Overview</button>
        ${groups.join("")}
      </div>
      <div id="route-panel" aria-live="polite">${trajectoryPanel(overview)}</div>
      <label class="extent"><input type="checkbox" id="full-path"> Show full <b>${overview.find(s => s.clipped).name}</b> extent
        <span>Dashed edge marks indicate clipping. ATE always includes the entire VGGT-SLAM 2.0 path.</span></label>
      <p class="research-note">Each route uses one Sim(3) alignment per method, a common projection and the same error scale. Color shows the average 3D error at the two ends of each segment. HiP3R uses VGGT-Omega throughout these comparisons.</p>`;
  }

  function scores(scene, i) {
    return `<strong>${methods[i]}</strong><span>F@0.50 ↑ <b>${scene.fScores[i].toFixed(3)}</b></span><span>ATE ↓ <b>${scene.ate[i].toFixed(3)} m</b></span>`;
  }

  function localImage(scene, key, i) {
    const prefix = scene.id === "keble05" ? "" : scene.id + "-";
    return `${base}${prefix}${key}-${i}.webp`;
  }

  function local() {
    return `<section class="section" id="local-recon-compare">
      <div class="section-head">
        <h2>Local 3D reconstruction</h2>
        <p>Explore three Oxford Spires sites, each captured in 320 frames. Drag across the façades, then switch to the error map to check the geometry against the official 1 cm Leica RTC360 scan.</p>
      </div>
      ${choices("local-scenes", "Oxford Spires site", sites.map(s => s.site))}
      ${choices("local-views", "Reconstruction view", views.map(v => v[1]))}
      <div class="local-layout">
        <aside>
          <h3>Left · Baseline</h3>
          ${choices("local-methods", "Left baseline", methods.slice(0, -1))}
          <p>All six methods share the same camera, crop and exposure at each site.</p>
        </aside>
        <div class="wipe-card">
          <div class="scores" aria-live="polite"><div>${scores(sites[0], 0)}</div><div>${scores(sites[0], 5)}</div></div>
          <div class="wipe wide-view">
            <div class="wipe-pair">
              ${[5, 0].map(i => `<img loading="lazy" src="${localImage(sites[0], views[0][0], i)}" alt="${methods[i]} · ${sites[0].site} · ${views[0][1]}">`).join("")}
            </div>
            <span class="crop-box" style="left:${sites[0].cropCenter[0] / 810 * 100}%;top:${sites[0].cropCenter[1] / 621 * 100}%" aria-hidden="true"></span>
            <span class="divider" aria-hidden="true"></span>
            <input type="range" min="0" max="100" step="0.1" value="50" aria-label="Percentage of image showing the baseline">
          </div>
          <div class="wipe-caption">
            <span id="wipe-tip" role="status">The red box marks the 4× façade view</span>
            <span class="scale lidar" hidden>LiDAR distance &nbsp; 0 <i></i> ≥2 m</span>
          </div>
        </div>
      </div>
      <p class="research-note">Blue indicates smaller distances to raw LiDAR returns. F@0.50 combines precision and recall within 0.50 m using 5 cm voxel centroids. F-score and ATE describe the full scene. HiP3R uses VGGT-Omega.</p>
      <details class="six-panel">
        <summary>Figure 3 · Keble College 05 · All six reconstructions and the Stage I → II seam</summary>
        <figure class="paper-image">
          <a href="${base}keble.png" target="_blank" rel="noopener">
            <img loading="lazy" src="${base}keble.png" width="2900" height="1869" alt="Six reconstructions, red-box crops and LiDAR error maps, with the Stage I and Stage II seam at frame 188.">
          </a>
          <figcaption>At frame 188, the two overlapping windows predict separate surfaces. Stage II reduces the mean gap from 0.282 m to 0.207 m across all 270 overlapping frames. Select the figure to enlarge.</figcaption>
        </figure>
      </details>
    </section>`;
  }

  function bindLocal() {
    const root = document.getElementById("local-recon-compare");
    const wipe = root.querySelector(".wipe");
    const input = wipe.querySelector("input");
    const tip = root.querySelector("#wipe-tip");
    const instruction = "Drag or use the arrow keys to move the divider";
    const crop = wipe.querySelector(".crop-box");
    let scene = sites[0], view = 0, method = 0, generation = 0;
    function move() {
      wipe.style.setProperty("--split", input.value + "%");
      input.setAttribute("aria-valuetext", input.value + "% baseline");
    }
    input.addEventListener("input", move);
    input.addEventListener("keydown", event => {
      if (!["ArrowRight", "ArrowLeft"].includes(event.key)) return;
      event.preventDefault();
      input.valueAsNumber += (event.key === "ArrowRight" ? 1 : -1) * (event.shiftKey ? 10 : 1);
      move();
    });
    async function update() {
      // Commit both images and the scores together, even on a slow connection.
      const request = ++generation;
      const [key, name] = views[view];
      const pair = [5, method].map(i => {
        const image = new Image();
        image.src = localImage(scene, key, i);
        image.alt = `${methods[i]} · ${scene.site} · ${name}`;
        return image;
      });
      tip.textContent = "Loading comparison…";
      try {
        await Promise.all(pair.map(image => image.decode()));
        if (request !== generation) return;
        wipe.querySelector(".wipe-pair").replaceChildren(...pair);
        wipe.classList.toggle("wide-view", key !== "detail");
        const [left, right] = root.querySelectorAll(".scores div");
        left.innerHTML = scores(scene, method);
        right.innerHTML = scores(scene, 5);
        // The crop center is in pixels on the 810 × 621 overview.
        crop.hidden = key !== "quad";
        crop.style.left = scene.cropCenter[0] / 810 * 100 + "%";
        crop.style.top = scene.cropCenter[1] / 621 * 100 + "%";
        root.querySelector(".lidar").hidden = key !== "error";
        tip.textContent = key === "quad" ? "The red box marks the 4× façade view" : instruction;
      } catch {
        if (request === generation) tip.textContent = "Image unavailable. Select a view to retry.";
      }
    }
    select("local-scenes", i => { scene = sites[i]; update(); });
    select("local-methods", i => { method = i; update(); });
    select("local-views", i => { view = i; update(); });
  }

  function table(title, headings, rows, order = []) {
    const best = order.map((direction, i) => {
      const values = rows.map(row => Number(row[i + 1].replaceAll(",", "")));
      return direction === "up" ? Math.max(...values) : Math.min(...values);
    });
    return `<div class="metric-table-wrap" role="region" tabindex="0" aria-label="${title}">
      <table>
        <thead><tr>${headings.map(label => `<th scope="col">${label}</th>`).join("")}</tr></thead>
        <tbody>${rows.map(([method, ...cells]) => `<tr class="${method.startsWith("HiP3R") ? "proposed" : ""}">
          <th scope="row">${method}</th>
          ${cells.map((cell, i) => Number(cell.replaceAll(",", "")) === best[i]
            ? `<td class="best"><strong>${cell}</strong></td>` : `<td>${cell}</td>`).join("")}
        </tr>`).join("")}</tbody>
      </table>
    </div>`;
  }

  const datasets = ["Equal-weight macro", "KITTI · 11", "Oxford Spires · 9", "VBR · 7"];
  function partialCoverage() {
    const glue = tables.pose.find(([name]) => name === "GlueMap");
    const stream = tables.pose.find(([name]) => name === "StreamVGGT");
    const score = ([ate, , , , , auc]) => `${ate} m / ${auc}%`;
    return `<div class="coverage">${table("Partial coverage by dataset", ["Dataset", glue[0], stream[0]], [
      ["KITTI", `11/11 · ${score(glue[2])}`, "2/11 · OOM on 9 drives"],
      ["Oxford Spires", `9/9 · ${score(glue[3])}`, `9/9 · ${score(stream[3])}`],
      ["VBR", "0/7 · >2.5 h per sequence", "0/7 · OOM on all 7 sequences"],
    ])}</div>
    <p class="research-note">Each cell shows completed runs and either ATE / AUC@30 or the reason runs stopped. GlueMap reached the 2.5-hour limit on every VBR sequence. StreamVGGT ran out of GPU memory (OOM) at frames 449–853 on the unfinished KITTI and VBR runs. Neither method has a macro score.</p>`;
  }

  function poseTable(index) {
    if (index === datasets.length) return partialCoverage();
    const rows = tables.pose.filter(row => row[index + 1]).map(row => [row[0], ...row[index + 1]]);
    return `${table(datasets[index],
      ["Method", "ATE <span>(m) ↓</span>", "RPE rot. <span>(°) ↓</span>", "RPE trans. <span>(m) ↓</span>",
        "AUC@5 <span>(%) ↑</span>", "AUC@15 <span>(%) ↑</span>", "AUC@30 <span>(%) ↑</span>"],
      rows, ["down", "down", "down", "up", "up", "up"])}
      <p class="research-note">Each dataset weights its sequences equally. The macro average weights the three datasets equally. Only complete results enter each view. Bold marks the best score in each column.</p>
      <p class="research-note">ATE measures translation RMSE after alignment. RPE measures rotation and translation errors between consecutive frames. AUC integrates pose recall over all frame pairs up to 5°, 15° or 30°. We compute margins before rounding.</p>`;
  }

  function results() {
    return `<section class="section" id="results">
      <div class="section-head"><h2>Benchmark results</h2>
        <p>20 systems completed all 27 sequences, including 16 external baselines and four HiP3R backbones. Two additional baselines completed only part of the benchmark.</p></div>
      <h3>Table 1 · Camera pose accuracy</h3>
      <p>HiP3R with LingBot-Map v2 achieves the lowest macro ATE (<strong>5.516 m</strong>). HiP3R with VGGT-Omega leads at all three AUC thresholds, reaching <strong>86.72%</strong> at AUC@30. Its lead over LingBot-Map v2, the strongest baseline at the two tighter thresholds, is <strong>18.37 percentage points</strong> at AUC@5 and <strong>28.94</strong> at AUC@15.</p>
      ${choices("dataset", "Pose benchmark", [...datasets, "Partial coverage"])}
      ${choices("pose-metrics", "Visible pose metrics", ["ATE & RPE", "Pose AUC"])}
      <div id="pose-table">${poseTable(0)}</div>
      <h3>Table 3 · Oxford Spires geometry and overlap</h3>
      <p>We compare nine traversals with 1 cm terrestrial LiDAR after trajectory alignment alone, without ICP. Accuracy measures distance from reconstruction to scan. Chamfer distance (CD) averages both directions.</p>
      ${table("Oxford geometry", ["Method", "Accuracy (m) ↓", "CD (m) ↓", "F@0.50 ↑", "F@0.50* ↑"], tables.geometry, ["down", "down", "up", "up"])}
      <p class="research-note">* With z-buffer filtering. F-scores use a 0.50 m threshold.</p>
      <h4>Cross-window 3D gaps at shared pixels</h4>
      ${table("Oxford overlap", ["Backbone", "Stage I (m)", "Stage II (m)", "Mean reduction", "Median reduction"], tables.overlap)}
      <p class="research-note">Stage columns report mean / median gaps. We average percentage reductions over traversals. Both gaps decreased in all 36 pairs. Better agreement between windows can still leave systematic depth errors.</p>
      <h3>Table 9 · End-to-end runtime</h3>
      <p>On a single L40S GPU, HiP3R with VGGT runs <strong>2.0×–3.6× faster</strong> than VGGT-Long. Macro ATE falls to <strong>10.968 m</strong>, compared with 44.743 m for VGGT-Long and 71.408 m for VGGT-SLAM 2.0.</p>
      ${table("Mean wall-clock seconds per sequence and macro ATE", ["Method", "KITTI (s) ↓", "Oxford (s) ↓", "VBR (s) ↓", "Macro ATE (m) ↓"], tables.runtime, ["down", "down", "down", "down"])}
      <p class="research-note">Times are mean wall-clock seconds per sequence, including inference and optimization.</p>
    </section>`;
  }

  function bind() {
    const extent = document.getElementById("full-path");
    let selected = overview;
    function redraw() {
      const clipped = selected.find(s => s.clipped);
      extent.parentElement.hidden = !clipped;
      if (clipped) extent.parentElement.querySelector("b").textContent = clipped.name;
      document.getElementById("route-panel").innerHTML = trajectoryPanel(selected, extent.checked);
    }
    extent.addEventListener("change", redraw);
    select("route-scenes", index => {
      selected = index ? [scenes[index - 1]] : overview;
      redraw();
    });
    const pose = document.getElementById("pose-table");
    select("dataset", index => {
      document.getElementById("pose-metrics").hidden = index === datasets.length;
      pose.innerHTML = poseTable(index);
    });
    select("pose-metrics", index => pose.classList.toggle("show-auc", index === 1));
    bindLocal();
  }
  return { trajectories, local, results, bind };
})();
