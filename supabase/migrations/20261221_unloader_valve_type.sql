-- Adds the "Unloader valve" sub-asset (machinery) type, and moves the unloader off Hoses & Reels.
-- Widens an existing check, adds one nullable column, and re-files one maintenance item. No sub-asset data is deleted.
alter table public.operations_washing_equipment drop constraint if exists operations_machinery_type_check;
alter table public.operations_washing_equipment add constraint operations_machinery_type_check
  check (machinery_type is null or machinery_type = any (array['Engine','Gearbox','Pump','Hoses & Reels','Unloader valve']));
alter table public.operations_washing_equipment add column if not exists unloader_service_kit_part_number text;

-- Move the "Service unloader valve" as-required item from Hoses & Reels to Unloader valve.
update public.operations_maintenance_procedures
   set name = 'PM - Unloader valve - Service unloader valve', category = 'Unloader valve'
 where name = 'PM - Hoses & Reels - Service unloader valve'
   and not exists (select 1 from public.operations_maintenance_procedures x where x.name = 'PM - Unloader valve - Service unloader valve');
insert into public.operations_maintenance_procedures (name, category, target_type, description, frequency_days, skill_level, requires_signoff, is_active)
select 'PM - Unloader valve - Service unloader valve', 'Unloader valve', 'washing_equipment', 'Service unloader valve', null, 'Basic', false, true
where not exists (select 1 from public.operations_maintenance_procedures p where p.name = 'PM - Unloader valve - Service unloader valve');
