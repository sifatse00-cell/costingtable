/**
 * Paper Import LC Costing Software - Streamlined Unified Engine
 * Fits on One Single Screen (Zero vertical scrolling).
 * Left: 2. Costing Table (Expenses) | Right: 3. Paper Items & Unit Pricing.
 */

// Standard sizes dictionary
const STANDARD_SIZES = {
  "DD": { name: "DD (23×36)", length: 36, width: 23, defaultPackaging: "REAM_500" },
  "DC": { name: "DC (20×30)", length: 30, width: 20, defaultPackaging: "REAM_500" },
  "25x37": { name: "25x37", length: 37, width: 25, defaultPackaging: "REAM_500" },
  "AC": { name: "AC (22×28)", length: 28, width: 22, defaultPackaging: "PKT_100" },
  "COL.CARD": { name: "COL.CARD (22×28)", length: 28, width: 22, defaultPackaging: "PKT_100" },
  "SOLID": { name: "SOLID (22×28)", length: 28, width: 22, defaultPackaging: "PKT_100" },
  "20x30.5": { name: "20x30.5", length: 30.5, width: 20, defaultPackaging: "PKT_100" },
  "21x30.5": { name: "21x30.5", length: 30.5, width: 21, defaultPackaging: "PKT_100" },
  "28x44": { name: "28x44", length: 44, width: 28, defaultPackaging: "HALF_REAM_250" },
  "30x40": { name: "30x40", length: 40, width: 30, defaultPackaging: "HALF_REAM_250" },
  "31x43": { name: "31x43", length: 43, width: 31, defaultPackaging: "HALF_REAM_250" },
  "CUSTOM": { name: "Custom...", length: 36, width: 23, defaultPackaging: "REAM_500" }
};

// Packaging presets metadata (Strictly locked: 500s Ream, 250s Half Ream, 100s Packet)
const PACKAGING_TYPES = {
  "REAM_500": { name: "REAM (500s)", unitName: "REAM", sheets: 500 },
  "HALF_REAM_250": { name: "HALF REAM (250s)", unitName: "HALF REAM", sheets: 250 },
  "PKT_100": { name: "PKT (100s)", unitName: "PKT", sheets: 100 }
};

// Initial state
const defaultState = {
  costingSerial: "CST-001",
  lcInfo: {
    brandTitle: "Coated Paper",
    lcNo: "11945",
    date: new Date().toISOString().split( 'T' )[0],
    supplier: "Asia Pulp & Paper",
    piMt1: 88.76077,
    piMt2: 0,
    manualTotalMt: 88.76077,
    useManualTotalMt: false,
    lcPriceUsd: 650.00,
    exchangeRate: 122.35,
    manualDocValueBdt: null,
    manualInvoiceValueUsd: null,
    ttUsd: 8876.08,
    ttExchangeRate: 126.20,
    isSplitRate: false
  },
  manualTotalExpenses: null,
  manualBaseCostPerMt: null,
  expenses: [
    { id: 1, si: 1, name: "Amendment", amount: 0 },
    { id: 2, si: 2, name: "Document", amount: 6738322.08 },
    { id: 3, si: 3, name: "Insurance", amount: 11965.00 },
    { id: 4, si: 4, name: "Margin (1)", amount: 321175.00 },
    { id: 5, si: 5, name: "Margin (2)", amount: 0 },
    { id: 6, si: 6, name: "Com: & others", amount: 33228.00 },
    { id: 7, si: 7, name: "Labour", amount: 22000.00 },
    { id: 8, si: 8, name: "Transport", amount: 161600.00 },
    { id: 9, si: 9, name: "T.T.", amount: 556974.00 },
    { id: 10, si: 10, name: "Duty (1)", amount: 3034246.08 },
    { id: 11, si: 11, name: "Duty (2)", amount: 0 },
    { id: 12, si: 12, name: "BSTI / Misc", amount: 0 }
  ],
  paperItems: [
    {
      id: 1,
      gsm: 150,
      sizeCode: "DD",
      width: 23,
      length: 36,
      packaging: "REAM_500",
      quantityMt: 44.3804,
      customUnitsPerMt: null,
      status: "GLOSS / MATT",
      actualRateUsd: 650
    },
    {
      id: 2,
      gsm: 150,
      sizeCode: "DC",
      width: 20,
      length: 30,
      packaging: "REAM_500",
      quantityMt: 22.1902,
      customUnitsPerMt: null,
      status: "GLOSS / MATT",
      actualRateUsd: 650
    },
    {
      id: 3,
      gsm: 150,
      sizeCode: "25x37",
      width: 25,
      length: 37,
      packaging: "REAM_500",
      quantityMt: 22.1902,
      customUnitsPerMt: null,
      status: "GLOSS / MATT",
      actualRateUsd: 650
    }
  ]
};

let appState = JSON.parse( JSON.stringify( defaultState ) );

// ============================================================
// COSTING SERIAL NUMBER - System Generated (Auto-Increment)
// Counter stored in localStorage (only the counter number, not data)
// ============================================================
function generateNextCostingSerial() {
  let counter = parseInt( localStorage.getItem("paperCosting_serialCounter") || "0", 10 );
  counter += 1;
  localStorage.setItem("paperCosting_serialCounter", String(counter));
  return "CST-" + String(counter).padStart(3, "0");
}

function peekCurrentSerial() {
  const counter = parseInt( localStorage.getItem("paperCosting_serialCounter") || "0", 10 );
  if (counter === 0) return "CST-001";
  return "CST-" + String(counter).padStart(3, "0");
}

// Formatters
const fmtBDT = ( num ) => "৳" + Number( num || 0 ).toLocaleString( "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 } );
const fmtUSD = ( num ) => "$" + Number( num || 0 ).toLocaleString( "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 } );
const fmtNum = ( num, dec = 2 ) => Number( num || 0 ).toLocaleString( "en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec } );

/**
 * Robust number / math expression parser
 */
function parseNumberInput( str ) {
  if ( typeof str === "number" ) return isNaN( str ) ? 0 : str;
  if ( !str ) return 0;
  let cleaned = String( str ).replace( /[৳$,\s]/g, "" );
  if ( /^[0-9.]+[+\-*/][0-9.]+$/.test( cleaned ) ) {
    try {
      const match = cleaned.match( /^([0-9.]+)([+\-*/])([0-9.]+)$/ );
      if ( match ) {
        const n1 = parseFloat( match[1] );
        const op = match[2];
        const n2 = parseFloat( match[3] );
        if ( op === "+" ) return n1 + n2;
        if ( op === "-" ) return n1 - n2;
        if ( op === "*" ) return n1 * n2;
        if ( op === "/" && n2 !== 0 ) return n1 / n2;
      }
    } catch ( e ) { }
  }
  const val = parseFloat( cleaned );
  return isNaN( val ) ? 0 : val;
}

/**
 * Paper Math Calculations:
 * Ream (500s) Weight in KG = (Length * Width * GSM) / 3100
 * Single sheet weight in Grams = (Length * Width * GSM) / 1550
 * Unit Weight in KG for N sheets = ((Length * Width * GSM) / 3100) * (N / 500)
 * Units in 1 Metric Ton (1000 KG) = 1000 / Unit Weight (KG)
 *                                  = (3,100,000 / (Length * Width * GSM)) * (500 / N)
 */
function calculatePaperUnits( width, length, gsm, sheets = 500 ) {
  if ( !width || !length || !gsm || !sheets ) {
    return { unitsPerMt: 0, weightPerUnitKg: 0, weightPerSheetGrams: 0 };
  }

  const reamWeightKg = ( width * length * gsm ) / 3100;
  const weightPerSheetGrams = ( width * length * gsm ) / 1550;
  const weightPerUnitKg = ( reamWeightKg / 500 ) * sheets;
  const unitsPerMt = weightPerUnitKg > 0 ? ( 1000 / weightPerUnitKg ) : 0;

  return { unitsPerMt, weightPerUnitKg, weightPerSheetGrams };
}

/**
 * Main Calculation Engine
 */
function recalculate() {
  const lc = appState.lcInfo;

  // 1. Total Consignment Tonnage
  let totalMt = Number( lc.manualTotalMt );
  if ( !lc.useManualTotalMt || isNaN( totalMt ) || totalMt <= 0 ) {
    totalMt = Number( lc.piMt1 || 0 ) + Number( lc.piMt2 || 0 );
  }

  // 2. Base Document / Invoice Value
  const calcInvoiceValueUsd = totalMt * Number( lc.lcPriceUsd || 0 );
  const invoiceValueUsd = lc.manualInvoiceValueUsd !== null ? Number( lc.manualInvoiceValueUsd ) : calcInvoiceValueUsd;

  const calcDocValueBdt = invoiceValueUsd * Number( lc.exchangeRate || 0 );
  const docValueBdt = lc.manualDocValueBdt !== null ? Number( lc.manualDocValueBdt ) : calcDocValueBdt;

  // 3. Sum of Landed Expenses in BDT
  let sumExpensesBdt = 0;
  let ttExpenseBdt = 0;
  appState.expenses.forEach( exp => {
    const val = Number( exp.amount || 0 );
    sumExpensesBdt += val;
    if ( String( exp.name ).toUpperCase().includes( "T.T" ) ) {
      ttExpenseBdt += val;
    }
  } );

  let totalExpensesBdt = sumExpensesBdt;
  if ( appState.manualTotalExpenses !== null && !isNaN( appState.manualTotalExpenses ) ) {
    totalExpensesBdt = Number( appState.manualTotalExpenses );
  }

  let baseCostPerMt = totalMt > 0 ? ( totalExpensesBdt / totalMt ) : 0;
  if ( appState.manualBaseCostPerMt !== null && !isNaN( appState.manualBaseCostPerMt ) ) {
    baseCostPerMt = Number( appState.manualBaseCostPerMt );
    totalExpensesBdt = baseCostPerMt * totalMt;
  }

  const costWithoutTtBdt = totalExpensesBdt - ttExpenseBdt;
  const costWithoutTtPerMt = totalMt > 0 ? ( costWithoutTtBdt / totalMt ) : 0;

  // 4. Calculate each paper item
  let totalItemMt = 0;
  const calculatedItems = appState.paperItems.map( item => {
    const w = Number( item.width || 0 );
    const l = Number( item.length || 0 );
    const gsm = Number( item.gsm || 0 );
    const itemMt = Number( item.quantityMt || 0 );
    totalItemMt += itemMt;

    const pkg = PACKAGING_TYPES[item.packaging] || PACKAGING_TYPES["REAM_500"];
    const sheetsCount = pkg.sheets;
    const unitName = pkg.unitName;

    const paperMetrics = calculatePaperUnits( w, l, gsm, sheetsCount );

    const effectiveUnitsPerMt = ( item.customUnitsPerMt !== null && item.customUnitsPerMt !== undefined && !isNaN( item.customUnitsPerMt ) && item.customUnitsPerMt > 0 )
      ? Number( item.customUnitsPerMt )
      : paperMetrics.unitsPerMt;

    let itemCostPerMt = baseCostPerMt;
    let ttDifferencePerMt = 0;

    // Split Rate mode
    if ( lc.isSplitRate ) {
      const itemRateUsd = Number( item.actualRateUsd || lc.lcPriceUsd );
      const ttDiffUsd = Math.max( 0, itemRateUsd - Number( lc.lcPriceUsd || 0 ) );
      const ttRate = Number( lc.ttExchangeRate || lc.exchangeRate || 122 );
      ttDifferencePerMt = ttDiffUsd * ttRate;
      itemCostPerMt = costWithoutTtPerMt + ttDifferencePerMt;
    }

    const itemCostPerKg = itemCostPerMt / 1000;
    const unitPrice = effectiveUnitsPerMt > 0 ? ( itemCostPerMt / effectiveUnitsPerMt ) : 0;
    const singleSheetPrice = sheetsCount > 0 ? ( unitPrice / sheetsCount ) : 0;

    return {
      ...item,
      packagingName: pkg.name,
      unitName,
      sheetsCount,
      formulaUnitsPerMt: paperMetrics.unitsPerMt,
      effectiveUnitsPerMt,
      weightPerUnitKg: paperMetrics.weightPerUnitKg,
      weightPerSheetGrams: paperMetrics.weightPerSheetGrams,
      itemCostPerMt,
      itemCostPerKg,
      unitPrice,
      singleSheetPrice
    };
  } );

  return {
    totalMt,
    totalItemMt,
    invoiceValueUsd,
    docValueBdt,
    totalExpensesBdt,
    baseCostPerMt,
    costWithoutTtPerMt,
    calculatedItems
  };
}

/**
 * Build Full DOM (used on page load, add/delete rows, or Excel imports)
 */
function buildFullUI() {
  const data = recalculate();
  renderLcInfoInputs( data );
  buildExpensesTable( data );
  buildMasterTable( data );
  updateCalculationsUI( data );
}

function renderLcInfoInputs( data ) {
  const lc = appState.lcInfo;
  document.getElementById( "brandTitle" ).value = lc.brandTitle || "";
  document.getElementById( "lcNo" ).value = lc.lcNo || "";
  document.getElementById( "importDate" ).value = lc.date || "";
  document.getElementById( "piMt1" ).value = lc.piMt1 || "";
  document.getElementById( "piMt2" ).value = lc.piMt2 || 0;

  const totalMtInput = document.getElementById( "totalMtInput" );
  if ( totalMtInput ) totalMtInput.value = Number( data.totalMt.toFixed( 4 ) );

  document.getElementById( "lcPriceUsd" ).value = lc.lcPriceUsd || "";
  document.getElementById( "exchangeRate" ).value = lc.exchangeRate || "";

  const docValInput = document.getElementById( "docValueBdtInput" );
  if ( docValInput ) docValInput.value = Number( data.docValueBdt.toFixed( 2 ) );

  document.getElementById( "ttUsd" ).value = lc.ttUsd || 0;
  document.getElementById( "ttExchangeRate" ).value = lc.ttExchangeRate || "";

  const splitToggle = document.getElementById( "isSplitRateToggle" );
  if ( splitToggle ) splitToggle.checked = !!lc.isSplitRate;

  // Render Costing Serial Number — read-only display in status bar and Box 1
  const serialVal = appState.costingSerial || peekCurrentSerial();
  const statusSerialEl = document.getElementById( "costingSerialDisplay" );
  if ( statusSerialEl ) statusSerialEl.textContent = serialVal;
  const box1SerialEl = document.getElementById( "box1CostingSerial" );
  if ( box1SerialEl ) box1SerialEl.textContent = serialVal;

  updatePrintHeader( data );
}

function updatePrintHeader( data ) {
  const lc = appState.lcInfo;
  const serial = appState.costingSerial || 'CST-001';
  const printMeta = document.getElementById( "printConsignmentMeta" );
  if ( printMeta ) {
    printMeta.textContent = `SL NO: ${serial} | LC NO: ${lc.lcNo || 'N/A'} | BRAND: ${lc.brandTitle || 'Coated Paper'} | TOTAL: ${fmtNum( data.totalMt, 2 )} MT | DATE: ${lc.date || 'N/A'}`;
  }
}

/**
 * Build Expenses Table rows
 */
function buildExpensesTable( data ) {
  const tbody = document.getElementById( "expensesTableBody" );
  tbody.innerHTML = "";

  appState.expenses.forEach( ( exp, idx ) => {
    const tr = document.createElement( "tr" );
    tr.id = `expense-row-${exp.id}`;
    tr.innerHTML = `
      <td class="text-center">
        <input type="number" class="tbl-input-clean mono text-center font-bold" style="width: 38px;" value="${exp.si !== undefined ? exp.si : ( idx + 1 )}" data-action="update-expense-si" data-id="${exp.id}" title="Edit SI" onfocus="this.select()" />
      </td>
      <td>
        <input type="text" class="tbl-input-clean exp-name-input font-semibold" value="${escapeHtml( exp.name )}" data-action="update-expense-name" data-id="${exp.id}" placeholder="Expense name" />
      </td>
      <td>
        <input type="text" class="tbl-input-clean mono text-right font-bold exp-amount-input" value="${exp.amount !== undefined ? exp.amount : 0}" data-action="update-expense-amount" data-id="${exp.id}" title="Amount in BDT (Type number or expression)" onfocus="this.select()" />
      </td>
      <td class="text-center no-print">
        <button class="btn-del" data-action="delete-expense" data-id="${exp.id}" title="Delete expense line">✕</button>
      </td>
    `;
    tbody.appendChild( tr );
  } );
}

/**
 * Build Master Paper Items Table rows
 */
function buildMasterTable( data ) {
  const tbody = document.getElementById( "masterItemsTableBody" );
  tbody.innerHTML = "";

  const isSplit = appState.lcInfo.isSplitRate;
  const thActualRate = document.getElementById( "thActualRate" );
  if ( thActualRate ) thActualRate.style.display = isSplit ? "" : "none";

  data.calculatedItems.forEach( ( item, idx ) => {
    const tr = document.createElement( "tr" );
    tr.id = `item-row-${item.id}`;

    let sizeOptions = Object.keys( STANDARD_SIZES ).map( key => {
      const opt = STANDARD_SIZES[key];
      const selected = item.sizeCode === key ? "selected" : "";
      return `<option value="${key}" ${selected}>${opt.name}</option>`;
    } ).join( "" );

    const displayUnitsMt = ( item.effectiveUnitsPerMt || 0 ).toFixed( 2 );
    const currentPkg = item.packaging || "REAM_500";

    tr.innerHTML = `
      <td class="text-center font-bold text-muted">${idx + 1}</td>
      <td>
        <input type="number" class="tbl-input-clean mono text-center font-bold" style="width: 48px;" value="${item.gsm || ''}" data-action="update-item-gsm" data-id="${item.id}" placeholder="GSM" onfocus="this.select()" />
      </td>
      <td>
        <select class="tbl-select-clean" data-action="update-item-size-code" data-id="${item.id}">
          ${sizeOptions}
        </select>
      </td>
      <td>
        <div class="dim-flex">
          <input type="number" step="0.5" class="tbl-input-clean mono text-center dim-box item-width-input" value="${item.width || ''}" data-action="update-item-width" data-id="${item.id}" onfocus="this.select()" />
          <span>×</span>
          <input type="number" step="0.5" class="tbl-input-clean mono text-center dim-box item-length-input" value="${item.length || ''}" data-action="update-item-length" data-id="${item.id}" onfocus="this.select()" />
        </div>
      </td>
      <td>
        <select class="tbl-select-clean font-semibold pkg-select" data-action="update-item-packaging" data-id="${item.id}">
          <option value="REAM_500" ${currentPkg === "REAM_500" ? "selected" : ""}>REAM (500s)</option>
          <option value="HALF_REAM_250" ${currentPkg === "HALF_REAM_250" ? "selected" : ""}>HALF REAM (250s)</option>
          <option value="PKT_100" ${currentPkg === "PKT_100" ? "selected" : ""}>PKT (100s)</option>
        </select>
      </td>
      <td class="col-highlight-edit">
        <input type="number" step="0.0001" class="tbl-input-clean mono text-center font-bold item-mt-input" style="width: 72px;" value="${item.quantityMt || 0}" data-action="update-item-mt" data-id="${item.id}" title="Edit Metric Tons for this item" onfocus="this.select()" />
      </td>
      <td class="cell-actual-rate" style="${isSplit ? '' : 'display:none;'}">
        <input type="number" step="1" class="tbl-input-clean mono text-right" style="width: 60px;" value="${item.actualRateUsd || appState.lcInfo.lcPriceUsd}" data-action="update-item-actual-rate" data-id="${item.id}" onfocus="this.select()" />
      </td>
      <td class="col-highlight-cost mono font-bold text-right cell-cost-mt" style="font-size: 0.95rem;">
        ${fmtBDT( item.itemCostPerMt )}
      </td>
      <td class="col-highlight-cost mono text-right cell-cost-kg">
        ${fmtBDT( item.itemCostPerKg )}
      </td>
      <td class="col-highlight-unit mono font-bold text-right cell-unit-price" style="font-size: 1.05rem;">
        ${fmtBDT( item.unitPrice )}
        <div class="unit-sub-tag">per ${item.unitName} (${item.sheetsCount}s)</div>
      </td>
      <td>
        <input type="text" class="tbl-input-clean" style="width: 82px;" value="${escapeHtml( item.status || 'GLOSS / MATT' )}" data-action="update-item-status" data-id="${item.id}" />
      </td>
      <td class="text-center no-print">
        <button class="btn-del" data-action="delete-item" data-id="${item.id}" title="Delete row">✕</button>
      </td>
    `;
    tbody.appendChild( tr );
  } );
}

/**
 * Update Calculations in-place WITHOUT re-creating input DOM elements
 */
function updateCalculationsUI( data ) {
  if ( !data ) data = recalculate();

  const totalExpInput = document.getElementById( "totalExpensesInput" );
  if ( totalExpInput && document.activeElement !== totalExpInput ) {
    totalExpInput.value = Number( data.totalExpensesBdt.toFixed( 2 ) );
  }

  const costMtInput = document.getElementById( "costPerMtInput" );
  if ( costMtInput && document.activeElement !== costMtInput ) {
    costMtInput.value = Number( data.baseCostPerMt.toFixed( 2 ) );
  }

  document.getElementById( "statPerMtCost" ).textContent = fmtBDT( data.baseCostPerMt );
  document.getElementById( "statPerKgCost" ).textContent = `${fmtBDT( data.baseCostPerMt / 1000 )} / KG`;

  const docValInput = document.getElementById( "docValueBdtInput" );
  if ( docValInput && document.activeElement !== docValInput && appState.lcInfo.manualDocValueBdt === null ) {
    docValInput.value = Number( data.docValueBdt.toFixed( 2 ) );
  }

  data.calculatedItems.forEach( item => {
    const tr = document.getElementById( `item-row-${item.id}` );
    if ( !tr ) return;

    const unitsMtInput = tr.querySelector( ".item-units-mt-input" );
    if ( unitsMtInput && document.activeElement !== unitsMtInput ) {
      unitsMtInput.value = ( item.effectiveUnitsPerMt || 0 ).toFixed( 2 );
    }

    const cellCostMt = tr.querySelector( ".cell-cost-mt" );
    if ( cellCostMt ) cellCostMt.textContent = fmtBDT( item.itemCostPerMt );

    const cellCostKg = tr.querySelector( ".cell-cost-kg" );
    if ( cellCostKg ) cellCostKg.textContent = fmtBDT( item.itemCostPerKg );

    const cellUnitPrice = tr.querySelector( ".cell-unit-price" );
    if ( cellUnitPrice ) {
      cellUnitPrice.innerHTML = `
        ${fmtBDT( item.unitPrice )}
        <div class="unit-sub-tag">per ${item.unitName} (${item.sheetsCount}s)</div>
      `;
    }

    const cellSheetPrice = tr.querySelector( ".cell-sheet-price" );
    if ( cellSheetPrice ) {
      cellSheetPrice.innerHTML = `
        ${fmtBDT( item.singleSheetPrice )}
        <div class="unit-sub-tag">per sheet</div>
      `;
    }
  } );

  const totalItemMtEl = document.getElementById( "totalItemMtDisplay" );
  if ( totalItemMtEl ) {
    totalItemMtEl.textContent = `${fmtNum( data.totalItemMt, 4 )} MT`;
  }

  updatePrintHeader( data );
  updateVisualizations( data );
}

// Color palette for expense breakdown visualization
const EXPENSE_COLORS = [
  "#2563eb", // Royal Blue
  "#dc2626", // Crimson Red
  "#d97706", // Amber
  "#059669", // Emerald
  "#7c3aed", // Purple
  "#0891b2", // Cyan
  "#4f46e5", // Indigo
  "#ea580c", // Orange
  "#64748b", // Slate
  "#84cc16", // Lime
  "#0284c7", // Sky
  "#9333ea"  // Violet
];

let currentMarkupPercent = 5;

/**
 * Visualization Upgrades: Consignment Analytics, Donut Chart & Profit Simulator
 */
function updateVisualizations( data ) {
  if ( !data ) data = recalculate();

  // 1. Executive KPI Badges
  const kpiTotalExp = document.getElementById( "kpiTotalExpense" );
  if ( kpiTotalExp ) kpiTotalExp.textContent = fmtBDT( data.totalExpensesBdt );

  let dutySum = 0;
  appState.expenses.forEach( exp => {
    if ( String( exp.name ).toUpperCase().includes( "DUTY" ) ) {
      dutySum += Number( exp.amount || 0 );
    }
  } );
  const dutyPct = data.totalExpensesBdt > 0 ? ( ( dutySum / data.totalExpensesBdt ) * 100 ).toFixed( 1 ) : "0.0";
  const kpiDuty = document.getElementById( "kpiDutyShare" );
  if ( kpiDuty ) kpiDuty.textContent = `${dutyPct}%`;

  let totalProductionUnits = 0;
  data.calculatedItems.forEach( it => {
    totalProductionUnits += Number( it.quantityMt || 0 ) * Number( it.effectiveUnitsPerMt || 0 );
  } );
  const kpiYield = document.getElementById( "kpiTotalYield" );
  if ( kpiYield ) kpiYield.textContent = `${fmtNum( Math.round( totalProductionUnits ), 0 )} Units`;

  // 2. Render Expense Visuals (Donut + Progress Bars)
  renderExpenseVisuals( data );

  // 3. Render Profit & Quotation Simulator
  renderProfitSimulator( data );
}

function renderExpenseVisuals( data ) {
  const total = data.totalExpensesBdt || 1;
  const svg = document.getElementById( "expenseDonutSvg" );
  const listEl = document.getElementById( "rankedExpenseList" );
  if ( !svg || !listEl ) return;

  // Filter and sort active expenses descending
  const activeExpenses = appState.expenses
    .map( exp => ( {
      name: exp.name || 'Expense',
      amount: Number( exp.amount || 0 )
    } ) )
    .filter( exp => exp.amount > 0 )
    .sort( ( a, b ) => b.amount - a.amount );

  // Build SVG Donut Chart
  svg.innerHTML = "";
  const radius = 38;
  const circumference = 2 * Math.PI * radius; // ~238.76
  let accumulatedPercent = 0;

  if ( activeExpenses.length === 0 ) {
    svg.innerHTML = `<circle cx="50" cy="50" r="${radius}" fill="none" stroke="#e2e8f0" stroke-width="14" />`;
  } else {
    activeExpenses.forEach( ( exp, idx ) => {
      const share = exp.amount / total;
      const strokeLength = share * circumference;
      const strokeOffset = -( accumulatedPercent * circumference );
      accumulatedPercent += share;
      const color = EXPENSE_COLORS[idx % EXPENSE_COLORS.length];

      const circle = document.createElementNS( "http://www.w3.org/2000/svg", "circle" );
      circle.setAttribute( "cx", "50" );
      circle.setAttribute( "cy", "50" );
      circle.setAttribute( "r", radius );
      circle.setAttribute( "fill", "none" );
      circle.setAttribute( "stroke", color );
      circle.setAttribute( "stroke-width", "14" );
      circle.setAttribute( "stroke-dasharray", `${strokeLength} ${circumference - strokeLength}` );
      circle.setAttribute( "stroke-dashoffset", strokeOffset );
      circle.setAttribute( "transform", "rotate(-90 50 50)" );

      const title = document.createElementNS( "http://www.w3.org/2000/svg", "title" );
      title.textContent = `${exp.name}: ${fmtBDT( exp.amount )} (${( share * 100 ).toFixed( 1 )}%)`;
      circle.appendChild( title );

      svg.appendChild( circle );
    } );
  }

  // Build Ranked Progress Bars (Top 6 drivers)
  listEl.innerHTML = "";
  const topExpenses = activeExpenses.slice( 0, 6 );
  topExpenses.forEach( ( exp, idx ) => {
    const share = ( exp.amount / total ) * 100;
    const color = EXPENSE_COLORS[idx % EXPENSE_COLORS.length];
    const row = document.createElement( "div" );
    row.className = "ranked-bar-row";
    row.innerHTML = `
      <div class="r-meta flex-between">
        <span class="r-name"><span class="color-dot" style="background-color: ${color};"></span>${escapeHtml( exp.name )}</span>
        <span class="r-val mono font-semibold">${fmtBDT( exp.amount )} <span class="text-muted">(${share.toFixed( 1 )}%)</span></span>
      </div>
      <div class="r-bar-track">
        <div class="r-bar-fill" style="width: ${Math.min( 100, Math.max( 2, share ) )}%; background-color: ${color};"></div>
      </div>
    `;
    listEl.appendChild( row );
  } );
}

function renderProfitSimulator( data ) {
  const tbody = document.getElementById( "profitSimTableBody" );
  if ( !tbody ) return;

  const markup = Number( currentMarkupPercent ) || 0;
  const factor = 1 + ( markup / 100 );

  tbody.innerHTML = "";
  if ( !data.calculatedItems || data.calculatedItems.length === 0 ) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-2">No paper items added yet.</td></tr>`;
    return;
  }

  data.calculatedItems.forEach( item => {
    const costPerUnit = Number( item.unitPrice || 0 );
    const sellingPriceUnit = costPerUnit * factor;
    const profitUnit = sellingPriceUnit - costPerUnit;
    const sellingPriceSheet = item.sheetsCount > 0 ? ( sellingPriceUnit / item.sheetsCount ) : 0;

    const tr = document.createElement( "tr" );
    tr.innerHTML = `
      <td><strong>${item.gsm} GSM</strong> <span class="text-muted">${escapeHtml( item.sizeCode )}</span></td>
      <td class="text-right mono">${fmtBDT( costPerUnit )}</td>
      <td class="text-right mono font-bold text-primary">${fmtBDT( sellingPriceUnit )}</td>
      <td class="text-right mono font-bold text-success">+${fmtBDT( profitUnit )}</td>
      <td class="text-right mono font-semibold">${fmtBDT( sellingPriceSheet )}</td>
    `;
    tbody.appendChild( tr );
  } );
}

function escapeHtml( str ) {
  if ( !str ) return '';
  return String( str )
    .replace( /&/g, '&amp;' )
    .replace( /</g, '&lt;' )
    .replace( />/g, '&gt;' )
    .replace( /"/g, '&quot;' );
}

/**
 * Event Handlers & User Actions
 */
function attachEventHandlers() {
  const lcInputs = ["brandTitle", "lcNo", "importDate", "lcPriceUsd", "exchangeRate", "ttUsd", "ttExchangeRate"];
  lcInputs.forEach( id => {
    const el = document.getElementById( id );
    if ( !el ) return;
    el.addEventListener( "input", ( e ) => {
      const field = id;
      if ( ["lcPriceUsd", "exchangeRate", "ttUsd", "ttExchangeRate"].includes( field ) ) {
        appState.lcInfo[field] = parseNumberInput( e.target.value );
      } else {
        appState.lcInfo[field] = e.target.value;
      }
      updateCalculationsUI();
      saveToLocalStorage();
    } );
  } );

  const docValInput = document.getElementById( "docValueBdtInput" );
  if ( docValInput ) {
    docValInput.addEventListener( "input", ( e ) => {
      appState.lcInfo.manualDocValueBdt = parseNumberInput( e.target.value );
      updateCalculationsUI();
      saveToLocalStorage();
    } );
  }

  ["piMt1", "piMt2"].forEach( id => {
    const el = document.getElementById( id );
    if ( !el ) return;
    el.addEventListener( "input", ( e ) => {
      appState.lcInfo[id] = parseNumberInput( e.target.value );
      appState.lcInfo.useManualTotalMt = false;
      appState.lcInfo.manualTotalMt = Number( appState.lcInfo.piMt1 || 0 ) + Number( appState.lcInfo.piMt2 || 0 );
      const totalMtInput = document.getElementById( "totalMtInput" );
      if ( totalMtInput ) totalMtInput.value = Number( appState.lcInfo.manualTotalMt.toFixed( 4 ) );
      updateCalculationsUI();
      saveToLocalStorage();
    } );
  } );

  const totalMtInput = document.getElementById( "totalMtInput" );
  if ( totalMtInput ) {
    totalMtInput.addEventListener( "input", ( e ) => {
      const val = parseNumberInput( e.target.value );
      if ( val > 0 ) {
        appState.lcInfo.manualTotalMt = val;
        appState.lcInfo.useManualTotalMt = true;
      } else {
        appState.lcInfo.useManualTotalMt = false;
      }
      updateCalculationsUI();
      saveToLocalStorage();
    } );
  }

  const splitToggle = document.getElementById( "isSplitRateToggle" );
  if ( splitToggle ) {
    splitToggle.addEventListener( "change", ( e ) => {
      appState.lcInfo.isSplitRate = e.target.checked;
      buildMasterTable( recalculate() );
      updateCalculationsUI();
      saveToLocalStorage();
    } );
  }

  const totalExpensesInput = document.getElementById( "totalExpensesInput" );
  if ( totalExpensesInput ) {
    totalExpensesInput.addEventListener( "input", ( e ) => {
      const val = parseNumberInput( e.target.value );
      appState.manualTotalExpenses = val;
      appState.manualBaseCostPerMt = null;
      updateCalculationsUI();
      saveToLocalStorage();
    } );
  }

  const costPerMtInput = document.getElementById( "costPerMtInput" );
  if ( costPerMtInput ) {
    costPerMtInput.addEventListener( "input", ( e ) => {
      const val = parseNumberInput( e.target.value );
      appState.manualBaseCostPerMt = val;
      const totalMt = appState.lcInfo.manualTotalMt || 88.76;
      appState.manualTotalExpenses = val * totalMt;
      updateCalculationsUI();
      saveToLocalStorage();
    } );
  }

  document.getElementById( "btnRecalcExpenses" ).addEventListener( "click", () => {
    appState.manualTotalExpenses = null;
    appState.manualBaseCostPerMt = null;
    updateCalculationsUI();
    saveToLocalStorage();
    alert( "Re-summed all expense lines into Grand Total." );
  } );

  document.getElementById( "btnAddItem" ).addEventListener( "click", addNewItemRow );

  document.getElementById( "btnSyncMt" ).addEventListener( "click", () => {
    const sum = appState.paperItems.reduce( ( acc, it ) => acc + ( parseFloat( it.quantityMt ) || 0 ), 0 );
    if ( sum > 0 ) {
      appState.lcInfo.manualTotalMt = sum;
      appState.lcInfo.useManualTotalMt = true;
      const totalMtInput = document.getElementById( "totalMtInput" );
      if ( totalMtInput ) totalMtInput.value = Number( sum.toFixed( 4 ) );
      updateCalculationsUI();
      saveToLocalStorage();
      alert( `Total Consignment MT synced to ${sum.toFixed( 4 )} MT from items.` );
    } else {
      alert( "Please enter MT values for the paper items first." );
    }
  } );

  document.getElementById( "btnAddExpense" ).addEventListener( "click", () => {
    const newId = Date.now();
    const nextSi = appState.expenses.length + 1;
    appState.expenses.push( {
      id: newId,
      si: nextSi,
      name: "Custom Expense",
      amount: 0
    } );
    appState.manualTotalExpenses = null;
    appState.manualBaseCostPerMt = null;
    buildExpensesTable( recalculate() );
    updateCalculationsUI();
    saveToLocalStorage();
  } );

  document.getElementById( "expensesTableBody" ).addEventListener( "input", ( e ) => {
    const action = e.target.dataset.action;
    const id = parseInt( e.target.dataset.id );
    const exp = appState.expenses.find( x => x.id === id );
    if ( !exp ) return;

    if ( action === "update-expense-si" ) {
      exp.si = parseInt( e.target.value ) || 1;
    } else if ( action === "update-expense-name" ) {
      exp.name = e.target.value;
    } else if ( action === "update-expense-amount" ) {
      exp.amount = parseNumberInput( e.target.value );
      appState.manualTotalExpenses = null;
      appState.manualBaseCostPerMt = null;
      updateCalculationsUI();
    }
    saveToLocalStorage();
  } );

  document.getElementById( "expensesTableBody" ).addEventListener( "click", ( e ) => {
    const btn = e.target.closest( "button[data-action='delete-expense']" );
    if ( !btn ) return;
    const id = parseInt( btn.dataset.id );
    appState.expenses = appState.expenses.filter( x => x.id !== id );
    appState.manualTotalExpenses = null;
    appState.manualBaseCostPerMt = null;
    buildExpensesTable( recalculate() );
    updateCalculationsUI();
    saveToLocalStorage();
  } );

  document.getElementById( "masterItemsTableBody" ).addEventListener( "input", ( e ) => {
    const action = e.target.dataset.action;
    const id = parseInt( e.target.dataset.id );
    const item = appState.paperItems.find( x => x.id === id );
    if ( !item ) return;

    if ( action === "update-item-gsm" ) {
      item.gsm = parseNumberInput( e.target.value );
      item.customUnitsPerMt = null;
    } else if ( action === "update-item-width" ) {
      item.width = parseNumberInput( e.target.value );
      item.sizeCode = "CUSTOM";
      item.customUnitsPerMt = null;
    } else if ( action === "update-item-length" ) {
      item.length = parseNumberInput( e.target.value );
      item.sizeCode = "CUSTOM";
      item.customUnitsPerMt = null;
    } else if ( action === "update-item-mt" ) {
      item.quantityMt = parseNumberInput( e.target.value );
    } else if ( action === "update-item-units-mt" ) {
      const val = parseNumberInput( e.target.value );
      item.customUnitsPerMt = val > 0 ? val : null;
    } else if ( action === "update-item-actual-rate" ) {
      item.actualRateUsd = parseNumberInput( e.target.value );
    } else if ( action === "update-item-status" ) {
      item.status = e.target.value;
    }

    updateCalculationsUI();
    saveToLocalStorage();
  } );

  document.getElementById( "masterItemsTableBody" ).addEventListener( "change", ( e ) => {
    const action = e.target.dataset.action;
    const id = parseInt( e.target.dataset.id );
    const item = appState.paperItems.find( x => x.id === id );
    if ( !item ) return;

    if ( action === "update-item-size-code" ) {
      const code = e.target.value;
      item.sizeCode = code;
      if ( STANDARD_SIZES[code] && code !== "CUSTOM" ) {
        item.width = STANDARD_SIZES[code].width;
        item.length = STANDARD_SIZES[code].length;
        item.packaging = STANDARD_SIZES[code].defaultPackaging;

        const tr = document.getElementById( `item-row-${item.id}` );
        if ( tr ) {
          const wInput = tr.querySelector( ".item-width-input" );
          const lInput = tr.querySelector( ".item-length-input" );
          const pkgSel = tr.querySelector( ".pkg-select" );
          if ( wInput ) wInput.value = item.width;
          if ( lInput ) lInput.value = item.length;
          if ( pkgSel ) pkgSel.value = item.packaging;
        }
      }
      item.customUnitsPerMt = null;
      updateCalculationsUI();
      saveToLocalStorage();
    } else if ( action === "update-item-packaging" ) {
      item.packaging = e.target.value;
      item.customUnitsPerMt = null;
      updateCalculationsUI();
      saveToLocalStorage();
    }
  } );

  document.getElementById( "masterItemsTableBody" ).addEventListener( "click", ( e ) => {
    const btn = e.target.closest( "button[data-action='delete-item']" );
    if ( !btn ) return;
    const id = parseInt( btn.dataset.id );
    appState.paperItems = appState.paperItems.filter( x => x.id !== id );
    buildMasterTable( recalculate() );
    updateCalculationsUI();
    saveToLocalStorage();
  } );

  // Action Buttons
  document.getElementById( "btnNewShipment" ).addEventListener( "click", () => {
    if ( confirm( "Start a new LC? All unsaved data will be cleared." ) ) {
      appState = JSON.parse( JSON.stringify( defaultState ) );
      appState.costingSerial = generateNextCostingSerial(); // System-generated serial
      appState.lcInfo.date = new Date().toISOString().split('T')[0];
      appState.lcInfo.lcNo = "NEW-" + Math.floor( 1000 + Math.random() * 9000 );
      appState.lcInfo.piMt1 = 0;
      appState.lcInfo.piMt2 = 0;
      appState.lcInfo.manualTotalMt = 0;
      appState.lcInfo.useManualTotalMt = false;
      appState.manualTotalExpenses = null;
      appState.manualBaseCostPerMt = null;
      appState.expenses.forEach( e => e.amount = 0 );
      appState.paperItems = [];
      addNewItemRow();
      buildFullUI();
      saveToLocalStorage();
    }
  } );

  document.getElementById( "btnLoadSample" ).addEventListener( "click", () => {
    appState = JSON.parse( JSON.stringify( defaultState ) );
    buildFullUI();
    saveToLocalStorage();
  } );

  document.getElementById( "btnLoadSplitSample" ).addEventListener( "click", () => {
    loadSplitRateSample();
  } );

  document.getElementById( "btnPrint" ).addEventListener( "click", () => {
    window.print();
  } );

  // Excel (.xlsx) file input handling
  const excelFileInput = document.getElementById( "excelFileInput" );
  if ( excelFileInput ) {
    excelFileInput.addEventListener( "change", handleExcelFileUpload );
  }

  // Export to Excel (.xlsx)
  document.getElementById( "btnExportExcel" ).addEventListener( "click", exportCostingToExcel );

  // Formulas Modal Event Handlers
  const btnFormulas = document.getElementById( "btnToggleFormulas" );
  const modalFormulas = document.getElementById( "formulasModal" );
  const btnCloseModal = document.getElementById( "btnCloseModal" );
  if ( btnFormulas && modalFormulas ) {
    btnFormulas.addEventListener( "click", () => {
      modalFormulas.style.display = "flex";
    } );
  }
  if ( btnCloseModal && modalFormulas ) {
    btnCloseModal.addEventListener( "click", () => {
      modalFormulas.style.display = "none";
    } );
  }
  if ( modalFormulas ) {
    modalFormulas.addEventListener( "click", ( e ) => {
      if ( e.target === modalFormulas ) {
        modalFormulas.style.display = "none";
      }
    } );
  }

  // Profit Simulator Markup Presets & Custom Input
  const presetButtons = document.querySelectorAll( ".btn-preset" );
  const customMarginInput = document.getElementById( "customMarginInput" );

  presetButtons.forEach( btn => {
    btn.addEventListener( "click", () => {
      presetButtons.forEach( b => b.classList.remove( "active" ) );
      btn.classList.add( "active" );
      const val = parseFloat( btn.getAttribute( "data-margin" ) );
      currentMarkupPercent = val;
      if ( customMarginInput ) customMarginInput.value = val;
      renderProfitSimulator( recalculate() );
    } );
  } );

  if ( customMarginInput ) {
    customMarginInput.addEventListener( "input", ( e ) => {
      const val = parseFloat( e.target.value );
      currentMarkupPercent = isNaN( val ) ? 0 : val;
      presetButtons.forEach( b => {
        if ( parseFloat( b.getAttribute( "data-margin" ) ) === currentMarkupPercent ) {
          b.classList.add( "active" );
        } else {
          b.classList.remove( "active" );
        }
      } );
      renderProfitSimulator( recalculate() );
    } );
  }

  // Interactive Smart Search Bar & Cloud Integration Event Handlers
  setupSmartSearchBar();

  const btnSaveToCloud = document.getElementById("btnSaveToCloud");
  if (btnSaveToCloud) {
    btnSaveToCloud.addEventListener("click", () => {
      saveBothNow();
    });
  }

  const btnCloudConfig = document.getElementById("btnCloudConfig");
  const modalCloud = document.getElementById("modalCloudConfig");
  const btnCloseCloud = document.getElementById("btnCloseCloudModal");
  const cloudSyncStatus = document.getElementById("cloudSyncStatus");

  if (btnCloudConfig && modalCloud) {
    btnCloudConfig.addEventListener("click", () => {
      const urlInput = document.getElementById("inputWebAppUrl");
      if (urlInput) urlInput.value = googleSheetsWebAppUrl;
      modalCloud.style.display = "flex";
    });
  }

  if (cloudSyncStatus && modalCloud) {
    cloudSyncStatus.addEventListener("click", () => {
      const urlInput = document.getElementById("inputWebAppUrl");
      if (urlInput) urlInput.value = googleSheetsWebAppUrl;
      modalCloud.style.display = "flex";
    });
  }

  if (btnCloseCloud && modalCloud) {
    btnCloseCloud.addEventListener("click", () => {
      modalCloud.style.display = "none";
    });
  }

  if (modalCloud) {
    modalCloud.addEventListener("click", (e) => {
      if (e.target === modalCloud) modalCloud.style.display = "none";
    });
  }

  const btnSaveCloudUrl = document.getElementById("btnSaveCloudUrl");
  if (btnSaveCloudUrl) {
    btnSaveCloudUrl.addEventListener("click", () => {
      const urlInput = document.getElementById("inputWebAppUrl");
      const val = urlInput ? urlInput.value.trim() : "";
      googleSheetsWebAppUrl = val;
      localStorage.setItem("paperCosting_googleSheetsUrl", val);
      if (modalCloud) modalCloud.style.display = "none";
      alert("Google Sheets Web App URL saved successfully!");
      updateCloudStatusUI("ready", "☁️ Connecting...");
      fetchSavedLcList();
    });
  }

  const btnTestCloud = document.getElementById("btnTestCloudConnection");
  if (btnTestCloud) {
    btnTestCloud.addEventListener("click", testCloudConnection);
  }

  // Costing Serial Number — System Generated, Read-Only display only
  // No input handlers needed; serial is set at load / New LC time

  // 💾 Save LC Button — Main explicit save action
  const btnSaveLc = document.getElementById("btnSaveLc");
  if (btnSaveLc) {
    btnSaveLc.addEventListener("click", () => {
      saveBothNow();
    });
  }
  const btnRetrySyncAll = document.getElementById("btnRetrySyncAll");
  if (btnRetrySyncAll) {
    btnRetrySyncAll.addEventListener("click", () => {
      saveBothNow();
    });
  }

  // View Costed LCs history button in status bar
  const btnViewHistory = document.getElementById("btnViewCostedHistory");
  if (btnViewHistory) {
    btnViewHistory.addEventListener("click", () => {
      showCostedHistorySummary();
    });
  }

  // Status lights click handlers
  const signalLocal = document.getElementById("signalLightLocal");
  if (signalLocal) {
    signalLocal.addEventListener("click", () => {
      checkLocalDriveStatus(true);
    });
  }

  const signalCloud = document.getElementById("signalLightCloud");
  if (signalCloud) {
    signalCloud.addEventListener("click", () => {
      const modalCloud = document.getElementById("modalCloudConfig");
      if (modalCloud) {
        const urlInput = document.getElementById("inputWebAppUrl");
        if (urlInput) urlInput.value = googleSheetsWebAppUrl;
        modalCloud.style.display = "flex";
      }
    });
  }
}

function addNewItemRow() {
  const newId = Date.now();
  appState.paperItems.push( {
    id: newId,
    gsm: 150,
    sizeCode: "DD",
    width: 23,
    length: 36,
    packaging: "REAM_500",
    quantityMt: 0,
    customUnitsPerMt: null,
    status: "GLOSS / MATT",
    actualRateUsd: appState.lcInfo.lcPriceUsd || 650
  } );
  buildMasterTable( recalculate() );
  updateCalculationsUI();
  saveToLocalStorage();
}

/**
 * Split Rate Sample Loader (Matching LC-10448)
 */
function loadSplitRateSample() {
  appState = {
    lcInfo: {
      brandTitle: "Coated Paper (Split Rate)",
      lcNo: "10448",
      date: "2024-10-15",
      supplier: "Paper Mill",
      piMt1: 47.46697,
      piMt2: 73.02042,
      manualTotalMt: 120.4874,
      useManualTotalMt: false,
      lcPriceUsd: 650.00,
      exchangeRate: 122.00,
      manualDocValueBdt: null,
      manualInvoiceValueUsd: null,
      ttUsd: 18205.66,
      ttExchangeRate: 126.20,
      isSplitRate: true
    },
    manualTotalExpenses: null,
    manualBaseCostPerMt: null,
    expenses: [
      { id: 1, si: 1, name: "Amendment", amount: 0 },
      { id: 2, si: 2, name: "Document", amount: 9121496.95 },
      { id: 3, si: 3, name: "Insurance", amount: 16220.00 },
      { id: 4, si: 4, name: "Margin (1)", amount: 434302.65 },
      { id: 5, si: 5, name: "Margin (2)", amount: 0 },
      { id: 6, si: 6, name: "Com: & others", amount: 43675.00 },
      { id: 7, si: 7, name: "Labour", amount: 33610.00 },
      { id: 8, si: 8, name: "Transport", amount: 236000.00 },
      { id: 9, si: 9, name: "T.T.", amount: 2297554.00 },
      { id: 10, si: 10, name: "Duty (1)", amount: 4792966.44 },
      { id: 11, si: 11, name: "Duty (2)", amount: 0 }
    ],
    paperItems: [
      {
        id: 1,
        gsm: 80,
        sizeCode: "DD",
        width: 23,
        length: 36,
        packaging: "REAM_500",
        quantityMt: 22.2905,
        customUnitsPerMt: null,
        status: "GLOSS / MATT",
        actualRateUsd: 850
      },
      {
        id: 2,
        gsm: 100,
        sizeCode: "DD",
        width: 23,
        length: 36,
        packaging: "REAM_500",
        quantityMt: 12.8106,
        customUnitsPerMt: null,
        status: "GLOSS / MATT",
        actualRateUsd: 790
      },
      {
        id: 3,
        gsm: 120,
        sizeCode: "DD",
        width: 23,
        length: 36,
        packaging: "REAM_500",
        quantityMt: 85.3863,
        customUnitsPerMt: null,
        status: "GLOSS / MATT",
        actualRateUsd: 790
      }
    ]
  };

  buildFullUI();
  saveToLocalStorage();
}

/**
 * Parse and Load Any User Excel File (.xlsx)
 */
function handleExcelFileUpload( e ) {
  const file = e.target.files[0];
  if ( !file ) return;

  if ( typeof XLSX === "undefined" ) {
    alert( "SheetJS library not ready. Please try again." );
    return;
  }

  const reader = new FileReader();
  reader.onload = function ( evt ) {
    try {
      const data = new Uint8Array( evt.target.result );
      const workbook = XLSX.read( data, { type: "array" } );
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];

      parseImportedExcelSheet( worksheet, file.name );
    } catch ( err ) {
      console.error( err );
      alert( "Error parsing Excel file: " + err.message );
    }
  };
  reader.readAsArrayBuffer( file );
}

function parseImportedExcelSheet( ws, filename ) {
  const getVal = ( cellRef ) => {
    const cell = ws[cellRef];
    return cell ? ( cell.v !== undefined ? cell.v : "" ) : "";
  };

  let lcNo = getVal( "M4" ) || getVal( "M5" ) || getVal( "G4" ) || getVal( "G5" ) || filename.replace( /[^0-9]/g, '' );
  let brandTitle = getVal( "C4" ) || getVal( "C5" ) || "Imported Paper";
  let lcPriceUsd = parseFloat( getVal( "M3" ) ) || 650;
  let exchangeRate = parseFloat( getVal( "N3" ) ) || 122.35;
  let piMt1 = parseFloat( getVal( "Q4" ) || getVal( "Q5" ) ) || 0;
  let piMt2 = parseFloat( getVal( "S4" ) || getVal( "S5" ) ) || 0;
  let ttUsd = parseFloat( getVal( "T3" ) || getVal( "Y3" ) ) || 0;
  let ttExRate = parseFloat( getVal( "R3" ) || getVal( "X3" ) ) || 126.2;

  // Expenses parsing
  const newExpenses = [];
  let siCounter = 1;
  for ( let r = 5; r <= 20; r++ ) {
    const name = String( getVal( "M" + r ) || getVal( "N" + r ) || "" ).trim();
    const amt = parseFloat( getVal( "N" + r ) || getVal( "O" + r ) ) || 0;
    if ( name && !name.toLowerCase().includes( "total" ) && !name.toLowerCase().includes( "project" ) ) {
      newExpenses.push( {
        id: Date.now() + r,
        si: siCounter++,
        name: name.replace( /[0-9]+|\:|\./g, '' ).trim() || name,
        amount: amt
      } );
    }
  }

  // Items parsing
  const newItems = [];
  for ( let r = 9; r <= 22; r++ ) {
    const gsm = parseFloat( getVal( "B" + r ) || getVal( "C" + r ) );
    const sizeCode = String( getVal( "C" + r ) || getVal( "D" + r ) || "" ).trim();
    if ( gsm > 0 ) {
      let code = sizeCode.toUpperCase();
      let width = 23;
      let length = 36;
      let packaging = "REAM_500";

      if ( STANDARD_SIZES[code] ) {
        width = STANDARD_SIZES[code].width;
        length = STANDARD_SIZES[code].length;
        packaging = STANDARD_SIZES[code].defaultPackaging;
      } else if ( code.includes( "X" ) || code.includes( "x" ) ) {
        const parts = code.split( /x|X/ );
        if ( parts.length === 2 ) {
          width = parseFloat( parts[0] ) || 23;
          length = parseFloat( parts[1] ) || 36;
        }
      }

      const unitText = String( getVal( "E" + r ) || getVal( "F" + r ) || "" ).toUpperCase();
      if ( unitText.includes( "PKT" ) ) {
        packaging = "PKT_100";
      } else if ( unitText.includes( "HALF" ) ) {
        packaging = "HALF_REAM_250";
      }

      newItems.push( {
        id: Date.now() + r,
        gsm: gsm,
        sizeCode: STANDARD_SIZES[code] ? code : "CUSTOM",
        width: width,
        length: length,
        packaging: packaging,
        quantityMt: 0,
        customUnitsPerMt: null,
        status: String( getVal( "I" + r ) || getVal( "J" + r ) || "GLOSS / MATT" ).trim(),
        actualRateUsd: lcPriceUsd
      } );
    }
  }

  appState.lcInfo.lcNo = String( lcNo );
  appState.lcInfo.brandTitle = String( brandTitle );
  appState.lcInfo.lcPriceUsd = lcPriceUsd;
  appState.lcInfo.exchangeRate = exchangeRate;
  if ( piMt1 > 0 ) appState.lcInfo.piMt1 = piMt1;
  if ( piMt2 > 0 ) appState.lcInfo.piMt2 = piMt2;
  appState.lcInfo.manualTotalMt = ( piMt1 + piMt2 ) > 0 ? ( piMt1 + piMt2 ) : 88.76;
  appState.lcInfo.useManualTotalMt = false;
  if ( ttUsd > 0 ) appState.lcInfo.ttUsd = ttUsd;
  if ( ttExRate > 0 ) appState.lcInfo.ttExchangeRate = ttExRate;

  appState.manualTotalExpenses = null;
  appState.manualBaseCostPerMt = null;

  if ( newExpenses.length > 0 ) {
    appState.expenses = newExpenses;
  }
  if ( newItems.length > 0 ) {
    appState.paperItems = newItems;
  }

  buildFullUI();
  saveToLocalStorage();
}

/**
 * Export Current Costing Sheet to Excel (.xlsx)
 */
function exportCostingToExcel() {
  if ( typeof XLSX === "undefined" ) {
    alert( "SheetJS library is loading. Please try again." );
    return;
  }

  const data = recalculate();
  const lc = appState.lcInfo;

  const wsData = [
    ["PAPER IMPORT LANDED COSTING & UNIT PRICING SHEET"],
    ["Generated on:", new Date().toLocaleDateString(), "LC NO:", lc.lcNo, "BRAND:", lc.brandTitle],
    ["Total Consignment MT:", data.totalMt, "Invoice USD / MT:", lc.lcPriceUsd, "Exchange Rate:", lc.exchangeRate],
    ["Total Landed Expenses (BDT):", data.totalExpensesBdt, "Landed Cost / MT (BDT):", data.baseCostPerMt],
    [],
    ["#", "GSM", "SIZE", "DIMENSIONS", "PACKAGING", "SHEETS", "ITEM MT", "UNITS / MT", "COST / MT (BDT)", "COST / KG (BDT)", "COST / UNIT (BDT)", "COST / SHEET (BDT)", "STATUS"]
  ];

  data.calculatedItems.forEach( ( it, idx ) => {
    wsData.push( [
      idx + 1,
      it.gsm,
      it.sizeCode,
      `${it.width}" × ${it.length}"`,
      it.unitName,
      it.sheetsCount,
      Number( it.quantityMt || 0 ),
      Number( it.effectiveUnitsPerMt.toFixed( 2 ) ),
      Number( it.itemCostPerMt.toFixed( 2 ) ),
      Number( it.itemCostPerKg.toFixed( 2 ) ),
      Number( it.unitPrice.toFixed( 2 ) ),
      Number( it.singleSheetPrice.toFixed( 2 ) ),
      it.status
    ] );
  } );

  wsData.push( [] );
  wsData.push( ["EXPENSE BREAKDOWN"] );
  appState.expenses.forEach( ( exp, idx ) => {
    wsData.push( [exp.si !== undefined ? exp.si : ( idx + 1 ), exp.name, exp.amount] );
  } );

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet( wsData );
  XLSX.utils.book_append_sheet( wb, ws, "Costing Sheet" );
  XLSX.writeFile( wb, `Costing_Sheet_LC_${lc.lcNo || 'EXPORT'}.xlsx` );
}

/**
 * ====================================================================
 * DUAL STORAGE ENGINE: LOCAL PC DRIVE (D:\AI) + GOOGLE SHEETS CLOUD
 * ====================================================================
 * - Live saving directly to D:\AI (Local PC folder)
 * - Live syncing & blockchain locking to Google Sheets
 * - Dual Status Lights: 🟢 Green = Saved, 🔴 Red = Error Signal
 * - Costing Serial Number (SL No) auto-maintained per LC
 * - Total Costed LCs counter in status bar
 * - Search bar reloads historical LC records seamlessly
 * ====================================================================
 */

const LOCAL_API_URL = "http://127.0.0.1:5050";
const DEFAULT_GOOGLE_SHEETS_URL = "https://script.google.com/macros/s/AKfycbzHQWMe0EDCvBDSRV585iwJ-pw343xGJDaTukGvlgGxUgLBQHgBws3pYeK6Ymus6qIcwg/exec";
let googleSheetsWebAppUrl = localStorage.getItem("paperCosting_googleSheetsUrl") || DEFAULT_GOOGLE_SHEETS_URL;

let liveSyncDebounceTimer = null;
let isCurrentlySyncingLocal = false;
let isCurrentlySyncingCloud = false;

let totalUniqueCostedCount = 0;
let localSavedLcs = [];
let cloudSavedLcs = [];

/**
 * Update Local Drive Status Light (Light 1)
 * @param {"green"|"red"|"amber"} state
 * @param {string} text
 */
function updateLocalLight(state, text) {
  const pill = document.getElementById("signalLightLocal");
  const txt = document.getElementById("textLocal");
  if (!pill || !txt) return;

  pill.classList.remove("signal-green", "signal-red", "signal-amber");
  if (state === "green") {
    pill.classList.add("signal-green");
  } else if (state === "red") {
    pill.classList.add("signal-red");
  } else if (state === "amber") {
    pill.classList.add("signal-amber");
  }
  txt.textContent = text;
}

/**
 * Update Google Sheets Status Light (Light 2)
 * @param {"green"|"red"|"amber"} state
 * @param {string} text
 */
function updateCloudLight(state, text) {
  const pill = document.getElementById("signalLightCloud");
  const txt = document.getElementById("textCloud");
  if (!pill || !txt) return;

  pill.classList.remove("signal-green", "signal-red", "signal-amber");
  if (state === "green") {
    pill.classList.add("signal-green");
  } else if (state === "red") {
    pill.classList.add("signal-red");
  } else if (state === "amber") {
    pill.classList.add("signal-amber");
  }
  txt.textContent = text;

  // Also update compact header pill
  const headerPill = document.getElementById("cloudSyncStatus");
  const headerTxt = document.getElementById("cloudStatusText");
  if (headerPill && headerTxt) {
    headerPill.classList.remove("synced", "syncing", "error");
    if (state === "green") headerPill.classList.add("synced");
    else if (state === "amber") headerPill.classList.add("syncing");
    else if (state === "red") headerPill.classList.add("error");
    headerTxt.textContent = text;
  }
}

/**
 * Legacy updateCloudStatusUI compatibility wrapper
 */
function updateCloudStatusUI(state, text) {
  if (state === "synced") updateCloudLight("green", text);
  else if (state === "syncing") updateCloudLight("amber", text);
  else if (state === "error") updateCloudLight("red", text);
  else updateCloudLight("amber", text);
}

/**
 * Update Total Costed LCs count in the status bar
 */
function updateCostedCountDisplay() {
  const allLcSet = new Set();
  localSavedLcs.forEach(x => { if (x.lcNo) allLcSet.add(String(x.lcNo)); });
  cloudSavedLcs.forEach(x => { if (x.lcNo) allLcSet.add(String(x.lcNo)); });
  
  totalUniqueCostedCount = Math.max(allLcSet.size, localSavedLcs.length, cloudSavedLcs.length);

  const badge = document.getElementById("statTotalCostedCount");
  if (badge) {
    badge.textContent = String(totalUniqueCostedCount);
  }
}

/**
 * Update Last Saved Timestamp display
 */
function updateLastSaveTimestamp() {
  const timeEl = document.getElementById("statLastSaveTime");
  if (timeEl) {
    const now = new Date();
    timeEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
}

/**
 * Save current LC directly to Local PC Drive folder D:\AI
 */
async function saveToLocalDrive(isAutoSync = false) {
  if (isCurrentlySyncingLocal) return false;
  isCurrentlySyncingLocal = true;
  updateLocalLight("amber", "Saving...");

  try {
    const calc = recalculate();
    const payload = {
      costingSerial: String(appState.costingSerial || "CST-001").trim(),
      lcNo: String(appState.lcInfo.lcNo || "DRAFT").trim(),
      timestamp: new Date().toISOString(),
      appState: appState,
      calculated: {
        totalMt: calc.totalMt,
        baseCostPerMt: calc.baseCostPerMt,
        totalExpensesBdt: calc.totalExpensesBdt
      }
    };

    const res = await fetch(`${LOCAL_API_URL}/api/save-local`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error(`Server returned HTTP ${res.status}`);
    const json = await res.json();

    if (json.status === "success") {
      updateLocalLight("green", "Saved (D:\\AI)");
      updateLastSaveTimestamp();
      checkLocalDriveStatus(false);
      return true;
    } else {
      throw new Error(json.message || "Save rejected");
    }
  } catch (err) {
    console.warn("Local drive save error:", err);
    updateLocalLight("red", "D:\\AI Error");
    return false;
  } finally {
    isCurrentlySyncingLocal = false;
  }
}

/**
 * Check Local Drive Service Status and refresh local LC list
 */
async function checkLocalDriveStatus(showAlert = false) {
  try {
    const res = await fetch(`${LOCAL_API_URL}/api/status`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();

    if (json.status === "ok") {
      updateLocalLight("green", "Connected (D:\\AI)");
      
      // Fetch full file list
      const listRes = await fetch(`${LOCAL_API_URL}/api/list`);
      if (listRes.ok) {
        const listJson = await listRes.json();
        if (Array.isArray(listJson.ledger)) {
          localSavedLcs = listJson.ledger;
        } else if (Array.isArray(listJson.files)) {
          localSavedLcs = listJson.files.map(f => ({ lcNo: f.name.replace(/^LC_|\.json$/g, ''), lastSaved: f.lastModified }));
        }
        updateCostedCountDisplay();
        populateSearchDatalist();
      }

      if (showAlert) {
        alert(`✅ Local Drive Connected!\nTarget Folder: ${json.drive}\nTotal Costed LCs: ${totalUniqueCostedCount}\nCosting Serial: ${appState.costingSerial || 'CST-001'}`);
      }
      return true;
    } else {
      updateLocalLight("red", "D:\\AI Error");
      return false;
    }
  } catch (err) {
    updateLocalLight("red", "D:\\AI Offline");
    if (showAlert) {
      alert(`⚠️ Local Drive Sync Service is offline on ${LOCAL_API_URL}.\n\nPlease run launch.bat or start local_sync_server.ps1 to enable automatic saving to D:\\AI.`);
    }
    return false;
  }
}

/**
 * Sync current LC into Google Sheets Blockchain Ledger (Immutable Append-Only)
 */
async function syncCurrentLcToCloud(isAutoSync = false) {
  if (!googleSheetsWebAppUrl) {
    updateCloudLight("red", "Unlinked");
    if (!isAutoSync) {
      alert("Please connect your Google Sheets Web App URL first (Click ⚙️ Link).");
      const modalCloud = document.getElementById("modalCloudConfig");
      if (modalCloud) modalCloud.style.display = "flex";
    }
    return false;
  }

  if (isCurrentlySyncingCloud) return false;
  isCurrentlySyncingCloud = true;
  updateCloudLight("amber", "Syncing...");

  try {
    const calc = recalculate();
    const payload = {
      costingSerial: String(appState.costingSerial || "CST-001").trim(),
      lcNo: String(appState.lcInfo.lcNo || "DRAFT").trim(),
      brandTitle: String(appState.lcInfo.brandTitle || "").trim(),
      date: appState.lcInfo.date,
      totalMt: calc.totalMt,
      exchangeRate: appState.lcInfo.exchangeRate,
      baseCostPerMt: calc.baseCostPerMt,
      totalExpensesBdt: calc.totalExpensesBdt,
      itemsCount: appState.paperItems.length,
      fullState: appState
    };

    const res = await fetch(googleSheetsWebAppUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });

    const json = await res.json();

    if (json.status === "success") {
      updateCloudLight("green", `Locked: ${json.lockHash}`);
      updateLastSaveTimestamp();
      fetchSavedLcList();
      return true;
    } else {
      updateCloudLight("red", "Save Rejected");
      return false;
    }
  } catch (err) {
    console.error("Cloud sync failed:", err);
    updateCloudLight("red", "Sheet Error");
    return false;
  } finally {
    isCurrentlySyncingCloud = false;
  }
}

/**
 * Fetch list of all saved LCs from Google Sheets for the Search Bar
 */
async function fetchSavedLcList() {
  if (!googleSheetsWebAppUrl) {
    updateCloudLight("red", "Unlinked");
    return;
  }

  try {
    const res = await fetch(`${googleSheetsWebAppUrl}?action=list`);
    const json = await res.json();
    if (json.status === "success" && Array.isArray(json.lcs)) {
      cloudSavedLcs = json.lcs;
      updateCostedCountDisplay();
      populateSearchDatalist();
      updateCloudLight("green", `Connected (${json.lcs.length} LCs)`);
    } else {
      updateCloudLight("red", "Sheet Error");
    }
  } catch (err) {
    console.warn("Could not fetch LC list from Google Sheets:", err);
    updateCloudLight("red", "Sheet Offline");
  }
}

/**
 * ====================================================================
 * SMART SPOTLIGHT SEARCH ENGINE CONTROLLER
 * ====================================================================
 */
let currentSearchSelectedIndex = -1;
let currentRenderedSearchResults = [];

function highlightText(text, query) {
  if (!query) return escapeHtml(String(text || ""));
  const str = String(text || "");
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escapedQuery})`, "gi");
  return str.split(regex).map(part => {
    if (part.toLowerCase() === query.toLowerCase()) {
      return `<span class="search-match-hl">${escapeHtml(part)}</span>`;
    }
    return escapeHtml(part);
  }).join("");
}

function getUnifiedLcRecords() {
  const map = new Map();

  // Merge Local Drive records
  localSavedLcs.forEach(item => {
    if (item.lcNo) {
      const lcKey = String(item.lcNo).trim();
      map.set(lcKey, {
        lcNo: lcKey,
        costingSerial: item.costingSerial || "CST-001",
        brandTitle: item.brand || item.brandTitle || "Coated Paper",
        totalMt: Number(item.totalMt || 0),
        landedRate: Number(item.landedCostPerMt || item.landedRate || 0),
        lastSaved: item.lastSaved || "Local D:\\AI",
        inLocal: true,
        inCloud: false
      });
    }
  });

  // Merge Google Sheets records
  cloudSavedLcs.forEach(item => {
    if (item.lcNo) {
      const lcKey = String(item.lcNo).trim();
      if (map.has(lcKey)) {
        const existing = map.get(lcKey);
        existing.inCloud = true;
        if (!existing.brandTitle || existing.brandTitle === "Paper" || existing.brandTitle === "Local Drive") {
          existing.brandTitle = item.brandTitle || existing.brandTitle;
        }
        if (!existing.landedRate && item.landedRate) {
          existing.landedRate = Number(item.landedRate);
        }
      } else {
        map.set(lcKey, {
          lcNo: lcKey,
          costingSerial: item.costingSerial || "SL-N/A",
          brandTitle: item.brandTitle || "Coated Paper",
          totalMt: Number(item.totalMt || 0),
          landedRate: Number(item.landedRate || 0),
          lastSaved: item.lastSynced || "Cloud Sheet",
          inLocal: false,
          inCloud: true
        });
      }
    }
  });

  return Array.from(map.values());
}

function renderSmartSearchResults(query = "") {
  const container = document.getElementById("smartSearchResultsList");
  const headerTitle = document.getElementById("dropdownHeaderTitle");
  const footerCount = document.getElementById("dropdownCountBadge");
  const clearBtn = document.getElementById("btnClearSearch");

  if (!container) return;

  const q = String(query).trim().toLowerCase();
  if (clearBtn) {
    clearBtn.style.display = q.length > 0 ? "block" : "none";
  }

  const allRecords = getUnifiedLcRecords();

  let filtered = [];
  if (!q) {
    filtered = allRecords;
    if (headerTitle) headerTitle.textContent = `📁 Recent Costed LCs (${filtered.length})`;
  } else {
    filtered = allRecords.filter(item => {
      return (
        String(item.lcNo).toLowerCase().includes(q) ||
        String(item.costingSerial).toLowerCase().includes(q) ||
        String(item.brandTitle).toLowerCase().includes(q) ||
        String(item.lastSaved).toLowerCase().includes(q)
      );
    });
    if (headerTitle) headerTitle.textContent = `🔍 Search Results (${filtered.length} matches)`;
  }

  currentRenderedSearchResults = filtered;
  currentSearchSelectedIndex = filtered.length > 0 ? 0 : -1;

  if (footerCount) {
    footerCount.textContent = `Total ${allRecords.length} LC${allRecords.length === 1 ? '' : 's'} available`;
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="search-empty-card">
        <div class="empty-icon">🔎</div>
        <div class="empty-title">No saved LC found matching "<strong>${escapeHtml(query)}</strong>"</div>
        <div class="empty-desc">Would you like to start fresh costing with this LC number?</div>
        <button type="button" class="btn-create-lc-match" id="btnCreateFromSearch">
          ✨ Start New LC #${escapeHtml(query)}
        </button>
      </div>
    `;

    const btnCreate = document.getElementById("btnCreateFromSearch");
    if (btnCreate) {
      btnCreate.addEventListener("click", () => {
        closeSmartSearchDropdown();
        appState = JSON.parse(JSON.stringify(defaultState));
        appState.lcInfo.lcNo = query.trim();
        const nextSerialNum = totalUniqueCostedCount + 1;
        appState.costingSerial = "CST-" + String(nextSerialNum).padStart(3, '0');
        buildFullUI();
        const searchInput = document.getElementById("inputSearchLc");
        if (searchInput) searchInput.value = appState.lcInfo.lcNo;
      });
    }
    return;
  }

  let html = "";
  filtered.forEach((item, index) => {
    const isSelected = index === currentSearchSelectedIndex ? "selected" : "";
    const sourcePills = [];
    if (item.inLocal && item.inCloud) {
      sourcePills.push('<span class="src-pill src-local" title="Stored in Local Drive D:\\AI">💾 D:\\AI</span>');
      sourcePills.push('<span class="src-pill src-cloud" title="Synced to Google Sheets">☁️ Sheet</span>');
    } else if (item.inLocal) {
      sourcePills.push('<span class="src-pill src-local" title="Stored in Local Drive D:\\AI">💾 D:\\AI</span>');
    } else if (item.inCloud) {
      sourcePills.push('<span class="src-pill src-cloud" title="Synced to Google Sheets">☁️ Sheet</span>');
    }

    const rateHtml = item.landedRate > 0 ? `৳${Number(item.landedRate).toLocaleString('en-IN', { maximumFractionDigits: 0 })}/MT` : 'Rate Ready';

    html += `
      <div class="search-item-card ${isSelected}" data-index="${index}" data-lc="${escapeHtml(item.lcNo)}">
        <div class="search-card-top">
          <div class="search-card-title">
            <span class="card-lc-badge">LC: ${highlightText(item.lcNo, q)}</span>
            <span class="card-sl-badge">${highlightText(item.costingSerial, q)}</span>
          </div>
          <div class="search-card-sources">
            ${sourcePills.join("")}
          </div>
        </div>
        <div class="search-card-sub">
          <span class="card-brand">🏷️ ${highlightText(item.brandTitle, q)}</span>
          <span class="card-dot">•</span>
          <span class="card-mt">⚖️ ${item.totalMt.toFixed(2)} MT</span>
          <span class="card-dot">•</span>
          <span class="card-rate text-primary font-bold">💰 ${rateHtml}</span>
        </div>
        <div class="search-card-meta">
          <span class="card-time">🕒 ${escapeHtml(item.lastSaved)}</span>
          <span class="card-load-action">Click or ↵ to Load</span>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

function updateSearchItemSelection(index) {
  const container = document.getElementById("smartSearchResultsList");
  if (!container) return;
  const cards = container.querySelectorAll(".search-item-card");
  cards.forEach((card, idx) => {
    if (idx === index) {
      card.classList.add("selected");
      card.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } else {
      card.classList.remove("selected");
    }
  });
}

function openSmartSearchDropdown() {
  const dropdown = document.getElementById("smartSearchDropdown");
  const input = document.getElementById("inputSearchLc");
  if (!dropdown || !input) return;
  dropdown.style.display = "flex";
  renderSmartSearchResults(input.value);
}

function closeSmartSearchDropdown() {
  const dropdown = document.getElementById("smartSearchDropdown");
  if (dropdown) dropdown.style.display = "none";
}

function populateSearchDatalist() {
  renderSmartSearchResults(document.getElementById("inputSearchLc") ? document.getElementById("inputSearchLc").value : "");
}

function setupSmartSearchBar() {
  const searchInput = document.getElementById("inputSearchLc");
  const dropdown = document.getElementById("smartSearchDropdown");
  const resultsList = document.getElementById("smartSearchResultsList");
  const clearBtn = document.getElementById("btnClearSearch");
  const refreshBtn = document.getElementById("btnRefreshSearchIndex");
  const btnLoad = document.getElementById("btnLoadFromCloud");
  const searchWrap = document.getElementById("headerSearchWrap");

  if (!searchInput) return;

  // 1. Focus & Input Event
  searchInput.addEventListener("focus", () => {
    openSmartSearchDropdown();
  });

  searchInput.addEventListener("input", (e) => {
    openSmartSearchDropdown();
    renderSmartSearchResults(e.target.value);
  });

  // 2. Keyboard Navigation (Arrows, Enter, Escape)
  searchInput.addEventListener("keydown", (e) => {
    if (dropdown && dropdown.style.display === "flex") {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (currentRenderedSearchResults.length === 0) return;
        currentSearchSelectedIndex = (currentSearchSelectedIndex + 1) % currentRenderedSearchResults.length;
        updateSearchItemSelection(currentSearchSelectedIndex);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (currentRenderedSearchResults.length === 0) return;
        currentSearchSelectedIndex = (currentSearchSelectedIndex - 1 + currentRenderedSearchResults.length) % currentRenderedSearchResults.length;
        updateSearchItemSelection(currentSearchSelectedIndex);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (currentSearchSelectedIndex >= 0 && currentSearchSelectedIndex < currentRenderedSearchResults.length) {
          const selected = currentRenderedSearchResults[currentSearchSelectedIndex];
          loadLcFromCloud(selected.lcNo);
          closeSmartSearchDropdown();
          return;
        }
      }
      if (e.key === "Escape") {
        e.preventDefault();
        closeSmartSearchDropdown();
        return;
      }
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const val = searchInput.value.trim();
      if (val) {
        loadLcFromCloud(val);
        closeSmartSearchDropdown();
      }
    }
  });

  // 3. Click outside closes dropdown
  document.addEventListener("click", (e) => {
    if (searchWrap && !searchWrap.contains(e.target)) {
      closeSmartSearchDropdown();
    }
  });

  // 4. Click item card to load immediately
  if (resultsList) {
    resultsList.addEventListener("click", (e) => {
      const card = e.target.closest(".search-item-card");
      if (!card) return;
      const lcNo = card.dataset.lc;
      if (lcNo) {
        loadLcFromCloud(lcNo);
        closeSmartSearchDropdown();
      }
    });
  }

  // 5. Clear Search Button
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      searchInput.focus();
      renderSmartSearchResults("");
    });
  }

  // 6. Refresh Button in Dropdown Footer
  if (refreshBtn) {
    refreshBtn.addEventListener("click", async () => {
      refreshBtn.textContent = "⏳...";
      await Promise.allSettled([checkLocalDriveStatus(false), fetchSavedLcList()]);
      refreshBtn.textContent = "🔄 Refresh";
      renderSmartSearchResults(searchInput.value);
    });
  }

  // 7. Manual "Load" button
  if (btnLoad) {
    btnLoad.addEventListener("click", () => {
      const val = searchInput.value.trim();
      if (!val) {
        alert("Please enter or select an LC No to load.");
        openSmartSearchDropdown();
        return;
      }
      loadLcFromCloud(val);
      closeSmartSearchDropdown();
    });
  }

  // 8. Global Keyboard Shortcut: Ctrl + K (or Cmd + K)
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
      openSmartSearchDropdown();
    }
  });
}

/**
 * Load an old LC by LC No (checks Local Drive D:\AI first, then Google Sheets)
 */
async function loadLcFromCloud(lcNo) {
  if (!lcNo) {
    alert("Please enter or select an LC No to load.");
    return;
  }
  lcNo = String(lcNo).trim();

  // 1. Try loading from Local Drive D:\AI first
  try {
    const localRes = await fetch(`${LOCAL_API_URL}/api/load?lcNo=${encodeURIComponent(lcNo)}`);
    if (localRes.ok) {
      const localData = await localRes.json();
      const stateToLoad = localData.appState || localData;
      if (stateToLoad && stateToLoad.lcInfo) {
        appState = stateToLoad;
        if (localData.costingSerial) appState.costingSerial = localData.costingSerial;
        buildFullUI();
        updateLocalLight("green", `Loaded: LC-${lcNo}`);
        const searchInput = document.getElementById("inputSearchLc");
        if (searchInput) searchInput.value = lcNo;
        closeSmartSearchDropdown();
        alert(`✅ Loaded LC-${lcNo} directly from Local PC Drive (D:\\AI)!\nCosting Serial: ${appState.costingSerial || 'N/A'}`);
        return;
      }
    }
  } catch (err) {
    console.log("Not loaded from local drive, falling back to Google Sheets...");
  }

  // 2. Fallback to Google Sheets
  if (!googleSheetsWebAppUrl) {
    alert(`LC-${lcNo} was not found on local drive, and Google Sheets is not linked.`);
    return;
  }

  updateCloudLight("amber", `Loading LC-${lcNo}...`);
  try {
    const res = await fetch(`${googleSheetsWebAppUrl}?action=load&lcNo=${encodeURIComponent(lcNo)}`);
    const json = await res.json();

    if (json.status === "success" && json.data) {
      appState = json.data;
      buildFullUI();
      updateCloudLight("green", `Loaded: LC-${json.lcNo}`);
      const searchInput = document.getElementById("inputSearchLc");
      if (searchInput) searchInput.value = json.lcNo;
      closeSmartSearchDropdown();
      alert(`✅ Loaded LC-${json.lcNo} from Google Sheets Cloud!\nLocked Block Hash: ${json.lockHash}\nTimestamp: ${json.lastSynced}`);

      // Automatically mirror load to local drive
      saveToLocalDrive(true);
    } else {
      updateCloudLight("red", "LC Not Found");
      alert(`LC No "${lcNo}" not found in Google Sheets or D:\\AI.`);
    }
  } catch (err) {
    console.error("Error loading LC from Google Sheets:", err);
    updateCloudLight("red", "Connection Failed");
    alert("Failed to load LC data: " + err.message);
  }
}

/**
 * Debounced Live Auto-Sync: triggers 2.5s after user stops typing
 * Saves to BOTH Local Drive (D:\AI) and Google Sheets simultaneously.
 * If either fails, its respective light turns RED!
 */
function triggerLiveSyncDebounced() {
  if (liveSyncDebounceTimer) clearTimeout(liveSyncDebounceTimer);
  updateLocalLight("amber", "Pending...");
  updateCloudLight("amber", "Pending...");

  liveSyncDebounceTimer = setTimeout(async () => {
    // 1. Save to Local Drive D:\AI
    const localPromise = saveToLocalDrive(true);
    // 2. Save to Google Sheets
    const cloudPromise = syncCurrentLcToCloud(true);

    await Promise.allSettled([localPromise, cloudPromise]);
  }, 2500);
}

/**
 * Force Save to BOTH Local Drive and Google Sheets Now
 */
async function saveBothNow() {
  // Show saving animation on the button
  const saveBtn = document.getElementById("btnSaveLc");
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.innerHTML = `<span>⏳ Saving...</span>`;
  }

  updateLocalLight("amber", "Saving...");
  updateCloudLight("amber", "Syncing...");

  const serial = appState.costingSerial || peekCurrentSerial();
  const lcNo = appState.lcInfo.lcNo || "DRAFT";

  const [localRes, cloudRes] = await Promise.allSettled([
    saveToLocalDrive(false),
    syncCurrentLcToCloud(false)
  ]);

  const localOk = localRes.status === "fulfilled" && localRes.value === true;
  const cloudOk = cloudRes.status === "fulfilled" && cloudRes.value === true;

  // Restore button
  if (saveBtn) {
    saveBtn.disabled = false;
    saveBtn.innerHTML = `<span>💾 Save LC</span>`;
  }

  if (localOk && cloudOk) {
    updateLastSaveTimestamp();
    updateCostedCountDisplay();
    // Show a brief success toast without blocking alert
    showSaveToast(`✅ LC-${lcNo} saved! [${serial}] → D:\\AI + Google Sheets`, "success");
  } else if (localOk && !cloudOk) {
    showSaveToast(`💾 Saved to D:\\AI ✅  |  Google Sheets ❌ — Check connection`, "warning");
  } else if (!localOk && cloudOk) {
    showSaveToast(`☁️ Saved to Google Sheets ✅  |  D:\\AI ❌ — Start local server`, "warning");
  } else {
    showSaveToast(`❌ Save Failed! Check local server & internet connection`, "error");
  }
}

/**
 * Non-blocking save toast notification (replaces alert popups for saves)
 */
function showSaveToast(message, type = "success") {
  let toast = document.getElementById("saveToastNotif");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "saveToastNotif";
    toast.className = "save-toast";
    document.body.appendChild(toast);
  }
  toast.className = "save-toast show save-toast-" + type;
  toast.textContent = message;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 4500);
}

/**
 * Show summary popup of all costed LCs
 */
function showCostedHistorySummary() {
  const allList = [];
  const seen = new Set();

  localSavedLcs.forEach(x => {
    if (x.lcNo && !seen.has(x.lcNo)) {
      seen.add(x.lcNo);
      allList.push(`• LC: ${x.lcNo} | SL: ${x.costingSerial || 'N/A'} | ${x.brand || 'Paper'} | Saved: ${x.lastSaved || 'D:\\AI'}`);
    }
  });

  cloudSavedLcs.forEach(x => {
    if (x.lcNo && !seen.has(x.lcNo)) {
      seen.add(x.lcNo);
      allList.push(`• LC: ${x.lcNo} | ${x.brandTitle || 'Paper'} | MT: ${Number(x.totalMt || 0).toFixed(2)} | Synced: ${x.lastSynced}`);
    }
  });

  const msg = allList.length > 0 
    ? `📁 Total Costed LCs (${allList.length}):\n\n` + allList.join('\n') + `\n\nType any LC No in the top search box and click "Load LC" to reload it.`
    : `No costed LCs found yet. Start costing and they will be saved automatically to D:\\AI and Google Sheets!`;

  alert(msg);
}

/**
 * Test Connection Button Handler in Settings Modal
 */
async function testCloudConnection() {
  const urlInput = document.getElementById("inputWebAppUrl");
  const testUrl = urlInput ? urlInput.value.trim() : "";
  const resultDiv = document.getElementById("cloudTestResult");
  if (!resultDiv) return;

  if (!testUrl) {
    resultDiv.style.display = "block";
    resultDiv.innerHTML = `<span style="color: #dc2626;">❌ Please enter a Google Apps Script Web App URL.</span>`;
    return;
  }

  resultDiv.style.display = "block";
  resultDiv.innerHTML = `<span>⏳ Testing connection to Google Sheets...</span>`;

  try {
    const res = await fetch(`${testUrl}?action=list`);
    const json = await res.json();
    if (json.status === "success") {
      resultDiv.innerHTML = `<span style="color: #059669; font-weight: bold;">✅ Success! Connected to Google Sheets database (${json.count || 0} LCs found).</span>`;
      updateCloudLight("green", `Connected (${json.count || 0} LCs)`);
    } else {
      resultDiv.innerHTML = `<span style="color: #dc2626;">❌ Sheet returned an error: ${json.message || 'Unknown'}</span>`;
      updateCloudLight("red", "Sheet Error");
    }
  } catch (err) {
    resultDiv.innerHTML = `<span style="color: #dc2626;">❌ Connection failed: ${err.message}. Make sure your deployment access is set to "Anyone".</span>`;
    updateCloudLight("red", "Sheet Error");
  }
}

/**
 * Browser Cache Disabled - Save only on explicit button press.
 * saveToLocalStorage() is intentionally a no-op:
 * Data is ONLY saved when the user clicks the 💾 Save LC button.
 */
function saveToLocalStorage() {
  // NO-OP: Auto-save disabled by user request.
  // Data is saved only when the user explicitly clicks "💾 Save LC".
}

function loadFromLocalStorage() {
  googleSheetsWebAppUrl = localStorage.getItem("paperCosting_googleSheetsUrl") || DEFAULT_GOOGLE_SHEETS_URL;
}

// Initialization on DOM Load
document.addEventListener("DOMContentLoaded", () => {
  loadFromLocalStorage();

  // If this is a fresh session (no serial assigned yet), generate one
  if (!appState.costingSerial || appState.costingSerial === "CST-001") {
    appState.costingSerial = generateNextCostingSerial();
  }

  buildFullUI();
  attachEventHandlers();

  // Check Local PC Drive Storage (D:\AI)
  checkLocalDriveStatus(false);

  // Check Google Sheets Cloud Connection
  if (googleSheetsWebAppUrl) {
    fetchSavedLcList();
  } else {
    updateCloudLight("red", "Unlinked");
  }
});
