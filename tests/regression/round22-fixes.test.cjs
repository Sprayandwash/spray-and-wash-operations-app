const test=require('node:test');const assert=require('node:assert/strict');const fs=require('fs');const path=require('path');
const sw=fs.readFileSync(path.join(__dirname,'..','..','service-worker.js'),'utf8');

test('REG-210: tapping a push notification opens the app, not the site root',()=>{
  const block=sw.slice(sw.indexOf("addEventListener('notificationclick'"));
  assert.match(block,/new URL\(event\.notification\.data\?\.url \|\| '\.\/', self\.registration\.scope\)/);
  assert.doesNotMatch(block,/self\.location\.origin/);
  assert.match(block,/client\.url\.startsWith\(self\.registration\.scope\)/);
});

test('REG-210: the service worker cache name was bumped so phones pick up the fix',()=>{
  assert.match(sw,/const CACHE_NAME = 'spray-wash-operations-v4-0-112';/);
});

const ops=fs.readFileSync(path.join(__dirname,'..','..','operations-v4.js'),'utf8');
const push=fs.readFileSync(path.join(__dirname,'..','..','supabase','functions','notification-scheduler','push.ts'),'utf8');
const emp=fs.readFileSync(path.join(__dirname,'..','..','supabase','functions','employee-notifications','index.ts'),'utf8');
const mig=fs.readFileSync(path.join(__dirname,'..','..','supabase','migrations','20261119_vehicle_holders_and_reminders.sql'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'..','..','index.html'),'utf8');

test('REG-211: a tapped push opens the item that produced it, only where the role can open it',()=>{
  assert.match(sw,/postMessage\(\{ type: 'spray-wash-open'/);
  const fn=ops.slice(ops.indexOf('function applyPushOpen'),ops.indexOf('async function loadVehicleHolders'));
  assert.match(fn,/kind==='task'[^\n]*canAccessSharedTasks\(\)/);
  assert.match(fn,/kind==='vehicle-check'[^\n]*canUseVehicleChecks\(\)/);
  assert.doesNotMatch(fn,/scrollTo|scrollIntoView/);
  assert.match(push,/open=task&id=/);
  assert.match(push,/open=vehicle-check&id=/);
  assert.match(emp,/open=task&id=/);
});

test('REG-212: vehicle-check reminders go only to the vehicle holder, from day 14, then daily until a check is done',()=>{
  assert.match(mig,/vehicle_id uuid primary key/);
  assert.match(mig,/user_id uuid not null unique/);
  assert.match(mig,/vehicle_check_due/);
  assert.match(push,/p\.date<addDays\(base,14\)/);
  assert.match(push,/vehicle-check:\$\{v\.id\}:\$\{h\.user_id\}:\$\{p\.date\}/);
  assert.match(push,/ck\.inspection_date>base/);
  assert.match(push,/h\?\.user_id!==n\.recipient_user_id/);
});

test('REG-213: choosing a vehicle already held is refused with the holder named; Admin can reassign freely',()=>{
  assert.match(mig,/This vehicle is already held by %/);
  assert.match(mig,/create or replace function public\.admin_set_vehicle_holder/);
  assert.match(mig,/spray_wash_has_role\(array\['Admin'\]\)/);
  assert.match(ops,/No Vehicle Assigned/);
  assert.match(html,/id="myVehiclePanel"/);
  assert.match(ops,/data-ops-vehicle-holder/);
});

test('REG-214: maintenance tasks always go to the Maintenance manager; the manual task form has no person field',()=>{
  assert.doesNotMatch(ops,/opsManualAssignee/);
  assert.match(ops,/assigned_role: 'Maintenance manager'/);
});

test('REG-215: Vehicle drivers is the last section under Users & Permissions',()=>{
  const users=ops.slice(ops.indexOf('<h3>Users & Permissions</h3>'),ops.indexOf('function bindRenderedEvents'));
  const iDrivers=users.indexOf('admin-vehicle-holders'),iCurrent=users.indexOf('admin-current-users');
  assert.ok(iCurrent>-1&&iDrivers>iCurrent,'Vehicle drivers must come after Current Users');
  assert.ok(users.slice(iDrivers).indexOf('data-ops-keep-open')<0||users.slice(iDrivers+10).indexOf('data-ops-keep-open')<0);
});

test('REG-216: "Hoses & Reels" is a sub-asset type with no oil fields',()=>{
  assert.match(ops,/'Hoses & Reels':'HSR'/);
  assert.match(ops,/<option value="Hoses & Reels"/);
  assert.match(ops,/data-machinery-types="Engine,Gearbox,Pump"/);
  assert.match(ops,/oil_grade:noOilType\(type\)\?null/);
  const mig2=fs.readFileSync(path.join(__dirname,'..','..','supabase','migrations','20261120_machinery_type_hoses_reels.sql'),'utf8');
  assert.match(mig2,/'Hoses & Reels'/);
});

test('REG-217: a task opens by tapping its row (no Open button) and closes by tapping it again',()=>{
  assert.match(ops,/data-ops-open-task-row=/);
  assert.doesNotMatch(ops,/data-ops-open-task="/);
  assert.doesNotMatch(ops,/<th>Actions<\/th><\/tr>\$\{rows\.map\(t=>`<tr class="ops-task-row/);
  assert.match(ops,/state\.openTaskId = String\(state\.openTaskId\)===String\(b\.dataset\.opsOpenTaskRow\) \? ''/);
});

test('REG-218: on phones each task is a stacked card, not a wide table',()=>{
  assert.match(ops,/@media\(max-width:720px\)\{\s*table\.ops-table\.ops-tasks-table\{min-width:0;display:block/);
  assert.match(ops,/td\[data-label\]::before\{content:attr\(data-label\)/);
});

test('REG-219: automatic training tasks are information only with a button to the training record',()=>{
  assert.match(ops,/function trainingTaskAuto\(t\)/);
  assert.match(ops,/trainingTaskAuto\(t\)\?trainingTaskPanelHtml\(t\)/);
  assert.match(ops,/Add training record/);
  assert.match(ops,/Update training record/);
  assert.match(ops,/if\(trainingTaskAuto\(task\)\) return alert\('Training tasks close by themselves/);
  const panel=ops.slice(ops.indexOf('function trainingTaskPanelHtml'),ops.indexOf('async function goToTrainingForTask'));
  assert.doesNotMatch(panel,/opsTaskStatus|Save task update/);
  assert.match(ops,/canUseTraining\(\)\?`<button[^`]*data-ops-training-task/);
});

test('REG-220: Hoses & Reels records unloader make/model, swivel make/model and swivel seal kit part number',()=>{
  const m=fs.readFileSync(path.join(__dirname,'..','..','supabase','migrations','20261120b_hoses_reels_fields.sql'),'utf8');
  for(const c of ['unloader_make_model','swivel_make_model','swivel_seal_kit_part_number']){ assert.match(m,new RegExp(c)); }
  for(const c of ['swivel_make_model','swivel_seal_kit_part_number']) assert.match(ops,new RegExp(c));
  assert.match(ops,/data-machinery-types="Hoses & Reels"/);
  assert.match(ops,/if\(type==='Hoses & Reels'\) Object\.assign\(row,/);
});

test('REG-221: Hoses & Reels hides Make/model and Serial number; the training task shows no explanatory note',()=>{
  assert.match(ops,/data-machinery-types="Engine,Gearbox,Pump"><div class="ops-form">\s*<label>Make\/model/);
  const panel=ops.slice(ops.indexOf('function trainingTaskPanelHtml'),ops.indexOf('async function goToTrainingForTask'));
  assert.doesNotMatch(panel,/This task is for information/);
});

test('REG-222: Hoses & Reels has three as-required maintenance items (no interval)',()=>{
  for(const n of ['Service swivel','Replace hose']) assert.match(ops,new RegExp("machineryType:'Hoses & Reels', name:'"+n+"'"));
  assert.match(ops,/category === 'hoses & reels'\) return type === 'Hoses & Reels'/);
  const m=fs.readFileSync(path.join(__dirname,'..','..','supabase','migrations','20261120c_hoses_reels_maintenance_items.sql'),'utf8');
  assert.match(m,/null, 'Basic'/);
  for(const n of ['Service unloader valve','Service swivel','Replace hose']) assert.match(m,new RegExp(n));
});

test('REG-223: Unloader valve is its own sub-asset type and the unloader moved off Hoses & Reels',()=>{
  assert.match(ops,/'Unloader valve':'UNL'/);
  assert.match(ops,/<option value="Unloader valve"/);
  assert.match(ops,/data-machinery-types="Unloader valve"/);
  assert.match(ops,/machineryType:'Unloader valve', name:'Service unloader valve'/);
  assert.doesNotMatch(ops,/machineryType:'Hoses & Reels', name:'Service unloader valve'/);
  assert.doesNotMatch(ops,/id="opsMachineryUnloader"/);
  assert.match(ops,/category === 'unloader valve'\) return type === 'Unloader valve'/);
  const m=fs.readFileSync(path.join(__dirname,'..','..','supabase','migrations','20261221_unloader_valve_type.sql'),'utf8');
  assert.match(m,/'Unloader valve'/); assert.match(m,/unloader_service_kit_part_number/);
});

test('REG-224: adding a sub-asset offers a "Copy details from" list of existing sub-assets of the chosen type, never automatic',()=>{
  assert.match(ops,/id="opsMachineryCopyFrom"/);
  assert.match(ops,/function machineryCopyCandidates\(type\)/);
  assert.match(ops,/byId\('opsMachineryCopyFrom'\)\?\.addEventListener\('change',applyMachineryCopy\)/);
  const fields=ops.slice(ops.indexOf('const MACHINERY_COPY_FIELDS'),ops.indexOf('function machineryCopyCandidates'));
  assert.doesNotMatch(fields,/serial_number|photo|assigned_vehicle_id|mounting_side/);
});

test('REG-225: filter panels fit a phone screen',()=>{
  const idx=fs.readFileSync(path.join(__dirname,'..','..','index.html'),'utf8');
  assert.match(idx,/\.registerFilterGrid\{[^}]*minmax\(min\(180px,100%\),1fr\)/);
  assert.match(idx,/\.registerFilterGrid select[^}]*min-width:0/);
});

test('REG-226: Add Maintenance Item lists only items that apply to the chosen asset type',()=>{
  assert.match(ops,/function plannedMaintenanceItemChoices\(target\)/);
  assert.match(ops,/id="opsPlannedMaintenanceItem"/);
  assert.match(ops,/byId\('opsPlannedMaintenanceTarget'\)\?\.addEventListener\('change', updatePlannedMaintenanceItemOptions\)/);
  assert.match(ops,/item\.machineryType===type/);
});

test('REG-227: password boxes have Show; Create staff account has Generate, Copy and Copy sign-in details; Training manager can be created',()=>{
  const idx=fs.readFileSync(path.join(__dirname,'..','..','index.html'),'utf8');
  assert.match(idx,/id="loginPasswordShow"/);
  for(const id of ['opsFirstPassword','opsFirstPasswordConfirm','opsAccountTempPassword']) assert.match(ops,new RegExp("passwordShowHtml\\('"+id+"'"));
  for(const a of ['data-ops-generate-password','data-ops-copy-password','data-ops-copy-signin-details']) assert.match(ops,new RegExp(a));
  assert.match(ops,/crypto\.getRandomValues/);
  const alphabet=ops.match(/const chars='([^']+)';\n\s*const out=\[\]/)[1];
  assert.doesNotMatch(alphabet,/[0O1lI]/);
  const fn=fs.readFileSync(path.join(__dirname,'..','..','supabase','functions','account-admin','index.ts'),'utf8');
  assert.match(fn,/allowedRoles=\[[^\]]*'Training manager'/);
});

test('REG-228: My Training lists external courses first then internal, each in catalogue order, and shows each course on two lines on a phone',()=>{
  const fn=ops.slice(ops.indexOf('function myTrainingHtml'),ops.indexOf('function trainingDashboardHtml'));
  assert.match(fn,/trainingSortCourses\(mine\.filter\(c => !trainingIsInternalCourse\(c\)\)\)\.concat\(trainingSortCourses\(mine\.filter\(c => trainingIsInternalCourse\(c\)\)\)\)/);
  assert.doesNotMatch(fn,/localeCompare/);
  assert.match(ops,/ops-training-course ops-training-course-mine/);
  assert.match(ops,/details\.ops-training-course-mine>summary \.ops-training-course-badges \{ flex:1 1 100%/);
});
