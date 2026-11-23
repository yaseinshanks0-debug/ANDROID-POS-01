# QBPOS → Android POS Entity Map

Sources: `docs/qbpos/03-data-dictionary.md` (856 fields extracted from `QBPOSRepo.dll` embedded data dictionary), `docs/qbpos/02-report-definitions.md` (143 print templates + 350 display fields), decompiled `Intuit.RSG.QBPOSInterop.dll` (enums/preferences). Android side: `src/db/schema.ts` (36 tables).

Status: `exists` = covered, `partial` = table exists but QBPOS fields/behavior missing, `missing` = no Android equivalent.

| QBPOS entity | Android table | Status | Required action |
|---|---|---|---|
| InventoryItem (210 fields) | `products` | partial | modify: add taxCode, taxPercent, msrp, priceLevel1..4, alu (alternate lookup), attribute, size, manufacturer, serialTracking, commissionEligible, rewardsEligible, reorderPoint (exists as minStockAlert), onOrderQty, heldQty, availableQty, marginPercent, markupPercent, lastReceivedDate, lastSaleDate, unorderable flag. **Single name/description**: QBPOS uses ONE `fldDesc1` (Inventory Name, str 31) + ONE `fldDesc2` (Inventory Description, mem) — no per-language split. Android keeps `name`/`nameAr` columns for compatibility but UI must present a single bilingual field (see behavior spec R-NAME-1). |
| Department (4 fields) | `categories` | exists | none (Dept Code str 3 ↔ slug; name ↔ name) |
| Vendor (28 fields) | `suppliers` | partial | modify: add vendorCode (str 3), address split (street/city/state/zip), terms, taxId, contact fields |
| Customer (65 fields) | `customers` | partial | modify: add firstName/lastName split, company, billTo address split, phone1..4, taxCode, priceLevel, creditLimit, accountBalance (AR), rewardsBalance, acceptChecks flag, notes (exists), email (exists) |
| Receipt (102 fields) | `sales` | partial | modify: add receiptType (SalesReceipt/ReturnReceipt/Deposit/Refund/SO/Layaway/WO/WebOrder), taxLocation, shipping, shippingTaxCode/Percent/Amount, taxableSales, totalSavings, totalMSRPSavings, promoCode, tenderTip, comments, per-tender totals via `payments` rows |
| ReceiptItem (34 fields) | `saleItems` | partial | modify: add originalPrice, priceLevel, extCost, extDiscount, extTax, unitDiscount, realDiscountPercent, commissionPercent, commissionAmount, taxCode, returnedFlag, kitFlag |
| TenderItem (6 fields) | `payments` | partial | modify: extend method enum to QBPOS tenders: cash, check, credit, debit, gift, giftCard, account, deposit (+ keep qr_nfc as local extension); add tip amount, card type |
| Voucher / VoucherItem (23+7) | `purchases` / `purchaseItems` | partial | modify: add voucher status (received/held), freight, fees, memo linkage |
| PO / POItem (22+7) | — | missing | add table `purchase_orders` + `purchase_order_items` (ordered ≠ received; on-order qty feeds InventoryItem.fldTotOnOrd) |
| SO / SOItem (13+9) | — | missing | add table `sales_orders` + `sales_order_items` (committed qty, deposits) |
| Layaway | — | missing | add table `layaways` (payments schedule, held qty) — SaleDocType.Layaway=6 |
| WorkOrder | — | missing | add table `work_orders` — SaleDocType.WorkOrder=7 |
| Slip / SlipItem (16+1) | `stockMovements` | partial | modify: slip-in/slip-out types map to movement types; add slip document header if needed |
| QtyMemo / CostMemo (13) | `stockMovements` | partial | modify: qty memo ↔ adjustment movement; CostMemo (cost adjustment) has no equivalent → add movement type `cost_adjustment` + cost fields |
| Discount (17 fields) | — | missing | add table `discounts` (named discounts, percent/amount, active, conflicts) |
| DiscItem (8) | — | missing | add table `discount_items` (per-item discount prices 1..5) |
| PriceAdjustment (12) | — | missing | add table `price_adjustments` (markdown history: old price, new price, % change, date) |
| EFT (18) | — | missing | add table `eft_transactions` (card auth details) — optional for v1, card payments currently generic |
| Employee (12) | `users` | partial | modify: add commission eligibility, employee code |
| TimeCard (8) | — | missing | add table `time_cards` (clock in/out) — low priority |
| InvnHistory (8) | `stockMovements` | exists | none (movement ledger covers it) |
| CustHistory / CustHistNew | `customers` aggregates | partial | none for v1 (totalSpent/transactionCount exist); add per-sale history view from `sales` |
| VendorHistory (1) | `purchases` aggregates | exists | none |
| AuditLog (10) | `auditLogs` | exists | none |
| FinHistory (8) | `journalEntries` | partial | verify account mapping covers QBPOS account types (see R-ACCT-1) |
| PI — Physical Inventory (11) | — | missing | add table `physical_inventory_counts` (worksheet counts) |
| ReceiptTax (2) | — | missing | add table `receipt_tax_components` (per-agency/component tax on a receipt) |
| SecurityGroup (3) | `roles` | exists | none |
| MemoItem (6) | `stockMovements` lines | partial | covered by movement rows |
| Preferences (company settings) | `storeSettings` | partial | modify: add taxes (collectTax, defaultTaxPercent, defaultTaxAgency, taxLocations[], taxCodes[]), priceLevels[] (index, name, markdownPercent, isDefault), general (useSecurity, canSellMiscItem, promoCodeRequired), sales (collectTips, receiptCustMessage), merchant (availableTenders, defaultTender) — all company-configurable, never hardcoded |
| StoreInfo / StoresPrefs | `branches` + `companies` | partial | modify: store code, store number, headings 1..6, HQ flag |
| Report definitions | `src/components/reports/ReportsView.tsx` | partial | add typed definitions for all QBPOS report groups (Task 11) |

## QBPOS account model (from `POSAcctountType` + `POSInventoryAccountType` enums)

Android `accounts`/`journalEntries` must be able to represent these QBPOS account roles (mapping, not new tables):
PayOut, Check, CreditCard, Debit, Gift, GiftCard, AccountsReceivable, SalesTax, SODEP (sales-order deposits), PurchaseClearing, VoucherAdjustment, FreightIn, VoucherFee, AccountsPayable, MemoOffset, Shipping, PaidOut, Tips, BalanceAdj; inventory roles: MerchSales (income), CostOfGoodsSold, ReceiptInventory (asset).

## Document types (from `SaleDocType` / `ExtendedDocType` enums)

SalesReceipt=1, ReturnReceipt=2, Deposit=3, Refund=4, SalesOrder=5, Layaway=6, WorkOrder=7, WebOrder=8, WebReceipt=9, WebReturn=10; receiving: ReceivingVoucher=1, ReturnVoucher=2, PurchaseOrder=3; inventory: QtyMemo=5, CostMemo=6, SlipIn=7, SlipOut=8; held variants of each.
