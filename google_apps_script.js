/**
 * ====================================================================
 * PAPER IMPORT LC COSTING SOFTWARE - GOOGLE SHEETS CLOUD BACKEND
 * ====================================================================
 * Instructions for User:
 * 1. Open Google Sheets (https://sheets.new).
 * 2. Click "Extensions" > "Apps Script".
 * 3. Delete any default code in Code.gs, paste this entire file.
 * 4. Click "Deploy" > "New deployment".
 * 5. Select type: "Web app".
 *    - Description: "Paper LC Costing Backend"
 *    - Execute as: "Me" (your Google account)
 *    - Who has access: "Anyone" (important for web access)
 * 6. Click "Deploy", authorize permissions, and copy the "Web app URL".
 * 7. Paste that URL into the app's Cloud Settings or app.js!
 * ====================================================================
 */

const SHEET_NAME_LEDGER = "LC_Blockchain_Ledger";
const SHEET_NAME_INDEX = "LC_Latest_Index";

// Initialize sheets with proper headers
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. Immutable Blockchain-style Ledger (Append-Only)
  let ledgerSheet = ss.getSheetByName(SHEET_NAME_LEDGER);
  if (!ledgerSheet) {
    ledgerSheet = ss.insertSheet(SHEET_NAME_LEDGER);
    const headers = [
      "Timestamp (UTC+6)",
      "Entry Date",
      "LC No",
      "Brand / Title",
      "Total MT",
      "Exchange Rate",
      "Landed Cost / MT (BDT)",
      "Total Expenses (BDT)",
      "Items Count",
      "Block Lock Hash ID",
      "Full State JSON Snapshot"
    ];
    ledgerSheet.appendRow(headers);
    ledgerSheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#0f172a").setFontColor("#ffffff");
    ledgerSheet.setFrozenRows(1);
  }

  // 2. Active LC Quick Index
  let indexSheet = ss.getSheetByName(SHEET_NAME_INDEX);
  if (!indexSheet) {
    indexSheet = ss.insertSheet(SHEET_NAME_INDEX);
    const indexHeaders = [
      "LC No",
      "Brand / Title",
      "Last Synced Timestamp",
      "Total MT",
      "Landed Rate / MT (BDT)",
      "Total Expenses (BDT)",
      "Latest Lock Hash ID",
      "Full State JSON"
    ];
    indexSheet.appendRow(indexHeaders);
    indexSheet.getRange(1, 1, 1, indexHeaders.length).setFontWeight("bold").setBackground("#1e3a8a").setFontColor("#ffffff");
    indexSheet.setFrozenRows(1);
  }
}

// Handle GET requests (Search LC, List all LCs, Load LC data)
function doGet(e) {
  try {
    setupSheets();
    const action = (e && e.parameter && e.parameter.action) ? e.parameter.action : "list";
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    
    if (action === "list") {
      // Return distinct list of all LCs for Search bar auto-complete
      const indexSheet = ss.getSheetByName(SHEET_NAME_INDEX);
      const data = indexSheet.getDataRange().getValues();
      const list = [];
      for (let i = 1; i < data.length; i++) {
        if (data[i][0]) {
          list.push({
            lcNo: String(data[i][0]),
            brandTitle: String(data[i][1]),
            lastSynced: String(data[i][2]),
            totalMt: data[i][3],
            landedRate: data[i][4],
            totalExpenses: data[i][5],
            lockHash: String(data[i][6])
          });
        }
      }
      return jsonResponse({ status: "success", count: list.length, lcs: list });
    }

    if (action === "load") {
      const lcNoQuery = String((e && e.parameter && e.parameter.lcNo) ? e.parameter.lcNo : "").trim();
      if (!lcNoQuery) {
        return jsonResponse({ status: "error", message: "LC No is required" });
      }

      const indexSheet = ss.getSheetByName(SHEET_NAME_INDEX);
      const data = indexSheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).trim().toUpperCase() === lcNoQuery.toUpperCase()) {
          const stateJsonStr = data[i][7];
          const parsed = JSON.parse(stateJsonStr);
          return jsonResponse({
            status: "success",
            lcNo: data[i][0],
            lastSynced: data[i][2],
            lockHash: data[i][6],
            data: parsed
          });
        }
      }

      // If not in index, fallback to latest ledger row for this LC
      const ledgerSheet = ss.getSheetByName(SHEET_NAME_LEDGER);
      const ledgerData = ledgerSheet.getDataRange().getValues();
      for (let i = ledgerData.length - 1; i >= 1; i--) {
        if (String(ledgerData[i][2]).trim().toUpperCase() === lcNoQuery.toUpperCase()) {
          const parsed = JSON.parse(ledgerData[i][10]);
          return jsonResponse({
            status: "success",
            lcNo: ledgerData[i][2],
            lastSynced: ledgerData[i][0],
            lockHash: ledgerData[i][9],
            data: parsed
          });
        }
      }

      return jsonResponse({ status: "error", message: "LC No not found in database: " + lcNoQuery });
    }

    return jsonResponse({ status: "error", message: "Invalid action" });
  } catch (err) {
    return jsonResponse({ status: "error", message: err.toString() });
  }
}

// Handle POST requests (Blockchain-style Immutable Save / Sync)
function doPost(e) {
  try {
    setupSheets();
    const payload = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    const timestamp = Utilities.formatDate(new Date(), "GMT+6", "yyyy-MM-dd HH:mm:ss");
    const entryDate = payload.date || Utilities.formatDate(new Date(), "GMT+6", "yyyy-MM-dd");
    const lcNo = String(payload.lcNo || "UNKNOWN").trim();
    const brandTitle = String(payload.brandTitle || "");
    const totalMt = Number(payload.totalMt || 0);
    const exchangeRate = Number(payload.exchangeRate || 0);
    const baseCostPerMt = Number(payload.baseCostPerMt || 0);
    const totalExpensesBdt = Number(payload.totalExpensesBdt || 0);
    const itemsCount = payload.itemsCount || (payload.paperItems ? payload.paperItems.length : 0);
    const fullStateJson = JSON.stringify(payload.fullState || payload);

    // Generate unique immutable lock hash ID (Blockchain block proof)
    const rawString = `${lcNo}-${timestamp}-${totalExpensesBdt}-${totalMt}-${Math.random()}`;
    const hashBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, rawString);
    let lockHash = "BLK-";
    for (let j = 0; j < 8; j++) {
      let byteVal = (hashBytes[j] + 256) % 256;
      lockHash += byteVal.toString(16).padStart(2, "0").toUpperCase();
    }

    // 1. Append-Only to Blockchain Ledger (NEVER OVERWRITES PREVIOUS RECORDS)
    const ledgerSheet = ss.getSheetByName(SHEET_NAME_LEDGER);
    ledgerSheet.appendRow([
      timestamp,
      entryDate,
      lcNo,
      brandTitle,
      totalMt,
      exchangeRate,
      baseCostPerMt,
      totalExpensesBdt,
      itemsCount,
      lockHash,
      fullStateJson
    ]);

    // 2. Update Latest LC Index
    const indexSheet = ss.getSheetByName(SHEET_NAME_INDEX);
    const indexData = indexSheet.getDataRange().getValues();
    let foundRow = -1;
    for (let i = 1; i < indexData.length; i++) {
      if (String(indexData[i][0]).trim().toUpperCase() === lcNo.toUpperCase()) {
        foundRow = i + 1;
        break;
      }
    }

    const indexRowData = [
      lcNo,
      brandTitle,
      timestamp,
      totalMt,
      baseCostPerMt,
      totalExpensesBdt,
      lockHash,
      fullStateJson
    ];

    if (foundRow > 0) {
      indexSheet.getRange(foundRow, 1, 1, indexRowData.length).setValues([indexRowData]);
    } else {
      indexSheet.appendRow(indexRowData);
    }

    return jsonResponse({
      status: "success",
      message: "LC locked and saved to blockchain ledger",
      lcNo: lcNo,
      timestamp: timestamp,
      lockHash: lockHash
    });

  } catch (err) {
    return jsonResponse({ status: "error", message: err.toString() });
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
