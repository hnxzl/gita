
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "actions": {
                  Row: {
                    "assigned_to": string | null,"campaign_id": string,"completed_at": string | null,"created_at": string,"creator_campaign_id": string | null,"creator_id": string,"decision": string | null,"due_date": string | null,"id": string,"notes": string | null,"stage": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"campaign_id": string,"completed_at"?: string | null,"created_at"?: string,"creator_campaign_id"?: string | null,"creator_id": string,"decision"?: string | null,"due_date"?: string | null,"id"?: string,"notes"?: string | null,"stage"?: string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string | null,"campaign_id"?: string,"completed_at"?: string | null,"created_at"?: string,"creator_campaign_id"?: string | null,"creator_id"?: string,"decision"?: string | null,"due_date"?: string | null,"id"?: string,"notes"?: string | null,"stage"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "actions_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "actions_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "actions_creator_campaign_id_fkey"
      columns: ["creator_campaign_id"]
isOneToOne: false
      referencedRelation: "creator_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "actions_creator_id_fkey"
      columns: ["creator_id"]
isOneToOne: false
      referencedRelation: "creators"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"changed_by": string | null,"created_at": string,"id": string,"new_data": Json | null,"old_data": Json | null,"record_id": string,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"changed_by"?: string | null,"created_at"?: string,"id"?: string,"new_data"?: Json | null,"old_data"?: Json | null,"record_id": string,"table_name": string
                  }
                  Update: {
                    "action"?: string,"changed_by"?: string | null,"created_at"?: string,"id"?: string,"new_data"?: Json | null,"old_data"?: Json | null,"record_id"?: string,"table_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"budgets": {
                  Row: {
                    "allocated": number,"campaign_id": string,"committed": number | null,"created_at": string,"id": string,"notes": string | null,"period_end": string,"period_start": string,"spent": number | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allocated": number,"campaign_id": string,"committed"?: number | null,"created_at"?: string,"id"?: string,"notes"?: string | null,"period_end": string,"period_start": string,"spent"?: number | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "allocated"?: number,"campaign_id"?: string,"committed"?: number | null,"created_at"?: string,"id"?: string,"notes"?: string | null,"period_end"?: string,"period_start"?: string,"spent"?: number | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "budgets_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    }
                  ]
                },"campaigns": {
                  Row: {
                    "created_at": string,"description": string | null,"end_date": string,"id": string,"name": string,"owner_id": string | null,"platform": string | null,"reward_budget": number | null,"reward_rule": string | null,"reward_type": string,"sample_product": string | null,"sample_value_per_creator": number | null,"start_date": string,"status": string,"target_creators": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"end_date": string,"id"?: string,"name": string,"owner_id"?: string | null,"platform"?: string | null,"reward_budget"?: number | null,"reward_rule"?: string | null,"reward_type"?: string,"sample_product"?: string | null,"sample_value_per_creator"?: number | null,"start_date": string,"status"?: string,"target_creators"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"end_date"?: string,"id"?: string,"name"?: string,"owner_id"?: string | null,"platform"?: string | null,"reward_budget"?: number | null,"reward_rule"?: string | null,"reward_type"?: string,"sample_product"?: string | null,"sample_value_per_creator"?: number | null,"start_date"?: string,"status"?: string,"target_creators"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaigns_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"content_items": {
                  Row: {
                    "campaign_id": string | null,"commission": number | null,"commission_rate": number | null,"content_type": string,"content_url": string,"created_at": string,"creator_campaign_id": string | null,"creator_id": string,"gmv": number | null,"id": string,"notes": string | null,"posted_at": string | null,"qualified_status": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_id"?: string | null,"commission"?: number | null,"commission_rate"?: number | null,"content_type": string,"content_url": string,"created_at"?: string,"creator_campaign_id"?: string | null,"creator_id": string,"gmv"?: number | null,"id"?: string,"notes"?: string | null,"posted_at"?: string | null,"qualified_status"?: string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "campaign_id"?: string | null,"commission"?: number | null,"commission_rate"?: number | null,"content_type"?: string,"content_url"?: string,"created_at"?: string,"creator_campaign_id"?: string | null,"creator_id"?: string,"gmv"?: number | null,"id"?: string,"notes"?: string | null,"posted_at"?: string | null,"qualified_status"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "content_items_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "content_items_creator_campaign_id_fkey"
      columns: ["creator_campaign_id"]
isOneToOne: false
      referencedRelation: "creator_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "content_items_creator_id_fkey"
      columns: ["creator_id"]
isOneToOne: false
      referencedRelation: "creators"
      referencedColumns: ["id"]
    }
                  ]
                },"creator_campaigns": {
                  Row: {
                    "campaign_id": string,"created_at": string,"creator_id": string,"id": string,"joined_at": string,"reward_budget": number | null,"reward_rule": string | null,"reward_type": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_id": string,"created_at"?: string,"creator_id": string,"id"?: string,"joined_at"?: string,"reward_budget"?: number | null,"reward_rule"?: string | null,"reward_type"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "campaign_id"?: string,"created_at"?: string,"creator_id"?: string,"id"?: string,"joined_at"?: string,"reward_budget"?: number | null,"reward_rule"?: string | null,"reward_type"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "creator_campaigns_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "creator_campaigns_creator_id_fkey"
      columns: ["creator_id"]
isOneToOne: false
      referencedRelation: "creators"
      referencedColumns: ["id"]
    }
                  ]
                },"creator_identity_links": {
                  Row: {
                    "created_at": string,"id": string,"linked_creator_id": string,"match_confidence": number | null,"match_fields": (string)[] | null,"primary_creator_id": string,"resolved_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"linked_creator_id": string,"match_confidence"?: number | null,"match_fields"?: (string)[] | null,"primary_creator_id": string,"resolved_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"linked_creator_id"?: string,"match_confidence"?: number | null,"match_fields"?: (string)[] | null,"primary_creator_id"?: string,"resolved_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "creator_identity_links_linked_creator_id_fkey"
      columns: ["linked_creator_id"]
isOneToOne: false
      referencedRelation: "creators"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "creator_identity_links_primary_creator_id_fkey"
      columns: ["primary_creator_id"]
isOneToOne: false
      referencedRelation: "creators"
      referencedColumns: ["id"]
    }
                  ]
                },"creators": {
                  Row: {
                    "archived_at": string | null,"city": string | null,"collaboration_status": string,"created_at": string,"display_name": string | null,"email": string | null,"external_creator_id": string,"id": string,"legacy_affiliate_id": string | null,"lifecycle": string,"niche": string | null,"notes": string | null,"pic_id": string | null,"platform": string,"profile_url": string | null,"sample_cogs_total": number | null,"sample_items_count": number | null,"source": string,"tier": string | null,"total_commission": number | null,"total_content": number | null,"total_gmv": number | null,"total_orders": number | null,"updated_at": string,"username": string,"username_normalized": string,"whatsapp": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"city"?: string | null,"collaboration_status"?: string,"created_at"?: string,"display_name"?: string | null,"email"?: string | null,"external_creator_id": string,"id"?: string,"legacy_affiliate_id"?: string | null,"lifecycle"?: string,"niche"?: string | null,"notes"?: string | null,"pic_id"?: string | null,"platform": string,"profile_url"?: string | null,"sample_cogs_total"?: number | null,"sample_items_count"?: number | null,"source"?: string,"tier"?: string | null,"total_commission"?: number | null,"total_content"?: number | null,"total_gmv"?: number | null,"total_orders"?: number | null,"updated_at"?: string,"username": string,"username_normalized": string,"whatsapp"?: string | null
                  }
                  Update: {
                    "archived_at"?: string | null,"city"?: string | null,"collaboration_status"?: string,"created_at"?: string,"display_name"?: string | null,"email"?: string | null,"external_creator_id"?: string,"id"?: string,"legacy_affiliate_id"?: string | null,"lifecycle"?: string,"niche"?: string | null,"notes"?: string | null,"pic_id"?: string | null,"platform"?: string,"profile_url"?: string | null,"sample_cogs_total"?: number | null,"sample_items_count"?: number | null,"source"?: string,"tier"?: string | null,"total_commission"?: number | null,"total_content"?: number | null,"total_gmv"?: number | null,"total_orders"?: number | null,"updated_at"?: string,"username"?: string,"username_normalized"?: string,"whatsapp"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "creators_pic_id_fkey"
      columns: ["pic_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"handovers": {
                  Row: {
                    "campaign_id": string | null,"completed_at": string | null,"content_items_count": number | null,"created_at": string,"created_by": string | null,"creator_id": string,"due_date": string | null,"handover_type": string,"id": string,"notes": string | null,"performance_contents": number | null,"performance_gmv": number | null,"performance_orders": number | null,"performance_views": number | null,"pic_id": string | null,"qualification_deadline": string | null,"qualification_notes": string | null,"qualification_status": string | null,"sample_items_count": number | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_id"?: string | null,"completed_at"?: string | null,"content_items_count"?: number | null,"created_at"?: string,"created_by"?: string | null,"creator_id": string,"due_date"?: string | null,"handover_type": string,"id"?: string,"notes"?: string | null,"performance_contents"?: number | null,"performance_gmv"?: number | null,"performance_orders"?: number | null,"performance_views"?: number | null,"pic_id"?: string | null,"qualification_deadline"?: string | null,"qualification_notes"?: string | null,"qualification_status"?: string | null,"sample_items_count"?: number | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "campaign_id"?: string | null,"completed_at"?: string | null,"content_items_count"?: number | null,"created_at"?: string,"created_by"?: string | null,"creator_id"?: string,"due_date"?: string | null,"handover_type"?: string,"id"?: string,"notes"?: string | null,"performance_contents"?: number | null,"performance_gmv"?: number | null,"performance_orders"?: number | null,"performance_views"?: number | null,"pic_id"?: string | null,"qualification_deadline"?: string | null,"qualification_notes"?: string | null,"qualification_status"?: string | null,"sample_items_count"?: number | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "handovers_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "handovers_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "handovers_creator_id_fkey"
      columns: ["creator_id"]
isOneToOne: false
      referencedRelation: "creators"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "handovers_pic_id_fkey"
      columns: ["pic_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"import_rows": {
                  Row: {
                    "created_at": string,"error_message": string | null,"id": string,"import_run_id": string,"parsed_data": Json | null,"raw_data": NonNullable<Json>,"row_number": number,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"error_message"?: string | null,"id"?: string,"import_run_id": string,"parsed_data"?: Json | null,"raw_data": NonNullable<Json>,"row_number": number,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"error_message"?: string | null,"id"?: string,"import_run_id"?: string,"parsed_data"?: Json | null,"raw_data"?: NonNullable<Json>,"row_number"?: number,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "import_rows_import_run_id_fkey"
      columns: ["import_run_id"]
isOneToOne: false
      referencedRelation: "import_runs"
      referencedColumns: ["id"]
    }
                  ]
                },"import_runs": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"error_log": Json | null,"failed_rows": number | null,"file_name": string,"file_size": number | null,"id": string,"import_type": string,"imported_by": string | null,"started_at": string | null,"status": string,"success_rows": number | null,"total_rows": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"error_log"?: Json | null,"failed_rows"?: number | null,"file_name": string,"file_size"?: number | null,"id"?: string,"import_type": string,"imported_by"?: string | null,"started_at"?: string | null,"status"?: string,"success_rows"?: number | null,"total_rows"?: number | null
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"error_log"?: Json | null,"failed_rows"?: number | null,"file_name"?: string,"file_size"?: number | null,"id"?: string,"import_type"?: string,"imported_by"?: string | null,"started_at"?: string | null,"status"?: string,"success_rows"?: number | null,"total_rows"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "import_runs_imported_by_fkey"
      columns: ["imported_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"kpi_definitions": {
                  Row: {
                    "created_at": string,"description": string | null,"formula": string | null,"id": string,"is_active": boolean | null,"name": string,"period_type": string,"target_value": number | null,"unit": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"formula"?: string | null,"id"?: string,"is_active"?: boolean | null,"name": string,"period_type"?: string,"target_value"?: number | null,"unit"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"formula"?: string | null,"id"?: string,"is_active"?: boolean | null,"name"?: string,"period_type"?: string,"target_value"?: number | null,"unit"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"kpi_results": {
                  Row: {
                    "actual_value": number | null,"created_at": string,"id": string,"kpi_id": string,"notes": string | null,"period_end": string,"period_start": string,"status": string,"target_value": number | null,"updated_at": string,"variance": number | null,"variance_pct": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actual_value"?: number | null,"created_at"?: string,"id"?: string,"kpi_id": string,"notes"?: string | null,"period_end": string,"period_start": string,"status"?: string,"target_value"?: number | null,"updated_at"?: string,"variance"?: number | null,"variance_pct"?: number | null
                  }
                  Update: {
                    "actual_value"?: number | null,"created_at"?: string,"id"?: string,"kpi_id"?: string,"notes"?: string | null,"period_end"?: string,"period_start"?: string,"status"?: string,"target_value"?: number | null,"updated_at"?: string,"variance"?: number | null,"variance_pct"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "kpi_results_kpi_id_fkey"
      columns: ["kpi_id"]
isOneToOne: false
      referencedRelation: "kpi_definitions"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_due": number,"approved_at": string | null,"campaign_id": string,"created_at": string,"creator_campaign_id": string | null,"creator_id": string,"due_date": string,"finance_reference": string | null,"id": string,"notes": string | null,"paid_at": string | null,"payment_status": string,"reward_sow": string | null,"submitted_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_due": number,"approved_at"?: string | null,"campaign_id": string,"created_at"?: string,"creator_campaign_id"?: string | null,"creator_id": string,"due_date": string,"finance_reference"?: string | null,"id"?: string,"notes"?: string | null,"paid_at"?: string | null,"payment_status"?: string,"reward_sow"?: string | null,"submitted_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount_due"?: number,"approved_at"?: string | null,"campaign_id"?: string,"created_at"?: string,"creator_campaign_id"?: string | null,"creator_id"?: string,"due_date"?: string,"finance_reference"?: string | null,"id"?: string,"notes"?: string | null,"paid_at"?: string | null,"payment_status"?: string,"reward_sow"?: string | null,"submitted_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_creator_campaign_id_fkey"
      columns: ["creator_campaign_id"]
isOneToOne: false
      referencedRelation: "creator_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_creator_id_fkey"
      columns: ["creator_id"]
isOneToOne: false
      referencedRelation: "creators"
      referencedColumns: ["id"]
    }
                  ]
                },"performance_creator_period": {
                  Row: {
                    "campaign_id": string | null,"commission": number | null,"content_count": number | null,"creator_id": string,"gmv": number | null,"id": string,"orders": number | null,"period": string,"sample_cogs": number | null,"sample_count": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_id"?: string | null,"commission"?: number | null,"content_count"?: number | null,"creator_id": string,"gmv"?: number | null,"id"?: string,"orders"?: number | null,"period": string,"sample_cogs"?: number | null,"sample_count"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "campaign_id"?: string | null,"commission"?: number | null,"content_count"?: number | null,"creator_id"?: string,"gmv"?: number | null,"id"?: string,"orders"?: number | null,"period"?: string,"sample_cogs"?: number | null,"sample_count"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "performance_creator_period_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "performance_creator_period_creator_id_fkey"
      columns: ["creator_id"]
isOneToOne: false
      referencedRelation: "creators"
      referencedColumns: ["id"]
    }
                  ]
                },"performance_raw": {
                  Row: {
                    "campaign_id": string | null,"commission": number | null,"content_count": number | null,"created_at": string,"creator_id": string,"gmv": number | null,"id": string,"orders": number | null,"period": string,"platform": string | null,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_id"?: string | null,"commission"?: number | null,"content_count"?: number | null,"created_at"?: string,"creator_id": string,"gmv"?: number | null,"id"?: string,"orders"?: number | null,"period": string,"platform"?: string | null,"source"?: string
                  }
                  Update: {
                    "campaign_id"?: string | null,"commission"?: number | null,"content_count"?: number | null,"created_at"?: string,"creator_id"?: string,"gmv"?: number | null,"id"?: string,"orders"?: number | null,"period"?: string,"platform"?: string | null,"source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "performance_raw_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "performance_raw_creator_id_fkey"
      columns: ["creator_id"]
isOneToOne: false
      referencedRelation: "creators"
      referencedColumns: ["id"]
    }
                  ]
                },"product_cogs_mappings": {
                  Row: {
                    "cogs_per_unit": number,"created_at": string,"id": string,"last_synced_at": string | null,"normalized_alias": string,"product_alias": string,"source": string,"status": string,"unit_type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cogs_per_unit": number,"created_at"?: string,"id"?: string,"last_synced_at"?: string | null,"normalized_alias": string,"product_alias": string,"source"?: string,"status"?: string,"unit_type"?: string,"updated_at"?: string
                  }
                  Update: {
                    "cogs_per_unit"?: number,"created_at"?: string,"id"?: string,"last_synced_at"?: string | null,"normalized_alias"?: string,"product_alias"?: string,"source"?: string,"status"?: string,"unit_type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"product_sales_lines": {
                  Row: {
                    "campaign_id": string | null,"cogs_status": string,"cogs_unit_snapshot": number | null,"created_at": string,"creator_id": string,"id": string,"line_cogs": number | null,"line_total": number | null,"mapping_id": string | null,"normalized_alias": string,"product_alias": string,"quantity": number,"sale_date": string,"source": string,"unit_price": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_id"?: string | null,"cogs_status"?: string,"cogs_unit_snapshot"?: number | null,"created_at"?: string,"creator_id": string,"id"?: string,"line_cogs"?: number | null,"line_total"?: number | null,"mapping_id"?: string | null,"normalized_alias": string,"product_alias": string,"quantity"?: number,"sale_date": string,"source"?: string,"unit_price"?: number | null
                  }
                  Update: {
                    "campaign_id"?: string | null,"cogs_status"?: string,"cogs_unit_snapshot"?: number | null,"created_at"?: string,"creator_id"?: string,"id"?: string,"line_cogs"?: number | null,"line_total"?: number | null,"mapping_id"?: string | null,"normalized_alias"?: string,"product_alias"?: string,"quantity"?: number,"sale_date"?: string,"source"?: string,"unit_price"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_sales_lines_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_sales_lines_creator_id_fkey"
      columns: ["creator_id"]
isOneToOne: false
      referencedRelation: "creators"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_sales_lines_mapping_id_fkey"
      columns: ["mapping_id"]
isOneToOne: false
      referencedRelation: "product_cogs_mappings"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"display_name": string | null,"email": string,"id": string,"is_active": boolean,"pic_code": string | null,"role": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"display_name"?: string | null,"email": string,"id": string,"is_active"?: boolean,"pic_code"?: string | null,"role"?: string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"display_name"?: string | null,"email"?: string,"id"?: string,"is_active"?: boolean,"pic_code"?: string | null,"role"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"sample_items": {
                  Row: {
                    "campaign_id": string | null,"cogs_mapping_id": string | null,"cogs_status": string,"cogs_unit_snapshot": number | null,"created_at": string,"creator_id": string,"id": string,"normalized_alias": string,"notes": string | null,"pic_id": string | null,"product_alias": string,"quantity": number,"received_at": string | null,"sample_cogs": number | null,"sample_status": string,"shipped_at": string | null,"shipping_cost": number | null,"tracking_number": string | null,"unit_value": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_id"?: string | null,"cogs_mapping_id"?: string | null,"cogs_status"?: string,"cogs_unit_snapshot"?: number | null,"created_at"?: string,"creator_id": string,"id"?: string,"normalized_alias": string,"notes"?: string | null,"pic_id"?: string | null,"product_alias": string,"quantity"?: number,"received_at"?: string | null,"sample_cogs"?: number | null,"sample_status"?: string,"shipped_at"?: string | null,"shipping_cost"?: number | null,"tracking_number"?: string | null,"unit_value"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "campaign_id"?: string | null,"cogs_mapping_id"?: string | null,"cogs_status"?: string,"cogs_unit_snapshot"?: number | null,"created_at"?: string,"creator_id"?: string,"id"?: string,"normalized_alias"?: string,"notes"?: string | null,"pic_id"?: string | null,"product_alias"?: string,"quantity"?: number,"received_at"?: string | null,"sample_cogs"?: number | null,"sample_status"?: string,"shipped_at"?: string | null,"shipping_cost"?: number | null,"tracking_number"?: string | null,"unit_value"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sample_items_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sample_items_cogs_mapping_id_fkey"
      columns: ["cogs_mapping_id"]
isOneToOne: false
      referencedRelation: "product_cogs_mappings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sample_items_creator_id_fkey"
      columns: ["creator_id"]
isOneToOne: false
      referencedRelation: "creators"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sample_items_pic_id_fkey"
      columns: ["pic_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"workbook_import_rows": {
                  Row: {
                    "created_at": string,"id": string,"import_id": string,"quality_flags": (string)[],"row_data": NonNullable<Json>,"row_hash": string,"sheet_name": string,"source_row": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"import_id": string,"quality_flags"?: (string)[],"row_data": NonNullable<Json>,"row_hash": string,"sheet_name": string,"source_row": number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"import_id"?: string,"quality_flags"?: (string)[],"row_data"?: NonNullable<Json>,"row_hash"?: string,"sheet_name"?: string,"source_row"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "workbook_import_rows_import_id_fkey"
      columns: ["import_id"]
isOneToOne: false
      referencedRelation: "workbook_imports"
      referencedColumns: ["id"]
    }
                  ]
                },"workbook_imports": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"duplicate_candidate_count": number,"error_message": string | null,"file_name": string,"file_sha256": string,"file_size_bytes": number,"formula_cell_count": number,"id": string,"imported_by": string,"sheet_count": number,"sheet_summary": NonNullable<Json>,"source_row_count": number,"staged_row_count": number,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"duplicate_candidate_count"?: number,"error_message"?: string | null,"file_name": string,"file_sha256": string,"file_size_bytes": number,"formula_cell_count"?: number,"id"?: string,"imported_by": string,"sheet_count"?: number,"sheet_summary"?: NonNullable<Json>,"source_row_count"?: number,"staged_row_count"?: number,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"duplicate_candidate_count"?: number,"error_message"?: string | null,"file_name"?: string,"file_sha256"?: string,"file_size_bytes"?: number,"formula_cell_count"?: number,"id"?: string,"imported_by"?: string,"sheet_count"?: number,"sheet_summary"?: NonNullable<Json>,"source_row_count"?: number,"staged_row_count"?: number,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workbook_imports_imported_by_fkey"
      columns: ["imported_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "get_current_user_role":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"is_active_user":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_finance":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_leader_or_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_pic_or_above":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
