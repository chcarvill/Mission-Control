/* Omnis: portfolio map for Mission Control.
   Projects, the spreadsheets inside them, links to those spreadsheets, and a
   diagram of how each spreadsheet's tabs feed one another.
   Saved in this browser only, under localStorage key "mc_omnis". */
(function () {
  "use strict";
  var KEY = "mc_omnis";
  var P = document.getElementById("omnis-panel");
  if (!P) return;

  var TY = ["data", "auto", "ref", "note"];
  var TL = { data: "Enter data", auto: "Automatic", ref: "Reference", note: "Notes" };
  function T(id, name, type) { return { id: id, name: name, type: type }; }

  // The master spreadsheet that ties every business together. It sits above the business cards.
  var MASTER_ID = "omnis-master";
  function masterSeed() {
    return { id: MASTER_ID, name: "Omnis", color: "#a78bfa", files: [{ id: "omnis-master-file", name: "Omnis", url: "", loc: "", pl: "", tabs: [] }] };
  }

  // Pipelines are plain text: one step per line, "Step | What happens | Where | Done when | Status".
  // A line starting with # is the title.
  var EC_PL = [
    "# Lesson pipeline",
    "Ground the idea | Decide who the lesson is for, what it teaches and how it links to the curriculum. | You, then a new row on the Lessons sheet | Title, year level(s), subject and a one-line purpose are written down. | Idea",
    "Bounce ideas off Claude | Test, stretch and challenge the idea. | Claude | You have a strongest version, and nothing is final yet. | Idea",
    "Consolidate | Settle the final idea and write the summary. | Lessons sheet | The summary is final and the curriculum code is checked. | Drafting",
    "Create the lesson plan | Write the full lesson in the template and make the Word file. | Claude, then Word | It follows the template, and the file is named with a version and saved with the lesson. | Written, then Word file ready",
    "Upload to Supabase | Put the file in the right bucket. | Supabase storage | The bucket is public or private as intended, and the file name matches the sheet exactly. | Word file ready",
    "Add the SQL | Ask Claude for the insert code, one row for each year level. | Claude, then Supabase | It ran without errors, and there is a row for every year level. | Word file ready",
    "Update the HTML if necessary | Only when the website itself has to change, such as a new subject or year level. | Website files | The change is published and refreshed, or you have noted that no HTML change is needed. | Word file ready",
    "Confirm it works | Open the lesson from the live site in a private window, from every year level. | Live site | It opens correctly from each year level, and the Lessons sheet says Live. | Live"
  ].join("\n");
  var CP_PL = [
    "# Photo pipeline (draft, from your workbook)",
    "Idea | Decide the subject, the occasion, and which card designs will use it. | Photos tab: Subject / description, Intended occasion. | Which designs? Does the contrast rule apply to them? Is there a clear, even area near the top where the title will go? | Before Captured",
    "Take the photo | Shoot it with the card in mind and leave room for the title along the top. | Photos tab: File name, Date captured. | Light on top with a darker body, or dark on top with a lighter body. | Captured",
    "Contrast check | Compare the top portion of the photo with the body. | Contrast check log on the Pipeline tab. | Pass: the top is clearly lighter than the body, or clearly darker. Fail: the tones are mixed or similar, so neither a dark nor a white title will read. | Captured",
    "Edit and prepare | Crop and rotate to the shape the design needs (the Envelope picture is square and upright). | Photos tab: Status. | Looks right in a preview of the design, and the title area is clear. | Edited",
    "Approve | Final look on a mock card, with the title in the colour the contrast check gave. | Photos tab: Status. | Title is readable at print size. | Approved",
    "Insert code | SQL for the cards table: ask Claude, giving the slot name and file name. | Claude, then Supabase | | Approved",
    "Upload | Put the file in the right bucket (free-cards or premium-cards) with the agreed file name. If the page finds it through the cards table, add or edit that row. | Storage files tab. | File name matches exactly (capitals, hyphens, extension). In the cards table, the slot name is in the slot column and the file name is in print_path. | Approved",
    "Add to the organiser | Artwork tab: one row for the photo. Availability tab: one row for each design that offers it. | Artwork and Availability tabs. | Names match exactly. Category is set and Usable? is decided. | Approved",
    "Publish and check | Put the new index.html on the site, hard refresh, and open each design that offers the photo. | Photos tab: Deployed to design, and Status = Deployed. | The photo shows, there is no \u201cdid not load\u201d note at the top, the title is readable, and the print preview looks right. | Deployed"
  ].join("\n");

  function seed() {
    return {
      master: masterSeed(),
      projects: [
        { id: "ec", name: "EduCobber lesson tracker", color: "#60a5fa", files: [{ id: "ecf", name: "EduCobber lesson tracker", url: "", pl: EC_PL, tabs: [
          T("ec-ov", "Overview", "auto"), T("ec-pi", "Pipelines", "ref"), T("ec-le", "Lessons", "data"), T("ec-dl", "Drafting Lessons", "note"),
          T("ec-db", "Drafting Edu Books", "note"), T("ec-bg", "Books and Games", "data"), T("ec-li", "Lists", "ref"), T("ec-rm", "Read me", "ref")] }] },
        { id: "cp", name: "Card Portfolio Organiser", color: "#f59e0b", files: [{ id: "cpf", name: "Card Portfolio Organiser", url: "", pl: CP_PL, tabs: [
          T("cp-sh", "Start Here", "ref"), T("cp-pi", "Pipeline", "note"), T("cp-su", "Summary", "auto"), T("cp-de", "Designs", "data"),
          T("cp-aw", "Artwork", "data"), T("cp-sf", "Storage files", "ref"), T("cp-av", "Availability", "data"), T("cp-ph", "Photos", "data")] }] }
      ],
      links: [["ec-li", "ec-le"], ["ec-le", "ec-ov"], ["cp-de", "cp-su"], ["cp-av", "cp-su"], ["cp-ph", "cp-su"],
              ["cp-aw", "cp-su"], ["cp-aw", "cp-av"], ["cp-de", "cp-av"], ["cp-de", "cp-ph"]]
    };
  }

  var S, edit = false, linking = false, pend = null, view = null, armed = null, dragId = null, openPl = {};
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !Array.isArray(S.projects) || !Array.isArray(S.links)) { S = seed(); save(); }
  // Layouts saved before the master card existed (or loaded from older text) get one added
  function ensureMaster() {
    var m = S.master, changed = false;
    if (!m || typeof m !== "object") { S.master = masterSeed(); return true; }
    if (m.id !== MASTER_ID) { m.id = MASTER_ID; changed = true; }
    if (typeof m.name !== "string" || !m.name.trim()) { m.name = "Omnis"; changed = true; }
    if (!/^#[0-9a-fA-F]{6}$/.test(m.color || "")) { m.color = "#a78bfa"; changed = true; }
    if (!Array.isArray(m.files) || !m.files.length) { m.files = masterSeed().files; changed = true; }
    m.files = m.files.slice(0, 1);                       // the master card holds one spreadsheet
    var f = m.files[0];
    if (typeof f.id !== "string" || !f.id) { f.id = "omnis-master-file"; changed = true; }
    if (typeof f.name !== "string" || !f.name.trim()) { f.name = "Omnis"; changed = true; }
    if (!Array.isArray(f.tabs)) { f.tabs = []; changed = true; }
    if (f.pl === undefined) { f.pl = ""; changed = true; }
    return changed;
  }
  if (ensureMaster()) save();
  function ALL() { return [S.master].concat(S.projects); }
  (function () { // layouts saved before pipelines existed: add the starting pipelines once
    var sp = { ecf: EC_PL, cpf: CP_PL }, changed = false;
    S.projects.forEach(function (p) { (p.files || []).forEach(function (f) { if (f.pl === undefined) { f.pl = sp[f.id] || ""; changed = true; } }); });
    if (changed) save();
  })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  // ---------- styles (scoped to #omnis-panel, built on the app's own tokens) ----------
  var css = [
    "#omnis-panel [hidden]{display:none!important}",
    "#omnis-panel .om-wrap{padding:1.25rem 2.5rem 3rem}",
    "@media (max-width:700px){#omnis-panel .om-wrap{padding:1rem 1rem 2.5rem}}",
    "#omnis-panel .om-head{font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-hint)}",
    "#omnis-panel .om-lead{font-family:var(--sans);font-size:11px;color:var(--text-hint);margin:4px 0 14px;font-style:italic;max-width:70ch}",
    "#omnis-panel .om-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}",
    "#omnis-panel .pf-iconbtn.on{color:var(--active);border-color:var(--active);background:var(--active-bg)}",
    "#omnis-panel .pf-iconbtn.armed{color:#f87171;border-color:#f87171}",
    "#omnis-panel .om-hint{display:none;font-family:var(--sans);font-size:12px;color:var(--text-secondary);margin:0 0 10px}",
    "#omnis-panel.om-linking .om-hint{display:block}",
    "#omnis-panel .om-toast{font-family:var(--sans);font-size:12px;color:var(--text-secondary);min-height:18px;margin:0 0 8px}",
    "#omnis-panel .om-key{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:0 0 16px;font-family:var(--sans);font-size:11px;color:var(--text-hint)}",
    "#omnis-panel .om-key .om-chip{padding:2px 9px;pointer-events:none;min-height:0;font-size:11px;--c:var(--text-secondary)}",
    "#omnis-panel .om-stage{position:relative}",
    "#omnis-panel .om-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:16px;align-items:start}",
    "#omnis-panel .om-card,#omnis-panel .om-proj{background:var(--surface);border:.5px solid var(--border2);border-top:3px solid var(--c);border-radius:var(--radius);overflow:hidden}",
    "#omnis-panel .om-proj{max-width:640px}",
    "#omnis-panel .om-ph{padding:14px 16px 10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}",
    "#omnis-panel .om-nm{font-family:var(--sans);font-size:16px;font-weight:600;color:var(--text);text-decoration:none}",
    "#omnis-panel a.om-nm:hover{color:var(--c)}",
    "#omnis-panel .om-ph input[type=color]{width:30px;height:26px;padding:0;border:.5px solid var(--border2);border-radius:6px;background:none;cursor:pointer}",
    "#omnis-panel .om-fl{list-style:none;margin:0;padding:0 16px 10px}",
    "#omnis-panel .om-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:9px 0;border-top:.5px solid var(--border)}",
    "#omnis-panel .om-row:first-child{border-top:0}",
    "#omnis-panel .om-row .om-fn{flex:1 1 120px;font-family:var(--sans);font-size:13px;color:var(--text)}",
    "#omnis-panel .om-grip{display:none;cursor:grab;color:var(--text-hint);user-select:none}",
    "#omnis-panel.om-edit .om-grip{display:inline}",
    "#omnis-panel .om-ib{width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center;border:.5px solid var(--border2);border-radius:8px;background:none;color:var(--c);cursor:pointer;padding:0;text-decoration:none}",
    "#omnis-panel .om-ib:hover{border-color:var(--c);background:var(--surface2)}",
    "#omnis-panel .om-ib.off{color:var(--text-hint);opacity:.5;cursor:default}",
    "#omnis-panel .om-ib.off:hover{border-color:var(--border2);background:none}",
    "#omnis-panel .om-ib svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
    "#omnis-panel .om-url{flex:1 1 100%;font-family:var(--sans);font-size:12.5px;color:var(--text);background:var(--surface2);border:.5px solid var(--border2);border-radius:var(--radius-sm);padding:7px 9px}",
    "#omnis-panel .om-url:focus{outline:none;border-color:var(--text-hint)}",
    "#omnis-panel .om-locs{flex:1 1 100%;display:flex;flex-direction:column;gap:3px;min-width:0}",
    "#omnis-panel .om-loc{display:flex;gap:6px;min-width:0;font-family:var(--mono);font-size:11px;color:var(--text-hint)}",
    "#omnis-panel .om-loc>span:first-child{flex:none}",
    "#omnis-panel .om-loc .om-val{min-width:0;word-break:break-all}",
    "#omnis-panel .om-loc a{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--c);text-decoration:none}",
    "#omnis-panel .om-loc a:hover{text-decoration:underline}",
    "#omnis-panel.om-edit .om-row .om-locs{display:none}",
    "#omnis-panel .om-fh+.om-locs{margin:-3px 0 9px}",
    "#omnis-panel .om-pl{flex:1 1 100%;min-width:0;margin-top:2px}",
    "#omnis-panel .om-pl>summary{cursor:pointer;list-style:none;font-family:var(--mono);font-size:11px;letter-spacing:.04em;color:var(--text-secondary);padding:4px 0}",
    "#omnis-panel .om-pl>summary::-webkit-details-marker{display:none}",
    "#omnis-panel .om-pl>summary::before{content:'\\25b8';display:inline-block;width:1.3em;color:var(--c)}",
    "#omnis-panel .om-pl[open]>summary::before{content:'\\25be'}",
    "#omnis-panel .om-pl>summary:hover{color:var(--text)}",
    "#omnis-panel .om-steps{list-style:none;margin:6px 0 4px;padding:0;counter-reset:omstep;display:flex;flex-direction:column;gap:8px}",
    "#omnis-panel .om-steps>li{counter-increment:omstep;position:relative;padding:8px 10px 8px 36px;border:.5px solid var(--border);border-radius:var(--radius-sm);background:var(--surface2)}",
    "#omnis-panel .om-steps>li::before{content:counter(omstep);position:absolute;left:9px;top:8px;width:19px;height:19px;border-radius:50%;background:var(--c);color:#0e0f11;font:600 10.5px/19px var(--mono);text-align:center}",
    "#omnis-panel .om-sn{font-family:var(--sans);font-size:13px;font-weight:600;color:var(--text);margin-bottom:3px}",
    "#omnis-panel .om-steps dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font-family:var(--sans);font-size:12px}",
    "#omnis-panel .om-steps dt{font-family:var(--mono);font-size:10px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-hint);padding-top:2px}",
    "#omnis-panel .om-steps dd{margin:0;color:var(--text-secondary)}",
    "#omnis-panel.om-edit .om-row .om-pl{display:none}",
    "#omnis-panel.om-edit textarea.om-ed{display:block}",
    "#omnis-panel textarea.om-pltext{height:180px;font-size:11.5px;line-height:1.4}",
    "#omnis-panel .om-helpline{flex:1 1 100%;font-family:var(--sans);font-size:11px;color:var(--text-hint);margin-top:-4px}",
    "#omnis-panel .om-foot{padding:0 16px 14px}",
    "#omnis-panel .om-ed{display:none}",
    "#omnis-panel.om-edit .om-ed{display:flex;gap:6px;align-items:center}",
    "#omnis-panel .om-back{font-family:var(--mono);font-size:11px;letter-spacing:.05em;color:var(--text-secondary);text-decoration:none;display:inline-block;margin:0 0 12px;border:.5px solid var(--border2);border-radius:20px;padding:4px 12px;background:none;cursor:pointer}",
    "#omnis-panel .om-back:hover{color:var(--active);border-color:var(--active)}",
    "#omnis-panel .om-pb{padding:4px 12px 14px;display:flex;flex-direction:column;gap:12px}",
    "#omnis-panel .om-file{border:.5px solid var(--border);border-radius:var(--radius-sm);padding:10px;background:var(--bg)}",
    "#omnis-panel .om-fh{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:9px}",
    "#omnis-panel .om-fh .om-nm{font-size:13.5px;flex:1 1 auto}",
    "#omnis-panel .om-fh .om-ib{width:30px;height:30px}",
    "#omnis-panel .om-tabs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:7px}",
    "#omnis-panel .om-chip{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 9px;border:1px solid var(--c);border-radius:var(--radius-sm);background:var(--surface2);font-family:var(--sans);font-size:12.5px;color:var(--text);min-height:32px}",
    "#omnis-panel .om-chip.t-data{background:color-mix(in srgb,var(--c) 18%,var(--surface2));font-weight:600}",
    "#omnis-panel .om-chip.t-auto{border-style:dashed}",
    "#omnis-panel .om-chip.t-ref{border-color:var(--border2);border-width:.5px}",
    "#omnis-panel .om-chip.t-note{border-color:var(--border2);border-width:.5px;color:var(--text-secondary);font-style:italic}",
    "#omnis-panel .om-chip .om-ed .pf-iconbtn{padding:0 6px;font-size:10px}",
    "#omnis-panel .om-chip.pend{outline:2px solid var(--text);outline-offset:2px}",
    "#omnis-panel .om-chip.rel{box-shadow:0 0 0 2px var(--text)}",
    "#omnis-panel.om-linking .om-chip{cursor:crosshair}",
    "#omnis-panel [contenteditable=true]{outline:1px dashed var(--text-hint);outline-offset:2px;border-radius:2px;cursor:text}",
    "#omnis-panel .om-empty{font-family:var(--sans);font-size:12.5px;color:var(--text-hint)}",
    "#omnis-panel .om-lines{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}",
    "#omnis-panel .om-lines line{stroke:var(--text-secondary);stroke-width:1.5;opacity:.55}",
    "#omnis-panel .om-master{max-width:360px;margin:0 auto 34px}",
    "#omnis-panel .om-lines path.om-ml{fill:none;stroke:var(--text-secondary);stroke-width:1.5;opacity:.55}",
    "#omnis-panel .om-plan{margin-bottom:22px}",
    "#omnis-panel .om-sec{border:.5px solid var(--border);border-radius:var(--radius);background:var(--surface);margin-bottom:12px}",
    "#omnis-panel .om-sec>summary{cursor:pointer;list-style:none;padding:12px 16px;font-family:var(--mono);font-size:12px;letter-spacing:.06em;color:var(--text-secondary);display:flex;align-items:center;gap:10px}",
    "#omnis-panel .om-sec>summary::-webkit-details-marker{display:none}",
    "#omnis-panel .om-sec>summary::before{content:'\\25B8';font-size:11px;color:var(--text-hint);transition:transform .15s}",
    "#omnis-panel .om-sec[open]>summary::before{transform:rotate(90deg)}",
    "#omnis-panel .om-sec>summary:focus-visible{outline:2px solid var(--text-hint);outline-offset:-2px}",
    "#omnis-panel .om-sbody{padding:2px 16px 16px}",
    "#omnis-panel .om-wkrow{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;font-family:var(--sans);font-size:13px;color:var(--text)}",
    "#omnis-panel .om-sum{font-family:var(--mono);font-size:12px;color:#5cc9a0}",
    "#omnis-panel .om-sum.over{color:#e5a94a}",
    "#omnis-panel .om-planbar{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:12px}",
    "#omnis-panel .om-planbar .om-wkrow{margin-bottom:0}",
    "#omnis-panel .om-seg{display:inline-flex;border:.5px solid var(--border2);border-radius:20px;overflow:hidden}",
    "#omnis-panel .om-seg button{font-family:var(--sans);font-size:13px;padding:7px 16px;background:transparent;border:none;color:var(--text-secondary);cursor:pointer}",
    "#omnis-panel .om-seg button[aria-pressed=true]{background:var(--active-bg);color:var(--active);font-weight:600}",
    "#omnis-panel .om-seg button:focus-visible{outline:2px solid var(--active);outline-offset:-2px}",
    "#omnis-panel .om-num.om-days{width:52px}",
    "#omnis-panel .om-tw{overflow-x:auto}",
    "#omnis-panel .om-pt{border-collapse:collapse;width:100%;min-width:560px;font-family:var(--sans);font-size:13px}",
    "#omnis-panel .om-pt th,#omnis-panel .om-pt td{padding:6px 8px;text-align:right;border-top:.5px solid var(--border)}",
    "#omnis-panel .om-pt thead th{font-family:var(--mono);font-size:11px;font-weight:500;color:var(--text-secondary);border-top:0;border-bottom:3px solid var(--c,var(--border2))}",
    "#omnis-panel .om-pt th:first-child{text-align:left;font-weight:500;color:var(--text)}",
    "#omnis-panel .om-pt .om-tot{font-family:var(--mono);color:var(--text-secondary)}",
    "#omnis-panel .om-pt tfoot th,#omnis-panel .om-pt tfoot td{border-top:1px solid var(--border2);font-weight:600}",
    "#omnis-panel .om-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px}",
    "#omnis-panel .om-num,#omnis-panel .om-ti,#omnis-panel .om-ts{box-sizing:border-box;padding:6px 8px;background:var(--surface2);border:.5px solid var(--border2);border-radius:var(--radius-sm);color:var(--text);font-family:var(--sans);font-size:13px}",
    "#omnis-panel .om-num{width:68px;text-align:right;font-family:var(--mono)}",
    "#omnis-panel .om-ti,#omnis-panel .om-ts{width:100%}",
    "#omnis-panel .om-num:focus-visible,#omnis-panel .om-ti:focus-visible,#omnis-panel .om-ts:focus-visible{outline:2px solid var(--active);outline-offset:1px}",
    "#omnis-panel .om-help{font-family:var(--sans);font-size:12px;color:var(--text-hint);line-height:1.5;margin:0 0 12px}",
    "#omnis-panel .om-types{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}",
    "#omnis-panel .om-tc{border:.5px solid var(--border);border-top:3px solid var(--c);border-radius:var(--radius-sm);padding:12px;background:var(--surface2)}",
    "#omnis-panel .om-tch{font-family:var(--sans);font-size:14px;font-weight:600;color:var(--text)}",
    "#omnis-panel .om-tchint{font-family:var(--sans);font-size:12px;color:var(--text-hint);line-height:1.5;margin:2px 0 8px}",
    "#omnis-panel .om-tr{display:grid;grid-template-columns:1fr 28px;gap:6px;padding:8px 0;border-top:.5px solid var(--border)}",
    "#omnis-panel .om-tr .om-tnote,#omnis-panel .om-tr .om-ts{grid-column:1 / -1}",
    "#omnis-panel .om-tx{background:none;border:none;cursor:pointer;color:var(--text-hint);font-size:18px;line-height:1}",
    "#omnis-panel .om-tx:hover{color:var(--text)}",
    "#omnis-panel .om-tnone{margin:0 0 8px}",
    "#omnis-panel .om-lines.dim line{opacity:.08}",
    "#omnis-panel .om-lines.dim line.on{opacity:1;stroke:var(--text);stroke-width:2.2}",
    "#omnis-panel dialog{background:var(--surface);color:var(--text);border:.5px solid var(--border2);border-radius:var(--radius);width:min(560px,92vw);padding:1.1rem}",
    "#omnis-panel dialog::backdrop{background:rgba(0,0,0,.6)}",
    "#omnis-panel textarea{width:100%;height:240px;font-family:var(--mono);font-size:11.5px;line-height:1.4;background:var(--surface2);color:var(--text);border:.5px solid var(--border2);border-radius:var(--radius-sm);padding:8px}",
    "#omnis-panel .om-btnrow{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}"
  ].join("\n");
  var st = document.createElement("style");
  st.id = "omnis-styles";
  st.textContent = css;
  document.head.appendChild(st);

  // ---------- skeleton ----------
  P.innerHTML =
    '<div class="om-wrap">' +
      '<div class="om-head">Omnis \u2014 projects and spreadsheets</div>' +
      '<div class="om-lead">Choose a project. Beside each spreadsheet, the grid icon opens the file and the diagram icon shows how its tabs connect. Saved in this browser only (it is not part of Portfolio \u2192 Export backup); use Save or load layout while editing to keep a copy.</div>' +
      '<div class="om-bar">' +
        '<button class="pf-iconbtn" id="om-edit">Edit layout</button>' +
        '<button class="pf-iconbtn" id="om-addp" hidden>Add project</button>' +
        '<button class="pf-iconbtn" id="om-link" hidden>Draw links</button>' +
        '<button class="pf-iconbtn" id="om-data" hidden>Save or load layout</button>' +
        '<button class="pf-iconbtn" id="om-reset" hidden>Reset to start</button>' +
      '</div>' +
      '<p class="om-hint">Click a tab, then the tab it feeds. Click the same pair again to remove that line.</p>' +
      '<p class="om-toast" id="om-toast" role="status"></p>' +
      '<div class="om-key" id="om-key" hidden><span class="om-chip t-data">Enter data</span><span class="om-chip t-auto">Automatic</span><span class="om-chip t-ref">Reference</span><span class="om-chip t-note">Notes</span><span>An arrowhead means \u201cfeeds into\u201d. Hover a tab to trace its lines.</span></div>' +
      '<div class="om-plan" id="om-plan"></div>' +
      '<div class="om-stage" id="om-stage"><div id="om-view"></div>' +
        '<svg class="om-lines" id="om-lines" aria-hidden="true"><defs><marker id="om-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9z" style="fill:#8b909a"/></marker></defs></svg>' +
      '</div>' +
      '<dialog id="om-dlg"><strong style="font-family:var(--sans);font-size:14px">Save or load layout</strong>' +
        '<p class="om-empty" style="margin:6px 0 10px">Copy this text somewhere safe to keep a backup, including your spreadsheet links. To restore, paste it here and choose Load.</p>' +
        '<textarea id="om-json" spellcheck="false"></textarea><p class="om-empty" id="om-msg" style="margin-top:8px"></p>' +
        '<div class="om-btnrow"><button class="pf-iconbtn" id="om-load">Load this layout</button><button class="pf-iconbtn" id="om-close">Close</button></div></dialog>' +
    '</div>';

  function $(id) { return P.querySelector("#" + id); }
  var V = $("om-view"), L = $("om-lines");

  // ---------- helpers ----------
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function uid() { return "x" + Math.random().toString(36).slice(2, 8); }
  function okc(c) { return /^#[0-9a-fA-F]{6}$/.test(c) ? c : "#8b909a"; }
  function okurl(u) { return /^https:\/\//i.test(u || ""); }
  function ce() { return edit && !linking ? "true" : "false"; }

  // ---------- workflow plan: hours per week for each business, and the task types ----------
  // Saved under its own name (mc_workflow) so other tabs can read it later.
  var WKEY = "mc_workflow";
  var CATS = [
    { k: "desk", n: "Desk", c: "#60a5fa", h: "Work done alone, at a screen or with paperwork." },
    { k: "direct", n: "Direct Interaction", c: "#f59e0b", h: "Any exchange with another person: calls, meetings, one-to-one messages." },
    { k: "legwork", n: "Legwork", c: "#2bce8c", h: "Physical, out-and-about activity." },
    { k: "macro", n: "Macro-level", c: "#a78bfa", h: "Business planning, reviewing and deciding." }
  ];
  function wSeed() {
    return { weekHours: 40, days: 5, unit: "week", hours: {}, types: [
      { id: "wt-content", name: "Content design and creation", cat: "desk", note: "" },
      { id: "wt-web", name: "Website formatting", cat: "desk", note: "" },
      { id: "wt-marketing", name: "Creating marketing material", cat: "desk", note: "" },
      { id: "wt-writing", name: "Writing", cat: "desk", note: "books, lessons, greeting cards, coaching sessions" },
      { id: "wt-scouting", name: "Scouting", cat: "legwork", note: "filming locations, photo shots" },
      { id: "wt-interviews", name: "Conducting interviews", cat: "direct", note: "" }
    ] };
  }
  function wLoad() {
    var w = null;
    try { w = JSON.parse(localStorage.getItem(WKEY)); } catch (e) {}
    if (!w || typeof w !== "object") return wSeed();
    var wk = parseFloat(w.weekHours);
    var dy = parseInt(w.days, 10);
    var out = { weekHours: wk > 0 && wk <= 168 ? wk : 40, days: dy >= 1 && dy <= 7 ? dy : 5, unit: w.unit === "day" ? "day" : "week", hours: {}, types: [] };
    if (w.hours && typeof w.hours === "object") Object.keys(w.hours).forEach(function (pid) {
      var row = w.hours[pid], clean = {};
      if (row && typeof row === "object") CATS.forEach(function (c) { var n = parseFloat(row[c.k]); if (n > 0 && n <= 168) clean[c.k] = n; });
      if (Object.keys(clean).length) out.hours[pid] = clean;
    });
    if (Array.isArray(w.types)) {
      w.types.forEach(function (t) {
        if (!t || typeof t !== "object") return;
        var cat = CATS.some(function (c) { return c.k === t.cat; }) ? t.cat : "desk";   // an unknown kind of work falls back to Desk
        out.types.push({ id: typeof t.id === "string" && t.id ? t.id : uid(), name: String(t.name || "").slice(0, 80), cat: cat, note: String(t.note || "").slice(0, 160) });
      });
    } else { out.types = wSeed().types; }
    return out;
  }
  var W = wLoad();
  function wSave() { try { localStorage.setItem(WKEY, JSON.stringify(W)); } catch (e) {} }

  var planOpen = { plan: true, types: true };
  function nz(n) { return Math.round(n * 10) / 10; }
  function wRow(pid) { var r = W.hours[pid] || {}, t = 0; CATS.forEach(function (c) { t += r[c.k] || 0; }); return t; }
  function wCol(k) { var t = 0; S.projects.forEach(function (p) { t += (W.hours[p.id] || {})[k] || 0; }); return t; }
  function wGrand() { var t = 0; CATS.forEach(function (c) { t += wCol(c.k); }); return t; }
  // Hours are always saved per week. "Per day" shows them divided by the days in a working week.
  function perDay() { return W.unit === "day"; }
  function sh(n) { return Math.round((perDay() ? n / W.days : n) * 100) / 100; }          // saved weekly hours -> shown hours
  function wSummary() {
    var u = perDay() ? " a day" : "", cap = sh(W.weekHours), g = sh(wGrand()), diff = Math.round((cap - g) * 100) / 100;
    return diff >= 0 ? "Planned " + g + " h of " + cap + " h" + u + ". Unallocated: " + diff + " h."
                     : "Planned " + g + " h of " + cap + " h" + u + ". Over by " + (-diff) + " h.";
  }

  function typeRow(t) {
    return '<div class="om-tr">' +
      '<input class="om-ti" type="text" maxlength="80" data-wtn="' + esc(t.id) + '" value="' + esc(t.name) + '" placeholder="Task type" aria-label="Task type name">' +
      '<button type="button" class="om-tx" data-wtdel="' + esc(t.id) + '" aria-label="Remove ' + esc(t.name || "this task type") + '">\u00d7</button>' +
      '<input class="om-ti om-tnote" type="text" maxlength="160" data-wtt="' + esc(t.id) + '" value="' + esc(t.note) + '" placeholder="Examples (optional)" aria-label="Examples for ' + esc(t.name || "this task type") + '">' +
      '<select class="om-ts" data-wtc="' + esc(t.id) + '" aria-label="Kind of work">' +
        CATS.map(function (c) { return '<option value="' + c.k + '"' + (c.k === t.cat ? " selected" : "") + '>' + esc(c.n) + '</option>'; }).join("") +
      '</select></div>';
  }

  function renderPlan() {
    var host = $("om-plan");
    if (!host) return;
    var day = perDay(), unitWord = day ? "day" : "week";
    var table = S.projects.length
      ? '<div class="om-tw"><table class="om-pt"><thead><tr><th scope="col">Business</th>' +
          CATS.map(function (c) { return '<th scope="col" style="--c:' + c.c + '">' + esc(c.n) + '</th>'; }).join("") + '<th scope="col">Total</th></tr></thead><tbody>' +
          S.projects.map(function (p) {
            var r = W.hours[p.id] || {};
            return '<tr><th scope="row"><span class="om-dot" style="background:' + okc(p.color) + '"></span>' + esc(p.name) + '</th>' +
              CATS.map(function (c) {
                return '<td><input class="om-num" type="number" min="0" max="' + (day ? 24 : 168) + '" step="' + (day ? 0.25 : 0.5) + '" inputmode="decimal" data-wh="' + esc(p.id) + '|' + c.k + '" value="' + (r[c.k] ? sh(r[c.k]) : "") +
                  '" aria-label="' + esc(p.name) + ', ' + esc(c.n) + ', hours per ' + unitWord + '"></td>';
              }).join("") + '<td class="om-tot" data-rt="' + esc(p.id) + '">' + sh(wRow(p.id)) + '</td></tr>';
          }).join("") + '</tbody><tfoot><tr><th scope="row">Total</th>' +
          CATS.map(function (c) { return '<td class="om-tot" data-ct="' + c.k + '">' + sh(wCol(c.k)) + '</td>'; }).join("") +
          '<td class="om-tot" data-gt>' + sh(wGrand()) + '</td></tr></tfoot></table></div>'
      : '<p class="om-empty">Add a project (Edit layout, then Add project) and it will appear here as a row.</p>';

    host.innerHTML =
      '<details class="om-sec" data-sec="plan"' + (planOpen.plan ? " open" : "") + '><summary>Time plan: hours per ' + unitWord + '</summary><div class="om-sbody">' +
        '<div class="om-planbar">' +
          '<div class="om-seg" role="group" aria-label="Show hours per">' +
            '<button type="button" data-unit="week" aria-pressed="' + (!day) + '">Per week</button>' +
            '<button type="button" data-unit="day" aria-pressed="' + day + '">Per day</button></div>' +
          '<div class="om-wkrow"><label for="om-wk">Working week</label>' +
            '<input id="om-wk" class="om-num" type="number" min="1" max="168" step="0.5" inputmode="decimal" data-wk value="' + W.weekHours + '"><span>hours over</span>' +
            '<input id="om-wd" class="om-num om-days" type="number" min="1" max="7" step="1" inputmode="numeric" data-wd value="' + W.days + '" aria-label="Days in a working week"><span>days</span></div>' +
        '</div>' +
        '<div class="om-wkrow"><span class="om-sum' + (wGrand() > W.weekHours ? " over" : "") + '" data-sum role="status">' + esc(wSummary()) + '</span></div>' +
        (day ? '<p class="om-help">Per-day figures are your weekly plan divided by ' + W.days + ' working days. Change the days above if your week is different.</p>' : '') +
        table +
      '</div></details>' +
      '<details class="om-sec" data-sec="types"' + (planOpen.types ? " open" : "") + '><summary>Task types</summary><div class="om-sbody">' +
        '<p class="om-help">Every task type belongs to one kind of work. Add your own, rename them, or move one to a different kind of work.</p>' +
        '<div class="om-types">' + CATS.map(function (c) {
          var list = W.types.filter(function (t) { return t.cat === c.k; });
          return '<section class="om-tc" style="--c:' + c.c + '"><div class="om-tch">' + esc(c.n) + '</div><div class="om-tchint">' + esc(c.h) + '</div>' +
            (list.length ? list.map(typeRow).join("") : '<p class="om-empty om-tnone">Nothing here yet.</p>') +
            '<button type="button" class="pf-iconbtn" data-wtadd="' + c.k + '">+ Add task type</button></section>';
        }).join("") + '</div></div></details>';
  }

  // Update the totals in place, so typing is never interrupted by a redraw
  function updateSums() {
    var host = $("om-plan");
    Array.prototype.forEach.call(host.querySelectorAll("[data-rt]"), function (td) { td.textContent = sh(wRow(td.dataset.rt)); });
    Array.prototype.forEach.call(host.querySelectorAll("[data-ct]"), function (td) { td.textContent = sh(wCol(td.dataset.ct)); });
    var gt = host.querySelector("[data-gt]"); if (gt) gt.textContent = sh(wGrand());
    var sum = host.querySelector("[data-sum]");
    if (sum) { sum.textContent = wSummary(); sum.classList.toggle("over", wGrand() > W.weekHours); }
  }

  function wType(id) { return W.types.filter(function (t) { return t.id === id; })[0]; }

  (function wireOmniPlan() {
    var host = $("om-plan");
    host.addEventListener("toggle", function (e) { var k = e.target.dataset && e.target.dataset.sec; if (k) planOpen[k] = e.target.open; }, true);

    host.addEventListener("input", function (e) {
      var d = e.target.dataset || {};
      if (d.wh) {
        var a = d.wh.split("|"), n = parseFloat(e.target.value);
        if (n > 0) {
          var cap = perDay() ? 24 : 168;
          if (n > cap) n = cap;
          var weekly = perDay() ? Math.round(n * W.days * 10000) / 10000 : n;      // always saved as hours per week
          (W.hours[a[0]] = W.hours[a[0]] || {})[a[1]] = weekly;
        } else if (W.hours[a[0]]) { delete W.hours[a[0]][a[1]]; if (!Object.keys(W.hours[a[0]]).length) delete W.hours[a[0]]; }
        wSave(); updateSums();
      } else if (d.wtn || d.wtt) {
        var t = wType(d.wtn || d.wtt);
        if (t) { if (d.wtn) t.name = e.target.value; else t.note = e.target.value; wSave(); }
      }
    });

    host.addEventListener("change", function (e) {
      var d = e.target.dataset || {};
      if (e.target.hasAttribute("data-wk")) {
        var wk = parseFloat(e.target.value);
        if (wk > 0 && wk <= 168) { W.weekHours = wk; wSave(); updateSums(); }
        e.target.value = W.weekHours;                                   // an unusable entry goes back to the saved value
      } else if (e.target.hasAttribute("data-wd")) {
        var dy = parseInt(e.target.value, 10);
        if (dy >= 1 && dy <= 7) { W.days = dy; wSave(); renderPlan(); }
        else e.target.value = W.days;
      } else if (d.wh) {
        var a = d.wh.split("|"), v = (W.hours[a[0]] || {})[a[1]];
        e.target.value = v ? sh(v) : "";                                 // show what was actually saved (for example the cap if you typed too much)
      } else if (d.wtc) {
        var t = wType(d.wtc);
        if (t && CATS.some(function (c) { return c.k === e.target.value; })) { t.cat = e.target.value; wSave(); renderPlan(); }
      }
    });

    host.addEventListener("click", function (e) {
      var add = e.target.closest("[data-wtadd]"), del = e.target.closest("[data-wtdel]"), un = e.target.closest("[data-unit]");
      if (un) {
        if (un.dataset.unit !== W.unit) { W.unit = un.dataset.unit === "day" ? "day" : "week"; wSave(); renderPlan(); }
        var again = host.querySelector('[data-unit="' + W.unit + '"]'); if (again) again.focus();
      } else if (add) {
        var t = { id: uid(), name: "", cat: add.dataset.wtadd, note: "" };
        W.types.push(t); wSave(); renderPlan();
        var f = host.querySelector('[data-wtn="' + t.id + '"]'); if (f) f.focus();
      } else if (del) {
        var x = wType(del.dataset.wtdel);
        if (!x) return;
        if ((x.name.trim() || x.note.trim()) && !window.confirm('Remove "' + (x.name.trim() || "this task type") + '"?')) return;
        W.types = W.types.filter(function (y) { return y.id !== x.id; }); wSave(); renderPlan();
      }
    });
  })();
  function toast(m) { $("om-toast").textContent = m; }
  var IG = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/></svg>';
  var ID = '<svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="12" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8.3 7l7.4 4M8.3 17l7.4-4"/></svg>';

  function find(k, id) {
    var all = ALL();
    for (var i = 0; i < all.length; i++) {
      var p = all[i];
      if (k === "p" && p.id === id) return p;
      for (var j = 0; j < p.files.length; j++) {
        var f = p.files[j];
        if (k === "f" && f.id === id) return f;
        for (var m = 0; m < f.tabs.length; m++) if (k === "t" && f.tabs[m].id === id) return f.tabs[m];
      }
    }
    return null;
  }

  function openBtn(f) {
    return okurl(f.url)
      ? '<a class="om-ib" href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer" title="Open the spreadsheet" aria-label="Open ' + esc(f.name) + '">' + IG + '</a>'
      : '<span class="om-ib off" title="No link yet. Choose Edit layout to add one." role="img" aria-label="No link yet for ' + esc(f.name) + '">' + IG + '</span>';
  }
  function delLabel(key) { return armed === key ? "Click again to delete" : "Delete"; }

  function locs(f) {
    var h = "";
    if (okurl(f.url)) h += '<div class="om-loc"><span>Online:</span><a href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(f.url) + '">' + esc(f.url) + '</a></div>';
    if (f.loc) h += '<div class="om-loc"><span>Saved at:</span><span class="om-val">' + esc(f.loc) + '</span></div>';
    return h ? '<div class="om-locs">' + h + '</div>' : "";
  }

  function parsePl(t) {
    var title = "", steps = [];
    String(t || "").split("\n").forEach(function (ln) {
      ln = ln.trim();
      if (!ln) return;
      if (ln.charAt(0) === "#") { title = ln.replace(/^#+\s*/, ""); return; }
      var parts = ln.split("|").map(function (x) { return x.trim(); });
      if (parts[0]) steps.push(parts);
    });
    return { title: title, steps: steps };
  }
  function plHtml(f) {
    var d = parsePl(f.pl);
    if (!d.steps.length) return "";
    var h = '<details class="om-pl" data-pl="' + esc(f.id) + '"' + (openPl[f.id] ? " open" : "") + '><summary>' + esc(d.title || "Pipeline") + " \u00b7 " + d.steps.length + (d.steps.length === 1 ? " step" : " steps") + '</summary><ol class="om-steps">';
    d.steps.forEach(function (st) {
      h += '<li><div class="om-sn">' + esc(st[0]) + '</div><dl>';
      [["What", st[1]], ["Where", st[2]], ["Done when", st[3]], ["Status", st[4]]].forEach(function (x) { if (x[1]) h += "<dt>" + x[0] + "</dt><dd>" + esc(x[1]) + "</dd>"; });
      h += "</dl></li>";
    });
    return h + "</ol></details>";
  }

  function row(f, p) {
    var isM = p.id === MASTER_ID;
    return '<li class="om-row" data-f="' + esc(f.id) + '">' + (isM ? "" : '<span class="om-grip" title="Drag to another project">\u22ee\u22ee</span>') +
      '<span class="om-fn" data-e="f:' + esc(f.id) + '" contenteditable="' + ce() + '">' + esc(f.name) + '</span>' + openBtn(f) +
      '<button class="om-ib" data-act="open" data-p="' + esc(p.id) + '" title="See how the tabs connect" aria-label="Show details for ' + esc(f.name) + '">' + ID + '</button>' +
      (isM ? "" : '<span class="om-ed"><button class="pf-iconbtn' + (armed === "f" + f.id ? " armed" : "") + '" data-act="delf" data-f="' + esc(f.id) + '">' + delLabel("f" + f.id) + '</button></span>') +
      locs(f) + plHtml(f) +
      '<input class="om-ed om-url" data-url="' + esc(f.id) + '" value="' + esc(f.url || "") + '" placeholder="Paste the spreadsheet link (https://\u2026)" aria-label="Link for ' + esc(f.name) + '">' +
      '<input class="om-ed om-url" data-loc="' + esc(f.id) + '" maxlength="300" value="' + esc(f.loc || "") + '" placeholder="Where it lives on your computer (a note only, not a link)" aria-label="Location note for ' + esc(f.name) + '">' +
      '<textarea class="om-ed om-url om-pltext" data-plx="' + esc(f.id) + '" spellcheck="false" aria-label="Pipeline steps for ' + esc(f.name) + '" placeholder="Pipeline: one step per line">' + esc(f.pl || "") + '</textarea>' +
      '<div class="om-ed om-helpline">Pipeline: one step per line as Step | What happens | Where | Done when | Status. A line starting with # is the title.</div></li>';
  }
  function card(p) {
    var isM = p.id === MASTER_ID;
    return '<section class="om-card" data-p="' + esc(p.id) + '" style="--c:' + okc(p.color) + '"><div class="om-ph">' +
      (edit ? '<span class="om-nm" data-e="p:' + esc(p.id) + '" contenteditable="' + ce() + '">' + esc(p.name) + '</span>'
            : '<a class="om-nm" href="#" data-act="open" data-p="' + esc(p.id) + '">' + esc(p.name) + '</a>') +
      '<span class="om-ed"><input type="color" value="' + okc(p.color) + '" data-col="' + esc(p.id) + '" aria-label="Project colour">' +
      (isM ? "" : '<button class="pf-iconbtn' + (armed === "p" + p.id ? " armed" : "") + '" data-act="delp" data-p="' + esc(p.id) + '">' + delLabel("p" + p.id) + '</button>') + '</span></div>' +
      '<ul class="om-fl">' + (p.files.map(function (f) { return row(f, p); }).join("") || '<li class="om-empty">No spreadsheets yet.</li>') + '</ul>' +
      (isM ? "" : '<div class="om-ed om-foot"><button class="pf-iconbtn" data-act="addf" data-p="' + esc(p.id) + '">Add spreadsheet</button></div>') + '</section>';
  }
  function fileHtml(f) {
    return '<div class="om-file" data-f="' + esc(f.id) + '"><div class="om-fh"><span class="om-nm" data-e="f:' + esc(f.id) + '" contenteditable="' + ce() + '">' + esc(f.name) + '</span>' + openBtn(f) +
      '<span class="om-ed"><button class="pf-iconbtn" data-act="addt" data-f="' + esc(f.id) + '">Add tab</button></span></div>' +
      locs(f) + plHtml(f) + '<div class="om-tabs">' +
      (f.tabs.map(function (t) {
        return '<div class="om-chip t-' + esc(t.type) + '" data-t="' + esc(t.id) + '" title="' + esc(TL[t.type] || "") + '"><span data-e="t:' + esc(t.id) + '" contenteditable="' + ce() + '">' + esc(t.name) + '</span>' +
          '<span class="om-ed"><button class="pf-iconbtn" data-act="ty" data-t="' + esc(t.id) + '" title="Change type">' + esc(TL[t.type] || "") + '</button>' +
          '<button class="pf-iconbtn" data-act="delt" data-t="' + esc(t.id) + '" aria-label="Delete tab">\u00d7</button></span></div>';
      }).join("") || '<p class="om-empty">No tabs yet.</p>') + '</div></div>';
  }
  function detail(p) {
    return '<button class="om-back" data-act="home">\u2190 All projects</button>' +
      '<section class="om-proj" style="--c:' + okc(p.color) + '"><div class="om-ph"><span class="om-nm" data-e="p:' + esc(p.id) + '" contenteditable="' + ce() + '">' + esc(p.name) + '</span></div><div class="om-pb">' +
      (p.files.map(fileHtml).join("") || '<p class="om-empty">No spreadsheets yet. Go back, choose Edit layout, then Add spreadsheet.</p>') + '</div></section>';
  }

  // ---------- render ----------
  function render() {
    var pr = view && find("p", view);
    if (!pr) { view = null; linking = false; }
    P.classList.toggle("om-edit", edit);
    P.classList.toggle("om-linking", linking);
    $("om-addp").hidden = !(edit && !pr);
    $("om-link").hidden = !(edit && pr);
    $("om-data").hidden = !edit;
    $("om-reset").hidden = !(edit && !pr);
    $("om-key").hidden = !pr;
    $("om-plan").hidden = !!pr;
    if (!pr) renderPlan();
    V.innerHTML = pr ? detail(pr)
      : '<div class="om-master">' + card(S.master) + '</div>' +
        (S.projects.length ? '<div class="om-grid">' + S.projects.map(card).join("") + '</div>'
                           : '<p class="om-empty">No projects yet. Choose Edit layout, then Add project.</p>');
    $("om-edit").textContent = edit ? "Done editing" : "Edit layout";
    $("om-edit").classList.toggle("on", edit);
    $("om-link").textContent = linking ? "Stop drawing links" : "Draw links";
    $("om-link").classList.toggle("on", linking);
    $("om-reset").textContent = armed === "reset" ? "Click again to reset" : "Reset to start";
    $("om-reset").classList.toggle("armed", armed === "reset");
    requestAnimationFrame(draw);
  }

  function pt(A, B) {
    var cx = A.x + A.w / 2, cy = A.y + A.h / 2, dx = B.x + B.w / 2 - cx, dy = B.y + B.h / 2 - cy;
    var s = Math.min(A.w / 2 / Math.abs(dx || 1e-9), A.h / 2 / Math.abs(dy || 1e-9));
    return [cx + dx * s, cy + dy * s];
  }
  // Lines from the master card down to each business card. A line drops from the master to a bar
  // above the grid, then runs down the gap beside each column and across into each card.
  function drawMaster(sr) {
    var mc = !view && V.querySelector(".om-master .om-card");
    var cs = !view ? V.querySelectorAll(".om-grid > .om-card") : [];
    if (!mc || !cs.length) return;
    var mr = mc.getBoundingClientRect(), mx = mr.left + mr.width / 2 - sr.left, my = mr.bottom - sr.top;
    var bus = my + 17, cols = {}, xs = [mx], d = "";
    Array.prototype.forEach.call(cs, function (c) {
      var r = c.getBoundingClientRect(), hh = c.querySelector(".om-ph");
      var left = r.left - sr.left, sy = r.top - sr.top + (hh ? hh.offsetHeight / 2 : 24), tx = Math.round(left - 8);
      cols[tx] = Math.max(cols[tx] || 0, sy);
      d += "M" + tx + " " + sy + "H" + left;
    });
    Object.keys(cols).forEach(function (k) { xs.push(+k); d += "M" + k + " " + bus + "V" + cols[k]; });
    d += "M" + mx + " " + my + "V" + bus + "M" + Math.min.apply(null, xs) + " " + bus + "H" + Math.max.apply(null, xs);
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    path.setAttribute("class", "om-ml");
    L.appendChild(path);
  }
  function draw() {
    if (P.offsetParent === null) return; // panel hidden: nothing to measure
    var stage = $("om-stage"), sr = stage.getBoundingClientRect(), R = {};
    L.setAttribute("width", stage.scrollWidth);
    L.setAttribute("height", stage.scrollHeight);
    V.querySelectorAll(".om-chip").forEach(function (c) {
      var r = c.getBoundingClientRect();
      R[c.dataset.t] = { x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height };
    });
    L.querySelectorAll("line, path.om-ml").forEach(function (n) { n.remove(); });
    drawMaster(sr);
    S.links.forEach(function (l) {
      var a = l[0], b = l[1];
      if (!R[a] || !R[b]) return;
      var p = pt(R[a], R[b]), q = pt(R[b], R[a]), n = document.createElementNS("http://www.w3.org/2000/svg", "line");
      n.setAttribute("x1", p[0]); n.setAttribute("y1", p[1]); n.setAttribute("x2", q[0]); n.setAttribute("y2", q[1]);
      n.setAttribute("marker-end", "url(#om-ah)");
      n.dataset.a = a; n.dataset.b = b;
      L.appendChild(n);
    });
  }

  // ---------- state changes ----------
  function clean() {
    var ids = {};
    ALL().forEach(function (p) { p.files.forEach(function (f) { f.tabs.forEach(function (t) { ids[t.id] = 1; }); }); });
    S.links = S.links.filter(function (l) { return ids[l[0]] && ids[l[1]]; });
  }
  function done() { armed = null; clean(); save(); render(); }
  function ask(k) {
    if (armed === k) return true;
    armed = k; render();
    setTimeout(function () { if (armed === k) { armed = null; render(); } }, 4000);
    return false;
  }

  P.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (b && P.contains(b)) {
      var d = b.dataset;
      if (d.act === "open") { e.preventDefault(); view = d.p; pend = null; armed = null; render(); window.scrollTo(0, 0); return; }
      if (d.act === "home") { view = null; linking = false; pend = null; armed = null; render(); return; }
      if (d.act === "addf") find("p", d.p).files.push({ id: uid(), name: "New spreadsheet", url: "", tabs: [] });
      else if (d.act === "addt") find("f", d.f).tabs.push(T(uid(), "New tab", "data"));
      else if (d.act === "ty") { var t = find("t", d.t); t.type = TY[(TY.indexOf(t.type) + 1) % TY.length]; }
      else if (d.act === "delt") ALL().forEach(function (p) { p.files.forEach(function (f) { f.tabs = f.tabs.filter(function (x) { return x.id !== d.t; }); }); });
      else if (d.act === "delf") { if (!ask("f" + d.f)) return; S.projects.forEach(function (p) { p.files = p.files.filter(function (f) { return f.id !== d.f; }); }); }
      else if (d.act === "delp") { if (!ask("p" + d.p)) return; S.projects = S.projects.filter(function (p) { return p.id !== d.p; }); }
      return done();
    }
    var c = e.target.closest(".om-chip[data-t]");
    if (c && linking && V.contains(c)) {
      var id = c.dataset.t;
      if (!pend) { pend = id; c.classList.add("pend"); return; }
      if (pend !== id) {
        var i = -1;
        S.links.forEach(function (l, k) { if (l[0] === pend && l[1] === id) i = k; });
        if (i >= 0) S.links.splice(i, 1); else S.links.push([pend, id]);
      }
      pend = null; done();
    }
  });

  $("om-edit").onclick = function () { edit = !edit; if (!edit) linking = false; pend = null; armed = null; toast(""); render(); };
  $("om-link").onclick = function () { linking = !linking; pend = null; render(); };
  $("om-addp").onclick = function () { S.projects.push({ id: uid(), name: "New project", color: "#2bce8c", files: [] }); done(); };
  $("om-reset").onclick = function () { if (ask("reset")) { S = seed(); done(); } };

  P.addEventListener("focusout", function (e) {
    var n = e.target.closest && e.target.closest("[data-e]");
    if (!n) return;
    var parts = n.dataset.e.split(":"), o = find(parts[0], parts[1]);
    if (o) { o.name = n.textContent.trim() || o.name; n.textContent = o.name; save(); draw(); }
  });
  P.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.matches && e.target.matches("[data-e]")) { e.preventDefault(); e.target.blur(); }
  });
  P.addEventListener("input", function (e) {
    var i = e.target.dataset && e.target.dataset.col;
    if (i) { var p = find("p", i); p.color = e.target.value; e.target.closest(".om-card").style.setProperty("--c", p.color); save(); }
  });
  P.addEventListener("change", function (e) {
    var px = e.target.dataset && e.target.dataset.plx;
    if (px) { var pf = find("f", px); pf.pl = e.target.value; toast("Pipeline saved."); save(); render(); return; }
    var lc = e.target.dataset && e.target.dataset.loc;
    if (lc) { var lf = find("f", lc); lf.loc = e.target.value.trim(); toast(lf.loc ? "Location note saved." : "Location note removed."); save(); render(); return; }
    var i = e.target.dataset && e.target.dataset.url;
    if (!i) return;
    var f = find("f", i), v = e.target.value.trim();
    if (v && !okurl(v)) { toast("Links must start with https:// (for example the share link from Google Drive, OneDrive or Proton Drive)."); e.target.value = f.url || ""; return; }
    f.url = v; toast(v ? "Link saved." : "Link removed."); save(); render();
  });

  V.addEventListener("toggle", function (e) { // remember which pipelines are open across redraws
    var d = e.target;
    if (d && d.matches && d.matches("details.om-pl")) { openPl[d.dataset.pl] = d.open; draw(); }
  }, true);
  V.addEventListener("mouseover", function (e) {
    var c = e.target.closest(".om-chip[data-t]");
    if (!c || linking) return;
    var id = c.dataset.t, any = false;
    L.querySelectorAll("line").forEach(function (n) {
      var m = n.dataset.a === id || n.dataset.b === id;
      n.classList.toggle("on", m);
      if (m) {
        any = true;
        [n.dataset.a, n.dataset.b].forEach(function (x) {
          var r = V.querySelector('.om-chip[data-t="' + x + '"]');
          if (r && x !== id) r.classList.add("rel");
        });
      }
    });
    L.classList.toggle("dim", any);
  });
  V.addEventListener("mouseout", function (e) {
    if (!e.target.closest(".om-chip[data-t]")) return;
    L.classList.remove("dim");
    L.querySelectorAll("line.on").forEach(function (n) { n.classList.remove("on"); });
    V.querySelectorAll(".rel").forEach(function (n) { n.classList.remove("rel"); });
  });

  // drag a spreadsheet row to another project (edit mode, by the \u22ee\u22ee handle)
  V.addEventListener("mousedown", function (e) { var g = e.target.closest(".om-grip"); if (g && edit) g.closest(".om-row").draggable = true; });
  V.addEventListener("dragstart", function (e) { var f = e.target.closest && e.target.closest(".om-row"); if (!f) return; dragId = f.dataset.f; e.dataTransfer.setData("text/plain", dragId); });
  V.addEventListener("dragend", function () { V.querySelectorAll(".om-row[draggable=true]").forEach(function (f) { f.draggable = false; }); });
  V.addEventListener("dragover", function (e) { if (dragId) e.preventDefault(); });
  V.addEventListener("drop", function (e) {
    var pr = e.target.closest(".om-card");
    if (!pr || !dragId) return;
    e.preventDefault();
    if (pr.dataset.p === MASTER_ID) { dragId = null; return; }
    var to = find("p", pr.dataset.p), mv = null;
    S.projects.forEach(function (p) {
      for (var i = 0; i < p.files.length; i++) if (p.files[i].id === dragId) { mv = p.files.splice(i, 1)[0]; break; }
    });
    if (mv) to.files.push(mv);
    dragId = null; done();
  });

  var dlg = $("om-dlg");
  $("om-data").onclick = function () { $("om-json").value = JSON.stringify(S, null, 1); $("om-msg").textContent = ""; dlg.showModal(); };
  $("om-close").onclick = function () { dlg.close(); };
  $("om-load").onclick = function () {
    try {
      var v = JSON.parse($("om-json").value);
      if (!v || !Array.isArray(v.projects) || !Array.isArray(v.links)) throw 0;
      S = v; ensureMaster(); done(); dlg.close();
    } catch (x) { $("om-msg").textContent = "That text is not a saved layout. Copy the whole block, including the first and last brace."; }
  };

  window.addEventListener("resize", draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);

  // Called by switchMasterTab('omnis') once the panel is visible.
  window.renderOmnis = render;
  render();
})();
