# QBPOS Behavior Spec (authoritative reference for Android POS parity)

Each rule cites its extraction source(s). Source precedence on conflict: **COM observation > Ghidra native > .NET decompilation > report/data-dictionary definitions**. "Two independent sources" = two different extraction methods.

Company-specific values (tax rates, price-level names, report templates, store headings) are **configuration**, never hardcoded constants. The source company for any observed value is noted.

Legend: `[DD]` = data dictionary (QBPOSRepo.dll), `[INTEROP]` = decompiled Intuit.RSG.QBPOSInterop.dll, `[TPL]` = design.storage report templates, `[GHIDRA]` = qbpos.exe native, `[COM]` = live QBPOS observation (pending authorization).

---

## A. Product / Inventory

**R-NAME-1 — Single bilingual name & description.** QBPOS stores ONE item name (`fldDesc1`, str 31) and ONE description (`fldDesc2`, mem). There is no per-language field split anywhere in the 856-field dictionary. The Android UI must therefore present a **single name field and a single description field** that accept Arabic, English, or mixed text, rendered with correct bidi. The existing `name`/`nameAr` columns are retained for storage compatibility, but the edit form writes the user's single value and displays it unchanged. `[DD]`
- Acceptance: a product named «حناء خليجية» or "Henna حناء 500g" survives create → save → reload → edit → display byte-for-byte, in both RTL and LTR UI.

**R-ITEM-1 — Item identity.** Item # (`fldItemNum`, int) is a sequential integer; UPC (`fldUPC`, str 18) and Alternate Lookup (`fldALU`, str 20) are distinct lookup keys; Dept Code (str 3) + Vendor Code (str 3) classify. `[DD]`

**R-ITEM-2 — Cost & price.** Cost (`fldCost`), Regular Price (`fldQBPrc1`), up to 4 additional price levels (`fldQBPrc2..5`), MSRP (`fldMSRP`), per-level discount % (`fldQBDisc2..6`). Margin % (`fldMgnPrc`) and Markup % (`fldMupPrc`) are derived. Active Price (`fldActivePrice`) is the price currently in effect. `[DD]`

**R-ITEM-3 — Stock quantities.** On-hand, company-total, on-order, held, pending, available, customer-order, back-order are separate quantities; per-store on-hand and reorder point for up to 20 stores. Available = on-hand − held − pending (exact formula `[GHIDRA]`/`[COM]` pending). Derived implementation exists in `src/lib/qbpos-derived-arithmetic.ts` as `computeAvailableQuantityDerived` (`[DERIVED]`, `pending`). `[DD]`

**R-ITEM-4 — Item flags.** Unorderable, Serial# tracking, Eligible for Commission, Eligible for Rewards, Print Tags, Picture Assigned, Mobile. `[DD]`

**R-ITEM-5 — Tax code per item.** Each item carries a Tax Code (`fldTaxCd`, enm) and optional Tax % (`fldTaxPrc`). Taxability is driven by the company TaxCodes list + item code. `[DD]` `[INTEROP]`

## B. Pricing / Price Levels

**R-PRICE-1 — Price levels.** Company defines a list of price levels (Index, LevelName, MarkdownPercent, IsDefault). Default level = the one flagged default, else first. Item prices map to levels. `[INTEROP LoadPriceLevels]` `[DD]`

**R-PRICE-2 — Markdown.** A markdown sets New Price (`fldMkDnPrc`) and % Price Change (`fldMkDnPercent`); Old Price (`fldOldPrc`) is preserved; price-adjustment history is recorded. `[DD PriceAdjustment]`

## C. Tax

**R-TAX-1 — Company tax prefs.** `CollectTax` (bool), `DefaultTaxPercent` (double), `DefaultTaxAgency` (str). If CollectTax is false, no tax is computed. `[INTEROP LoadTaxes]`

**R-TAX-2 — Tax locations.** Per-store TaxLocation (Active, ID, IsDefault, Name, ShippingTaxable, Source). Default location = active + IsDefault. Shipping is taxable only if the location's ShippingTaxable is true. `[INTEROP LoadTaxes]` `[DD fldShipTaxCode/ShipTaxP/ShipTaxAmt]`

**R-TAX-3 — Tax codes.** Only **active** codes from `TaxCodeList` are loaded; a code's display name falls back to its `Code` attribute when `Name` is empty. Default location = first entry with `Active && IsDefault`. Item tax code selects the rate. Receipt stores TaxableSales; receipt items store TaxStr/TaxPStr and component/agency breakdown. `[INTEROP LoadTaxes]` `[DD ReceiptTax]`

**R-TAX-4 — Tax computation & rounding.** Exact order of operations (discount before tax? tax per line vs per receipt? rounding mode/half-up vs banker's, 2-decimal) remains **pending `[GHIDRA]`/`[COM]`**. A clearly-labelled `[DERIVED]` implementation now exists in `src/lib/qbpos-derived-arithmetic.ts` with company-configurable `discountBeforeTax`, `roundingMode`, `decimals`, `shippingTaxable` and a single company tax rate; it is NOT verified QBPOS behavior and does not close the pending status. `[GHIDRA pending]` `[COM pending]`

## D. Sale / Receipt

**R-SALE-1 — Document types.** SalesReceipt, ReturnReceipt, Deposit, Refund, SalesOrder, Layaway, WorkOrder, WebOrder, WebReceipt, WebReturn; held variants. Canonical machine names (from `DocTypeHelper.GetDocTypeName`, case-insensitive on parse): Receipt→"Sale", ReturnReceipt→"Return", Voucher→"Receive Items", ReturnVoucher→"Return to Vendor", QtyMemo→"Adjustment", CostMemo→"Cost Adjustment", SlipIn→"Transfer In", SlipOut→"Transfer Out", Creation→"Item Added", SO→"Sales Order", WO→"Work Order", PO→"Purchase Order", plus Held* variants. Android must store a stable type key and render an Arabic label; never parse localized display text. `[INTEROP DocTypeHelper]`

**R-SALE-2 — Receipt totals.** Subtotal, Discount (+Disc%), Shipping, Total, TaxableSales, TotalSavings($/%), MSRP savings($/%). Total = Subtotal − Discount + Shipping + Tax (exact formula/rounding `[GHIDRA]`/`[COM]` pending). `[DERIVED]` implementation: `computeReceiptTotalsDerived`. `[DD Receipt]`

**R-SALE-3 — Receipt item math.** Qty, Price, OriginalPrice, ExtPrice, ExtCost, ExtDiscount, ExtTax, ExtOriginalPrice, UnitDiscount, user Disc%, "Real Disc %", PriceLevel, Commission(%/$), KIT flag, Returned flag. ExtPrice = Qty × Price (rounding pending). `[DERIVED]` implementation: `computeLineItemDerived`, including `extCost`, `extOriginalPrice`, `extTax` and commission passthrough. `[DD ReceiptItem]`

**R-SALE-4 — Tenders.** Cash, Check, Credit, Debit, Gift, GiftCard, Account, Deposit. Receipt records per-tender amounts; TenderTip separate. Change due = amount tendered − total. `[INTEROP TenderInfoType]` `[DD Receipt]`

**R-SALE-5 — Invoice numbering.** Receipt # (`fldInvcNum`, int) sequential per company; Doc # (`fldDocNo`, str 32) is the display string. Exact increment/hold/void behavior `[COM]` pending. `[DERIVED]` helper: `nextInvoiceNumberDerived` (max + 1, per-company filtering by caller); hold/void behavior unknown. `[DD]`

**R-SALE-6 — Stock movement on sale.** A completed sale decrements on-hand; a return increments; held receipts reserve held qty. InventoryUpdated flag on receipt. Exact transaction/atomicity `[GHIDRA]`/`[COM]` pending. `[DD fldInventoryUpdated]`

## E. Receiving / Purchasing

**R-PO-1 — Purchase orders.** PO (ordered) is distinct from Voucher (received). On-order qty feeds item On Order. ReceivingVoucher increments on-hand; ReturnVoucher decrements. `[INTEROP ReceivingDocType]` `[DD PO/Voucher]`

## F. Accounting

**R-ACCT-1 — Account roles.** QBPOS posts to: MerchSales (income), CostOfGoodsSold, ReceiptInventory (asset), SalesTax, AccountsReceivable, AccountsPayable, PurchaseClearing, FreightIn, Shipping, Tips, PaidOut, PayOut, SODEP, VoucherAdjustment, VoucherFee, MemoOffset, BalanceAdj, plus tender accounts (Cash/Check/CreditCard/Debit/Gift/GiftCard). Android `accounts`/`journalEntries` must map these roles. `[INTEROP POSAcctountType/POSInventoryAccountType]`

## G. Reports

**R-REPORT-1 — Report structure.** Reports render data rows plus Subtotal/Total rows (`RowType`). Columns defined by `ReportColumn` (Caption, DataType, Dimension, Hidden, Sortable, SortOrder, FieldId, DataSource). `[INTEROP]`

**R-REPORT-2 — Report catalog.** All QBPOS report groups (from QBPOSDDRepo display dictionary) and 143 print templates (design.storage) are in scope; see `02-report-definitions.md`. Each report's aggregation rule is taken from its display-field `display_format` formula and `dd_description`. `[DD]` `[TPL]`

**R-REPORT-3 — Company report templates are config.** Template selection/layout is per-company, not hardcoded. `[TPL]` `[INTEROP ReportExecuteHelper]`

**R-REPORT-4 — Report execution pipeline.** A report is selected by a numeric **tag**; QBPOS resolves `GET report/config?tag={tag}` → report SID, creates an instance (`CreateInstance(sid)`), then pages results `GET report/results?instance={id}{filter}` in batches of 1000 rows into a `ReportDataList`. Column metadata (Caption, FieldId, DataSource, DataType, Dimension, Hidden, Sortable, SortOrder, Width) comes from `ReportColumn`; groups/subtotals/totals from `RowType`. Android should model reports as registry entries with tag→definition→rows, not hardcoded screens. `[INTEROP ReportExecuteHelper/ReportData/ReportColumn]`

## H. Arabic / RTL (first-class)

**R-AR-1 — Input.** Android WebView must use `captureInput: false` so Arabic `input` events reach React controlled inputs. (Already fixed; guarded by `android-webview-input.test.ts`.) `[project regression]`

**R-AR-2 — Single bilingual field.** Per R-NAME-1, name/description accept Arabic+English+mixed; display uses correct bidi isolation; no truncation of non-Latin text. `[DD]`

**R-AR-3 — Reports & formatting.** Arabic labels for every QBPOS-derived field/report; RTL-safe report tables; number/date formatting preserves Arabic text. Latin digits preserved where appropriate. `[project requirement]`

---

## Pending verification (blocking exact calculation parity)

- R-TAX-4, R-SALE-2/3 rounding & order of operations → Ghidra `qbpos.exe` + COM scratch-company sale.
- R-ITEM-3 available-qty formula, R-SALE-5 numbering, R-SALE-6 atomicity → COM observation.

These must be confirmed before the corresponding Android calculations can be called verified. On 2026-11-25 the user approved writing clearly-labelled derived implementations: `src/lib/qbpos-derived-arithmetic.ts` now provides pure, tested helpers driven by `AppSettings.qbposParity` (company settings, never hardcoded), but they are NOT wired into the live checkout/receipt path and the rules above remain `pending`. The live Android arithmetic is unchanged; a future live observation upgrades the configuration and tests, not the code structure. Known limitation: the derived tax model uses one company rate — per-store tax locations, per-item tax codes and agency/component breakdowns (R-TAX-2/3) are not implemented. See `docs/superpowers/specs/2026-11-24-qbpos-derived-arithmetic-design.md` and `docs/superpowers/plans/2026-11-25-qbpos-derived-arithmetic.md`.
