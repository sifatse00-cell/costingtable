# Paper Import LC Landing Cost & Unit Pricing Software

A specialized software designed specifically for paper importers, traders, and converters to calculate exact landed costs and unit pricing (per **Metric Ton**, **KG**, **Ream**, **Packet**, and **Sheet**).

Built directly from real-world import costing sheets (such as `LC-11945`, `LC-10448 Split Rate`, `LC-11422`, `LC-11386`, etc.).

---

## 🚀 How to Launch the Software

Simply double-click:
`launch.bat` (or double-click `index.html` in your file explorer).

It will instantly open in your default browser (Microsoft Edge, Google Chrome, etc.) with **no installation, no server, and full offline support**.

---

## ✨ Key Capabilities

1. **Exact Mathematical Paper Precision**:
   - Ream Weight (KG) = `(Length" × Width" × GSM) ÷ 3100`
   - Sheet Weight (Grams) = `(Length" × Width" × GSM) ÷ 1550`
   - Reams in 1 Metric Ton (1000 KG) = `3,100,000 ÷ (Length" × Width" × GSM)`
   - Cost per Ream / Packet = `Costing (MT) ÷ Units per MT`
   - Cost per Single Sheet = `Unit Price ÷ Sheets count (500 or 100)`
   - Cost per KG = `Costing (MT) ÷ 1000`

2. **Standard Trade Paper Sizes Pre-Programmed**:
   - **DD (Double Demy)**: `23" × 36"` (500 sheets/ream)
   - **DC (Double Crown)**: `20" × 30"` (500 sheets/ream)
   - **25x37 (Crown)**: `25" × 37"` (500 sheets/ream)
   - **AC (Art Card)**: `22" × 28"` (100 sheets/packet)
   - **COL.CARD (Color Card)**: `22" × 28"` (100 sheets/packet)
   - **SOLID (Solid Board)**: `22" × 28"` (100 sheets/packet)
   - **20x30.5 / 21x30.5**: Special Board sizes (100 sheets/packet)
   - **28x44 / 30x40 / 31x43**: Packaging and Box Boards
   - **Custom Size**: Enter any custom Length" × Width" in inches.

3. **Supports Both Flat & Split Rate Consignments**:
   - **Standard Flat Rate**: Distributes all import expenses (Duty, Transport, Bank doc, Labour, Insurance, etc.) evenly across the total imported tonnage.
   - **Split Rate Mode** (as in `LC-10448`): When different GSM items have different mill rates (e.g. $850 for 80 GSM vs $790 for 120 GSM), the software automatically computes the TT rate difference and assigns the exact MT landed cost to each GSM item!

4. **Direct Excel File Compatibility**:
   - Click **Open Excel (.xlsx)** or drag & drop any of your existing Excel files (`LC-11945 .xlsx`, `LC-10448.xlsx`, etc.). The software automatically reads the LC number, expenses, and paper items!
   - Click **Export Excel** to download a clean, updated spreadsheet anytime.

5. **Customer Quotation & Gross Profit Simulator**:
   - Set target profit margin (e.g. 10%, 12%, 15%).
   - Instantly see suggested customer selling quotation prices per Ton, per KG, per Ream, and per Sheet, along with total projected profit.

6. **Professional Print & PDF View**:
   - Click **Print Cost Sheet** to produce a clean, ready-to-file commercial cost sheet or save directly as PDF without UI clutter.

7. **Auto-Save & Offline Storage**:
   - Every change is automatically saved in your browser's local storage so you never lose your numbers.

