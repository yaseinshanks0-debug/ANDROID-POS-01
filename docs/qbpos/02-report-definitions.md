# QBPOS Report & Print Template Definitions

## A. Print templates (design.storage, RPRO_REPORT XML)

143 templates across 17 document schemas.
Raw XML saved per template during extraction; index in `raw/report-template-index.json`.

| schema | templates | fields |
|---|---|---|
| CostMemo | 1 | 19 |
| Coupon | 1 | 11 |
| CustomerIDTag | 4 | 3 |
| CustomerTag | 7 | 6 |
| Discount | 1 | 10 |
| DiscountTag | 21 | 12 |
| InventoryTag | 12 | 12 |
| Layaway | 10 | 52 |
| MarkDownTag | 21 | 12 |
| PO | 10 | 46 |
| QtyMemo | 1 | 22 |
| Receipt | 10 | 81 |
| SalesOrder | 10 | 52 |
| ShippingLabel | 10 | 6 |
| Voucher | 4 | 49 |
| WebOrder | 10 | 55 |
| WorkOrder | 10 | 53 |

### Field lists per schema (first template of each)

#### CostMemo

- `Store` — Store:
- `MemoTypeAndNum` — Memo type and num
- `MemoSource` — Source:
- `DocDateAndTime` — Document date and time
- `MemoReason` — Reason:
- `Clerk` — Associate:
- `sysPageNum` — Page
- `MemoReversed` — Reversed Memo Message
- `ItemGroup` — 
- `ItemNum` — Item #
- `DCS` — Dept Code
- `VendorCode` — Vendor Code
- `Desc1` — Description 1
- `Attr` — Attribute
- `Size` — Size
- `MemoAdjCost` — New Cost
- `MemoOldCost` — Old Cost
- `MemoDifCost` — Cost Dif
- `Comments` — Document comments

#### Coupon

- `StoreHeading1` — Store Name
- `StoreHeadingGroup` — 
- `StoreHeading2` — Store Street
- `StoreHeading3` — Store City, State  Zip
- `StoreHeading4` — Store Misc 1
- `StoreHeading5` — Store Misc 2
- `StoreHeading6` — Store Misc 3
- `DiscountType` — Discount Type
- `DiscountNotes` — Discount Notes
- `DiscountStopDate` — Discount Stop Date
- `CouponCode` — 123

#### CustomerIDTag

- `DocItemGroup` — 
- `FullName` — Ordered by:
- `CustomerID` — Member ID #

#### CustomerTag

- `DocItemGroup` — 
- `CustShipCompany` — Ship To Company
- `CustShipFullName` — Ship To Full Name
- `ShipAddr1` — Shipping Street
- `CustShipAddr2` — Ship Address: Street 2
- `ShipAddrCityStateZip` — Ship Address: City, State  Zip

#### Discount

- `sysDateTime` — Printed:
- `DocItemGroup` — 
- `DiscountName` — Discount Name
- `DiscountType` — Discount Type
- `DiscountStartDate` — Discount Start Date
- `DiscountStopDate` — Discount Stop Date
- `DiscountStatus` — Discount Status
- `DocItemDiscLvl` — Discount Reason
- `DiscountNotes` — Discount Notes
- `DiscountSoldQty` — Quantity Sold

#### DiscountTag

- `DocItemGroup` — 
- `DCS` — Dept Code
- `VendorCode` — Vendor Code
- `CostCode` — Cost Code
- `LRcvdCode` — Last Rcvd Code
- `Desc1` — Description 1
- `Size` — Size
- `Desc2` — Description 2
- `Attr` — Attribute
- `ItemNum` — 123
- `DiscountType` — Discount Type
- `QBPrc1` — Regular Sales Price

#### InventoryTag

- `DocItemGroup` — 
- `DCSName` — Dept Name
- `VendorName` — Vendor Name
- `CostCode` — Cost Code
- `LRcvdCode` — Last Received Code
- `Desc1` — Inventory Name
- `Size` — Size
- `Desc2` — Inventory Description
- `Attr` — Attribute
- `MSRP` — MSRP
- `ItemNum` — 123
- `QBPrc1` — Regular Sales Price

#### Layaway

- `DocDate` — Document Date
- `SOTypeAndNum` — Order Type and Number
- `Store` — Store:
- `SOOrderedDate` — Ordered:
- `Clerk` — Associate:
- `StoreHeading1` — Store Name
- `StoreHeadingGroup` — 
- `StoreHeading2` — Store Street
- `StoreHeading3` — Store City, State  Zip
- `StoreHeading4` — Store Misc 1
- `StoreHeading5` — Store Misc 2
- `StoreHeading6` — Store Misc 3
- `BillToGroup` — 
- `BillToCustCompany` — Bill To: Company Name
- `BillToFullName` — Bill To: Full Name
- `BillToAddr1` — Bill To: Street
- `BillToCityStateZip` — Bill To: City, State  Zip
- `BillToPhone1` — Bill To: Phone 1
- `ShipToGroup` — 
- `ShipToCustCompany` — Ship To: Company Name
- `ShipToFullName` — Ship To: Full Name
- `ShipToAddr1` — Ship To: Street
- `ShipToCityStateZip` — Ship To: City, State  Zip
- `ShipToPhone1` — Ship To: Phone 1
- `Instructions` — INSTRUCTIONS:
- `CustPONumber` — Customer PO#
- `SOrdStatus` — Order Status:
- `ItemGroup` — 
- `ALU` — Lookup
- `SOQtyDue` — Due
- `SOItmPrice` — Price
- `ExtPrc` — Ext Price
- `Desc1` — Description 1
- `DocItmUsrDisc` — Disc %
- `DocItemDiscLvl` — Type
- `SerialNum` — Serial #
- `SOrdTotalQty` — Total Qty Ordered:
- `SOQtySent` — Sold:
- `SOSubtotalsGroup` — 
- `SOTotal_SubtotalLine` — Subtotal information
- `SOTotal_DiscountLine` — Discount information
- `SOTotal_TaxLine` — Tax information
- `SOTotal_ShippingLine` — Shipping information
- `SOTotal_GrandTotal` — Grand total information
- `SOTotal_DepositBalance` — Deposit Balance information
- `SOTotal_BalanceDue` — Balance Due information
- `UnfilledPrc` — Percent Unfilled:
- `SODepHistoryGroup` — 
- `SODepInvcNum` — Receipt #
- `Amount` — Amount
- `Tender` — Payment
- `CustomerMessage` — Customer Message

#### MarkDownTag

- `DocItemGroup` — 
- `DCS` — Dept Code
- `VendorCode` — Vendor Code
- `CostCode` — Cost Code
- `LRcvdCode` — Last Rcvd Code
- `Desc1` — Description 1
- `Size` — Size
- `Desc2` — Description 2
- `Attr` — Attribute
- `OldPrc` — Old Price
- `ItemNum` — 123
- `MkDnPrc` — New Price

#### PO

- `sysDateTime` — Printed:
- `PONumber` — Purchase Order #
- `Store` — Store:
- `PODate` — Order Date:
- `POStartShipDate` — Ship Date:
- `POCancelDate` — Cancel Date:
- `Clerk` — Associate:
- `sysPageNum` — Page
- `VendorHeadingGroup` — 
- `Company` — Company
- `Addr1` — Street
- `VndrCityStateZip` — Vendor: City, State  Zip
- `Phone1` — Phone 1
- `Phone2` — Phone 2
- `VndrATTN` — Vendor ATTN:
- `StoreHeadingGroup` — 
- `StoreHeading1` — Store Name
- `StoreHeading2` — Store Street
- `StoreHeading3` — Store City, State  Zip
- `StoreHeading4` — Store Misc 1
- `StoreHeading5` — Store Misc 2
- `StoreHeading6` — Store Misc 3
- `AccNum` — Account #
- `POSubtotalGroup` — 
- `POTotal_SubtotalLine` — PO Subtotal
- `POTotal_DiscountLine` — PO Discount
- `VouTerms` — Terms:
- `Total` — Total:
- `Instructions` — INSTRUCTIONS:
- `ItemGroup` — 
- `ALU` — Lookup
- `Desc1` — Description 1
- `Attr` — Attribute
- `Size` — Size
- `DocItmOrdQty` — Ordered
- `ItmRcvd` — Rcvd
- `POItmQtyDue` — Due
- `POItmCost` — Cost
- `ExtCost` — Ext Cost
- `SONumber` — Customer Order #
- `FullName` — Full Name
- `POTotalQty` — Qty Ordered:
- `POTotalQtyRcvd` — Qty Received:
- `POTotalQtyDue` — Qty Due:
- `UnfilledPrc` — Percent Unfilled:
- `CustomerMessage` — Customer Message

#### QtyMemo

- `Store` — Store:
- `MemoTypeAndNum` — Memo type and num
- `MemoSource` — Source:
- `DocDateAndTime` — Document date and time
- `MemoReason` — Reason:
- `Clerk` — Associate:
- `sysPageNum` — Page
- `MemoReversed` — Reversed Memo Message
- `ItemGroup` — 
- `ItemNum` — Item #
- `DCS` — Dept Code
- `VendorCode` — Vendor Code
- `Desc1` — Description 1
- `Attr` — Attribute
- `Size` — Size
- `MemoAdjQty` — New Qty
- `MemoOldQty` — Old Qty
- `MemoOldCost` — Old Cost
- `MemoAdjCost` — New Cost
- `MemoDifCost` — Cost Dif
- `MemoDifQty` — Diff Qty
- `Comments` — Document comments

#### Receipt

- `DocDateAndTime` — Document date and time
- `ReceiptTypeAndNum` — Receipt type and #
- `Store` — Store:
- `EFTCopyMessage` — Credit Card Copy Message
- `InvcHdrRcptStatus` — Reversed Receipt Message
- `CopyText` — Reprinted Receipt
- `StoreHeading1` — Store Name
- `StoreHeadingGroup` — 
- `StoreHeading2` — Store Street
- `StoreHeading3` — Store City, State  Zip
- `StoreHeading4` — Store Misc 1
- `StoreHeading5` — Store Misc 2
- `StoreHeading6` — Store Misc 3
- `BillToGroup` — 
- `BillToCustCompany` — Bill To: Company Name
- `BillToFullName` — Bill To: Full Name
- `BillToAddr1` — Bill To: Street
- `BillToCityStateZip` — Bill To: City, State  Zip
- `ShipToGroup` — 
- `ShipToCustCompany` — Ship To: Company Name
- `ShipToFullName` — Ship To: Full Name
- `ShipToAddr1` — Ship To: Street
- `ShipToCityStateZip` — Ship To: City, State  Zip
- `CustPONumber` — Customer PO#
- `Cashier` — Cashier:
- `ItemGroup` — 
- `ALU` — Lookup
- `Qty` — Qty
- `InvcItemPrc` — Price
- `ExtPrc` — Ext Price
- `TaxIndicator` — Tax
- `Attr` — Attribute
- `Size` — Size
- `DocItmUsrDisc` — Disc %
- `DocItemDiscLvl` — Type
- `SerialNum` — Serial #
- `SubtotalsGroup40` — 
- `ReceiptTotal_SubtotalLine40` — Subtotal information
- `ReceiptTotal_DiscountLine40` — Discount information
- `ReceiptTotal_TaxLine40` — Tax information
- `ReceiptTotal_ShippingLine40` — Shortened Shipping information
- `ReceiptTotal_FeeLine40` — Payment on Account information
- `ReceiptTotal_TipLine40` — Tip:
- `ReceiptTotal_GrandTotalLine40` — Grand Total information
- `TenderedGroup` — 
- `Tendered` — Payment Taken:
- `Change` — Change Given:
- `Cashback` — Cash Back:
- `TenderDetailGroup40` — 
- `ReceiptTender_AmountLine40` — Tender amount information
- `ReceiptTender_CardName40` — Tender credit card name
- `ReceiptTender_ReferenceLine40` — Tender reference information
- `ReceiptTender_GiftCardBalance40` — Gift Card Balance
- `ReceiptTender_MerchLine40` — Tender merchant information
- `ReceiptTender_TipAmountLine40` — Amount before tip:
- `ReceiptTender_TipSignatureLine40` — Tip Amount (to be filled in):
- `ReceiptTender_TipTotalSignatureLine40` — Total with Tip (to be filled in):
- `ReceiptTender_SignatureLine40` — Tender signature line
- `ReceiptTender_SignatureMemo40` — Tender signature memo
- `TenderPOAGroup` — 
- `OldAcctBalance` — Previous Account Balance:
- `NewAcctBalance` — Account Balance:
- `CustCredOverdue` — Past Due:
- `SODepBalGroup` — 
- `SODepoBalance` — Total Deposit Taken:
- `SODue` — Balance Outstanding:
- `RewardsDiscountGroup` — 
- `TotalDiscounts` — Total Sales Discounts
- `TotalRewards` — Total Rewards
- `TotalSavings` — Total Savings
- `Comments` — Document comments
- `RewardsEarnedGroup` — 
- `ReceiptRewardsEarned_RewardsTitle` — Receipt Rewards Title line
- `ReceiptRewardsEarned_RewardsDetails` — Receipt Rewards Details line
- `FromSOTypeAndNum` — From Order Type and Number
- `ShippingInformationGroup` — 
- `ShippingProvider` — Ship Via
- `ShipDate` — Ship Date
- `TrackingNum` — Tracking #
- `CustomerMessage` — Customer Message
- `InvcNum` — 123

#### SalesOrder

- `DocDate` — Document Date
- `SOTypeAndNum` — Order Type and Number
- `Store` — Store:
- `SOOrderedDate` — Ordered:
- `Clerk` — Associate:
- `StoreHeading1` — Store Name
- `StoreHeadingGroup` — 
- `StoreHeading2` — Store Street
- `StoreHeading3` — Store City, State  Zip
- `StoreHeading4` — Store Misc 1
- `StoreHeading5` — Store Misc 2
- `StoreHeading6` — Store Misc 3
- `BillToGroup` — 
- `BillToCustCompany` — Bill To: Company Name
- `BillToFullName` — Bill To: Full Name
- `BillToAddr1` — Bill To: Street
- `BillToCityStateZip` — Bill To: City, State  Zip
- `BillToPhone1` — Bill To: Phone 1
- `ShipToGroup` — 
- `ShipToCustCompany` — Ship To: Company Name
- `ShipToFullName` — Ship To: Full Name
- `ShipToAddr1` — Ship To: Street
- `ShipToCityStateZip` — Ship To: City, State  Zip
- `ShipToPhone1` — Ship To: Phone 1
- `Instructions` — INSTRUCTIONS:
- `CustPONumber` — Customer PO#
- `SOrdStatus` — Order Status:
- `ItemGroup` — 
- `ALU` — Lookup
- `SOQtyDue` — Due
- `SOItmPrice` — Price
- `ExtPrc` — Ext Price
- `Desc1` — Description 1
- `DocItmUsrDisc` — Disc %
- `DocItemDiscLvl` — Type
- `SerialNum` — Serial #
- `SOrdTotalQty` — Total Qty Ordered:
- `SOQtySent` — Sold:
- `SOSubtotalsGroup` — 
- `SOTotal_SubtotalLine` — Subtotal information
- `SOTotal_DiscountLine` — Discount information
- `SOTotal_TaxLine` — Tax information
- `SOTotal_ShippingLine` — Shipping information
- `SOTotal_GrandTotal` — Grand total information
- `SOTotal_DepositBalance` — Deposit Balance information
- `SOTotal_BalanceDue` — Balance Due information
- `UnfilledPrc` — Percent Unfilled:
- `SODepHistoryGroup` — 
- `SODepInvcNum` — Receipt #
- `Amount` — Amount
- `Tender` — Payment
- `CustomerMessage` — Customer Message

#### ShippingLabel

- `DocItemGroup` — 
- `ShipToCustCompany` — Ship To: Company Name
- `ShipToFullName` — Ship To: Full Name
- `ShipToAddr1` — Ship To: Street
- `ShipToStreet2` — Ship To: Street 2
- `ShipToCityStateZip` — Ship To: City, State  Zip

#### Voucher

- `sysDateTime` — Printed:
- `VouTypeAndNum` — Voucher type and #
- `Store` — Store:
- `DocDate` — Document Date
- `Clerk` — Associate:
- `sysPageNum` — Page
- `VouStatus` — Reversed Voucher Message
- `StoreHeadingGroup` — 
- `StoreHeading1` — Store Name
- `StoreHeading2` — Store Street
- `StoreHeading3` — Store City, State  Zip
- `PayeeHeadingGroup` — 
- `VouPayeeName` — Payee Name
- `VouPayeeAddr1` — Payee Address
- `PayeeCityStateZip` — Voucher: City, State  Zip
- `VouPayeePhone1` — Payee Phone 1
- `VouPayeePhone2` — Payee Phone 2
- `VouATTN` — Payee ATTN:
- `VendorHeadingGroup` — 
- `Company` — Company
- `Addr1` — Street
- `VndrCityStateZip` — Vendor: City, State  Zip
- `Phone1` — Phone 1
- `Phone2` — Phone 2
- `VndrATTN` — Vendor ATTN:
- `VouPayeeAcctNum` — Payee Acct #
- `VouTerms` — Terms:
- `ItemGroup` — 
- `ALU` — Lookup
- `DCS` — Dept Code
- `Desc1` — Description 1
- `Attr` — Attribute
- `Size` — Size
- `Qty` — Qty
- `VouItmCost` — Cost
- `ExtCost` — Ext Cost
- `SerialNum` — Serial #
- `SONumber` — Customer Order #
- `FullName` — Ordered by:
- `VoucherSubtotalGroup` — 
- `VouTotal_SubtotalLine` — Voucher Subtotal
- `VouTotal_DiscountLine` — Voucher Discount
- `VouTotal_FrieghtLine` — Voucher Freight
- `VouTotal_FeeLine` — Voucher Fee
- `PONumber` — Purchase Order #
- `VouInvcDate` — Bill Date:
- `VouInvcNumber` — Invoice #
- `Total` — Total:
- `Comments` — Document comments

#### WebOrder

- `DocDateAndTime` — Document date and time
- `SOTypeAndNum` — Order Type and Number
- `Store` — Store:
- `SOOrderedDate` — Ordered:
- `Clerk` — Associate:
- `StoreHeading1` — Store Name
- `StoreHeadingGroup` — 
- `StoreHeading2` — Store Street
- `StoreHeading3` — Store City, State  Zip
- `StoreHeading4` — Store Misc 1
- `StoreHeading5` — Store Misc 2
- `StoreHeading6` — Store Misc 3
- `BillToGroup` — 
- `BillToCustCompany` — Bill To: Company Name
- `BillToFullName` — Bill To: Full Name
- `BillToAddr1` — Bill To: Street
- `BillToStreet2` — Bill To: Street 2
- `BillToCityStateZip` — Bill To: City, State  Zip
- `BillToPhone1` — Bill To: Phone 1
- `EMail` — E-Mail
- `ShipToGroup` — 
- `ShipToCustCompany` — Ship To: Company Name
- `ShipToFullName` — Ship To: Full Name
- `ShipToAddr1` — Ship To: Street
- `ShipToStreet2` — Ship To: Street 2
- `ShipToCityStateZip` — Ship To: City, State  Zip
- `ShipToPhone1` — Ship To: Phone 1
- `Instructions` — INSTRUCTIONS:
- `SOrdStatus` — Order Status:
- `ItemGroup` — 
- `ALU` — Lookup
- `SOQtyDue` — Due
- `SOItmPrice` — Price
- `ExtPrc` — Ext Price
- `Desc1` — Description 1
- `DocItmUsrDisc` — Disc %
- `DocItemDiscLvl` — Type
- `SerialNum` — Serial #
- `SOrdTotalQty` — Total Qty Ordered:
- `SOQtySent` — Sold:
- `SOSubtotalsGroup` — 
- `SOTotal_SubtotalLine` — Subtotal information
- `SOTotal_DiscountLine` — Discount information
- `SOTotal_TaxLine` — Tax information
- `SOTotal_ShippingLine` — Shipping information
- `SOTotal_GrandTotal` — Grand total information
- `SOTotal_DepositBalance` — Deposit Balance information
- `SOTotal_BalanceDue` — Balance Due information
- `UnfilledPrc` — Percent Unfilled:
- `SODepHistoryGroup` — 
- `DocDate` — Document Date
- `SODepInvcNum` — Receipt #
- `Amount` — Amount
- `Tender` — Payment
- `CustomerMessage` — Customer Message

#### WorkOrder

- `DocDate` — Document Date
- `SOTypeAndNum` — Order Type and Number
- `Store` — Store:
- `SOOrderedDate` — Ordered:
- `Clerk` — Associate:
- `StoreHeading1` — Store Name
- `StoreHeadingGroup` — 
- `StoreHeading2` — Store Street
- `StoreHeading3` — Store City, State  Zip
- `StoreHeading4` — Store Misc 1
- `StoreHeading5` — Store Misc 2
- `StoreHeading6` — Store Misc 3
- `BillToGroup` — 
- `BillToCustCompany` — Bill To: Company Name
- `BillToFullName` — Bill To: Full Name
- `BillToAddr1` — Bill To: Street
- `BillToCityStateZip` — Bill To: City, State  Zip
- `BillToPhone1` — Bill To: Phone 1
- `ShipToGroup` — 
- `ShipToCustCompany` — Ship To: Company Name
- `ShipToFullName` — Ship To: Full Name
- `ShipToAddr1` — Ship To: Street
- `ShipToCityStateZip` — Ship To: City, State  Zip
- `ShipToPhone1` — Ship To: Phone 1
- `Instructions` — INSTRUCTIONS:
- `SOrdStatus` — Order Status:
- `CustPONumber` — Customer PO#
- `DueDate` — Due Date:
- `ItemGroup` — 
- `ALU` — Lookup
- `SOQtyDue` — Due
- `SOItmPrice` — Price
- `ExtPrc` — Ext Price
- `Desc1` — Description 1
- `DocItmUsrDisc` — Disc %
- `DocItemDiscLvl` — Type
- `SerialNum` — Serial #
- `SOrdTotalQty` — Total Qty Ordered:
- `SOQtySent` — Sold:
- `SOSubtotalsGroup` — 
- `SOTotal_SubtotalLine` — Subtotal information
- `SOTotal_DiscountLine` — Discount information
- `SOTotal_TaxLine` — Tax information
- `SOTotal_ShippingLine` — Shipping information
- `SOTotal_GrandTotal` — Grand total information
- `SOTotal_DepositBalance` — Deposit Balance information
- `SOTotal_BalanceDue` — Balance Due information
- `UnfilledPrc` — Percent Unfilled:
- `SODepHistoryGroup` — 
- `SODepInvcNum` — Receipt #
- `Amount` — Amount
- `Tender` — Payment
- `CustomerMessage` — Customer Message

## B. Report display fields (QBPOSDDRepo.dll)

350 display fields grouped by report band group.

| group | fields |
|---|---|
| BillToGroup | 19 |
| DiscountListGroup | 2 |
| ItemGroup | 63 |
| POSubtotalGroup | 3 |
| PayeeHeadingGroup | 18 |
| RewardsDiscountGroup | 3 |
| RewardsEarnedGroup | 2 |
| SODepBalGroup | 2 |
| SODepHistoryGroup | 6 |
| SOSubtotalsGroup | 7 |
| ShipToGroup | 17 |
| ShipToStoreHeadingGroup | 6 |
| ShippingInformationGroup | 4 |
| StoreHeadingGroup | 6 |
| SubtotalsGroup | 6 |
| SubtotalsGroup40 | 6 |
| TenderDetailGroup | 8 |
| TenderDetailGroup40 | 10 |
| TenderPOAGroup | 3 |
| TenderedGroup | 3 |
| Ungrouped | 129 |
| VendorHeadingGroup | 20 |
| VendorInfoGroup | 2 |
| VoucherSubtotalGroup | 5 |

### BillToGroup

- `fldEMail` — E-Mail
  - Customer email address.
- `fldBillToCustCompany` — Bill To: Company Name
  - Company name for primary contact.
- `fldBillToLName` — Bill To: Last Name
  - Last name for primary contact.
- `fldBillToFullName` — Bill To: Full Name
  - Full name (including title) for primary contact.
- `fldBillToAddr1` — Bill To: Street
  - Street address for primary contact.
- `fldBillToPhone1` — Bill To: Phone 1
  - Phone number for primary contact.
- `fldBillToPhone2` — Bill To: Phone 2
  - Alternate number for primary contact.
- `fldBillToPhone3` — Bill To: Alternate Phone
  - Alternate phone number for primary contact.
- `fldBillToPhone4` — Bill To: Alternate Contact #
  - Alternate contact number for primary contact.
- `fldCustUDF1` — Custom 1
  - User definable customer field # 1.
- `fldCustUDF2` — Custom 2
  - User definable customer field # 2.
- `fldCustUDF3` — Custom 3
  - User definable customer field # 3.
- `fldCustUDF4` — Custom 4
  - User definable customer field # 4.
- `fldCustUDF5` — Custom 5
  - User definable customer field # 5.
- `fldCustUDF6` — Custom 6
  - User definable customer field # 6.
- `fldCustUDF7` — Custom 7
  - User definable customer field # 7.
- `fldBillToCityStateZip` — Bill To: City, State  Zip | formula: `[BillToAddr2+', '+BillToAddr3+'  '+BillToZip]`
  - City, state and zip code for primary contact.
- `fldBillToTitleLName` — Bill To: Title + Last Name | formula: `[BillToTitle+" "+BillToLName]`
  - Title followed by Last Name for primary contact.
- `fldBillToStreet2` — Bill To: Street 2
  - Street address for primary contact 2.

### DiscountListGroup

- `fldDiscountNotes` — Discount Notes
  - Any notes entered for this discount.
- `fldDiscountName` — Discount Name
  - Name given to discount.

### ItemGroup

- `fldScanned` — Scanned Value
  - The actual data imported for this scan.
- `fldItemNum` — Item #
  - POS Item number lookup field, typically used when printing barcode tags for merchandise.
- `fldDCSName` — Department
  - The department name.
- `fldDCS` — Dept Code
  - Assigned department code.
- `fldAttr` — Attribute
  - A field used to describe an item characteristic, typically a color, pattern, a second size, etc.
- `fldSize` — Size
  - A field used to describe an item characteristic, typically a size, pattern, or other attribute.
- `fldUPC` — UPC
  - Manufacturer pre-tagged barcode.
- `fldSerialNum` — Serial #
  - Item serial number.
- `fldALU` — Lookup
  - An optional, user-defined field in inventory that can be used to lookup and list items on documents.
- `fldCost` — Cost
  - Merchandise cost.
- `fldScannedQty` — Scanned Qty
  - Quantity for this particular scan.
- `fldStrQty` — Store Qty
  - Quantity of merchandise in this location.
- `fldCmpMin` — Reorder Point
  - Inventory reorder point.
- `fldCompany` — Company/Vendor Name
  - Assigned Company/Vendor Name.  This field is either the Customer Company Name or the Vendor Company Name as appropriate to the information on the printed document.
- `fldItmRcvd` — Rcvd
  - Total quantity received.
- `fldPOItmCost` — Cost
  - Item cost.
- `fldPOItmQtyDue` — Due
  - Total items still outstanding on this document.
- `fldInvcItemPrc` — Price
  - Selling price of the item.
- `fldDocItemOrigPrc` — Orig Price
  - The inventory price before any discounts are applied.
- `fldMemoOldQty` — Old Qty
  - Merchandise quantity prior to this adjustment.
- `fldMemoAdjQty` — New Qty
  - Item quantity after changes made on this adjustment.
- `fldMemoDifQty` — Qty Difference
  - Difference in quantity between original cost and newly adjusted cost.
- `fldMemoOldCost` — Old Cost
  - Merchandise cost prior to this adjustment.
- `fldMemoAdjCost` — New Cost
  - Item cost after changes made on this adjustment.
- `fldMemoDifCost` — Cost Difference
  - Difference in cost between original cost and newly adjusted cost.
- `fldSOItmPrice` — Price
  - Item Price
- `fldSOQtySent` — Sold
  - Total units sold from this order.
- `fldSOQtyDue` — Due
  - Total units still unfilled for this order.
- `fldExtPrc` — Ext Price
  - The extended price for this item as determined by multiplying the quantity by the selling price.
- `fldExtCost` — Ext Cost
  - The extended cost for this item as determined by multiplying the quantity by the cost.
- `fldVouItmCost` — Cost
  - Item cost.
- `fldExtDisc` — Ext Disc $
  - Extended discount amount.
- `fldDocItmUsrDisc` — Disc % | formula: `0.00`
  - Item discount percentage.
- `fldSlipItmCost` — Cost
  - Cost of this item.
- `fldMkDnPrc` — New Price
  - Merchandise new price after markdown.
- `fldMSRP` — MSRP
  - Manufacturers Suggested Retail Price as entered in inventory.
- `fldSeqNum64` — Scan Seq #
  - Order of item as it was downloaded from the PDT.  The first item is 1, second item 2, etc.
- `fldInvnUDF1` — Custom 1
  - User definable inventory field # 1.
- `fldInvnUDF2` — Custom 2
  - User definable inventory field # 2.
- `fldInvnUDF3` — Custom 3
  - User definable inventory field # 3.
- `fldInvnUDF4` — Custom 4
  - User definable inventory field # 4.
- `fldInvnUDF5` — Custom 5
  - User definable inventory field # 5.
- `fldQBItemType` — Item Type
  - Defined inventory item type, such as assembly, service, inventory or non-inventory.
- `fldReportClerk` — ASSOCIATE
  - Associate is the person credited with the sale of merchandise.
- `fldItemClerk` — Associate
  - Associate is the person credited with the sale of merchandise.
- `fldDocItmOrdQty` — Ordered
  - Quantity Ordered.
- `fldUnitOfMeasure` — Unit of Measure
  - The defined unit of measurement for this item.
- `fldDocItemVendorCode` — Vendor Code
  - Assigned vendor code.
- `fldDesc2` — Inventory Description
  - Secondary item description field.
- `fldQBPrc6` — Web Price
  - The Web price of the item.
- `fldItmRcvd` — Rcvd
  - Total quantity received.
- `fldDesc1` — Inventory Name
  - Principle item description field.
- `fldDocItemDiscLvl` — Discount Name
  - Specific reason for an item discount.
- `fldFullName` — Ordered by:
  - Customer full name from Sales Order, Customer Order or Layaway.
- `fldPONumber` — Purchase Order #
  - Purchase Order number for this item
- `fldSONumber` — Customer Order #
  - Assigned number for this Layaway, Sales Order or Work Order.
- `fldQBPrc1` — Regular Sales Price
  - The regular selling price of the item.
- `fldQBPrc2` — Custom Price 1
  - An alternate selling price of the item.
- `fldQBPrc3` — Custom Price 2
  - An alternate selling price of the item.
- `fldQBPrc4` — Custom Price 3
  - An alternate selling price of the item.
- `fldTaxIndicator` — Tax
  - Single character tax code.
- `fldQBPrc5` — Custom Price 4
  - An alternate selling price of the item.
- `fldEmptyFramedBox` —  | formula: `[" "]`
  - Empty framed box for checklist.

### POSubtotalGroup

- `fldPOTotal_SubtotalLine` — PO Subtotal | formula: `[(/W:1.3/A:R='Subtotal:')(/W:.75/A:R=Subtotal)]`
  - Purchase Order subtotal information.
- `fldPOTotal_DiscountLine` — PO Discount | formula: `[(/W:1.3/A:R=DiscPrc+' % Disc:')(/W:.75/A:R='- '+Discount)]`
  - Purchase Order discount information.
- `fldPOTotal_TotalLine` — PO Total | formula: `[(/W:1.3/A:R/B='Total:')(/W:.75/A:R/B=Total)]`
  - PO Total

### PayeeHeadingGroup

- `fldVouPayeeName` — Payee Name
  - Payee Name information.
- `fldVouPayeeAddr1` — Payee Address
  - Payee address information.
- `fldVouPayeeAcctNum` — Account #
  - Voucher payee account number.
- `fldVouPayeePhone1` — Payee Phone 1
  - Payee phone number 1.
- `fldVouPayeePhone2` — Payee Phone 2
  - Payee phone number 2.
- `fldVouPayeePhone3` — Payee Alt. Phone
  - Payee alternate phone number.
- `fldVouPayeePhone4` — Payee Alt. Contact
  - Payee alternate contact information
- `fldVouPayeeCode` — Payee code
  - Payee code.
- `fldPayeeCityStateZip` — Payee: City, State  Zip | formula: `[VouPayeeAddr2+', '+VouPayeeAddr3+'  '+VouPayeeZip]`
  - Payee City, state and zip code
- `fldVouATTN` — Payee ATTN: | formula: `["ATTN: "+VouPayeeFName+" "+VouPayeeLName]`
  - This line displays ATTN: <first name> <last name> for the Payee.
- `fldPayeeUDF1` — Custom 1
  - User definable payee field # 1.
- `fldPayeeUDF2` — Custom 2
  - User definable payee field # 2.
- `fldPayeeUDF3` — Custom 3
  - User definable payee field # 3.
- `fldPayeeUDF4` — Custom 4
  - User definable payee field # 4.
- `fldPayeeUDF5` — Custom 5
  - User definable payee field # 5.
- `fldPayeeUDF6` — Custom 6
  - User definable payee field # 6.
- `fldPayeeUDF7` — Custom 7
  - User definable payee field # 7.
- `fldVouPayeeStreet2` — Payee Street 2
  - Payee address information.

### RewardsDiscountGroup

- `fldTotalSavings` — Total Savings
  - Calculated savings from the regular sales price.
- `fldTotalDiscounts` — Total Sales Discounts
  - Calculated savings based on discounts from the regular sales price.
- `fldTotalRewards` — Total Rewards
  - Calculated savings based on rewards earned.

### RewardsEarnedGroup

- `fldReceiptRewardsEarned_RewardsTitle` — Receipt Rewards Title line | formula: `[(/W:2.6/A:C/B=RewardPrintTitle)]`
  - Rewards Title
- `fldReceiptRewardsEarned_RewardsDetails` — Receipt Rewards Details line | formula: `[(/W:2.6/A:C=RewardPrintDetails)]`
  - Rewards Title

### SODepBalGroup

- `fldSODepoBalance` — Total Deposit Taken:
  - Total paid toward deposits of this Layaway, Sales Order or Work Order.
- `fldSODue` — Balance Outstanding:
  - Total remaining to be paid for this Layaway, Sales Order or Work Order.

### SODepHistoryGroup

- `fldClerk` — Associate:
  - Associate is the person credited with the sale of merchandise.
- `fldSODepInvcNum` — Receipt #
  - Receipt number referenced by the deposit.
- `fldDocDate` — Document Date
  - Document creation date.
- `fldCashier` — Cashier:
  - Cashier is the employee creating the document
- `fldAmount` — Amount
  - Deposit amount for a particular deposit.
- `fldTender` — Payment
  - Type of payment taken (i.e. cash, credit card, etc.)

### SOSubtotalsGroup

- `fldSOTotal_SubtotalLine` — Subtotal information | formula: `[(/W:2.45/A:R='Subtotal:')(/W:0.7/A:R=Subtotal)]`
  - Subtotal information for this order.
- `fldSOTotal_DiscountLine` — Discount information | formula: `[(/W:2.45/A:R=DiscPrc+' % Disc:')(/W:0.7/A:R='- '+Discount)]`
  - Subtotal information for order discount percentage and discount dollar amount.
- `fldSOTotal_TaxLine` — Tax information | formula: `[(/W:1.34/A:R=TaxArea)(/W:1.11/A:R=TaxPrc+' % Tax:')(/W:0.7/A:R='+ '+Tax)]`
  - Subtotal information for receipt tax area, tax percentage and tax dollar amount.
- `fldSOTotal_ShippingLine` — Shipping information | formula: `[(/W:2.45/A:R='Shipping:')(/W:0.7/A:R='+ '+Shipping)]`
  - Subtotal information for order shipping amount.
- `fldSOTotal_GrandTotal` — Grand total information | formula: `[(/W:2.45/A:R/B='TOTAL:')(/W:0.7/A:R/B=Total)]`
  - Subtotal information for order grand total.
- `fldSOTotal_DepositBalance` — Deposit Balance information | formula: `[(/W:2.45/A:R/B='Deposit Balance:')(/W:0.7/A:R/B=SODepoBalance)]`
  - Deposit collected to date for the order.
- `fldSOTotal_BalanceDue` — Balance Due information | formula: `[(/W:2.45/A:R='Balance Due:')(/W:0.7/A:R=SODue)]`
  - Deposit remaining to be collected for this order.

### ShipToGroup

- `fldShipToCustCompany` — Ship To: Company Name
  - Company name for shipping contact.
- `fldShipToAddr1` — Ship To: Street
  - Street address for shipping contact.
- `fldShipToPhone1` — Ship To: Phone 1
  - Phone number for shipping contact.
- `fldShipToPhone2` — Ship To: Phone 2
  - Alternate phone number for shipping contact.
- `fldShipToPhone3` — Ship To: Alt. Phone
  - Alternate phone number for shipping contact.
- `fldShipToPhone4` — Ship To: Alt Contact
  - Alternate contact number for shipping contact.
- `fldShipToCountry` — Ship To: Country
  - Country for shipping contact.
- `fldShipToFullName` — Ship To: Full Name
  - Full name (including title) for shipping contact.
- `fldShipToCityStateZip` — Ship To: City, State  Zip | formula: `[ShipToAddr2+', '+ShipToAddr3+'  '+ShipToZip]`
  - City, state and zip code for shipping contact.
- `fldShipToUDF1` — Custom 1
  - User definable customer field # 1.
- `fldShipToUDF2` — Custom 2
  - User definable customer field # 2.
- `fldShipToUDF3` — Custom 3
  - User definable customer field # 3.
- `fldShipToUDF4` — Custom 4
  - User definable customer field # 4.
- `fldShipToUDF5` — Custom 5
  - User definable customer field # 5.
- `fldShipToUDF6` — Custom 6
  - User definable customer field # 6.
- `fldShipToUDF7` — Custom 7
  - User definable customer field # 7.
- `fldShipToStreet2` — Ship To: Street 2
  - Street address for shipping contact 2.

### ShipToStoreHeadingGroup

- `fldPOShipToHeading1` — Ship To: Store Name
  - Ship To Store Name as entered in the Store Heading 1 field in Company Preferences.
- `fldPOShipToHeading2` — Ship To Store Street
  - Ship To Store Street address.
- `fldPOShipToHeading3` — Ship To Store City, State  Zip
  - Ship To Store City, State  Zip.
- `fldPOShipToHeading4` — Ship To Store Misc 1
  - Ship To Store Miscellaneous heading # 1.
- `fldPOShipToHeading5` — Ship To Store Misc 2
  - Ship To Store Miscellaneous heading # 2.
- `fldPOShipToHeading6` — Ship To Store Misc 3
  - Ship To Store Miscellaneous heading # 3.

### ShippingInformationGroup

- `fldShipping` — Shipping Amount
  - Shipping amount.
- `fldShipDate` — Ship Date
  - Expected shipping date of merchandise.
- `fldTrackingNum` — Tracking #
  - Shippers tracking number.
- `fldShippingProvider` — Ship Via
  - Shipping provider for this shipment

### StoreHeadingGroup

- `fldStoreHeading1` — Store Name
  - Store Name as entered in the Store Heading 1 field in Company Preferences.
- `fldStoreHeading2` — Store Street
  - Store Street address.
- `fldStoreHeading3` — Store City, State  Zip
  - Store City, State  Zip.
- `fldStoreHeading4` — Store Misc 1
  - Store Miscellaneous heading # 1.
- `fldStoreHeading5` — Store Misc 2
  - Store Miscellaneous heading # 2.
- `fldStoreHeading6` — Store Misc 3
  - Store Miscellaneous heading # 3.

### SubtotalsGroup

- `fldReceiptTotal_SubtotalLine` — Subtotal information | formula: `[(/W:5.66/A:R='Subtotal:')(/W:.75/A:R=Subtotal)]`
  - Subtotal information for receipt.
- `fldReceiptTotal_DiscountLine` — Discount information | formula: `[(/W:5.66/A:R=DiscPrc+' % Disc:')(/W:.75/A:R='- '+Discount)]`
  - Subtotal information for receipt discount percentage and discount dollar amount.
- `fldReceiptTotal_TaxLine` — Tax information | formula: `[(/W:4.52/A:R=TaxArea)(/W:1.14/A:R=TaxPrc+' % Tax:')(/W:.75/A:R='+ '+Tax)]`
  - Subtotal information for receipt tax area, tax percentage and tax dollar amount.
- `fldReceiptTotal_ShippingLine` — Full Shipping information | formula: `[(/W:5.66/A:R='Shipping:')(/W:.75/A:R='+ '+Shipping)]`
  - Subtotal information for receipt shipping date, provider, tracking number and shipping amount.  This will fit on all letter sized printouts.
- `fldReceiptTotal_GrandTotalLine` — Grand Total information | formula: `[(/W:5.66/A:R/B='RECEIPT TOTAL:')(/W:.75/A:R/B=Total)]`
  - Subtotal information for receipt grand total.
- `fldReceiptTotal_TipLine` — Tip: | formula: `[(/W:5.66/A:R='Tip:')(/W:.75/A:R=TndrTip)]`
  - Total tip amount.

### SubtotalsGroup40

- `fldReceiptTotal_ShippingLine40` — Shortened Shipping information | formula: `[(/W:2.0/A:R='Shipping:')(/W:.6/A:R='+ '+Shipping)]`
  - Subtotal information for receipt shipping provider, tracking number and shipping amount.  This is designed specifically for 40 column printouts, but will work on all designs.
- `fldReceiptTotal_TaxLine40` — Tax information | formula: `[(/W:1.07/A:R=TaxArea)(/W:.93/A:R=TaxPrc+' % Tax:')(/W:.6/A:R='+ '+Tax)]`
  - Subtotal information for receipt tax area, tax percentage and tax dollar amount.
- `fldReceiptTotal_SubtotalLine40` — Subtotal information | formula: `[(/W:2/A:R='Subtotal:')(/W:.6/A:R=Subtotal)]`
  - Subtotal information for receipt.
- `fldReceiptTotal_DiscountLine40` — Discount information | formula: `[(/W:2.0/A:R=DiscPrc+' % Disc:')(/W:.6/A:R='- '+Discount)]`
  - Subtotal information for receipt discount percentage and discount dollar amount.
- `fldReceiptTotal_GrandTotalLine40` — Grand Total information | formula: `[(/W:2.0/A:R/B='RECEIPT TOTAL:')(/W:.6/A:R/B=Total)]`
  - Subtotal information for receipt grand total.
- `fldReceiptTotal_TipLine40` — Tip: | formula: `[(/W:2/A:R='Tip:')(/W:.6/A:R=TndrTip)]`
  - Total tip amount.

### TenderDetailGroup

- `fldReceiptTender_AmountLine` — Tender amount information | formula: `[(/W:1.2/A:R=Tender+':')(/W:3.3=' '+TenderAmount+'   '+TenderNumber+'  '+TenderCardName)(/W:2.5='Auth='+EftAuth)]`
  - Type of tender taken with card number and authorization number as applicable.
- `fldReceiptTender_ReferenceLine` — Tender reference information | formula: `[(/W:1.2='')(/W:2='Reference # '+EftRef)(/W:0.1='')(/W:1='Entry: '+EftMethod)(/W:0.1='')(/W:2.6='Merchant #'+MerchantNum)]`
  - Reference information for credit card information to include reference number and merchant number.
- `fldReceiptTender_SignatureLine` — Tender signature line | formula: `[(/W:0.75='')(/W:4.95/B/H='Signature _______________________________________'+SignatureNeeded)]`
  - This is the signature line for charge transactions.
- `fldReceiptTender_SignatureMemo` — Tender signature memo | formula: `[(/W:0.75='')(/W:4.95/H='     I agree to pay above amount according to card issuer'+#13+'     agreement (merchant agreement if credit voucher).'+#13+SignatureNeeded)]`
  - This is the agreement text required for the credit card signature line.
- `fldReceiptTender_GiftCardBalance` — Gift Card Balance | formula: `[(/W:1.2='')(/W:5.8/B='Gift Card Balance: '+EftBalance)]`
  - Remaining balance on gift card.
- `fldReceiptTender_TipAmountLine` — Amount before tip: | formula: `[(/W:3.7/A:R/B='Amount: ')(/W:3.3/B=' '+TndrAmtForDummyRcpt)]`
  - Amount due before tip.
- `fldReceiptTender_TipSignatureLine` — Tip Amount (to be filled in): | formula: `[(/W:3.7/A:R/B='Tip: ')(/W:3.3/B/H='_____________'+TipSignatureNeeded)]`
  - Space for customer to fill in the tip amount.
- `fldReceiptTender_TipTotalSignatureLine` — Total with Tip (to be filled in): | formula: `[(/W:3.7/A:R/B='Total: ')(/W:3.3/B/H='_____________'+TipSignatureNeeded)]`
  - Space for customer to fill in the total with tip amount.

### TenderDetailGroup40

- `fldReceiptTender_AmountLine40` — Tender amount information | formula: `[(/W:0.15='')(/W:0.66/A:R=Tender+':')(/W:1.79=' '+TenderAmount+'   '+TenderNumber+'  ')]`
  - Type of tender taken with card number and authorization number as applicable.
- `fldReceiptTender_ReferenceLine40` — Tender reference information | formula: `[(/W:0.15="")(/W:1.4="Reference # "+EftRef)(/W:0.05="")(/W:1="Auth="+EftAuth)]`
  - Reference information for credit card information to include reference number and merchant number.
- `fldReceiptTender_MerchLine40` — Tender merchant information | formula: `[(/W:0.15='')(/W:1='Entry: '+EftMethod)(/W:0.05='')(/W:1.40='Merchant # '+MerchantNum)]`
  - Tender merchant information
- `fldReceiptTender_SignatureLine40` — Tender signature line | formula: `[(/W:0.15='')(/W:2.45/B/H='Signature _______________________________________'+SignatureNeeded)]`
  - This is the signature line for charge transactions.
- `fldReceiptTender_SignatureMemo40` — Tender signature memo | formula: `[(/W:0.15='')(/W:2.45/H='     I agree to pay above amount according to card'+#13+'     issuer agreement (merchant agreement'+#13+'     if credit voucher).'+#13+SignatureNeeded)]`
  - This is the agreement text required for the credit card signature line.
- `fldReceiptTender_GiftCardBalance40` — Gift Card Balance | formula: `[(/W:0.15='')(/W:2.45/B='Gift Card Balance: '+EftBalance)]`
  - Remaining balance on gift card.
- `fldReceiptTender_CardName40` — Tender credit card name | formula: `[(/W:0.15='')(/W:2.45=TenderCardName)]`
  - Name of the credit card taken as tender.
- `fldReceiptTender_TipAmountLine40` — Amount before tip: | formula: `[(/W:0.15='')(/W:0.56/A:R/B='Amount: ')(/W:1.89/B=' '+TndrAmtForDummyRcpt)]`
  - Amount due before tip.
- `fldReceiptTender_TipSignatureLine40` — Tip Amount (to be filled in): | formula: `[(/W:0.15='')(/W:0.56/A:R/B/H='Tip: ')(/W:1.89/B/H='_____________'+TipSignatureNeeded)]`
  - Space for customer to fill in the tip amount.
- `fldReceiptTender_TipTotalSignatureLine40` — Total with Tip (to be filled in): | formula: `[(/W:0.15='')(/W:0.56/A:R/B/H='Total: ')(/W:1.89/B/H='_____________'+TipSignatureNeeded)]`
  - Space for customer to fill in the total with tip amount.

### TenderPOAGroup

- `fldOldAcctBalance` — Previous Account Balance:
  - The customers account balance prior to this transaction.
- `fldNewAcctBalance` — Account Balance:
  - The customers current account balance.
- `fldCustCredOverdue` — Past Due:
  - The amount of the customers current account balance that is overdue.

### TenderedGroup

- `fldCashback` — Cash Back:
  - Amount of cash back.
- `fldTendered` — Amount Tendered:
  - The sum total payments taken as shown on the Payment window.
- `fldChange` — Change Given:
  - Amount of change given.

### Ungrouped

- `fldTaxCd` — Tax Code
  - Default tax code for this department.
- `fldDefMgnPrc` — Margin %
  - Default margin percentage for this department.
- `fldTaxPrc` — Tax % | formula: `0.000`
  - Percentage of currently defined tax category.
- `fldTax` — Tax
  - Tax amount.
- `fldQty` — Qty
  - Quantity of merchandise.
- `fldTitle` — Title
  - Title.
- `fldFName` — First name
  - First name.
- `fldLName` — Last Name
  - Last name.
- `fldShipAddr1` — Ship Address: Street
  - Shipping street address.
- `fldShipZIP` — Ship Address: Zip
  - Shipping zip code.
- `fldComments` — Document comments
  - Comments entered when specific inventory or POS operations are performed.  This is where system comments are populated when performing a Paid Out or an inventory cost adjustment or the Comments are ma
- `fldInstructions` — INSTRUCTIONS:
  - Special instructions for this document, defined at time of document creation.
- `fldStore` — Store:
  - Store code assigned in preferences.
- `fldAccChk` — Accept Checks
- `fldCustDiscPercentAlwd` — Customer Disc % | formula: `0.00`
- `fldLastSale` — Last Sale
  - Last recorded date of sale to this customer.
- `fldTaxArea` — Tax Location
  - Tax category (location) for customer and document.
- `fldDiscPrc` — Disc % | formula: `0.00`
  - Document discount percentage.
- `fldDiscount` — Discount
  - Document discount amount.
- `fldFee` — Fee
  - Document fee amount.
- `fldPOA` — Payment On Account
  - Subtotal information for Payment on Account.
- `fldItemsCount` — # Unique Items:
  - A count of the number of unique items on a document.  This is not a count of total units, it is a count of different units.
- `fldPODate` — Order Date:
  - Purchase Order creation date.
- `fldPOStartShipDate` — Ship Date:
  - Purchase Order ship date.
- `fldPOTotalQty` — Qty Ordered:
  - Purchase order total quantity ordered.
- `fldPOTotalQtyRcvd` — Qty Received:
  - Purchase order total received.
- `fldPOTotalQtyDue` — Qty Due:
  - Purchase order total due.
- `fldPOCancelDate` — Cancel Date:
  - Purchase Order cancel date
- `fldMemoReason` — Reason:
  - Reason for creation of this adjusment.
- `fldInvcHdrRcptStatus` — Reversed Receipt Message
  - Receipt reversed status.
- `fldInvcHdrRcptType` — Receipt Type
  - Type of receipt (i.e. Sales, Return).
- `fldMemoReversed` — Reversed Memo Message
  - Adjustment reversed status.
- `fldSlipCarrier` — Carrier:
  - Designated transportation method.
- `fldSlipETA` — ETA:
  - Estimated time of arrival at the destination store.
- `fldSlipNum` — Transfer Slip #
  - System assigned transfer slip number.
- `fldSlipPrice` — Total Price:
  - Total retail price of merchandise on this transfer slip.
- `fldSlipCost` — Total Cost:
  - Total cost of merchandise on this transfer slip.
- `fldSlipFreight` — Freight:
  - Total frieght amount involved with this transfer slip.
- `fldInvcNum` — Receipt #
  - System assigned receipt number.
- `fldPrcLvl` — Price Level
- `fldSubtotal` — SubTotal
  - Document subtotal.
- `fldUnfilledPrc` — Percent Unfilled: | formula: `0.00`
  - Percentage of items still remaining to be delivered on this document.
- `fldTotal` — Total:
  - Document grand total.
- `fldInvcTotalQty` — Total Qty Sold:
  - Total individual items sold with this document.
- `fldSlipTotalQty` — Total Transferred:
  - Total number of units on this transfer slip.
- `fldVouStatus` — Reversed Voucher Message
  - Voucher reversed status.
- `fldVouInvcNumber` — Invoice #
  - Vendor's invoice number.
- `fldVouInvcDate` — Bill Date:
  - Vendor invoice bill date.
- `fldVouFreight` — Freight
  - Voucher frieght amount.
- `fldTotalSavingsPrc` — Total Savings %
  - Percentage of savings from the regular sales price.
- `fldTotalMSRPSavings` — MSRP Total Savings $
  - Total amount saved as calculated from MSRP value entered in inventory.
- `fldTotalMSRPSavingsPrc` — MSRP Total Savings %
  - Percentage of total savings as calculated from MSRP value entered in inventory.
- `fldSOrdStatus` — Order Status:
  - Status flag for Layaway, Sales Order and Work Order.
- `fldBillToFName` — Bill To: First Name
  - First name for primary contact.
- `fldBillToTitle` — Bill To: Title
  - Title for primary contact.
- `fldBillToAddr2` — Bill To: City
  - City for primary contact.
- `fldBillToAddr3` — Bill To: State
  - State for primary contact.
- `fldBillToZip` — Bill To: Zip
  - Zip code for primary contact.
- `fldShipToAddr2` — Ship To: City
  - City for shipping contact.
- `fldShipToAddr3` — Ship To: State
  - State for shipping contact.
- `fldShipToZip` — Ship To: Zip
  - Zip code for shipping contact.
- `fldSOOrderedDate` — Ordered:
  - Date this order was created.
- `fldDueDate` — Due Date:
  - Date this order should be completed.
- `fldPromoCode` — Promo Code
  - Promotional code entered on document.
- `fldTenderAmount` — TenderAmount
  - Total amount tendered.
- `fldTenderNumber` — Tender #
  - Related credit card or other number associated with a specific tender.
- `fldTenderCardName` — Card Name
- `fldEftAuth` — EFT Authorization
  - The authorization number for this EFT transaction.
- `fldEftRef` — EFT Reference
  - Reference # provided for EFT transaction.
- `fldEftMethod` — EFT Method
  - Method of obtaining card number.
- `fldMerchantNum` — Merchant #
  - Merchant number.
- `fldSignatureNeeded` — SignatureNeeded
  - Defines whether a signature is required for this transaction.
- `fldCountry` — Country
- `fldCustomerType` — Customer Type
- `fldVouInvcDueDate` — Invoice Due
  - Voucher due date.
- `fldReportCashier` — Cashier:
  - Cashier is the employee creating the document
- `fldSOrdTotalQty` — Total Qty Ordered:
  - Total units placed on this order.
- `fldSOTotalQtyDue` — Due
  - Total units still unfilled for this order.
- `fldEftBalance` — Gift Card Balance
  - Remaining balance on gift card
- `fldPayeeCode` — Payee Code
- `fldFullName` — Full Name
  - Full name
- `fldMemoSource` — Source:
  - Indicates source of adjustment memo (i.e. manual entry, physical inventory, etc.)
- `fldTndrTip` — Tender Tip
- `fldFullName` — Customer
- `fldTipSignatureNeeded` — TipSignatureNeeded
  - Defines whether a tip signature is required for this transaction.
- `fldTndrAmtForDummyRcpt` — Amount
  - Defines whether a tip amount is required for this transaction.
- `fldDiscountType` — Discount Type
  - Discount type either % off, buy X for $Y or Buy X and get Y% off.
- `fldDiscountStartDate` — Discount Start Date
  - The first date that this discount is active.
- `fldDiscountStopDate` — Discount Stop Date
  - The last date that this discount is active.
- `fldDiscItemPrice1` — Discounted Regular Sales Price
  - The discounted regular selling price of the item.
- `fldDiscItemPrice2` — Discounted Custom Price 1
  - An alternate discounted selling price of the item.
- `fldDiscItemPrice3` — Discounted Custom Price 2
  - An alternate discounted selling price of the item.
- `fldDiscItemPrice4` — Discounted Custom Price 3
  - An alternate discounted selling price of the item.
- `fldDiscItemPrice5` — Discounted Custom Price 4
  - An alternate discounted selling price of the item.
- `fldDiscItemPrice6` — Discounted Web Price
  - The discounted Web price of the item.
- `fldDiscountSoldQty` — Quantity Sold
  - The total quantity sold for this discount.
- `fldInactive` — Inactive
  - Inactive flag.
- `fldDiscountStatus` — Discount Status
  - Discount status (active or inactive)
- `fldCustomerID` — Member ID #
  - Customer's member identification number.
- `fldRwrdAmt` — Reward Amt
  - Reward Amount
- `fldRwrdExpireDate` — Reward Expiration
  - Expiration date of earned customer loyalty reward.
- `fldRwrdMatureDate` — Reward Begin Date
  - Initial date that earned customer loyalty reward can be redeemed.
- `fldRewardPrintTitle` — Reward Earned or Reminder
  - Reward Title
- `fldRewardPrintDetails` — Reward or Reward program description
  - Rewards Details
- `fldOldPrc` — Old Price
  - Previous price before markdown.
- `fldActivePrice` — Default Price
  - The default price as defined in preferences.
- `fldCustShipCompany` — Customer Company Name
  - Customer Company name.
- `fldCustShipFullName` — Customer Full Name
  - Customer full name.
- `fldLRcvdCode` — Last Received Code
  - Encoded date that item was last received as set up in Company Preferences.
- `fldCostCode` — Cost Code
  - Encoded item cost as set up in Company Preferences.
- `fldCustomerMessage` — Customer Message
  - Document comments as entered in company preferences.
- `fldEFTCopyMessage` — Credit Card Copy Message
  - Credit card copy message to distinguish between Merchant and Customer copies of receipts.
- `fldReceiptTypeAndNum` — Receipt type and # | formula: `[InvcHdrRcptType+' Receipt  #'+InvcNum]`
  - Receipt type and receipt number.
- `fldReceiptTotal_FeeLine` — Payment on Account information | formula: `[(/W:5.66/A:R='Payment On Account:')(/W:.75/A:R=POA)]`
  - Subtotal information for Payment on Account.
- `fldFromSOTypeAndNum` — From Order Type and Number | formula: `['From '+SOType+' #'+SONumber]`
  - Sales Order, Layaway, or Work Order type and number of document.  This information will be populated when a document is created that references the order (e.g. Deposit taken for an order)
- `fldSOTypeAndNum` — Order Type and Number | formula: `[SOType+' #'+SONumber]`
  - Sales Order, Layaway, or Work Order type and number of document.  This information will be populated when a document is created that references the order (e.g. Deposit taken for an order)
- `fldDocDateAndTime` — Document date and time | formula: `[DocDate+" "+DocTime]`
  - Document creation date and time.
- `fldCopyText` — Reprinted Receipt
  - Identifies if this document is an original or a copy.
- `fldVouTypeAndNum` — Voucher type and # | formula: `[VouType+' Voucher  #'+VouNumber]`
  - Voucher type (receiving or return) plus the voucher #.
- `fldMemoTypeAndNum` — Memo type and num | formula: `[MemoType+' Memo #  '+MemoNum]`
  - Receipt type and receipt number.
- `fldFromStoreStoreHead1` — From Store: Heading | formula: `['From Store: '+Store+' - '+StoreHeading1]`
- `fldSlipToStoreStoreHead1` — Slip To Store: Heading | formula: `['Slip To Store: '+SlipToStore+' - '+SlipToStoreHeading1]`
- `fldReceiptTotal_FeeLine40` — Payment on Account information | formula: `[(/W:2.0/A:R='Payment On Account:')(/W:.6/A:R=POA)]`
  - Subtotal information for Payment on Account.
- `fldShipAddrCityStateZip` — Ship Address: City, State   Zip | formula: `[ShipAddr2+', '+ShipAddr3+'  '+ShipZIP]`
  - City, state and zip code for shipping contact.
- `fldCityStateZip` — City, State  Zip | formula: `[Addr2+', '+Addr3+'  '+Zip]`
  - City, state and zip code
- `fldCustShipAddr2` — Ship Address: Street 2
  - Shipping street address 2.
- `fldCustPONumber` — Customer PO#
  - Customer PO# for primary contact
- `fldCouponCode` — Coupon code
  - Coupon code
- `fldComments` — Document comments
  - Comments entered when specific inventory or POS operations are performed.  This is where system comments are populated when performing a Paid Out or an inventory cost adjustment or the Comments are ma

### VendorHeadingGroup

- `fldVendorCode` — Vendor Code
  - Assigned vendor code.
- `fldAddr1` — Street
  - Street address.
- `fldPhone1` — Phone 1
  - Phone number.
- `fldPhone2` — Phone 2
  - Alternate phone number.
- `fldNotes` — Notes:
  - Vendor notes.
- `fldPhone3` — Alt. Phone
  - Vendor alternate phone number.
- `fldPhone4` — Alt. Contact
  - Vendor alternate contact number.
- `fldVndrURL` — Vendor Website:
- `fldVndrUDF1` — Custom 1
  - User definable vendor field # 1.
- `fldVndrUDF2` — Custom 2
  - User definable vendor field # 2.
- `fldVndrUDF3` — Custom 3
  - User definable vendor field # 3.
- `fldVndrUDF4` — Custom 4
  - User definable vendor field # 4.
- `fldVndrUDF5` — Custom 5
  - User definable vendor field # 5.
- `fldVndrUDF6` — Custom 6
  - User definable vendor field # 6.
- `fldVndrUDF7` — Custom 7
  - User definable vendor field # 7.
- `fldVendor` — Vendor
- `fldVendorName` — Vendor Name
  - The vendor name.
- `fldVndrCityStateZip` — Vendor: City, State  Zip | formula: `[Addr2+', '+Addr3+'  '+Zip]`
  - Vendor City, state and zip code
- `fldVndrATTN` — Vendor ATTN: | formula: `["ATTN: "+FName+" "+LName]`
  - This line displays ATTN: <first name> <last name> for the Vendor.
- `fldStreet2` — Street 2
  - Street address 2.

### VendorInfoGroup

- `fldAccNum` — Account #
  - Vendor account number.
- `fldVouTerms` — Terms:
  - Vendor terms

### VoucherSubtotalGroup

- `fldVouTotal_SubtotalLine` — Voucher Subtotal | formula: `[(/W:1.3/A:R='Subtotal:')(/W:.75/A:R=Subtotal)]`
  - Receiving voucher subtotal information.
- `fldVouTotal_DiscountLine` — Voucher Discount | formula: `[(/W:1.3/A:R=DiscPrc+' % Disc:')(/W:.75/A:R='- '+Discount)]`
  - Receiving voucher discount information.
- `fldVouTotal_FrieghtLine` — Voucher Freight | formula: `[(/W:1.3/A:R='Freight:')(/W:.75/A:R=VouFreight)]`
  - Receiving voucher freight information.
- `fldVouTotal_FeeLine` — Voucher Fee | formula: `[(/W:1.3/A:R='Fee:')(/W:.75/A:R=Fee)]`
  - Receiving voucher fee information.
- `fldVouTotal_TotalLine` — Voucher Total | formula: `[(/W:1.3/A:R/B='TOTAL:')(/W:.75/A:R/B=Total)]`
  - Receiving voucher grand total information.
