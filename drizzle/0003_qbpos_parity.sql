CREATE TABLE "accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"type" text NOT NULL,
	"currency" text DEFAULT 'SDG' NOT NULL,
	"balance" numeric(14, 2) DEFAULT '0.00' NOT NULL,
	"parent_account_id" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"user_id" text,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text,
	"details" jsonb,
	"ip_address" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"token_hash" text NOT NULL,
	"user_id" text NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"workspace_mode" text DEFAULT 'PRODUCTION' NOT NULL,
	"active_branch_id" text,
	"terminal_name" text,
	"ip_address" text,
	"user_agent" text,
	"is_revoked" boolean DEFAULT false NOT NULL,
	"expires_at" timestamp NOT NULL,
	"last_active_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "auth_sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "branch_transfer_items" (
	"id" text PRIMARY KEY NOT NULL,
	"transfer_id" text NOT NULL,
	"product_id" text NOT NULL,
	"quantity" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "branch_transfers" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"transfer_number" text NOT NULL,
	"from_branch_id" text NOT NULL,
	"to_branch_id" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "branch_transfers_transfer_number_unique" UNIQUE("transfer_number")
);
--> statement-breakpoint
CREATE TABLE "branches" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"code" text NOT NULL,
	"city" text,
	"address" text,
	"phone" text,
	"manager_user_id" text,
	"store_code" text,
	"store_number" text,
	"heading_1" text,
	"heading_2" text,
	"heading_3" text,
	"heading_4" text,
	"heading_5" text,
	"heading_6" text,
	"is_headquarters" boolean DEFAULT false NOT NULL,
	"is_main" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "branches_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"slug" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "companies" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"legal_name" text NOT NULL,
	"display_name" text NOT NULL,
	"display_name_ar" text,
	"business_type" text DEFAULT 'retail' NOT NULL,
	"logo_url" text,
	"country" text DEFAULT 'Sudan' NOT NULL,
	"city" text,
	"address" text,
	"address_ar" text,
	"phone" text,
	"email" text,
	"tax_number" text,
	"default_language" text DEFAULT 'ar' NOT NULL,
	"default_timezone" text DEFAULT 'Africa/Khartoum' NOT NULL,
	"base_currency" text DEFAULT 'SDG' NOT NULL,
	"currency_display_format" text DEFAULT 'symbol_amount' NOT NULL,
	"fiscal_year_start_month" integer DEFAULT 1 NOT NULL,
	"rate_update_policy" text DEFAULT 'admin_or_manager' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"setup_completed" boolean DEFAULT true NOT NULL,
	"owner_user_id" text,
	"idempotency_key" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "companies_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "company_invitations" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text NOT NULL,
	"branch_id" text,
	"role_id" text NOT NULL,
	"invited_email" text NOT NULL,
	"invited_name" text,
	"token_hash" text NOT NULL,
	"short_code" text NOT NULL,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"invited_by_user_id" text NOT NULL,
	"accepted_by_user_id" text,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"accepted_at" timestamp,
	"revoked_at" timestamp,
	CONSTRAINT "company_invitations_status_chk" CHECK ("company_invitations"."status" IN ('PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED'))
);
--> statement-breakpoint
CREATE TABLE "currencies" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"symbol" text NOT NULL,
	"decimal_places" integer DEFAULT 2 NOT NULL,
	"is_base" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "custom_field_definitions" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"label" text NOT NULL,
	"label_ar" text,
	"data_type" text NOT NULL,
	"description" text,
	"is_required" boolean DEFAULT false NOT NULL,
	"default_value" text,
	"options" jsonb,
	"validation_rules" jsonb,
	"is_searchable" boolean DEFAULT false NOT NULL,
	"show_on_receipt" boolean DEFAULT false NOT NULL,
	"show_in_list" boolean DEFAULT true NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "custom_field_definitions_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"notes" text,
	"first_name" text,
	"last_name" text,
	"company" text,
	"bill_to_street" text,
	"bill_to_city" text,
	"bill_to_state" text,
	"bill_to_zip" text,
	"phone_2" text,
	"phone_3" text,
	"phone_4" text,
	"tax_code" text,
	"price_level" text,
	"credit_limit" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"account_balance" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"rewards_balance" integer DEFAULT 0 NOT NULL,
	"accept_checks" boolean DEFAULT false NOT NULL,
	"total_spent" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"transaction_count" integer DEFAULT 0 NOT NULL,
	"loyalty_points" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "discount_items" (
	"id" text PRIMARY KEY NOT NULL,
	"discount_id" text NOT NULL,
	"product_id" text NOT NULL,
	"discount_price_1" numeric(12, 2),
	"discount_price_2" numeric(12, 2),
	"discount_price_3" numeric(12, 2),
	"discount_price_4" numeric(12, 2),
	"discount_price_5" numeric(12, 2)
);
--> statement-breakpoint
CREATE TABLE "discounts" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"percent" numeric(5, 2),
	"amount" numeric(12, 2),
	"active" boolean DEFAULT true NOT NULL,
	"conflicts_with" text
);
--> statement-breakpoint
CREATE TABLE "eft_transactions" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"sale_id" text,
	"card_type" text,
	"auth_code" text,
	"last4" text,
	"amount" numeric(12, 2) NOT NULL,
	"status" text DEFAULT 'completed' NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exchange_rates" (
	"id" text PRIMARY KEY NOT NULL,
	"source_currency" text NOT NULL,
	"target_currency" text NOT NULL,
	"rate" numeric(16, 6) NOT NULL,
	"effective_from" timestamp DEFAULT now() NOT NULL,
	"expiry_date" timestamp,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "exchange_rate_positive" CHECK ("exchange_rates"."rate" > 0)
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"branch_id" text,
	"category" text NOT NULL,
	"description" text NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	"currency" text DEFAULT 'SDG' NOT NULL,
	"exchange_rate" numeric(16, 6) DEFAULT '1.000000' NOT NULL,
	"payment_method" text DEFAULT 'cash' NOT NULL,
	"reference" text,
	"date" timestamp DEFAULT now() NOT NULL,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "intelligence_lifecycle_events" (
	"id" text PRIMARY KEY NOT NULL,
	"lifecycle_item_id" text NOT NULL,
	"dedupe_key" text NOT NULL,
	"event_type" text NOT NULL,
	"from_status" text,
	"to_status" text NOT NULL,
	"performed_by_user_id" text,
	"performed_by_name" text NOT NULL,
	"performed_by_role" text NOT NULL,
	"note" text,
	"action_type" text,
	"metadata_json" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "intelligence_lifecycle_items" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"dedupe_key" text NOT NULL,
	"item_stream" text NOT NULL,
	"category" text NOT NULL,
	"severity" text NOT NULL,
	"priority" integer DEFAULT 50 NOT NULL,
	"confidence_level" text DEFAULT 'HIGH' NOT NULL,
	"scope_type" text DEFAULT 'BRANCH' NOT NULL,
	"branch_id" text,
	"product_id" text,
	"title_en" text NOT NULL,
	"title_ar" text NOT NULL,
	"summary_en" text NOT NULL,
	"summary_ar" text NOT NULL,
	"explanation_en" text NOT NULL,
	"explanation_ar" text NOT NULL,
	"recommendation_en" text NOT NULL,
	"recommendation_ar" text NOT NULL,
	"evidence_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"condition_hash" text NOT NULL,
	"first_detected_at" timestamp DEFAULT now() NOT NULL,
	"last_evaluated_at" timestamp DEFAULT now() NOT NULL,
	"acknowledged_at" timestamp,
	"acknowledged_by_user_id" text,
	"acknowledged_by_name" text,
	"acknowledged_by_role" text,
	"acknowledgment_note" text,
	"resolved_at" timestamp,
	"resolved_by_user_id" text,
	"resolved_by_name" text,
	"resolved_by_role" text,
	"resolution_note" text,
	"resolution_action_type" text,
	"dismissed_at" timestamp,
	"dismissed_by_user_id" text,
	"dismissed_by_name" text,
	"dismissed_by_role" text,
	"dismiss_reason" text,
	"reopened_count" integer DEFAULT 0 NOT NULL,
	"last_reopened_at" timestamp,
	"last_reopened_by_user_id" text,
	"last_reopened_by_name" text,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "intel_lifecycle_status_chk" CHECK ("intelligence_lifecycle_items"."status" IN ('ACTIVE', 'ACKNOWLEDGED', 'RESOLVED', 'DISMISSED'))
);
--> statement-breakpoint
CREATE TABLE "journal_entries" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"entry_number" text NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"description" text NOT NULL,
	"reference_type" text,
	"reference_id" text,
	"currency" text DEFAULT 'SDG' NOT NULL,
	"exchange_rate" numeric(16, 6) DEFAULT '1.000000' NOT NULL,
	"lines_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'posted' NOT NULL,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "layaways" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"sale_id" text,
	"customer_id" text,
	"status" text DEFAULT 'held' NOT NULL,
	"total_amount" numeric(12, 2) NOT NULL,
	"balance_due" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"due_date" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" text PRIMARY KEY NOT NULL,
	"sale_id" text NOT NULL,
	"method" text NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	"amount_tendered" numeric(12, 2) NOT NULL,
	"change_due" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"reference" text,
	"tip_amount" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"card_type" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "physical_inventory_counts" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"product_id" text NOT NULL,
	"branch_id" text,
	"counted_quantity" integer NOT NULL,
	"system_quantity" integer NOT NULL,
	"difference" integer NOT NULL,
	"counted_at" timestamp DEFAULT now() NOT NULL,
	"user_id" text
);
--> statement-breakpoint
CREATE TABLE "price_adjustments" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"product_id" text NOT NULL,
	"old_price" numeric(12, 2) NOT NULL,
	"new_price" numeric(12, 2) NOT NULL,
	"change_percent" numeric(7, 3),
	"effective_date" timestamp DEFAULT now() NOT NULL,
	"reason" text
);
--> statement-breakpoint
CREATE TABLE "product_barcodes" (
	"id" text PRIMARY KEY NOT NULL,
	"product_id" text NOT NULL,
	"barcode" text NOT NULL,
	"barcode_type" text DEFAULT 'CODE128' NOT NULL,
	"uom_id" text,
	"is_primary" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "product_barcodes_barcode_unique" UNIQUE("barcode")
);
--> statement-breakpoint
CREATE TABLE "product_custom_field_values" (
	"id" text PRIMARY KEY NOT NULL,
	"product_id" text NOT NULL,
	"field_id" text NOT NULL,
	"value_text" text,
	"value_number" numeric(14, 4),
	"value_boolean" boolean,
	"value_date" timestamp,
	"value_json" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product_unit_conversions" (
	"id" text PRIMARY KEY NOT NULL,
	"product_id" text NOT NULL,
	"uom_id" text NOT NULL,
	"conversion_factor" numeric(12, 4) NOT NULL,
	"is_default_selling" boolean DEFAULT false NOT NULL,
	"is_default_purchasing" boolean DEFAULT false NOT NULL,
	"selling_price" numeric(12, 2),
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "conversion_factor_positive" CHECK ("product_unit_conversions"."conversion_factor" > 0)
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"sku" text NOT NULL,
	"barcode" text,
	"category_id" text,
	"category_name" text DEFAULT 'General' NOT NULL,
	"category_name_ar" text,
	"cost_price" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"selling_price" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"stock" integer DEFAULT 0 NOT NULL,
	"min_stock_alert" integer DEFAULT 5 NOT NULL,
	"tax_code" text,
	"tax_percent" numeric(5, 2) DEFAULT '0.00',
	"msrp" numeric(12, 2),
	"price_level_1" numeric(12, 2),
	"price_level_2" numeric(12, 2),
	"price_level_3" numeric(12, 2),
	"price_level_4" numeric(12, 2),
	"alu" text,
	"attribute" text,
	"size" text,
	"manufacturer" text,
	"serial_tracking" boolean DEFAULT false NOT NULL,
	"commission_eligible" boolean DEFAULT false NOT NULL,
	"rewards_eligible" boolean DEFAULT false NOT NULL,
	"reorder_point" integer DEFAULT 0 NOT NULL,
	"on_order_qty" integer DEFAULT 0 NOT NULL,
	"held_qty" integer DEFAULT 0 NOT NULL,
	"available_qty" integer DEFAULT 0 NOT NULL,
	"margin_percent" numeric(7, 3),
	"markup_percent" numeric(7, 3),
	"last_received_date" timestamp,
	"last_sale_date" timestamp,
	"unorderable" boolean DEFAULT false NOT NULL,
	"emoji" text DEFAULT '📦',
	"color_hex" text DEFAULT '#d97706',
	"base_uom_id" text,
	"default_selling_uom_id" text,
	"image_url" text,
	"custom_fields" jsonb DEFAULT '{}'::jsonb,
	"catalog_lifecycle_status" text DEFAULT 'ACTIVE' NOT NULL,
	"discontinued_at" timestamp,
	"discontinued_reason" text,
	"replacement_product_id" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "products_sku_unique" UNIQUE("sku"),
	CONSTRAINT "products_barcode_unique" UNIQUE("barcode"),
	CONSTRAINT "product_catalog_lifecycle_chk" CHECK ("products"."catalog_lifecycle_status" IN ('ACTIVE', 'TEMPORARILY_PAUSED', 'DISCONTINUED'))
);
--> statement-breakpoint
CREATE TABLE "purchase_items" (
	"id" text PRIMARY KEY NOT NULL,
	"purchase_id" text NOT NULL,
	"product_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"unit_cost" numeric(12, 2) NOT NULL,
	"total_cost" numeric(12, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_order_items" (
	"id" text PRIMARY KEY NOT NULL,
	"order_id" text NOT NULL,
	"product_id" text NOT NULL,
	"quantity_ordered" integer NOT NULL,
	"quantity_received" integer DEFAULT 0 NOT NULL,
	"unit_cost" numeric(12, 2) NOT NULL,
	"total_cost" numeric(12, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_orders" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"order_number" text NOT NULL,
	"supplier_id" text,
	"branch_id" text,
	"status" text DEFAULT 'ordered' NOT NULL,
	"order_date" timestamp DEFAULT now() NOT NULL,
	"expected_date" timestamp,
	"total_amount" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchases" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"purchase_number" text NOT NULL,
	"supplier_id" text,
	"branch_id" text,
	"total_amount" numeric(12, 2) NOT NULL,
	"status" text DEFAULT 'received' NOT NULL,
	"notes" text,
	"voucher_status" text DEFAULT 'received' NOT NULL,
	"freight" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"fees" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"memo_linkage" text,
	"invoice_date" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "purchases_purchase_number_unique" UNIQUE("purchase_number")
);
--> statement-breakpoint
CREATE TABLE "receipt_tax_components" (
	"id" text PRIMARY KEY NOT NULL,
	"sale_id" text NOT NULL,
	"tax_code" text NOT NULL,
	"tax_agency" text,
	"taxable_amount" numeric(12, 2) NOT NULL,
	"tax_amount" numeric(12, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "return_items" (
	"id" text PRIMARY KEY NOT NULL,
	"return_id" text NOT NULL,
	"product_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"refund_amount" numeric(12, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "returns" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"sale_id" text NOT NULL,
	"reason" text NOT NULL,
	"refund_total" numeric(12, 2) NOT NULL,
	"user_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"code" text,
	"name" text NOT NULL,
	"name_ar" text,
	"description" text,
	"description_ar" text,
	"is_system" boolean DEFAULT false NOT NULL,
	"permissions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sale_items" (
	"id" text PRIMARY KEY NOT NULL,
	"sale_id" text NOT NULL,
	"product_id" text NOT NULL,
	"product_name" text NOT NULL,
	"sku" text NOT NULL,
	"quantity" integer NOT NULL,
	"unit_price" numeric(12, 2) NOT NULL,
	"discount_percent" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"total" numeric(12, 2) NOT NULL,
	"original_price" numeric(12, 2),
	"price_level" text,
	"ext_cost" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"ext_discount" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"ext_tax" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"unit_discount" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"real_discount_percent" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"commission_percent" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"commission_amount" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"tax_code" text,
	"returned_flag" boolean DEFAULT false NOT NULL,
	"kit_flag" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sales" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"transaction_id" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"branch_id" text,
	"customer_id" text,
	"customer_name" text DEFAULT 'Walk-in Customer',
	"cashier_name" text DEFAULT 'Main Terminal' NOT NULL,
	"subtotal" numeric(12, 2) NOT NULL,
	"tax_rate_percent" numeric(5, 2) NOT NULL,
	"tax_amount" numeric(12, 2) NOT NULL,
	"discount_amount" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"grand_total" numeric(12, 2) NOT NULL,
	"payment_method" text NOT NULL,
	"amount_tendered" numeric(12, 2) NOT NULL,
	"change_due" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"receipt_type" text DEFAULT 'SalesReceipt' NOT NULL,
	"tax_location" text,
	"shipping" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"shipping_tax_code" text,
	"shipping_tax_percent" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"shipping_amount" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"taxable_sales" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"total_savings" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"total_msrp_savings" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"promo_code" text,
	"tender_tip" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"comments" text,
	"status" text DEFAULT 'completed' NOT NULL,
	"sync_status" text DEFAULT 'synced' NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "sales_transaction_id_unique" UNIQUE("transaction_id"),
	CONSTRAINT "sales_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "sales_order_items" (
	"id" text PRIMARY KEY NOT NULL,
	"order_id" text NOT NULL,
	"product_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"quantity_committed" integer DEFAULT 0 NOT NULL,
	"unit_price" numeric(12, 2) NOT NULL,
	"total" numeric(12, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sales_orders" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"order_number" text NOT NULL,
	"customer_id" text,
	"branch_id" text,
	"status" text DEFAULT 'open' NOT NULL,
	"order_date" timestamp DEFAULT now() NOT NULL,
	"total_amount" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"deposit_amount" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_movements" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"product_id" text NOT NULL,
	"product_name" text NOT NULL,
	"branch_id" text,
	"type" text NOT NULL,
	"quantity_change" integer NOT NULL,
	"previous_stock" integer NOT NULL,
	"new_stock" integer NOT NULL,
	"reason" text NOT NULL,
	"reference_id" text,
	"document_type" text DEFAULT 'QtyMemo' NOT NULL,
	"slip_number" text,
	"cost_before" numeric(12, 2),
	"cost_after" numeric(12, 2),
	"user_id" text,
	"timestamp" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "store_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"store_name" text NOT NULL,
	"store_name_ar" text,
	"business_type" text DEFAULT 'retail',
	"country" text DEFAULT 'Sudan',
	"city" text,
	"address" text,
	"address_ar" text,
	"tax_number" text,
	"phone" text,
	"email" text,
	"default_language" text DEFAULT 'ar',
	"default_timezone" text DEFAULT 'Africa/Khartoum',
	"fiscal_year_start_month" integer DEFAULT 1,
	"receipt_footer" text,
	"receipt_footer_ar" text,
	"currency" text DEFAULT 'SDG' NOT NULL,
	"tax_rate_percent" numeric(5, 2) DEFAULT '8.50' NOT NULL,
	"is_tax_inclusive" boolean DEFAULT false NOT NULL,
	"taxes" jsonb DEFAULT '{}'::jsonb,
	"price_levels" jsonb DEFAULT '[]'::jsonb,
	"general" jsonb DEFAULT '{}'::jsonb,
	"sales" jsonb DEFAULT '{}'::jsonb,
	"merchant" jsonb DEFAULT '{}'::jsonb,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"name" text NOT NULL,
	"vendor_code" text,
	"contact_name" text,
	"phone" text NOT NULL,
	"email" text,
	"address" text,
	"street" text,
	"city" text,
	"state" text,
	"zip" text,
	"terms" text,
	"tax_id" text,
	"tax_number" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "time_cards" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"employee_id" text NOT NULL,
	"clock_in" timestamp NOT NULL,
	"clock_out" timestamp,
	"break_minutes" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "units_of_measure" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"dimension" text DEFAULT 'count' NOT NULL,
	"is_base_unit" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "units_of_measure_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "unmet_demand_fulfillments" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"request_id" text NOT NULL,
	"sale_id" text,
	"sale_transaction_id" text NOT NULL,
	"sale_item_id" text,
	"sale_line_index" integer DEFAULT 0 NOT NULL,
	"branch_id" text,
	"product_id" text NOT NULL,
	"fulfilled_base_units" integer NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"fulfilled_at" timestamp DEFAULT now() NOT NULL,
	"reversed_at" timestamp,
	"reversal_reference_id" text,
	"recorded_by_user_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "unmet_fulfill_units_positive_chk" CHECK ("unmet_demand_fulfillments"."fulfilled_base_units" > 0),
	CONSTRAINT "unmet_fulfill_status_chk" CHECK ("unmet_demand_fulfillments"."status" IN ('active', 'reversed_by_void', 'reversed_by_return'))
);
--> statement-breakpoint
CREATE TABLE "unmet_demand_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"idempotency_key" text NOT NULL,
	"dedupe_fingerprint" text NOT NULL,
	"product_id" text,
	"is_registered_product" boolean DEFAULT true NOT NULL,
	"product_name_snapshot" text NOT NULL,
	"product_name_ar_snapshot" text,
	"sku_snapshot" text,
	"barcode" text,
	"category_snapshot" text DEFAULT 'General' NOT NULL,
	"branch_id" text,
	"terminal_name" text,
	"requested_timestamp" timestamp DEFAULT now() NOT NULL,
	"requested_quantity" integer DEFAULT 1 NOT NULL,
	"sale_unit_mode" text DEFAULT 'unit' NOT NULL,
	"requested_base_units" integer DEFAULT 1 NOT NULL,
	"available_stock_at_request" integer,
	"availability_status" text NOT NULL,
	"unavailability_reason" text NOT NULL,
	"confirmed_purchase_intent" boolean DEFAULT false NOT NULL,
	"fulfillment_status" text DEFAULT 'unfulfilled' NOT NULL,
	"fulfilled_base_units" integer DEFAULT 0 NOT NULL,
	"remaining_unfulfilled_base_units" integer DEFAULT 1 NOT NULL,
	"expired_units_observed" integer,
	"expired_batch_number" text,
	"expired_batch_date" timestamp,
	"substitute_product_id" text,
	"last_fulfilled_at" timestamp,
	"customer_id" text,
	"customer_reference" text,
	"unit_selling_price_snapshot" numeric(12, 2),
	"unit_cost_price_snapshot" numeric(12, 2),
	"currency_snapshot" text DEFAULT 'SDG' NOT NULL,
	"exchange_rate_snapshot" numeric(16, 6) DEFAULT '1.000000' NOT NULL,
	"notes" text,
	"recorded_by_user_id" text,
	"recorded_by_name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "unmet_demand_qty_positive_chk" CHECK ("unmet_demand_requests"."requested_quantity" > 0 AND "unmet_demand_requests"."requested_quantity" <= 10000),
	CONSTRAINT "unmet_demand_base_units_positive_chk" CHECK ("unmet_demand_requests"."requested_base_units" > 0),
	CONSTRAINT "unmet_demand_fulfilled_bounds_chk" CHECK ("unmet_demand_requests"."fulfilled_base_units" >= 0 AND "unmet_demand_requests"."fulfilled_base_units" <= "unmet_demand_requests"."requested_base_units" AND "unmet_demand_requests"."remaining_unfulfilled_base_units" = ("unmet_demand_requests"."requested_base_units" - "unmet_demand_requests"."fulfilled_base_units")),
	CONSTRAINT "unmet_demand_availability_status_chk" CHECK ("unmet_demand_requests"."availability_status" IN ('OUT_OF_STOCK', 'LOW_STOCK', 'EXPIRED', 'DISCONTINUED', 'NOT_STOCKED', 'TEMPORARILY_UNAVAILABLE')),
	CONSTRAINT "unmet_demand_fulfillment_status_chk" CHECK ("unmet_demand_requests"."fulfillment_status" IN ('unfulfilled', 'partially_fulfilled', 'fulfilled_later', 'cancelled')),
	CONSTRAINT "unmet_demand_reason_valid_chk" CHECK ("unmet_demand_requests"."unavailability_reason" IN ('OUT_OF_STOCK', 'INSUFFICIENT_STOCK', 'EXPIRED_STOCK', 'DISCONTINUED', 'NOT_IN_CATALOG', 'TEMPORARILY_UNAVAILABLE', 'PRICE_OR_PACK_MISMATCH', 'OTHER', 'EXPIRED', 'NOT_STOCKED'))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"username" text NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"email" text,
	"firebase_uid" text,
	"email_verified" boolean DEFAULT false NOT NULL,
	"phone" text,
	"role_id" text NOT NULL,
	"branch_id" text,
	"assigned_branch_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"custom_permissions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"pin_code" text,
	"pin_hash" text,
	"pin_salt" text,
	"password_hash" text,
	"password_salt" text,
	"must_change_password" boolean DEFAULT false NOT NULL,
	"tour_progress_json" jsonb DEFAULT '{}'::jsonb,
	"employee_code" text,
	"commission_eligible" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_login_at" timestamp,
	"deactivated_at" timestamp,
	"deactivated_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "work_orders" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text DEFAULT 'comp-default' NOT NULL,
	"order_number" text NOT NULL,
	"customer_id" text,
	"status" text DEFAULT 'open' NOT NULL,
	"total_amount" numeric(12, 2) DEFAULT '0.00' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "branch_transfer_items" ADD CONSTRAINT "branch_transfer_items_transfer_id_branch_transfers_id_fk" FOREIGN KEY ("transfer_id") REFERENCES "public"."branch_transfers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "branch_transfer_items" ADD CONSTRAINT "branch_transfer_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "branch_transfers" ADD CONSTRAINT "branch_transfers_from_branch_id_branches_id_fk" FOREIGN KEY ("from_branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "branch_transfers" ADD CONSTRAINT "branch_transfers_to_branch_id_branches_id_fk" FOREIGN KEY ("to_branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_invitations" ADD CONSTRAINT "company_invitations_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_invitations" ADD CONSTRAINT "company_invitations_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_invitations" ADD CONSTRAINT "company_invitations_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_invitations" ADD CONSTRAINT "company_invitations_invited_by_user_id_users_id_fk" FOREIGN KEY ("invited_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_invitations" ADD CONSTRAINT "company_invitations_accepted_by_user_id_users_id_fk" FOREIGN KEY ("accepted_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discount_items" ADD CONSTRAINT "discount_items_discount_id_discounts_id_fk" FOREIGN KEY ("discount_id") REFERENCES "public"."discounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discount_items" ADD CONSTRAINT "discount_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "eft_transactions" ADD CONSTRAINT "eft_transactions_sale_id_sales_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."sales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exchange_rates" ADD CONSTRAINT "exchange_rates_source_currency_currencies_code_fk" FOREIGN KEY ("source_currency") REFERENCES "public"."currencies"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exchange_rates" ADD CONSTRAINT "exchange_rates_target_currency_currencies_code_fk" FOREIGN KEY ("target_currency") REFERENCES "public"."currencies"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intelligence_lifecycle_events" ADD CONSTRAINT "intelligence_lifecycle_events_lifecycle_item_id_intelligence_lifecycle_items_id_fk" FOREIGN KEY ("lifecycle_item_id") REFERENCES "public"."intelligence_lifecycle_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intelligence_lifecycle_items" ADD CONSTRAINT "intelligence_lifecycle_items_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intelligence_lifecycle_items" ADD CONSTRAINT "intelligence_lifecycle_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "layaways" ADD CONSTRAINT "layaways_sale_id_sales_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."sales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "layaways" ADD CONSTRAINT "layaways_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_sale_id_sales_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."sales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "physical_inventory_counts" ADD CONSTRAINT "physical_inventory_counts_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "physical_inventory_counts" ADD CONSTRAINT "physical_inventory_counts_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "physical_inventory_counts" ADD CONSTRAINT "physical_inventory_counts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_adjustments" ADD CONSTRAINT "price_adjustments_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_barcodes" ADD CONSTRAINT "product_barcodes_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_barcodes" ADD CONSTRAINT "product_barcodes_uom_id_units_of_measure_id_fk" FOREIGN KEY ("uom_id") REFERENCES "public"."units_of_measure"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_custom_field_values" ADD CONSTRAINT "product_custom_field_values_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_custom_field_values" ADD CONSTRAINT "product_custom_field_values_field_id_custom_field_definitions_id_fk" FOREIGN KEY ("field_id") REFERENCES "public"."custom_field_definitions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_unit_conversions" ADD CONSTRAINT "product_unit_conversions_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_unit_conversions" ADD CONSTRAINT "product_unit_conversions_uom_id_units_of_measure_id_fk" FOREIGN KEY ("uom_id") REFERENCES "public"."units_of_measure"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_items" ADD CONSTRAINT "purchase_items_purchase_id_purchases_id_fk" FOREIGN KEY ("purchase_id") REFERENCES "public"."purchases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_items" ADD CONSTRAINT "purchase_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_order_id_purchase_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."purchase_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt_tax_components" ADD CONSTRAINT "receipt_tax_components_sale_id_sales_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."sales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "return_items" ADD CONSTRAINT "return_items_return_id_returns_id_fk" FOREIGN KEY ("return_id") REFERENCES "public"."returns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "return_items" ADD CONSTRAINT "return_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "returns" ADD CONSTRAINT "returns_sale_id_sales_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."sales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "returns" ADD CONSTRAINT "returns_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_sale_id_sales_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."sales"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_order_items" ADD CONSTRAINT "sales_order_items_order_id_sales_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."sales_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_order_items" ADD CONSTRAINT "sales_order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_orders" ADD CONSTRAINT "sales_orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_orders" ADD CONSTRAINT "sales_orders_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "time_cards" ADD CONSTRAINT "time_cards_employee_id_users_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unmet_demand_fulfillments" ADD CONSTRAINT "unmet_demand_fulfillments_request_id_unmet_demand_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."unmet_demand_requests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unmet_demand_fulfillments" ADD CONSTRAINT "unmet_demand_fulfillments_sale_id_sales_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."sales"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unmet_demand_fulfillments" ADD CONSTRAINT "unmet_demand_fulfillments_sale_item_id_sale_items_id_fk" FOREIGN KEY ("sale_item_id") REFERENCES "public"."sale_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unmet_demand_fulfillments" ADD CONSTRAINT "unmet_demand_fulfillments_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unmet_demand_fulfillments" ADD CONSTRAINT "unmet_demand_fulfillments_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unmet_demand_fulfillments" ADD CONSTRAINT "unmet_demand_fulfillments_recorded_by_user_id_users_id_fk" FOREIGN KEY ("recorded_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unmet_demand_requests" ADD CONSTRAINT "unmet_demand_requests_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unmet_demand_requests" ADD CONSTRAINT "unmet_demand_requests_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unmet_demand_requests" ADD CONSTRAINT "unmet_demand_requests_substitute_product_id_products_id_fk" FOREIGN KEY ("substitute_product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unmet_demand_requests" ADD CONSTRAINT "unmet_demand_requests_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unmet_demand_requests" ADD CONSTRAINT "unmet_demand_requests_recorded_by_user_id_users_id_fk" FOREIGN KEY ("recorded_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "accounts_company_idx" ON "accounts" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "accounts_code_idx" ON "accounts" USING btree ("company_id","code");--> statement-breakpoint
CREATE INDEX "audit_company_idx" ON "audit_logs" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "audit_created_idx" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_action_idx" ON "audit_logs" USING btree ("action");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_sessions_token_hash_idx" ON "auth_sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "auth_sessions_user_idx" ON "auth_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "auth_sessions_company_idx" ON "auth_sessions" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "categories_company_idx" ON "categories" USING btree ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "companies_code_idx" ON "companies" USING btree ("code");--> statement-breakpoint
CREATE INDEX "companies_demo_idx" ON "companies" USING btree ("is_demo");--> statement-breakpoint
CREATE UNIQUE INDEX "company_invitations_token_hash_idx" ON "company_invitations" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "company_invitations_short_code_idx" ON "company_invitations" USING btree ("short_code");--> statement-breakpoint
CREATE INDEX "company_invitations_company_status_idx" ON "company_invitations" USING btree ("company_id","status");--> statement-breakpoint
CREATE INDEX "company_invitations_email_status_idx" ON "company_invitations" USING btree ("invited_email","status");--> statement-breakpoint
CREATE INDEX "customer_company_idx" ON "customers" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "customer_phone_idx" ON "customers" USING btree ("phone");--> statement-breakpoint
CREATE UNIQUE INDEX "discounts_code_idx" ON "discounts" USING btree ("company_id","code");--> statement-breakpoint
CREATE INDEX "eft_transactions_company_idx" ON "eft_transactions" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "exchange_rate_pair_idx" ON "exchange_rates" USING btree ("source_currency","target_currency","effective_from");--> statement-breakpoint
CREATE INDEX "expenses_company_idx" ON "expenses" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "expenses_branch_idx" ON "expenses" USING btree ("branch_id");--> statement-breakpoint
CREATE INDEX "expenses_date_idx" ON "expenses" USING btree ("date");--> statement-breakpoint
CREATE INDEX "intel_lifecycle_evt_item_idx" ON "intelligence_lifecycle_events" USING btree ("lifecycle_item_id","created_at");--> statement-breakpoint
CREATE INDEX "intel_lifecycle_evt_dedupe_idx" ON "intelligence_lifecycle_events" USING btree ("dedupe_key","created_at");--> statement-breakpoint
CREATE INDEX "intel_lifecycle_evt_created_idx" ON "intelligence_lifecycle_events" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "intel_lifecycle_dedupe_key_idx" ON "intelligence_lifecycle_items" USING btree ("dedupe_key");--> statement-breakpoint
CREATE INDEX "intel_lifecycle_status_idx" ON "intelligence_lifecycle_items" USING btree ("status");--> statement-breakpoint
CREATE INDEX "intel_lifecycle_branch_idx" ON "intelligence_lifecycle_items" USING btree ("branch_id");--> statement-breakpoint
CREATE INDEX "intel_lifecycle_category_idx" ON "intelligence_lifecycle_items" USING btree ("category");--> statement-breakpoint
CREATE INDEX "intel_lifecycle_severity_idx" ON "intelligence_lifecycle_items" USING btree ("severity");--> statement-breakpoint
CREATE INDEX "intel_lifecycle_updated_idx" ON "intelligence_lifecycle_items" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "journal_entries_company_idx" ON "journal_entries" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "journal_entries_date_idx" ON "journal_entries" USING btree ("date");--> statement-breakpoint
CREATE INDEX "layaways_company_idx" ON "layaways" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "physical_inventory_counts_company_idx" ON "physical_inventory_counts" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "price_adjustments_product_idx" ON "price_adjustments" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "product_barcodes_prod_idx" ON "product_barcodes" USING btree ("product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "product_barcodes_code_idx" ON "product_barcodes" USING btree ("barcode");--> statement-breakpoint
CREATE UNIQUE INDEX "product_field_val_unique_idx" ON "product_custom_field_values" USING btree ("product_id","field_id");--> statement-breakpoint
CREATE INDEX "product_field_val_field_idx" ON "product_custom_field_values" USING btree ("field_id");--> statement-breakpoint
CREATE INDEX "product_field_val_prod_idx" ON "product_custom_field_values" USING btree ("product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "product_uom_unique_idx" ON "product_unit_conversions" USING btree ("product_id","uom_id");--> statement-breakpoint
CREATE INDEX "product_company_idx" ON "products" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "product_category_idx" ON "products" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "product_lifecycle_idx" ON "products" USING btree ("company_id","catalog_lifecycle_status");--> statement-breakpoint
CREATE UNIQUE INDEX "product_sku_idx" ON "products" USING btree ("sku");--> statement-breakpoint
CREATE UNIQUE INDEX "product_barcode_idx" ON "products" USING btree ("barcode");--> statement-breakpoint
CREATE INDEX "purchase_orders_company_idx" ON "purchase_orders" USING btree ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "purchase_orders_number_idx" ON "purchase_orders" USING btree ("company_id","order_number");--> statement-breakpoint
CREATE INDEX "purchases_company_idx" ON "purchases" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "purchases_invoice_date_idx" ON "purchases" USING btree ("invoice_date");--> statement-breakpoint
CREATE INDEX "sale_company_idx" ON "sales" USING btree ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sale_tx_idx" ON "sales" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "sale_timestamp_idx" ON "sales" USING btree ("timestamp");--> statement-breakpoint
CREATE INDEX "sale_customer_idx" ON "sales" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "sales_orders_company_idx" ON "sales_orders" USING btree ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sales_orders_number_idx" ON "sales_orders" USING btree ("company_id","order_number");--> statement-breakpoint
CREATE INDEX "movement_company_idx" ON "stock_movements" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "movement_product_idx" ON "stock_movements" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "movement_timestamp_idx" ON "stock_movements" USING btree ("timestamp");--> statement-breakpoint
CREATE INDEX "suppliers_company_idx" ON "suppliers" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "time_cards_employee_idx" ON "time_cards" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "unmet_fulfill_company_idx" ON "unmet_demand_fulfillments" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "unmet_fulfill_request_idx" ON "unmet_demand_fulfillments" USING btree ("request_id","status");--> statement-breakpoint
CREATE INDEX "unmet_fulfill_sale_tx_idx" ON "unmet_demand_fulfillments" USING btree ("sale_transaction_id");--> statement-breakpoint
CREATE UNIQUE INDEX "unmet_fulfill_req_sale_line_idx" ON "unmet_demand_fulfillments" USING btree ("request_id","sale_transaction_id","sale_line_index");--> statement-breakpoint
CREATE INDEX "unmet_demand_company_idx" ON "unmet_demand_requests" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "unmet_demand_company_branch_time_idx" ON "unmet_demand_requests" USING btree ("company_id","branch_id","requested_timestamp");--> statement-breakpoint
CREATE INDEX "unmet_demand_fulfillment_status_idx" ON "unmet_demand_requests" USING btree ("company_id","fulfillment_status");--> statement-breakpoint
CREATE UNIQUE INDEX "unmet_demand_idempotency_idx" ON "unmet_demand_requests" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "unmet_demand_timestamp_idx" ON "unmet_demand_requests" USING btree ("requested_timestamp");--> statement-breakpoint
CREATE INDEX "unmet_demand_product_time_idx" ON "unmet_demand_requests" USING btree ("product_id","requested_timestamp");--> statement-breakpoint
CREATE INDEX "unmet_demand_branch_time_idx" ON "unmet_demand_requests" USING btree ("branch_id","requested_timestamp");--> statement-breakpoint
CREATE INDEX "unmet_demand_reason_idx" ON "unmet_demand_requests" USING btree ("unavailability_reason");--> statement-breakpoint
CREATE INDEX "unmet_demand_dedupe_idx" ON "unmet_demand_requests" USING btree ("dedupe_fingerprint","requested_timestamp");--> statement-breakpoint
CREATE INDEX "users_company_idx" ON "users" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "users_branch_idx" ON "users" USING btree ("branch_id");--> statement-breakpoint
CREATE INDEX "users_email_idx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "users_firebase_uid_idx" ON "users" USING btree ("firebase_uid");--> statement-breakpoint
CREATE UNIQUE INDEX "work_orders_number_idx" ON "work_orders" USING btree ("company_id","order_number");