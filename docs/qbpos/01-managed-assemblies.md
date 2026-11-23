# QBPOS 11.0 — Assembly & Artifact Inventory

Install path: `C:\Program Files (x86)\Intuit\QuickBooks Point of Sale 11.0`

## Extraction methods used (independent sources)

1. **.NET decompilation** — `Intuit.RSG.QBPOSInterop.dll` decompiled with ILSpy 9.1 (`ilspycmd`) → full C# (436 KB). Type inventory also recovered via reflection (240 types).
2. **Embedded resource extraction** — `QBPOSRepo.dll` and `QBPOSDDRepo.dll` are **native resource-only DLLs** (Ghidra found only 76 CRT stub functions, no business logic). Their payload is an embedded `qdbapi` XML data dictionary: **856 field records** (Repo) and **350 display-field records** (DDRepo), extracted byte-exact.
3. **Report template parsing** — `design.storage` contains **143 `RPRO_REPORT` XML templates** across 17 document schemas, extracted with offsets and field lists.
4. **Ghidra headless** — run on Repo/DDRepo (confirmed resource-only) and on `qbpos.exe` (19.6 MB native, string-referenced function decompilation; results in `04-ghidra-functions.md` when complete).
5. **COM observation** — `QBPOSXMLRPLib.RequestProcessor` (pending one-time UI authorization; scratch company only).

## Managed assemblies

### Intuit.RSG.QBPOSInterop.dll (240 types recovered)

Groups (exact type names in `raw/interop-type-names.txt`, key members in `raw/interop-key-types.txt`):

- **Products/Inventory**: `InventoryPrefs`, `PriceLevel`, `Scale`, `ItemFldSetCommand`, `AddItemCommand`, `POSInventoryAccountType`
- **Customers**: (entity handling via `IEntity`/`EntityVM`/`SchemaType.Customer`)
- **Sales/Documents**: `SaleDocType`, `ExtendedDocType`, `ReceivingDocType`, `SaleStateCommand`, `IDocItem`, `DocTypeHelper`, `TenderInfoType`, `CreditCardTypeEnum`, `CreditTypeCommand`
- **Accounting**: `AccountingPrefs`, `POSAcctountType`, `QBFSAccountType`, `QBFSAccountItem`, `QBFSAccountItemMap`, `QBFSInvetoryAccountItemMap`
- **Reports**: `ReportType`, `ReportDescription`, `ReportColumn`, `ReportData`, `ReportCommand`, `ReportExecuteHelper`, `ReportHelper`, `IReportProcess`, `RowType`, `ReportingEvent`
- **Preferences**: `Preferences`, `GeneralPrefs`, `SalesPrefs`, `TaxesPrefs`, `TaxLocation`, `MerchantPrefs`, `HardwarePrefs`, `LicensePrefs`, `LocalPrefs`, `CloudSyncPrefs`, `RewardManagerPrefs`, `StatisticsPrefs`, `StoresPrefs`, `StoreInfo`, `WSGeneralPrefs`, `PosSdkPrefs`, `CustomLabel`
- **Commands/Shell**: `POSCommand`, `POSCommands`, `RootCommand`, `REPLCommand`, `CommandParser`, `ParsedCommand`, `LogonCommand`, `LogoutCommand`, `ExitCommand`, `ShowModalCommand`, `FldSetCommand`, `CloseStateCommand`
- **Service/REST**: `POSService`, `POSServiceHandler`, `POSServiceAppHandler`, `RESTQuery`, `RESTQueryEventArgs`, `RESTParseException`, `RESTInterpretationException`, `ServiceHelper`, `ServiceSchema`, `ServiceDataCache`, `ServerInfo`, `ConnectionState`
- **Security**: `ACL.AccessControlList`, `ACL.EnableControlList`, `ACL.FieldControlList`, `ACL.SecurityControlList`, `ACL.VisibilityControlList`
- **Search**: `FullTextSearch`, `QuickFind`, `QuickFindCached`, `LookupHelper`, `LookupEntry`

### QBPOSShell.Presentation.dll (61 types recovered)

WPF shell presentation layer; decompilation pending (lower priority — UI, not business rules).

## Native binaries

- `qbpos.exe` (19.6 MB) — main native application: document processing, calculations. Ghidra analysis in progress.
- `QBPOSDBService.exe` + `dbserv11.dll` — SQL Anywhere 11 database server (company DBs encrypted at page level; direct file reads yield no schema).
- `QBPOSRepo.dll` / `QBPOSDDRepo.dll` — resource-only data dictionaries (extracted, see above).
- `QBPOSProcIn.exe` (4.1 MB) — inbound processing (PDT/mobile sync), not yet analyzed.

## Key behavioral facts established so far

- **Single name/description per item**: `fldDesc1` "Inventory Name" (str 31) and `fldDesc2` "Inventory Description" (mem). No language-split fields anywhere in the 856-field dictionary.
- **Tax model**: company prefs `CollectTax`, `DefaultTaxPercent`, `DefaultTaxAgency`; per-store `TaxLocation` (Active, IsDefault, ShippingTaxable); per-item `TaxCode`; receipt stores `TaxableSales`, shipping tax separately (`ShipTaxCode/ShipTaxP/ShipTaxAmt`); receipt items carry `TaxStr`, `TaxPStr`, tax component + agency strings.
- **Price levels**: up to 5 per item (`fldQBPrc1..5` = Regular + 4 levels) + per-level discount percents (`fldQBDisc2..6`); company `PriceLevels` list with `MarkdownPercent`, `IsDefault`.
- **Stock quantities**: On-hand (`fldStrQty`), company total (`fldTotOnHnd`), on-order (`fldTotOnOrd`), held (`fldHeldQty`), pending (`fldPendQty`), available (`fldAvailQty`), customer-order (`fldCustOrdQty`), back-order (`fldBackOrderQty`), per-store qty/min for 20 stores.
- **Receipt totals**: Subtotal, Discount (+Disc%), Shipping, Total, TaxableSales, TotalSavings($/%), MSRP savings($/%), per-tender amounts (Cash/Check/Credit/Debit/Visa/Master/Discover/Amex/Diners/JCB/Gift/GiftCard/Account/Deposit), TenderTip.
- **Receipt item math fields**: Qty, Price, OriginalPrice, ExtPrice, ExtCost, ExtDiscount, ExtTax, ExtOriginalPrice, UnitDiscount, user Disc%, "Real Disc %", PriceLevel, Commission(%/$), KIT flag, Returned flag.
- **Report rows**: `RowType` = None/Data/Subtotal/Total — reports render data rows plus subtotal/total rows; columns defined by `ReportColumn` (Caption, DataType, Dimension, Sortable, SortOrder, FieldId, DataSource).
