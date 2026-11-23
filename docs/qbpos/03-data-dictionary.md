# QBPOS Field Data Dictionary (extracted from QBPOSRepo.dll)

Source: embedded `qdbapi` XML resource in `QBPOSRepo.dll` (QBPOS 11.0 install).
Total fields: 856. Each record is one QBPOS database/report field.

Columns: internal name (`name`), field id (`id_name`), UI label, type, size.
Full descriptions, lookup values and display formulas are in `raw/qbpos-field-dictionary.json`.

## InventoryItem (210 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldScanned | fidScannedValue | Scanned Value | str | 0 |
| fldItemNum | fidItemNo | Item # | int |  |
| fldDCSName | fidDeptName | Department | str | 30 |
| fldDCS | fidDC | Dept Code | str | 3 |
| fldVendorCode | fidVC | Vendor Code | str | 3 |
| fldAttr | fidAttr | Attribute | str | 12 |
| fldSize | fidSIZE | Size | str | 12 |
| fldUPC | fidUPC | UPC | str | 18 |
| fldALU | fidALU | Alternate Lookup | str | 20 |
| fldTaxCd | fidTax | Tax Code | enm |  |
| fldCost | fidInvnCost | Cost | cur |  |
| fldTaxPrc | fidTaxP | Tax % | dbl |  |
| fldTax | fidTaxAmt | Tax | cur |  |
| fldStrQty | fidQtyO_H | On-hand Qty | qty |  |
| fldCmpMin | fidCmpMin | Reorder Point | qty |  |
| fldMkDnPrc | fidMkDnPrc | New Price | cur |  |
| fldMSRP | fidMSRP | MSRP | cur |  |
| fldSeqNum64 | fidSeqNum | Seq # | i64 |  |
| fldInvnUDF1 | fidInvnUDF1 | Custom 1 | str | 31 |
| fldInvnUDF2 | fidInvnUDF2 | Custom 2 | str | 31 |
| fldInvnUDF3 | fidInvnUDF3 | Custom 3 | str | 31 |
| fldInvnUDF4 | fidInvnUDF4 | Custom 4 | str | 31 |
| fldInvnUDF5 | fidInvnUDF5 | Custom 5 | str | 31 |
| fldQBItemType | fidQBItemType | Item Type | enm |  |
| fldVendorName | fidCompany | Vendor Name | str | 41 |
| fldUnitOfMeasure | fidUOM | Unit of Measure | str | 20 |
| fldDesc2 | fidDesc2 | Inventory Description | mem |  |
| fldDesc1 | fidDesc1 | Inventory Name | str | 31 |
| fldDiscItemPrice1 | fidDiscItemPrice1 | Discounted Regular Price | cur |  |
| fldDiscItemPrice2 | fidDiscItemPrice2 | Price Discount 2 | cur |  |
| fldDiscItemPrice3 | fidDiscItemPrice3 | Price Discount 3 | cur |  |
| fldDiscItemPrice4 | fidDiscItemPrice4 | Price Discount 4 | cur |  |
| fldDiscItemPrice5 | fidDiscItemPrice5 | Price Discount 5 | cur |  |
| fldOldPrc | fidOldInvnPrc | Old Price | cur |  |
| fldActivePrice | fidInvnPrc | Active Price | cur |  |
| fldUnrecognized | fidUnrecognized | Unrecognized | int |  |
| fldVendorName1 | fidVendorName1 | Vendor Name 1 | str | 0 |
| fldFlag | fidInvenFlag | Unorderable | bln |  |
| fldLRecvD | fidLastRcvdDate | Last Rcvd | dt |  |
| fldMgn | fidMrgD | Margin | cur |  |
| fldTotOnHnd | fidTotO_H | Cmp Qty | qty |  |
| fldTotOnOrd | fidOrdQty | On Order | qty |  |
| fldOrdCost | fidOrdCost | Order Cost | cur |  |
| fldPrintTags | fidPrtTag | Print Tags | bln |  |
| fldAllwComm | fidNoCommission | Eligible for Commission | bln |  |
| fldItemSID | fidItemSID | Item SID | i64 |  |
| fldLastModified | fidDocLastEdit | Last Modified | dtm |  |
| fldQBQty1 | fidQBQty1 | Store 1 Qty | qty |  |
| fldQBQty2 |  | Store 2 Qty | qty |  |
| fldQBQty3 |  | Store 3 Qty | qty |  |
| fldQBQty4 |  | Store 4 Qty | qty |  |
| fldQBQty5 |  | Store 5 Qty | qty |  |
| fldQBQty6 |  | Store 6 Qty | qty |  |
| fldQBQty7 |  | Store 7 Qty | qty |  |
| fldQBQty8 |  | Store 8 Qty | qty |  |
| fldQBQty9 |  | Store 9 Qty | qty |  |
| fldQBQty10 |  | Store 10 Qty | qty |  |
| fldQBFQty2 |  | Store 2 Qty | qty |  |
| fldQBFQty3 |  | Store 3 Qty | qty |  |
| fldQBFQty4 |  | Store 4 Qty | qty |  |
| fldQBFQty5 |  | Store 5 Qty | qty |  |
| fldQBFQty6 |  | Store 6 Qty | qty |  |
| fldQBFQty7 |  | Store 7 Qty | qty |  |
| fldQBFQty8 |  | Store 8 Qty | qty |  |
| fldQBFQty9 |  | Store 9 Qty | qty |  |
| fldQBFQty10 |  | Store 10 Qty | qty |  |
| fldMSRPDiff | fidMSRPDiff | MSRP Diff | cur |  |
| fldMSRPDiffPrc | fidMSRPDiffPrc | MSRP Diff % | int |  |
| fldRecNo | fidRecNo | Rec # | int |  |
| fldReportCalcInvnMarginPerc | fidReportCalcInvnMarginPerc | Margin % | dbl |  |
| fldReportCalcItemMarginPerc | fidReportCalcItemMarginPerc | Margin % | dbl |  |
| fidInvnItemBelowReorder | fidInvnItemBelowReorder | Below Reorder Point | bln |  |
| fldExtMrgD | fidExtMrgD | Total Margin $ | cur |  |
| fldInvnSerialFlg | fidInvnSerialFlg | Serial # Tracking | bln |  |
| fldExtOrdCost | fidExtOrdCost | Ext Ord Cost | cur |  |
| fldExtQBPrc1 | fidExtQBPrc1 | Ext Regular Price | cur |  |
| fldExtQBPrc2 | fidExtQBPrc2 | Ext Price 2 | cur |  |
| fldExtQBPrc3 | fidExtQBPrc3 | Ext Price 3 | cur |  |
| fldExtQBPrc4 | fidExtQBPrc4 | Ext Price 4 | cur |  |
| fldExtMSRP | fidExtMSRP | Ext MSRP | cur |  |
| fldReportCalcInvnCost | fidReportCalcInvnCost | Cost | dbl |  |
| fldReportCalcInvnPrc | fidReportCalcInvnPrc | Active Price | cur |  |
| fldReportCalcOrdCost | fidReportCalcOrdCost | Order Cost | cur |  |
| fldReportCalcMrg | fidReportCalcMrg | Margin | cur |  |
| fldReportCalcTax | fidReportCalcTax | Tax | cur |  |
| fldReportCalcQBPrc1 | fidReportCalcQBPrc1 | Regular Price | cur |  |
| fldReportCalcQBPrc2 | fidReportCalcQBPrc2 | Price Level 1 | cur |  |
| fldReportCalcQBPrc3 | fidReportCalcQBPrc3 | Price Level 2 | cur |  |
| fldReportCalcQBPrc4 | fidReportCalcQBPrc4 | Price Level 4 | cur |  |
| fldReportCalcMSRP | fidReportCalcMSRP | MSRP | cur |  |
| fldExtQBPrc5 | fidExtQBPrc5 | Ext Price 5 | cur |  |
| fldReportCalcQBPrc5 | fidReportCalcQBPrc5 | Price Level 5 | cur |  |
| fldPhysicalWsheetCnt | fidPhysicalWsheetCnt | Physical Count | str | 10 |
| fldCustOrdQty | fidCustOrdQty | Cust Ord Qty | qty |  |
| fldHeldQty | fidHeldQty | Held Qty | qty |  |
| fldPendQty | fidPendQty | Pending Qty | qty |  |
| fldAvailQty | fidAvailQty | Avail Qty | qty |  |
| fldBackOrderQty | fidBackOrderQty | BackOrd Qty | qty |  |
| fldBackOrderExtCost | fidBackOrderExtCost | BackOrd Cost | cur |  |
| fldCOGSAccount | fidItemCOGSAcct | COGS Account | str | 0 |
| fldIncomeAccount | fidItemIncomeAcct | Income Account | str | 0 |
| fldAssetAccount | fidItemAssetAcct | Asset Account | str | 0 |
| fldQBPrc2 | fidQBPrc2 | Price Level 1 | cur |  |
| fldQBPrc3 | fidQBPrc3 | Price Level 2 | cur |  |
| fldQBPrc4 | fidQBPrc4 | Price Level 3 | cur |  |
| fldQBPrc5 | fidQBPrc5 | Price Level 4 | cur |  |
| fldQBPrc1 | fidQBPrc1 | Regular Price | cur |  |
| fldMgnPrc | fidMrgP | Margin % | int |  |
| fldMupPrc | fidMupP | Markup % | int |  |
| fldExtCost1 | fidExtCost1 | Store 1 Ext Cost | cur |  |
| fldExtCost2 | fidExtCost2 | Store 2 Ext Cost | cur |  |
| fldExtCost3 | fidExtCost3 | Store 3 Ext Cost | cur |  |
| fldExtCost4 | fidExtCost4 | Store 4 Ext Cost | cur |  |
| fldExtCost5 | fidExtCost5 | Store 5 Ext Cost | cur |  |
| fldExtCost6 | fidExtCost6 | Store 6 Ext Cost | cur |  |
| fldExtCost7 | fidExtCost7 | Store 7 Ext Cost | cur |  |
| fldExtCost8 | fidExtCost8 | Store 8 Ext Cost | cur |  |
| fldExtCost9 | fidExtCost9 | Store 9 Ext Cost | cur |  |
| fldExtCost10 | fidExtCost10 | Store 10 Ext Cost | cur |  |
| fldCreationDate | fidCreationDate | Creation Date | dtm |  |
| fldHasImages | fidHasImages | Picture Assigned | bln |  |
| fldQBDisc2 | fidQBDisc2 | Price Level 1 Disc % | int |  |
| fldQBDisc3 | fidQBDisc3 | Price Level 2 Disc % | int |  |
| fldQBDisc4 | fidQBDisc4 | Price Level 3 Disc % | int |  |
| fldQBDisc5 | fidQBDisc5 | Price Level 4 Disc % | int |  |
| fldQBDisc6 | fidQBDisc6 | Web Price Disc % | int |  |
| fldMkDnPercent | fidMkDnPercent | % Price Change | dbl |  |
| fldDiscItemConflicts | fidDiscItemConflicts | Conflict | bln |  |
| fldCurrentPrice | fidCurrentPrice | Current Price | cur |  |
| fldQBFQty11 |  | Store 11 Qty | qty |  |
| fldQBFQty12 |  | Store 12 Qty | qty |  |
| fldQBFQty13 |  | Store 13 Qty | qty |  |
| fldQBFQty14 |  | Store 14 Qty | qty |  |
| fldQBFQty15 |  | Store 15 Qty | qty |  |
| fldQBFQty16 |  | Store 16 Qty | qty |  |
| fldQBFQty17 |  | Store 17 Qty | qty |  |
| fldQBFQty18 |  | Store 18 Qty | qty |  |
| fldQBFQty19 |  | Store 19 Qty | qty |  |
| fldQBFQty20 | fidQBFQty20 | Store 20 Qty | qty |  |
| fldQBQty11 |  | Store 11 Qty | qty |  |
| fldQBQty12 |  | Store 12 Qty | qty |  |
| fldQBQty13 |  | Store 13 Qty | qty |  |
| fldQBQty14 |  | Store 14 Qty | qty |  |
| fldQBQty15 |  | Store 15 Qty | qty |  |
| fldQBQty16 |  | Store 16 Qty | qty |  |
| fldQBQty17 |  | Store 17 Qty | qty |  |
| fldQBQty18 |  | Store 18 Qty | qty |  |
| fldQBQty19 |  | Store 19 Qty | qty |  |
| fldQBQty20 | fidQBQty20 | Store 20 Qty | qty |  |
| fldExtCost11 | fidExtCost11 | Store 11 Ext Cost | cur |  |
| fldExtCost12 | fidExtCost12 | Store 12 Ext Cost | cur |  |
| fldExtCost13 | fidExtCost13 | Store 13 Ext Cost | cur |  |
| fldExtCost14 | fidExtCost14 | Store 14 Ext Cost | cur |  |
| fldExtCost15 | fidExtCost15 | Store 15 Ext Cost | cur |  |
| fldExtCost16 | fidExtCost16 | Store 16 Ext Cost | cur |  |
| fldExtCost17 | fidExtCost17 | Store 17 Ext Cost | cur |  |
| fldExtCost18 | fidExtCost18 | Store 18 Ext Cost | cur |  |
| fldExtCost19 | fidExtCost19 | Store 19 Ext Cost | cur |  |
| fldExtCost20 | fidExtCost20 | Store 20 Ext Cost | cur |  |
| fldStoreMin1 | fidStoreMin1 | Store 1 Reorder Point | qty |  |
| fldStoreMin2 |  | Store 2 Reorder Point | qty |  |
| fldStoreMin3 |  | Store 3 Reorder Point | qty |  |
| fldStoreMin4 |  | Store 4 Reorder Point | qty |  |
| fldStoreMin5 |  | Store 5 Reorder Point | qty |  |
| fldStoreMin6 |  | Store 6 Reorder Point | qty |  |
| fldStoreMin7 |  | Store 7 Reorder Point | qty |  |
| fldStoreMin8 |  | Store 8 Reorder Point | qty |  |
| fldStoreMin9 |  | Store 9 Reorder Point | qty |  |
| fldStoreMin10 |  | Store 10 Reorder Point | qty |  |
| fldStoreMin11 |  | Store 11 Reorder Point | qty |  |
| fldStoreMin12 |  | Store 12 Reorder Point | qty |  |
| fldStoreMin13 |  | Store 13 Reorder Point | qty |  |
| fldStoreMin14 |  | Store 14 Reorder Point | qty |  |
| fldStoreMin15 |  | Store 15 Reorder Point | qty |  |
| fldStoreMin16 |  | Store 16 Reorder Point | qty |  |
| fldStoreMin17 |  | Store 17 Reorder Point | qty |  |
| fldStoreMin18 |  | Store 18 Reorder Point | qty |  |
| fldStoreMin19 |  | Store 19 Reorder Point | qty |  |
| fldStoreMin20 | fidStoreMin20 | Store 20 Reorder Point | qty |  |
| fldAllwRewards | fidTrackRewards | Eligible for Rewards | bln |  |
| fldTurn | fidTurn | Turn | qty |  |
| fidGeneralSID | fidGeneralSID | General SID | i64 |  |
| fldManufacturer | fidManufacturer | Manufacturer | str | 50 |
| fldWeight | fidWeight | Shipping Weight | dbl |  |
| fldThis_Qty_Value | fidThis_Qty_Value | Current Sold Qty | qty |  |
| fldLast_Qty_Value | fidLast_Qty_Value | Prior Sold Qty | qty |  |
| fldThis_Profit_Value | fidThis_Profit_Value | Current Profit | qty |  |
| fldLast_Profit_Value | fidLast_Profit_Value | Prior Profit | qty |  |
| fldThis_Sales_Value | fidThis_Sales_Value | Current Sales | qty |  |
| fldLast_Sales_Value | fidLast_Sales_Value | Prior Sales | qty |  |
| fldThis_Turn_Value | fidThis_Turn_Value | Current Turn | qty |  |
| fldLast_Turn_Value | fidLast_Turn_Value | Prior Turn | qty |  |
| fldTotal_Profit_Value | fidTotal_Profit_Value | Total Profit | qty |  |
| fldTotal_Sales_Value | fidTotal_Sales_Value | Total Sales | qty |  |
| fldThis_AvgQty_Value | fldThis_AvgQty_Value | Current Avg Daily Qty | qty |  |
| fldLast_AvgQty_Value | fldLast_AvgQty_Value | Prior Avg Daily Qty | qty |  |
| fldThis_AvgCost_Value | fidThis_AvgCost_Value | Current Avg Daily Cost | qty |  |
| fldLast_AvgCost_Value | fidLast_AvgCost_Value | Prior Avg Daily Cost | qty |  |
| fldReportCalculatedThis_TurnByQty | fidReportCalculatedThis_TurnByQty | Turn by Qty | qty |  |
| fldReportCalculatedThis_TurnByCost | fidReportCalculatedThis_TurnByCost | Turn by Cost | qty |  |
| fldReportCalculatedLast_TurnByQty | fidReportCalculatedLast_TurnByQty | Prior Turn by Qty | qty |  |
| fldReportCalculatedLast_TurnByCost | fidReportCalculatedLast_TurnByCost | Prior Turn by Cost | qty |  |
| fldThis_NumDays_Value | fidThis_NumDays_Value | # of Days | qty |  |
| fldLast_NumDays_Value | fidLast_NumDays_Value | Prior # of Days | qty |  |
| fldLength | fidLength | Length | dbl |  |
| fldWidth | fidWidth | Width | dbl |  |
| fldHeight | fidHeight | Height | dbl |  |
| fldLastSaleDate | fidLastSaleDate | Last Sold | dt |  |
| fldTags | fidTags | Quick Pick Group | str |  |
| fldIsMobile | fidIsMobile | Mobile | bln |  |

## Receipt (102 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldTaxArea | fidTaxArea | Tax Location | str | 20 |
| fldDiscPrc | fidDiscPercent | Disc % | dbl |  |
| fldDiscount | fidDisc | Discount | cur |  |
| fldShipping | fidShipping | Shipping | cur |  |
| fldPOA | fidFee | Payment On Account | cur |  |
| fldItemsCount | fidItemsCount | No. of Items | int |  |
| fldStoreHeading1 | fidStoreHeading1 | Store Heading 1 | str | 40 |
| fldStoreHeading2 | fidStoreHeading2 | Store Heading 2 | str | 40 |
| fldStoreHeading3 | fidStoreHeading3 | Store Heading 3 | str | 40 |
| fldStoreHeading4 | fidStoreHeading4 | Store Heading 4 | str | 40 |
| fldStoreHeading5 | fidStoreHeading5 | Store Heading 5 | str | 40 |
| fldStoreHeading6 | fidStoreHeading6 | Store Heading 6 | str | 40 |
| fldInvcHdrRcptStatus | fidRcptStatus | Status | enm |  |
| fldInvcHdrRcptType | fidRcptType | Receipt Type | enm |  |
| fldInvcNum | fidRcptNum | Receipt # | int |  |
| fldDocDate | fidDocDate | Date | dt |  |
| fldTender | fidTndrType | Payment | enm |  |
| fldSubtotal | fidSubTotal | SubTotal | cur |  |
| fldTotal | fidTotal | Total | cur |  |
| fldInvcTotalQty | fidQTY | Total Qty Sold | qty |  |
| fldTotalSavings | fidTotalSavings | Total Savings $ | cur |  |
| fldTotalSavingsPrc | fidTotalSavingsPercent | Total Savings % | dbl |  |
| fldTotalMSRPSavings | fidTotalMSRPSavings | MSRP Total Savings $ | cur |  |
| fldTotalMSRPSavingsPrc | fidTotalMSRPSavingsPercent | MSRP Total Savings % | dbl |  |
| fldBillToCustCompany | fidBillToCustComp | Company | str | 41 |
| fldBillToFName | fidBillToCustFName | First Name | str | 30 |
| fldBillToLName | fidBillToCustLName | Last Name | str | 30 |
| fldBillToTitle | fidBillToCustTitle | Title | str | 15 |
| fldBillToFullName | fidBillToFullName | Full Name | str | 0 |
| fldBillToAddr1 | fidBillToAddr | Bill To Street | str | 41 |
| fldBillToAddr2 | fidBillToCity | Bill To City | str | 31 |
| fldBillToAddr3 | fidBillToState | Bill To State | str | 21 |
| fldBillToZip | fidBillToZip | Bill To ZIP | str | 10 |
| fldBillToPhone1 | fidBillToPhone1 | Phone | str | 40 |
| fldBillToPhone2 | fidBillToPhone2 | Mobile | str | 40 |
| fldShipToCustCompany | fidShipToCustComp | Ship To Company | str | 41 |
| fldShipToAddr1 | fidShipToAddr | Ship To Street | str | 41 |
| fldShipToAddr2 | fidShipToCity | Ship To City | str | 31 |
| fldShipToAddr3 | fidShipToState | Ship To State | str | 21 |
| fldShipToZip | fidShipToZip | Ship To ZIP | str | 10 |
| fldShipToPhone1 | fidShipToPhone1 | Ship To Phone | str | 40 |
| fldShipToPhone2 | fidShipToPhone2 | Ship To Phone 2 | str | 40 |
| fldShipDate | fidShipDate | Ship Date | dt |  |
| fldTrackingNum | fidTrackingNumber | Tracking # | str | 50 |
| fldShippingProvider | fidShippingProvider | Ship By | str | 50 |
| fldPromoCode | fidPromoCode | Promo Code | str | 10 |
| fldBillToPhone3 | fidBillToPhone3 | Alt. Phone | str | 40 |
| fldBillToPhone4 | fidBillToPhone4 | Alt. Contact | str | 40 |
| fldShipToPhone3 | fidShipToPhone3 | Ship To Alt. Phone | str | 40 |
| fldShipToPhone4 | fidShipToPhone4 | Ship To Alt. Contact | str | 40 |
| fldReportCashier | fidCashier | Cashier | str | 256 |
| fldShipToCountry | fidShipToCountry | Ship To Country | str | 32 |
| fldTndrTip | fidTndrTip | Tender Tip | cur |  |
| fldTotalDiscounts | fidTotalDiscounts | Total Discounts $ | cur |  |
| fldTotalRewards | fidTotalRewards | Total Rewards $ | cur |  |
| fldDocSID | fidDocSID | SID | i64 |  |
| fldDocTime | fidDocTime | Time | tm |  |
| fldWorkstation | fidWorkstation | Workstation | int |  |
| fldSOLookup | fidSONum | Order # | str | 0 |
| fldBillToCustSID | fidBillToCustSID | Bill To Cust. SID | i64 |  |
| fldInventoryUpdated | fidInventoryUpdated | Inventory Updated | bln |  |
| fldMonthOfYear | fidMonthOfYear | Month | int | 12 |
| fldWeekOfYear | fidWeekOfYear | Week | int |  |
| fldDayOfWeek | fidDayOfWeek | Day | int | 10 |
| fldHourOfDay | fidHourOfDay | Hour | int | 20 |
| fldDayOfMonth | fidDayOfMonth | Day of Month | int | 2 |
| fldBillToCountry | fidBillToCountry | Bill To Country | str | 32 |
| fldCash | fidCash | Cash | cur |  |
| fldDebit | fidDebit | Debit | cur |  |
| fldCredit | fidCredit | Credit | cur |  |
| fldVISA | fidVISA | Visa | cur |  |
| fldMaster | fidMaster | Master | cur |  |
| fldDiscover | fidDiscover | Discover | cur |  |
| fldAmex | fidAMEX | American Express | cur |  |
| fldDiners | fidDiners | Diners | cur |  |
| fldJCB | fidJCB | JCB | cur |  |
| fldDeposit | fidDeposit | Deposit | cur |  |
| fldAccount | fidAccount | Account | cur |  |
| fldGift | fidGift | Gift | cur |  |
| fldGiftCard | fidGiftCard | Gift Card | cur |  |
| fldCheck | fidCheck | Check | cur |  |
| fldQBAcctName | fidQBAcctName | Account Name | str | 30 |
| fldReportCalcDocDiscPerc | fidReportCalcDocDiscPerc | Discount % | cur |  |
| fldDocDummy | fidDocDummy | Doc Dummy | int |  |
| fldCustMailingLabel | fidMailingLabel | Address | mem | 0 |
| fldDocDetails | fidDocDetails | Details | str | 30 |
| fldDocNo | fidDocNo | Doc # | str | 32 |
| fldCommittedDeltaQty | fidCommittedDeltaQty | Qty | qty |  |
| fldTipReceiver | fidTipReceiver | Tip Receiver | str | 256 |
| fldOpenDocumentCommandFormat | fidOpenDocumentCommandFormat | Command Format | str | 40 |
| fldShipToFullName | fidShipToFullName | Ship To Full Name | str | 0 |
| fldShipToAddrName | fidShipToAddrName | Ship To Name | str | 32 |
| fldShipTaxCode | fidShipTaxCode | Shipping Tax Code | enm |  |
| fldShipTaxP | fidShipTaxP | Shipping Tax % | dbl |  |
| fldShipTaxAmt | fidShipTaxAmt | Shipping Tax | cur |  |
| fldQBFSFlag | fidQBFSFlag | QB Status | enm |  |
| fldTaxableSales | fidTaxableSales | Taxable Sales | cur |  |
| fldBillToStreet2 | fidBillToAddr2 | Bill to Street 2 | str | 41 |
| fldShipToStreet2 | fidShipToAddr2 | Ship to Street 2 | str | 41 |
| fldCustPONumber | fidCustPONumber | Customer PO# | str | 25 |
| fldComments | fidComments | Comments | mem | 300 |
| fldIsMobile | fidIsMobile | Mobile Sale | bln |  |

## ReceiptItem (34 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldSerialNum | fidSerialNum | Serial # | str | 25 |
| fldQty | fidQTY | Qty | qty |  |
| fldInvcItemPrc | fidDocItmPrc | Price | cur |  |
| fldDocItemOrigPrc | fidOrigPrc | Original Price | cur |  |
| fldPrcLvl | fidPrcLvl | Price Level | enm |  |
| fldExtPrc | fidExtPrc | Ext Price | cur |  |
| fldExtCost | fidExtCost | Ext Cost | cur |  |
| fldExtDisc | fidExtDisc | Ext Discount | cur |  |
| fldDocItmUsrDisc | fidUsrDscPrc | Discount % | dbl |  |
| fldReportClerk | fidClerk | Associate | str | 256 |
| fldDocItemDiscLvl | fidDiscLvl | Discount Name | str | 30 |
| fldSPIF | fidSPIF | Commission | cur |  |
| fldCommissionPrc | fidCommissionPercent | Commission % | dbl |  |
| fldInvcItemCost | fidDocItmCost | Receipt Cost | cur |  |
| fldDocItmKitFlg | fidDocItmKitFlg | KIT | enm |  |
| fldExtTax | fidExtTax | Ext Tax | cur |  |
| fldExtOrigPrc | fidExtOrigPrice | Ext Original Price | cur |  |
| fldDocItemDiscAmt | fidDisc | Unit Discount | cur |  |
| fldDocItemDisc | fidDiscPercent | Real Disc % | dbl |  |
| fldReportCalcMarginPerc | fidReportCalcMarginPerc | Margin % | dbl |  |
| fldReportCalcMarkupPerc | fidReportCalcMarkupPerc | Markup % | dbl |  |
| fldReportCalcDiscPerc | fidReportCalcDiscPerc | Disc % | dbl |  |
| fldReportCalcCommPerc | fidReportCalcCommPerc | Comm % | dbl |  |
| fldReportCalcTaxPerc | fidReportCalcTaxPerc | Tax % | dbl |  |
| fldBaseQty | fidQTY | Qty | qty |  |
| fldReturnItem | fidReturnItem | Returned Items | bln |  |
| fldTaxSubName | fidTaxSubName | Component Name | str | 32 |
| fldTaxAgency | fidTaxAgency | Tax Agency | str | 40 |
| fldTaxStr | fidTaxStr | Tax Code | str | 20 |
| fldTaxPStr | fidTaxPStr | Tax % | str | 15 |
| fidTaxComponentPStr | fidTaxComponentPStr | Component Tax % | str | 15 |
| fldTaxAgencyStr | fidTaxAgencyStr | Agency | str | 32 |
| fldTaxComponentAgencyStr | fidTaxComponentAgencyStr | Agency | str | 32 |
| fidDiscountSource | fldDiscountSource | Discount Source | enm |  |

## Customer (65 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldShipAddr1 | fidCustShipAddr | Shipping Street | str | 41 |
| fldShipZIP | fidCustShipZIP | Shipping ZIP Code | str | 13 |
| fldAccChk | fidCustAcptChks | Accept Checks | bln |  |
| fldCustDiscPercentAlwd | fidCustDiscPercentAlwd | Customer Disc % | dbl |  |
| fldLastSale | fidCustLastSale | Last Sale | dt |  |
| fldCustUDF1 | fidCustUDF1 | Custom 1 | str | 30 |
| fldCustUDF2 | fidCustUDF2 | Custom 2 | str | 30 |
| fldCustUDF3 | fidCustUDF3 | Custom 3 | str | 30 |
| fldCustUDF4 | fidCustUDF4 | Custom 4 | str | 30 |
| fldCustUDF5 | fidCustUDF5 | Custom 5 | str | 30 |
| fldCustUDF6 | fidCustUDF6 | Custom 6 | str | 30 |
| fldCustUDF7 | fidCustUDF7 | Custom 7 | str | 30 |
| fldCustomerType | fidCustType | Customer Type | str | 15 |
| fldFullName | fidFullName | Full Name | str | 0 |
| fldCustCredOverdue | fidCustCredOverdue | Past Due | cur |  |
| fldCustomerID | fidCustomerID | Customer ID | str | 40 |
| fldRwrdAmt | fidRwrdAmt | Reward Amt | cur |  |
| fldRwrdExpireDate | fidRwrdExpireDate | Reward Expiration Date | dt |  |
| fldRwrdMatureDate | fidRwrdMatureDate | Active Date | dt |  |
| fldShipAddr2 | fidCustShipCity | Shipping City | str | 31 |
| fldShipAddr3 | fidCustShipState | Shipping State | str | 21 |
| fldCustNotes | fidComments | Customer Notes | mem | 245 |
| fldCliAR | fidCustAR | Use with QuickBooks | bln |  |
| fldCredLim | fidCustCredLim | Account Limit | cur |  |
| fldCredUsed | fidCustCredUsed | Account Balance | cur |  |
| fldCustDiscType | fidCustDiscType | Customer Discount Type | enm |  |
| fldShipCountry | fidCustShipCountry | Shipping Country | str | 32 |
| fldCreditAvail | fidCreditAvail | Available Credit | cur |  |
| fldCustDummy | fidCustDummy | Cust Dummy | int |  |
| fldUseChargeAccount | fidUseChargeAccount | Charge Account | bln |  |
| fldCustSID | fidCustSID | Customer SID | i64 |  |
| fldQBFSName | fidQBFSName | QBFS Name | str | 64 |
| fldCustEarnStart | fidCustEarnStart | Member Since Date | dt |  |
| fldCustEarnBalance | fidCustEarnBalance | Rewards Balance | cur |  |
| fldCustHasRewards | fidCustHasRewards | Unredeemed Rewards | bln |  |
| fldCustRwrdNReceipts | fidCustRwrdNReceipts | # of Receipts | int |  |
| fldCustRwrdMarginTot | fidCustRwrdMarginTot | Rewards Margin | cur |  |
| fldCustRwrdSalesTot | fidCustRwrdSalesTot | Purchases During Tracking Period | cur |  |
| fldCustRwrdErndTot | fidCustRwrdErndTot | Rewards Earned | cur |  |
| fldCustRwrdRdmdTot | fidCustRwrdRdmdTot | Rewards Redeemed | cur |  |
| fldReportCalcRwrdAvgMargin | fidReportCalcRwrdAvgMargin | Avg Margin | cur |  |
| fldReportCalcRwrdAvgSalesTot | fidReportCalcRwrdAvgSalesTot | Avg Sale Amt | cur |  |
| fldCustLastRwrdDate | fidCustLastRwrdDate | Last Reward Date | dt |  |
| fldCustAmtToBuyForNextReward | fidCustAmtToBuyForNextReward | Purchase $ to Next Reward | cur |  |
| fldTrackRewards | fidTrackRewards | Rewards Member | bln |  |
| fldRwrdSID | fidRwrdSID | Reward SID | i64 |  |
| fldRwrdReason | fidRwrdReason | Reward Reason | enm |  |
| fldRwrdPercent | fidRwrdPercent | Reward % | dbl |  |
| fldRwrdTrackStart | fidRwrdTrackStart | Reward Track Start | dt |  |
| fldRwrdTrackStop | fidRwrdTrackStop | Reward Track Stop | dt |  |
| fldRwrdEarnedDate | fidRwrdEarnedDate | Reward Earned Date | dt |  |
| fldRwrdRdmdDate | fidRwrdRdmdDate | Reward Redeemed Date | dt |  |
| fldRwrdValue | fidRwrdValue | Reward Value | str | 10 |
| fldRwrdStatus | fidRwrdStatus | Reward Status | enm | 15 |
| fldCustNumRwrdsEarned | fidCustNumRwrdsEarned | # Rewards Earned | int |  |
| fldCustNumRwrdsRedeemed | fidCustNumRwrdsRedeemed | # Rewards Redeemed | int |  |
| fldCustNumRwrdsEarnedAvailable | fidCustNumRwrdsEarnedAvailable | # Rewards Available | int |  |
| fldCustAmtRwrdsEarned | fidCustAmtRwrdsEarned | $ Rewards Earned | cur |  |
| fldCustAmtRwrdsRedeemed | fidCustAmtRwrdsRedeemed | $ Rewards Redeemed | cur |  |
| fldCustAmtRwrdsEarnedAvailable | fidCustAmtRwrdsEarnedAvailable | $ Rewards Available | cur |  |
| fldStreet2 | fidAddr2 | Street 2 | str | 41 |
| fldNotifyFlag | fidNotifyFlag | OK to e-mail | bln |  |
| fldCustShipAddr2 | fidCustShipAddr2 | Ship to Street 2 | str | 41 |
| fldIsCompany | fidIsCompany | Track as Company | bln |  |
| fldYearMonth | fidYearMonth | Month | int | 12 |

## Vendor (28 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldCompany | fidCompany | Company | str | 41 |
| fldTitle | fidTitle | Title | str | 15 |
| fldFName | fidFName | First | str | 30 |
| fldLName | fidLName | Last | str | 30 |
| fldAddr1 | fidAddr | Street | str | 41 |
| fldPhone1 | fidPhone1 | Phone | str | 40 |
| fldPhone2 | fidPhone2 | Mobile | str | 40 |
| fldEMail | fidEMail | E-Mail | str | 99 |
| fldNotes | fidComments | Vendor Notes | mem | 245 |
| fldAccNum | fidVndrAccNum | Account # | str | 99 |
| fldVouTerms | fidVouPaid | Terms | str | 0 |
| fldPhone3 | fidPhone3 | Alt. Phone | str | 40 |
| fldPhone4 | fidPhone4 | Alt. Contact | str | 40 |
| fldCountry | fidCountry | Country | str | 31 |
| fldVndrURL | fidVndrURL | Vendor Web Site | str | 100 |
| fldVndrUDF1 | fidVndrUDF1 | Custom 1 | str | 30 |
| fldVndrUDF2 | fidVndrUDF2 | Custom 2 | str | 30 |
| fldVndrUDF3 | fidVndrUDF3 | Custom 3 | str | 30 |
| fldVndrUDF4 | fidVndrUDF4 | Custom 4 | str | 30 |
| fldVndrUDF5 | fidVndrUDF5 | Custom 5 | str | 30 |
| fldVndrUDF6 | fidVndrUDF6 | Custom 6 | str | 30 |
| fldVndrUDF7 | fidVndrUDF7 | Custom 7 | str | 30 |
| fldInactive | fidInactive | Inactive | bln |  |
| fldVndrSID | fidVndrSID | Vendor | i64 |  |
| fldAddr2 | fidCity | City | str | 31 |
| fldAddr3 | fidState | State | str | 21 |
| fldZIP | fidZIP | ZIP | str | 13 |
| fldVndAP | fidVndrAP | AP | bln |  |

## Voucher (23 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldVouStatus | fidVouStatus | Status | enm |  |
| fldVouPayeeName | fidVouPayeeName | Payee Name | str | 26 |
| fldVouPayeeAddr1 | fidVouPayeeAddr | Payee Address | str | 0 |
| fldVouPayeeAcctNum | fidVouPayeeAcctNum | Payee Acct # | str | 10 |
| fldVouPayeePhone1 | fidVouPayeePhone1 | Payee Phone | str | 40 |
| fldVouPayeePhone2 | fidVouPayeePhone2 | Payee Phone 2 | str | 40 |
| fldVouInvcNumber | fidVouInvoiceNumber | Invoice # | str | 15 |
| fldVouInvcDate | fidVouInvoiceDate | Bill Date | dt |  |
| fldVouFreight | fidVouFreight | Freight | cur |  |
| fldVouPayeePhone3 | fidVouPayeePhone3 | Payee Alt. Phone | str | 40 |
| fldVouPayeePhone4 | fidVouPayeePhone4 | Payee Alt. Contact | str | 40 |
| fldVouInvcDueDate | fidDueDate | Invoice Due | dt |  |
| fldVchrTotalQty | fidQTY | Total Qty | qty |  |
| fldVouNumber | fidVouNumber | Voucher # | int |  |
| fldVouType | fidVouType | Type | enm |  |
| fldVouPayeeAddr2 | fidVouPayeeCity | Payee City | str | 0 |
| fldVouPayeeAddr3 | fidVouPayeeState | Payee State | str | 0 |
| fldVouPayeeZip | fidVouPayeeZip | Payee ZIP | str | 10 |
| fldVouPayeeTitle | fidVouPayeeTitle | Payee Title | str | 15 |
| fldVouPayeeFName | fidVouPayeeFName | Payee First | str | 30 |
| fldVouPayeeLName | fidVouPayeeLName | Payee Last | str | 30 |
| fldVouPayeeSID | fidVouPayeeSID | SID | i64 |  |
| fldVouPayeeStreet2 | fidVouPayeeAddr2 | Payee Street 2 | str | 0 |

## VoucherItem (7 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldItmRcvd | fidQtyRcvd | Qty | qty |  |
| fldVouItmCost | fidDocItmCost | Voucher Cost | cur |  |
| fldBaseQtyRcvd | fidBaseQtyRcvd | Qty Rcvd | qty |  |
| fldVouItmOrigQty | fidVouItmOrigQty | Original Order Qty | qty |  |
| fldVouItmDiffQty | fidVouItmDiffQty | Order Qty Difference | qty |  |
| fldBaseQtyDiff | fidBaseQtyDiff | Qty Diff | qty |  |
| fldQtyDiff | fidQtyDiff | Diff Qty | qty |  |

## PO (22 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldFee | fidFee | Fee | cur |  |
| fldPODate | fidDocDate | Order Date | dt |  |
| fldPOStartShipDate | fidPOStartShipDate | Ship Date | dt |  |
| fldPOTotalQty | fidQTY | Qty Ordered | qty |  |
| fldPOTotalQtyRcvd | fidQtyRcvd | Qty Received | qty |  |
| fldPOTotalQtyDue | fidPositiveQtyDue | Qty Due | qty |  |
| fldPOCancelDate | fidPOCancelDate | Cancel Date | dt |  |
| fldUnfilledPrc | fidUnfilledPrc | Unfilled % | dbl |  |
| fldVendor | fidCompany | Vendor | str | 41 |
| fldPOShipToHeading1 | fidPOShipToHeading1 | Ship To Store Heading 1 | str | 40 |
| fldPOShipToHeading2 | fidPOShipToHeading2 | Ship To Store Heading 2 | str | 40 |
| fldPOShipToHeading3 | fidPOShipToHeading3 | Ship To Store Heading 3 | str | 40 |
| fldPOShipToHeading4 | fidPOShipToHeading4 | Ship To Store Heading 4 | str | 40 |
| fldPOShipToHeading5 | fidPOShipToHeading5 | Ship To Store Heading 5 | str | 40 |
| fldPOShipToHeading6 | fidPOShipToHeading6 | Ship To Store Heading 6 | str | 40 |
| fldPOrdStatus | fidPOrdStatus | Status | enm |  |
| fldReportCalcPOUnfilledPerc | fidReportCalcPOUnfilledPerc | Unfilled % | dbl |  |
| fldQtyDue | fidQtyDue | Due | qty |  |
| fldExtCostRcvd | fidExtCostRcvd | Total Rcvd Cost | cur |  |
| fldTotDueDate | fidTotDueDate | Payment Due Date | dt |  |
| fldPONumber | fidPONumber | PO # | str | 20 |
| fldShipToStore | fidShipToStore | Ship to Store | enm |  |

## POItem (7 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldPOItmCost | fidDocItmCost | Cost | cur |  |
| fldPOItmQtyDue | fidPositiveQtyDue | Due | qty |  |
| fldDocItmOrdQty | fidQTY | Ordered | qty |  |
| fldFullName | fidFullName | Customer | str | 0 |
| fldItmRcvd | fidQtyRcvd | Received | qty |  |
| fldPOItmPrice | fidDocItmPrc | Price | cur |  |
| fldBaseQtyDue | fidBaseQtyDue | Qty Due | qty |  |

## SO (13 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldInstructions | fidComments | Instructions | mem | 2000 |
| fldSODepoBalance | fidSODepoBalance | Deposit Balance | cur |  |
| fldSODue | fidSODue | Balance Due | cur |  |
| fldSOrdStatus | fidSOrdStatus | Status | enm |  |
| fldSOOrderedDate | fidDocDate | Order Date | dt |  |
| fldDueDate | fidDueDate | Due Date | dt |  |
| fldTenderCardName | fidTndrCrdName | Card Name | str | 16 |
| fldSOrdTotalQty | fidQTY | Total Ordered | qty |  |
| fldSOTotalQtyDue | fidPositiveQtyDue | Qty Due | qty |  |
| fldSOType | fidSOType | SO Type | enm |  |
| fldSONumber | fidSONum | Cust Order # | str | 32 |
| fldSOrdCombinedStatus | fidSOrdCombinedStatus | Status | str | 30 |
| fldTotalWeight | fidWeight | Total Weight | dbl |  |

## SOItem (9 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldSOItmPrice | fidDocItmPrc | Price | cur |  |
| fldSOQtySent | fidQtySent | Sold | qty |  |
| fldSOQtyDue | fidPositiveQtyDue | Due | qty |  |
| fldSOItmCost | fidDocItmCost | SO Cost | cur |  |
| fldExtCostDue | fidExtCostDue | Ext Cost Due | cur |  |
| fldExtPrcDue | fidExtPrcDue | Ext Price Due | cur |  |
| fldReportCalcDueMarginPerc | fidReportCalcDueMarginPerc | Due Margin % | dbl |  |
| fldReportCalcDueMarkupPerc | fidReportCalcDueMarkupPerc | Due Markup % | dbl |  |
| fldBaseQtySent | fidBaseQtySent | Qty Sent | qty |  |

## Slip (16 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldSlipCarrier | fidSlipCarrier | Carrier | str | 15 |
| fldSlipETA | fidSlipETA | ETA | dt |  |
| fldSlipNum | fidSlipNum | Slip # | int |  |
| fldSlipPrice | fidSlipPrice | Total Price | cur |  |
| fldSlipCost | fidSlipCost | Total Cost | cur |  |
| fldSlipFreight | fidSlipFreight | Freight | cur |  |
| fldSlipTotalQty | fidQTY | Total Qty Transferred | qty |  |
| fldSlipFromStore | fidSlipFromStore | From Store | enm |  |
| fldSlipToStore | fidSlipToStore | To Store | enm |  |
| fldSlipStatus | fidSlipStatus | Status | enm |  |
| fldSlipToStoreHeading1 | fidSlipToStoreHeading1 | To Store Heading 1 | str | 40 |
| fldSlipToStoreHeading2 | fidSlipToStoreHeading2 | To Store Heading 2 | str | 40 |
| fldSlipToStoreHeading3 | fidSlipToStoreHeading3 | To Store Heading 3 | str | 40 |
| fldSlipToStoreHeading4 | fidSlipToStoreHeading4 | To Store Heading 4 | str | 40 |
| fldSlipToStoreHeading5 | fidSlipToStoreHeading5 | To Store Heading 5 | str | 40 |
| fldSlipToStoreHeading6 | fidSlipToStoreHeading6 | To Store Heading 6 | str | 40 |

## SlipItem (1 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldSlipItmCost | fidDocItmCost | Slip Cost | cur |  |

## Memo (13 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldComments | fidComments | Comments | mem | 300 |
| fldStore | fidStore | Store | enm |  |
| fldMemoReason | fidMemoReason | Reason | str | 8 |
| fldMemoReversed | fidMemoStatus | Status | enm |  |
| fldMemoOldQty | fidMemoOldQty | Old Qty | qty |  |
| fldMemoAdjQty | fidMemoAdjQty | New Qty | qty |  |
| fldMemoDifQty | fidQtyDiff | Diff Qty | qty |  |
| fldMemoOldCost | fidMemoOldCost | Old Cost | cur |  |
| fldMemoAdjCost | fidMemoAdjCost | New Cost | cur |  |
| fldMemoDifCost | fidMemoDifCost | Diff Cost | cur |  |
| fldMemoSource | fidMemoSource | Source | enm |  |
| fldMemoType | fidMemoType | Type | enm |  |
| fldMemoNum | fidMemoNum | Memo # | int |  |

## Discount (17 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldDiscountNotes | fidComments | Discount Notes | mem | 300 |
| fldDiscountType | fidDiscountType | Type | str |  |
| fldDiscountStartDate | fidDiscountStartDate | Start | dtm |  |
| fldDiscountStopDate | fidDiscountStopDate | Stop | dtm |  |
| fldDiscountSoldQty | fidDiscountSoldQty | Sold | qty |  |
| fldDiscountStatus | fidDiscountStatus | Status | enm |  |
| fldLastClerk | fidLastClerk | Last Modified By | str | 65 |
| fldDateCreated | fidDocDate | Date Created | dt |  |
| fldDiscountSoldPrice | fidDiscountSoldPrice | Price | cur |  |
| fldDiscountSoldCost | fidDiscountSoldCost | Cost | cur |  |
| fldDiscountSoldProfit | fidDiscountSoldProfit | Profit | cur |  |
| fldDiscountSoldMrgP | fidDiscountSoldMrgP | Margin % | int |  |
| fldDiscountSoldMupP | fidDiscountSoldMupP | Markup % | int |  |
| fldReportCalcDiscMrgP | fidReportCalcDiscMrgP | Margin % | dbl |  |
| fldReportCalcDiscMupP | fidReportCalcDiscMupP | Markup % | dbl |  |
| fldDiscountKind | fidDiscountKind | Kind | enm |  |
| fldCouponCode | fldCouponCode | Coupon Code | str | 40 |

## TenderItem (6 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldTenderAmount | fidTndrAmt | TenderAmount | cur |  |
| fldCashback | fidTndrCashback | Cash Back | cur |  |
| fldTenderNumber | fidTndrNumber | Tender # | str | 32 |
| fldEftAuth | fidEftAuth | Eft Auth | str | 16 |
| fldTableOrder | fidTableOrder |  | int |  |
| fldTndrFee | fidTndrFee | Tender Fee | cur | 16 |

## EFT (18 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldMerchantNum | fidMerchantNum | Merchant # | str |  |
| fldEftBalance | fidEftBalance | Gift Card Balance | cur |  |
| fldEftDate | fidEftDate | Date | dt |  |
| fldEftBatchNum | fidEftBatchNum | Batch # | int |  |
| fldEftSettled | fidEftSettled | Settled | bln |  |
| fldEftAmt | fidEftAmt | Amount | cur |  |
| fldEftStatus | fidEftStatus | Status | enm |  |
| fldEftTaxAmt | fidEftTaxAmt | Tax | cur |  |
| fldEftSaleType | fidEftSaleType | Type | enm |  |
| fldEftCrdType | fidEftCrdType | Card Type | enm |  |
| fldEftCrdPresent | fidEftCrdPresent | Card Present | bln |  |
| fldEftSettleDate | fidEftSettleDate | Settle Date | dt |  |
| fldReportEftStatus | fidReportEftStatus | Status | str | 2 |
| fldDocRefSID | fidDocRefSID | SID | i64 |  |
| fldEftTxnID | fidEftTxnID | Trans ID | str | 8 |
| fldTerminalID | fidTerminalID | Terminal # | str | 8 |
| fldEFTSID | fidEFTSID | EFT SID | i64 |  |
| fldEftBatchSID | fidEFTBatchSID | Batch SID | i64 |  |

## Employee (12 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldEmployeeNotes | fidComments | Employee Notes: | mem | 245 |
| fldLoginName | fidLoginName | Login Name | str | 20 |
| fldEmplUDF1 | fidEmplUDF1 | Custom 1 | str | 30 |
| fldEmplUDF2 | fidEmplUDF2 | Custom 2 | str | 30 |
| fldEmplUDF3 | fidEmplUDF3 | Custom 3 | str | 30 |
| fldEmplUDF4 | fidEmplUDF4 | Custom 4 | str | 30 |
| fldEmplUDF5 | fidEmplUDF5 | Custom 5 | str | 30 |
| fldEmplUDF6 | fidEmplUDF6 | Custom 6 | str | 30 |
| fldEmplUDF7 | fidEmplUDF7 | Custom 7 | str | 30 |
| fldEmplSID | fidEmplSID | Employee SID | i64 |  |
| fldEmplTrackHours | fidEmplTrackHours | Hourly | bln |  |
| fldSecurityGroupName | fidSecurityGroupName | Security Group | str | 40 |

## TimeCard (8 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldCreatedBy | fidClerk | Created By | str | 40 |
| fldTimeCardSID | fidTimeCardSID | Time Card SID | i64 |  |
| fldClockIn | fidClockIn | Clock In | tm |  |
| fldClockOut | fidClockOut | Clock Out | tm |  |
| fldClockInDate | fidClockInDate | Clock In Date | dt |  |
| fldClockOutDate | fidClockOutDate | Clock Out Date | dt |  |
| fldEmployee | fidEmployee | Login Name | str | 20 |
| fldElapsed | fidElapsed | Elapsed | tm |  |

## InvnHistory (8 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldItemHistType | fidItemHistType | Type | enm | 0 |
| fldItemHistDetails | fidItemHistDetails | Details | str | 30 |
| fldItemHistQtyDiff | fidQtyDiff | Qty Change | qty |  |
| fldNewQty | fidNewQty | New Qty | qty |  |
| fldItemHistSID | fidItemHistSID | SID | i64 |  |
| fldItemHistNegative | fidItemHistNegative | Negative | bln |  |
| fldInvnHistTrnsStatus | fidHistTrnsStatus | Status | enm |  |
| fldPurged | fidPurged | Purged | bln |  |

## CustHistory (1 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldCustHistDocType | fidCustHistDocType | Document Type | enm |  |

## CustHistNew (2 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldHistTrnsStatus | fidHistTrnsStatus | Status | str |  |
| fldHistDocNumber | fidHistDocNumber | Doc # | str | 0 |

## VendorHistory (1 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldVndrHistDocType | fidVndrHistDocType | Document Type | enm |  |

## Department (4 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldDefMgnPrc | fidMrgP | Margin % | int |  |
| fldDeptSID | fidDeptSID | Department | i64 |  |
| fldDefMupP | fidMupP | Markup % | int |  |
| fldStExStatus | fidStoreExchangeStatus | Store Exchange Status | enm |  |

## Ungrouped (169 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldScannedQty | fidQTY | Scanned Qty | int |  |
| fldClerk | fidClerk | Associate | str | 256 |
| fldSODepInvcNum | fidSODepInvcNum | Dep Receipt # | int |  |
| fldCashier | fidCashier | Cashier | str | 256 |
| fldAmount | fidAmount | Amount | cur |  |
| fldEftRef | fidEftRef | Eft Ref | str | 16 |
| fldEftMethod | fidEftMethod | Eft Method | enm |  |
| fldSignatureNeeded | fidSignatureNeeded | SignatureNeeded | bln |  |
| fldItemClerk | fidClerk | Associate | str | 256 |
| fldPayeeCode | fidPayeeCode | Payee Code | str | 3 |
| fldTipSignatureNeeded | fidTipSignatureNeeded | TipSignatureNeeded | bln |  |
| fldTndrAmtForDummyRcpt | fidTndrAmtForDummyRcpt | Amount | cur |  |
| fldOldAcctBalance | fidOldAcctBalance | Old Balance | cur |  |
| fldNewAcctBalance | fidNewAcctBalance | New Balance | cur |  |
| fldDocItemVendorCode | fidVC | Vendor Code | str | 3 |
| fldQBPrc6 | fidQBPrc6 | Web Price | cur |  |
| fldDiscItemPrice6 | fidDiscItemPrice6 | Web Price Discount | cur |  |
| fldRewardPrintTitle | fidRewardPrintTitle | Reward Earned or Reminder | str |  |
| fldRewardPrintDetails | fidRewardPrintDetails | Reward or Reward program description | str |  |
| fldCustShipCompany | fidCustShipCompany | Shipping Company | str |  |
| fldCustShipFullName | fidCustShipFullName | Shipping Full Name | str |  |
| fldVendorName2 |  | Vendor Name 2 | str | 0 |
| fldVendorName3 |  | Vendor Name 3 | str | 0 |
| fldVendorName4 |  | Vendor Name 4 | str | 0 |
| fldVendorName5 | fidVendorName5 | Vendor Name 5 | str | 0 |
| fidUPC2 |  | UPC2 | str | 18 |
| fldUPC3 |  | UPC3 | str | 18 |
| fldUPC4 |  | UPC4 | str | 18 |
| fldUPC5 | fidUPC5 | UPC5 | str | 18 |
| fldALU2 |  | ALU2 | str | 20 |
| fldALU3 |  | ALU3 | str | 20 |
| fldALU4 |  | ALU4 | str | 20 |
| fldALU5 | fidALU5 | ALU5 | str | 20 |
| fldOrdCost2 |  | Order Cost 2 | cur |  |
| fldOrdCost3 |  | Order Cost 3 | cur |  |
| fldOrdCost4 |  | Order Cost 4 | cur |  |
| fldOrdCost5 | fidOrdCost5 | Order Cost 5 | cur |  |
| fldSOHistDocNum |  | Document # | str | 14 |
| fldSOHistDocType |  | Doc Type | enm |  |
| fldSODepoRvrsFlg | fidSODepoRvrsFlg | Status | enm |  |
| fldXZOverShort | fidAmount | Over / Short | cur |  |
| fldBillToLookup | fidBillToCustLookup | Customer | str | 0 |
| fldReturnStamp | fidReturnStamp |  | pic |  |
| fldDocItemLookup | fidDocItemLookup | Enter Item(s) | str | 0 |
| fldSelQty | fidSelQty | Doc.Qty | qty |  |
| fldSelCheck | fidCheckMark | Selected | bln |  |
| fldSelPrc | fidSelPrice | Doc.Prc | cur |  |
| fldSelCst | fidSelCost | Doc.Cost | cur |  |
| fldHistPurchAmt | fidHistPrchsAmt | Purchase | cur |  |
| fldHistDiscAmt | fidHistDiscAmt | Discount | cur |  |
| fldHistRetAmt | fidHistRetAmt | Return | cur |  |
| fldHistSalesCount | fidHistPrchsTrnsCnt | Sales Receipt Count | int |  |
| fldHistRetCount | fidHistRetTrnsCnt | Return Receipt Count | int |  |
| fldHistTotalCount | fidHistTotalTrnsCnt | Total Receipt Count | int |  |
| fldHistOrderDiscAmt | fidHistOrdrDiscAmt | Order Discount | cur |  |
| fldHistPurchItemCount | fidHistPrchsUnitCnt | Units Purchased | qty |  |
| fldHistRetItemCount | fidHistRetUnitCnt | Units Returned | qty |  |
| fldHistAvgReceiptAmt | fidHistAvgTrnsAmt | Avg /Receipt | cur |  |
| fldHistOrderAmt | fidHistOrdrAmt | On Order | cur |  |
| fldHistOrderItemCount | fidHistOrdrUnitCnt | Units on Order | qty |  |
| fldHistDeposit | fidHistSOrdDepoBal | Total Deposit Balance | cur |  |
| fldHistDue | fidHistSOrdBalDue | Total Balance Due | cur |  |
| fldVendHistPurchAmt | fidHistPrchsAmt | Received Cost | cur |  |
| fldVendHistRetAmt | fidHistRetAmt | Return Cost | cur |  |
| fldVendHistCount | fidHistPrchsTrnsCnt | Voucher Count | int |  |
| fldVendHistRetCount | fidHistRetTrnsCnt | Return Voucher Count | int |  |
| fldVendHistTotalCount | fidHistTotalTrnsCnt | Total Voucher Count | int |  |
| fldVendHistAvgVoucherAmt | fidHistAvgTrnsAmt | Avg Cost/Voucher | cur |  |
| fldSOHistAvgOnOrderAmt | fidHistOrdrAvgAmt | Avg $/Sales Order | cur |  |
| fldPOHistAvgOnOrderAmt | fidHistOrdrAvgAmt | Avg /Purchase Order | cur |  |
| fldPhysicalQty | fidPhysicalQty | Counted | qty |  |
| fldOrdQty | fidQtyOrd | Order Qty | qty |  |
| fldSelVendorName | fidSelVendorName | Order From | str | 0 |
| fldQBFQty1 | fidQBFQty1 | Store 1 Qty | qty |  |
| fldUserID | fidUserID | User ID | int |  |
| fldItemHistStatRcvd | fidItemHistStatRcvd | Received | qty |  |
| fldItemHistStatSold | fidItemHistStatSold | Sold | qty |  |
| fldItemHistStatSRet | fidItemHistStatSRet | Sales Returns | qty |  |
| fldItemHistStatVRet | fidItemHistStatVRet | Vendor Returns | qty |  |
| fldItemHistStatAdjIn | fidItemHistStatAdjIn | Adjustments | qty |  |
| fldItemHistStatAdjOut | fidItemHistStatAdjOut | Adjustments | qty |  |
| fldItemHistStatTrnsIn | fidItemHistStatTrnsIn | Transfers | qty |  |
| fldItemHistStatTrnsOut | fidItemHistStatTrnsOut | Transfers | qty |  |
| fldItemHistStatNetSales | fidItemHistStatNetSales | Net Sales | cur |  |
| fldItemHistStatCOGS | fidItemHistStatCOGS | Cost of Goods | cur |  |
| fldItemHistStatProfit | fidItemHistStatProfit | Profit | cur |  |
| fldItemHistStatProfitMrgP | fidItemHistStatProfitMrgP | Profit Margin | int |  |
| fldPrcLvlFormOnly | fidPrcLvl | Price Level | enm |  |
| fldTaxExempt | fidTaxExempt | Tax-Exempt | bln |  |
| fldQBFSName | fidQBFSName | QBFS Name | str | 64 |
| fldDocTaxPrc | fidTaxP | Tax % | dbl |  |
| fldDocTax | fidTaxAmt | Tax | cur |  |
| fldPrchsDiscount | fidDisc | Discount | cur |  |
| fldPrchsDiscPrc | fidDiscPercent | Disc % | dbl |  |
| fldPrchAdjClerk | fidClerk | Associate | str | 40 |
| fldPaid | fidPaid | Already Paid | bln |  |
| fldHistRcvdItemCount | fidHistRcvdUnitCnt | Units Received | qty |  |
| fldRating | fidRating | Rating | int |  |
| fldTrend | fidTrend | Trend | int |  |
| fldSelect | fidSelect | Select | bln |  |
| fldBillToCustInfo | fidBillToCustInfo | Customer Info | mem | 0 |
| fldDifferenceQty | fidDifferenceQty | Difference Qty | dbl |  |
| fldInvnItemQtyChg | fidInvnItemQtyChg |  | int |  |
| fldElapsed | fidElapsed | Elapsed | str | 5 |
| fldTotal | fidTotal | Total | cur |  |
| fldTotal | fidTotal | Total | cur |  |
| fldMemoTotalAdjCost | fidMemoAdjCost | New Cost | cur |  |
| fldMemoOldTotalCost | fidMemoOldCost | Old Cost | cur |  |
| fldMemoDifTotalCost | fidMemoDifCost | Diff Cost | cur |  |
| fldUOM1 | fidUOM1 | Unit of Measure 1 | str | 20 |
| fldUOM2 | fidUOM2 | Unit of Measure 2 | str | 20 |
| fldUOM3 | fidUOM3 | Unit of Measure 3 | str | 20 |
| fldNUnits1 | fidNUnits1 | # of Base Units 1 | qty |  |
| fldNUnits2 | fidNUnits2 | # of Base Units 2 | qty |  |
| fldNUnits3 | fidNUnits3 | # of Base Units 3 | qty |  |
| fldUOM1UPC | fidUOM1UPC | UOM1 UPC | str | 18 |
| fldUOM2UPC | fidUOM2UPC | UOM2 UPC | str | 18 |
| fldUOM3UPC | fidUOM3UPC | UOM3 UPC | str | 18 |
| fldUOM1ALU | fidUOM1ALU | UOM1 ALU | str | 20 |
| fldUOM2ALU | fidUOM2ALU | UOM2 ALU | str | 20 |
| fldUOM3ALU | fidUOM3ALU | UOM3 ALU | str | 20 |
| fldUOM1Cost | fidUOM1Cost | UOM1 Cost | cur |  |
| fldUOM2Cost | fidUOM2Cost | UOM2 Cost | cur |  |
| fldUOM3Cost | fidUOM3Cost | UOM3 Cost | cur |  |
| fldUOM1Qty | fidUOM1Qty | UOM1 Qty | qty |  |
| fldUOM2Qty | fidUOM2Qty | UOM2 Qty | qty |  |
| fldUOM3Qty | fidUOM3Qty | UOM3 Qty | qty |  |
| fldUOM1Prc1 | fidUOM1QBPrc1 | UOM1 Regular Price | cur |  |
| fldUOM2Prc1 | fidUOM2QBPrc1 | UOM2 Regular Price | cur |  |
| fldUOM3Prc1 | fidUOM3QBPrc1 | UOM3 Regular Price | cur |  |
| fldOrderByUOM | fidOrderByUOM | "Order By" unit | str | 20 |
| fldSellByUOM | fidSellByUOM | "Sell By" unit | str | 20 |
| fldUnitOfMeasure | fidUOM | Unit of Measure | str | 20 |
| fldLName | fidLName | Last | str | 30 |
| fldFName | fidFName | First | str | 30 |
| fldAddr1 | fidAddr | Street | str | 41 |
| fldAddr2 | fidCity | City | str | 31 |
| fldAddr3 | fidState | State | str | 21 |
| fldZIP | fidZIP | ZIP | str | 13 |
| fldCostIsSpread | fidCostIsSpread | Spread discount, freight and fee | bln |  |
| fldCostIsSpread | fidCostIsSpread | Spread discount and fee | bln |  |
| fldBillToStoreAddress | fidBillToStoreAddress | Bill to Address | mem |  |
| fldShipToStoreAddress | fidShipToStoreAddress | Ship to Address | mem |  |
| fldExtQBPrc6 | fidExtQBPrc6 | Ext Web Price | cur |  |
| fldReportCalcQBPrc6 | fidReportCalcQBPrc6 | Web Price | cur |  |
| fldShipToMailingLabel | fidShipToMailingLabel | Shipping Address | mem | 0 |
| fldShipToIsDefault | fidShipToIsDefault | Default shipping address | bln |  |
| fldDontShipToBilling | fidDontShipToBilling | Do not allow shipments to this address | bln |  |
| fldMkDn | fidMkDn | Price Change | cur |  |
| fldMkDnMrgPercent | fidMkDnMrgPercent | New Margin % | dbl |  |
| fldMkDnMrg | fidMkDnMrg | New Profit | cur |  |
| fldDiscItemSoldMupP | fidDiscItemSoldMupP | Markup % | int |  |
| fldCustRewardInfo | fidCustRewardInfo | Rewards Available | str |  |
| fldPriority | fidPriority | Priority | int |  |
| fldKeywords |  | Search Keywords | mem |  |
| fldCurrentShipToAddrName | fidCurrentShipToAddrName | Current Ship To Name | str | 32 |
| fldShellShipToAddrName | fidShellShipToAddrName | Ship To Name | str | 32 |
| fldCurrentShipToAddrNameNoModify | fidCurrentShipToAddrNameNoModify | Current Ship To Name | str | 32 |
| fldTermsDisc | fidTermsDisc | TermsDiscPercent | dbl |  |
| fldTermsDiscDays | fidTermsDiscDays | TermsDiscDays | int |  |
| fldTermsNetDays | fidTermsNetDays | TermsNetDays | int |  |
| fldSORefSID | fidSORefSID | SO SID | i64 |  |
| fldPORefSID | fidPORefSID | PO SID | i64 |  |
| fldVouPayment | fidVouPayment | Payment | str |  |
| fldNavigationArea | fidNavigationArea | Navigation Area | str | 32 |
| fldLeftBehind | fidLeftBehind | Left Behind | bln |  |
| fldCaption | fidCaption | Navigation Caption | str | 200 |
| fldExtras | fidExtras | Navigation Extras | str | 1024 |
| fldQuickPickGroupName | fidQuickPickGroupName | Name | str | 40 |

## AuditLog (10 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldEventType | fidEventType | Event Type | enm |  |
| fldEventInfo | fidEventInfo | Event Result | enm |  |
| fldEventOrigin | fidEventOrigin | Event Origin | enm |  |
| fldIdentity | fidIdentity | Identity | str | 32 |
| fldComputerName | fidComputerName | Computer Name | str | 32 |
| fldAppUserName | fidAppUserName | Application User | str | 32 |
| fldOSUserName | fidOSUserName | OS User | str | 32 |
| fldEventMessage | fidEventMessage | Message | str | 50 |
| fldEventID | fidEventID | Event ID | int |  |
| fldAuditDocDateTime | fidDocDate | Date/Time | dtm |  |

## DiscItem (8 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldDiscItemActivePrice | fidDiscItemActivePrice | Discount Price | cur |  |
| fldDiscItemSoldQty | fidDiscItemSoldQty | Sold Quantity | qty |  |
| fldDiscItemSoldPrice | fidDiscItemSoldPrice | Sold Price | cur |  |
| fldDiscItemSoldCost | fidDiscItemSoldCost | Sold Cost | cur |  |
| fldDiscItemSoldProfit | fidDiscItemSoldProfit | Sold Profit | cur |  |
| fldDiscItemSoldMrgP | fidDiscItemSoldMrgP | Margin % | int |  |
| fldReportCalcDiscItemMupP | fidReportCalcDiscItemMupP | Markup % | dbl |  |
| fldReportCalcDiscItemMrgP | fidReportCalcDiscItemMrgP | Margin % | dbl |  |

## FinHistory (8 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldPOS_SID | fidPOS_SID | POS SID | i64 |  |
| fldFS_ID | fidFS_ID | FS ID | str | 16 |
| fldPOS_DocType | fidPOS_DocType | POS Doc Type | enm |  |
| fldFS_DocType | fidFS_DocType | FS Doc Type | str | 16 |
| fldFS_DocName | fidFS_DocName | FS Doc Name | str | 24 |
| fldSyncDirection | fidSyncDirection | Detail | str | 20 |
| fldIsConsolidated | fidIsConsolidated | Consolidated | bln |  |
| fldLastEdit | fidLastEdit | Last Edit | dtm |  |

## MemoItem (6 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldMemoOldExtCost | fidMemoOldExtCost | Ext Old Cost | cur |  |
| fldMemoAdjExtCost | fidMemoAdjExtCost | Ext New Cost | cur |  |
| fldMemoDifExtCost | fidMemoDifExtCost | Ext Diff Cost | cur |  |
| fldMemoOldBaseQty | fidMemoOldBaseQty | Old Qty | qty |  |
| fldMemoAdjBaseQty | fidMemoAdjBaseQty | Adj Qty | qty |  |
| fldMemoDiffBaseQty | fidMemoDiffBaseQty | Diff Qty | qty |  |

## PI (11 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldPIType | fidPIType | Type | enm |  |
| fldPIStatus | fidPIStatus | Status | enm |  |
| fldPIExpectedQty | fidPIExpectedQty | Expected | qty |  |
| fldPIExpectedCost | fidPIExpectedCost | Expected Cost | cur |  |
| fldPIExpectedPrice | fidPIExpectedPrice | Expected Price | cur |  |
| fldPICountedQty | fidPICountedQty | Counted | qty |  |
| fldPICountedCost | fidPICountedCost | Counted Cost | cur |  |
| fldPICountedPrice | fidPICountedPrice | Counted Price | cur |  |
| fldPIDifferenceQty | fidPIDifferenceQty | Difference | qty |  |
| fldPIDifferenceCost | fidPIDifferenceCost | Difference Cost | cur |  |
| fldPIDifferencePrice | fidPIDifferencePrice | Difference Price | cur |  |

## PriceAdjustment (12 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldDocSID | fidDocSID | SID | i64 |  |
| fldPrcAdjNotes | fidComments | Notes | mem | 300 |
| fldPrcAdjName | fidPrcAdjName | Name | str | 30 |
| fldCreatedBy | fidClerk | Created By | str | 40 |
| fldCreationDate | fidCreationDate | Date Created | dt |  |
| fldPrcAdjStatus | fidPrcAdjStatus | Status | enm |  |
| fldItemsCount | fidItemsCount | No. of Items | int |  |
| fldPrcLvl | fidPrcLvl | Price Level | enm |  |
| fldPrcAdjUpdateDate | fidPrcAdjUpdateDate | Date Applied | dt |  |
| fldPrcAdjRestoreDate | fidPrcAdjRestoreDate | Date Restored | dt |  |
| fldPrcAdjUpdatedBy | fidPrcAdjUpdatedBy | Applied By | str | 40 |
| fldPrcAdjRestoredBy | fidPrcAdjRestoredBy | Restored By | str | 40 |

## ReceiptTax (2 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldTaxSubCode | fidTaxSubCode | Tax Sub Code | enm |  |
| fldTaxedPrice | fidTaxedPrice | Taxed Price | cur |  |

## SecurityGroup (3 fields)

| name | id | label | type | size |
|---|---|---|---|---|
| fldSecurityRightEnabled | fidSecurityRightEnabled | Allowed | bln |  |
| fldSecurityRightArea | fidSecurityRightArea | Area | str | 32 |
| fldSecurityRightName | fidSecurityRightName | Security Right | str | 40 |
