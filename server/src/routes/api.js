import {Router} from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import xlsx from 'xlsx';

import {User,ProjectModule,OperatorEntry,ProjectLeaderEntry,AccountsEntry,InvoiceSettings,LeaveRequest,Notification,ModuleWork,OvertimeRequest} from '../models/index.js';
import {auth,allow} from '../middleware/auth.js';
import {timeToFloat,floatToTime,SPECIAL_ACTIVITIES,performanceStatus,parseHHMM,dailyCapacitySummary} from '../utils/time.js';
import {buildInvoicePdf} from '../utils/invoicePdf.js';

const r=Router(), upload=multer({storage:multer.memoryStorage(),limits:{fileSize:8*1024*1024}});
const SHIFT_CAPACITY={GENERAL:8.5,FIRST:7.5,SECOND:7.5,SATURDAY:5};
const normalThresholdMinutes=(_date,shift)=>shift==='SATURDAY'?300:(shift==='GENERAL'?510:450);
const optionalNumber=(value,field)=>{
 if(value===undefined||value===null||String(value).trim()==='')return undefined;
 const number=Number(value);
 if(!Number.isFinite(number)){
  const error=new Error(`${field} must be a valid number`);
  error.status=400;
  throw error;
 }
 return number;
};

r.post('/auth/login',async(req,res)=>{
 const {emp_id,password}=req.body;
 const u=await User.findOne({emp_id,active:true});
 if(!u||!(await bcrypt.compare(password,u.password)))return res.status(401).json({message:'Invalid Employee ID or Password'});
 const token=jwt.sign({id:u._id,emp_id:u.emp_id,name:u.name,role:u.role,department:u.department,designation:u.designation||'',shift:u.shift||''},process.env.JWT_SECRET,{expiresIn:'12h'});
 res.json({token,user:{id:u._id,emp_id:u.emp_id,name:u.name,role:u.role,department:u.department,designation:u.designation||'',shift:u.shift||''}});
});

r.get('/auth/me',auth,async(req,res)=>{
 const user=await User.findById(req.user.id).select('-password').lean();
 res.json({user:user?{...user,id:user._id}:req.user});
});
r.use(auth);

r.get('/dashboard',async(req,res)=>{
 const [users,projects,entries,accounts]=await Promise.all([
  User.countDocuments(),
  ProjectModule.distinct('project_name'),
  OperatorEntry.countDocuments({status:{$ne:'DELETED'},deleted_time_log:'00:00'}),
  AccountsEntry.countDocuments()
 ]);
 res.json({users,projects:projects.length,entries,accounts,role:req.user.role});
});

r.get('/users',allow('Admin','Accounts'),async(req,res)=>res.json(await User.find().select('-password').sort({createdAt:-1})));

r.post('/users',allow('Admin'),async(req,res)=>{
 const {emp_id,name,department,role,password,date_of_birth,date_of_joining,blood_group,designation,monthly_salary,basic_salary,pan,bank_name,account_holder_name,account_number,ifsc_code,branch_name}=req.body;
 if(!emp_id||!name||!role||!password)return res.status(400).json({message:'Employee ID, name, role and password are required'});
 if(await User.exists({emp_id:String(emp_id).trim()}))return res.status(409).json({message:`Employee ID ${String(emp_id).trim()} already exists. Use Edit User to update it.`});
 try {
  const user=await User.create({emp_id:String(emp_id).trim(),name,department,role,date_of_birth,date_of_joining,blood_group,designation,monthly_salary:optionalNumber(monthly_salary,'Monthly salary'),basic_salary:optionalNumber(basic_salary,'Basic salary'),pan,bank_name,account_holder_name,account_number,ifsc_code,branch_name,payroll_enabled:['Employee','Project Leader'].includes(role),password:await bcrypt.hash(password,12)});
  res.status(201).json(user.toJSON());
 } catch(error) {
  if(error?.code===11000)return res.status(409).json({message:`Employee ID ${String(emp_id).trim()} already exists. Use Edit User to update it.`});
  throw error;
 }
});

r.put('/users/:id',allow('Admin'),async(req,res)=>{
 const data={...req.body};
 delete data.shift;
 for(const key of ['monthly_salary','basic_salary']) if(data[key]==='') delete data[key]; else if(data[key]!==undefined) data[key]=Number(data[key]);
 if(data.password)data.password=await bcrypt.hash(data.password,12);
 else delete data.password;
 res.json(await User.findByIdAndUpdate(req.params.id,data,{new:true}).select('-password'));
});

r.delete('/users/:id',allow('Admin'),async(req,res)=>{
 await User.findByIdAndDelete(req.params.id);
 res.json({message:'User deleted'});
});

// Project data used by Employee, Project Leader and Accounts screens.
r.get('/projects',async(req,res)=>{
 const [modules,dispatched,operatorRows]=await Promise.all([
  ProjectModule.find().sort({createdAt:-1,_id:-1}),
  AccountsEntry.distinct('project_name',{dispatched:/^YES$/i}),
  OperatorEntry.find({status:{$ne:'DELETED'},deleted_time_log:'00:00'}).select('project_name time_taken')
 ]);

 const grouped=new Map();

 for(const module of modules){
  const key=String(module.project_name||'').trim();
  if(!key)continue;

  if(!grouped.has(key))grouped.set(key,{
   project_name:key,
   start_date:module.start_date||'',
   estimated_hours:Number(module.total_estimated_hours||0),
   delivery_schedule:module.delivery_date||'',
   hours_taken:0,
   activities:[...(module.activities||[])]
  });

  const item=grouped.get(key);

  if(!item.start_date&&module.start_date)item.start_date=module.start_date;
  if(!item.delivery_schedule&&module.delivery_date)item.delivery_schedule=module.delivery_date;
  for(const activity of (module.activities||[])) if(activity&&!item.activities.includes(activity)) item.activities.push(activity);

  if(!item.estimated_hours&&Number(module.total_estimated_hours||0)>0){
   item.estimated_hours=Number(module.total_estimated_hours);
  }
 }

 for(const entry of operatorRows){
  const item=grouped.get(String(entry.project_name||'').trim());
  if(item)item.hours_taken+=timeToFloat(entry.time_taken||'00:00');
 }

 const projectDetails=[...grouped.values()].map(item=>({
  ...item,
  hours_difference:Math.abs(Number(item.estimated_hours||0)-Number(item.hours_taken||0))
 }));

 // Keep all imported modules for Projects page, but hide dispatched projects
 // from project-selection dropdowns.
 const dispatchedSet=new Set(dispatched.map(name=>String(name||'').trim().toLowerCase()));

 const availableModules=modules.filter(module=>
  !dispatchedSet.has(String(module.project_name||'').trim().toLowerCase())
 );

 res.json({modules,availableModules,dispatched,projectDetails});
});

r.delete('/projects/:id',allow('Admin'),async(req,res)=>{
 const deleted=await ProjectModule.findByIdAndDelete(req.params.id);
 if(!deleted)return res.status(404).json({message:'Project module not found'});
 res.json({message:'Project module deleted'});
});

r.post('/projects/import',allow('Admin','Project Leader'),upload.single('file'),async(req,res)=>{
 if(!req.file)return res.status(400).json({message:'Upload an Excel file'});

 const wb=xlsx.read(req.file.buffer,{type:'buffer',cellDates:true});
 const sheet=wb.Sheets[wb.SheetNames[0]];

 if(!sheet)return res.status(400).json({message:'The workbook has no worksheet'});

 const rows=xlsx.utils.sheet_to_json(sheet,{defval:'',raw:false});

 if(!rows.length)return res.status(400).json({message:'The first worksheet has no project rows'});

 const clean=v=>String(v??'').trim();
 const norm=s=>clean(s).toLowerCase().replace(/\s+/g,' ');
 const keys=Object.keys(rows[0]||{});
 const findKey=(wanted)=>keys.find(k=>norm(k)===norm(wanted));

 const projectKey=findKey('Project Name');
 const estimateKey=findKey('Estimated Time (hours)');
 const moduleKey=findKey('Module Number');
 const activityKey=findKey('Activities')||findKey('Activity');
 const deliveryKey=findKey('Delivery Date');
 const startKey=findKey('Start Date');

 const missing=[
  ['Project Name',projectKey],
  ['Estimated Time (hours)',estimateKey],
  ['Module Number',moduleKey],
  ['Delivery Date',deliveryKey]
 ].filter(x=>!x[1]).map(x=>x[0]);

 if(missing.length)return res.status(400).json({
  message:`Missing required Excel columns: ${missing.join(', ')}. Use the original VMS project-import format.`
 });

 const toHours=v=>{
  if(v===''||v===null||v===undefined)return 0;
  const n=Number(String(v).replace(/,/g,''));
  if(!Number.isFinite(n)||n<0)throw new Error(`Invalid estimated hours: ${v}`);
  return n;
 };

 const toDate=v=>{
  if(!v)return '';
  const d=new Date(v);
  return Number.isNaN(d.getTime())?clean(v).split(' ')[0]:d.toISOString().slice(0,10);
 };

 const toHHMM=n=>{
  const total=Math.round(n*60);
  return `${String(Math.floor(total/60)).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`;
 };

 const groups=new Map();

 for(const row of rows){
  const name=clean(row[projectKey]);
  if(!name)continue;
  if(!groups.has(name))groups.set(name,[]);
  groups.get(name).push(row);
 }

 let imported=0, projectsProcessed=0, skipped=0;

 for(const [project_name,group] of groups){
  projectsProcessed++;

  const overall=group.find(row=>/overall estimate/i.test(clean(row[moduleKey])));
  const moduleRows=group.filter(row=>
   clean(row[moduleKey])&&!/overall estimate|\btotal\b/i.test(clean(row[moduleKey]))
  );

  const moduleSum=moduleRows.reduce((sum,row)=>sum+toHours(row[estimateKey]),0);
  const totalEstimated=overall?toHours(overall[estimateKey]):moduleSum;

  const delivery=toDate(overall?.[deliveryKey]||group.map(r=>r[deliveryKey]).filter(Boolean).sort().at(-1));
  const start=toDate(overall?.[startKey]||(startKey?group.map(r=>r[startKey]).filter(Boolean).sort()[0]:''));

  for(const row of moduleRows){
   const rawModule=clean(row[moduleKey]);
   const model_no=rawModule.split('(')[0].trim();

   if(!model_no){skipped++;continue}

   const module_estimated_time=toHHMM(toHours(row[estimateKey]));

   const activityValue=activityKey?clean(row[activityKey]):'';
   const activities=activityValue?activityValue.split(/[,;|]/).map(clean).filter(Boolean):[];
   await ProjectModule.findOneAndUpdate(
    {project_name,model_no},
    {$set:{project_name,model_no,total_estimated_hours:totalEstimated,delivery_date:delivery,start_date:start,module_estimated_time},$addToSet:{activities:{$each:activities}}},
    {upsert:true,new:true,setDefaultsOnInsert:true}
   );

   imported++;
  }
 }

 if(!imported)return res.status(400).json({
  message:'No valid module rows found. Check Module Number and Estimated Time (hours).'
 });

 res.json({message:`Imported ${imported} modules across ${projectsProcessed} projects`,imported,projectsProcessed,skipped});
});

r.get('/module-works',allow('Employee','Project Leader','Admin'),async(req,res)=>{
 const filter=req.user.role==='Employee'?{user_id:req.user.id}:{};
 res.json(await ModuleWork.find(filter).sort({updatedAt:-1}));
});
r.post('/operator-entries',allow('Employee','Project Leader'),async(req,res)=>{
 const user=await User.findById(req.user.id);
 const {date,project_name,model_no,activity,time_taken,status,remarks,shift,confirm_shared_module}=req.body;
 const category=req.body.category==='OT'?'OT':req.body.category==='Sharing'?'Sharing':'Normal';

 if(!date||!project_name||((category==='OT'&&!req.body.requested_ot_hours)||(category!=='OT'&&!time_taken))){
  return res.status(400).json({message:category==='OT'?'Date, project and OT hours are required':'Date, project and normal time are required'});
 }
 if(category!=='OT'&&time_taken==='00:00')return res.status(400).json({message:'Normal time must be greater than 00:00'});

 if(category==='OT'){
  let requested;
  try { requested=parseHHMM(String(req.body.requested_ot_hours||time_taken||'00:00')); } catch(err) { return res.status(400).json({message:err.message}); }
  if(requested<=0)return res.status(400).json({message:'Enter overtime hours greater than 00:00.'});
  const workStatus=status==='Complete'?'Complete':'In hand';
  if(workStatus==='Complete'&&!SPECIAL_ACTIVITIES.includes(project_name)){
   const module=await ProjectModule.findOne({project_name,model_no}).select('module_estimated_time').lean();
   if(!module)return res.status(400).json({message:'Select a valid project module before completing OT.'});
   const alreadyComplete=await ModuleWork.exists({user_id:user._id,project_name,model_no,status:'Complete'});
   if(alreadyComplete)return res.status(409).json({message:'This module is already completed and cannot be selected again.'});
   await ModuleWork.findOneAndUpdate({user_id:user._id,project_name,model_no},{$set:{emp_id:user.emp_id,name:user.name,estimated_time:module.module_estimated_time||'00:00',status:'Complete',completed_at:date}},{upsert:true,new:true,setDefaultsOnInsert:true});
  }
  const work_status = status === 'Complete' ? 'Complete' : 'In hand';
  const request=await OvertimeRequest.create({user_id:user._id,emp_id:user.emp_id,employee_name:user.name,department:user.department,date,project_name,model_no,work_status,requested_minutes:requested});
  const reviewers=await User.find({role:{$in:['Admin','Project Leader']},active:true}).select('_id');
  await notifyUsers(reviewers,{type:'overtime_request',title:'Overtime request submitted',message:`${user.name} requested ${floatToTime(requested/60)} OT on ${date}.`});
  return res.status(201).json(request);
 }

 let estimated_time='00:00';let moduleRecord=null;let sharingOwner=null;

 if(!SPECIAL_ACTIVITIES.includes(project_name)){
  const dispatched=await AccountsEntry.exists({project_name,dispatched:/^YES$/i});

  if(dispatched)return res.status(409).json({
   message:`Project '${project_name}' is already Dispatched. It cannot be selected for a new work entry until Dispatched is changed to NO.`
  });

  const module=await ProjectModule.findOne({project_name,model_no});

  if(!module)return res.status(400).json({
   message:'Select a valid project module. Estimated time is loaded from the Admin Excel import.'
  });

  estimated_time=module.module_estimated_time;
  moduleRecord=module;
  if(category==='Sharing'){
   sharingOwner=await ModuleWork.findOne({project_name,model_no}).sort({createdAt:1,_id:1});
   if(!sharingOwner)return res.status(400).json({message:'Sharing can be selected only after another employee has started this module.'});
  }
  // Only a genuinely completed module is locked. In hand, QC, QA and any
  // other non-completed work status must remain selectable for another entry.
  const completedModule=await ModuleWork.exists({project_name,model_no,status:/^complete$/i});
  if(completedModule&&category!=='Sharing')return res.status(409).json({message:'This module is already completed and cannot be selected again.'});
  const others=await ModuleWork.find({project_name,model_no,user_id:{$ne:user._id},status:'In Progress'}).limit(5).select('name emp_id');
  if(category!=='Sharing'&&others.length&&!confirm_shared_module)return res.status(409).json({code:'MODULE_ALREADY_SELECTED',message:'This module is already selected by another employee. Do you want to continue?',employees:others});
  const own=await ModuleWork.findOne({user_id:user._id,project_name,model_no});
  if(category==='Sharing'&&String(sharingOwner.user_id)===String(user._id))return res.status(400).json({message:'The module owner cannot submit a sharing entry for their own module.'});
  if(/^complete$/i.test(String(own?.status||'').trim()))return res.status(409).json({message:'You have already completed this module.'});
 }
 const selectedShift=shift||user.shift;
 if(!Object.prototype.hasOwnProperty.call(SHIFT_CAPACITY,selectedShift))return res.status(400).json({message:'Select a valid work shift.'});

 let takenMinutes;

 try{
  takenMinutes=parseHHMM(time_taken);
 }catch(err){
  return res.status(400).json({message:err.message});
 }

 if(takenMinutes<=0)return res.status(400).json({message:'Time taken must be greater than 00:00'});

 const taken=takenMinutes/60;

 const sameDateNormal=await OperatorEntry.find({user_id:user._id,date,category:{$ne:'OT'},status:{$ne:'DELETED'},deleted_time_log:'00:00'}).select('shift production_hours');
 const completedShift=sameDateNormal.reduce((found,row)=>{
  if(found)return true;
  const total=sameDateNormal.filter((item)=>String(item.shift||'GENERAL')===String(row.shift||'GENERAL')).reduce((sum,item)=>sum+Math.round(timeToFloat(item.production_hours)*60),0);
  return total>=normalThresholdMinutes(date,row.shift||'GENERAL');
 },false);
 if(completedShift)return res.status(409).json({message:'Normal attendance for this date is already complete. Submit additional time as OT.'});

 const existing=await OperatorEntry.find({
  emp_id:user.emp_id,
  date,
  shift:selectedShift,
  status:{$ne:'DELETED'},
  deleted_time_log:'00:00'
 });

 const consumed=existing.reduce((sum,e)=>sum+timeToFloat(e.production_hours),0);
 const shiftCapacity=SHIFT_CAPACITY[selectedShift];
 if(taken > Math.max(0, shiftCapacity-consumed) + 1e-9){
  return res.status(400).json({message:`${selectedShift} allows ${floatToTime(shiftCapacity)} total per day. Only ${floatToTime(Math.max(0, shiftCapacity-consumed))} remains for this shift.`});
 }
 const entry=await OperatorEntry.create({
  user_id:user._id,
  emp_id:user.emp_id,
  name:user.name,
  department:user.department,
  shift:selectedShift,
  date,
  production_hours:floatToTime(taken),
  extra_hours:'00:00',
  sl_no:existing.length+1,
  project_name,
  model_no:SPECIAL_ACTIVITIES.includes(project_name)?'':model_no,
  activity:activity||'',
  estimated_time,
  time_taken,
  status:status==='Complete'?'Comp':status,
  remarks,
  ...(category==='Sharing'?{sharing_owner_user_id:sharingOwner.user_id,sharing_owner_emp_id:sharingOwner.emp_id,sharing_owner_name:sharingOwner.name}:{}),
  deleted_time_log:'00:00'
 });

 if(moduleRecord&&category!=='Sharing'){
  const previous=await ModuleWork.findOne({user_id:user._id,project_name,model_no});
  const nextMinutes=Number(previous?.actual_minutes||0)+takenMinutes;
  const completing=status==='Complete';
  if(completing&&nextMinutes<=0)return res.status(400).json({message:'A module cannot be completed without recorded working hours.'});
  await ModuleWork.findOneAndUpdate({user_id:user._id,project_name,model_no},{$set:{emp_id:user.emp_id,name:user.name,estimated_time,actual_minutes:nextMinutes,status:completing?'Complete':'In Progress',completed_at:completing?date:''}},{upsert:true,new:true,setDefaultsOnInsert:true});
 }
 if(moduleRecord&&category==='Sharing'){
  sharingOwner.actual_minutes=Number(sharingOwner.actual_minutes||0)+takenMinutes;
  await sharingOwner.save();
 }

 res.status(201).json(entry);
});

r.get('/operator-entries/daily-summary',async(req,res)=>{
 const date=String(req.query.date||'').trim();

 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){
  return res.status(400).json({message:'A valid date (YYYY-MM-DD) is required'});
 }

 const rows=await OperatorEntry.find({
  emp_id:req.user.emp_id,
  date,
  status:{$ne:'DELETED'},
  deleted_time_log:'00:00'
 }).select('production_hours extra_hours shift');

 const requestedShift=String(req.query.shift||'').trim().toUpperCase();
 if(requestedShift&&!Object.prototype.hasOwnProperty.call(SHIFT_CAPACITY,requestedShift))return res.status(400).json({message:'Select a valid work shift.'});
 const currentUser=await User.findById(req.user.id).select('shift');
 const selectedShift=requestedShift||rows.find(row=>row.shift)?.shift||currentUser?.shift||null;
 const shiftRows=selectedShift?rows.filter(row=>!row.shift||row.shift===selectedShift):rows;
 const summary=selectedShift?dailyCapacitySummary(shiftRows,SHIFT_CAPACITY[selectedShift]):{remaining:null,production:null,capacity:null};

 res.json({
  date,
  remaining:summary.remaining===null?null:floatToTime(summary.remaining),
  production:summary.production===null?null:floatToTime(summary.production),
  capacity:summary.capacity===null?null:floatToTime(SHIFT_CAPACITY[selectedShift]),
  shift:selectedShift
 });
});

r.get('/operator-entries/my',allow('Employee','Project Leader'),async(req,res)=>{
 const filter={emp_id:req.user.emp_id,status:{$ne:'DELETED'},deleted_time_log:'00:00'};
 if(req.query.date)filter.date=String(req.query.date);
 const [entries,otRows]=await Promise.all([
  OperatorEntry.find(filter).lean(),
  OvertimeRequest.find({emp_id:req.user.emp_id,status:'Approved',...(req.query.date?{date:String(req.query.date)}:{})}).populate('user_id','department').lean()
 ]);
  res.json([...entries,...approvedOtHistory(otRows)].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.createdAt||'').localeCompare(String(a.createdAt||''))||String(b._id||'').localeCompare(String(a._id||''))));
});

r.get('/overtime-requests',allow('Employee','Project Leader','Admin'),async(req,res)=>{
 const filter=['Admin','Project Leader'].includes(req.user.role)?{}:{user_id:req.user.id};
 res.json(await OvertimeRequest.find(filter).sort({date:-1,createdAt:-1}));
});
r.patch('/overtime-requests/:id/decision',allow('Admin','Project Leader'),async(req,res)=>{
 if(!isValidId(req.params.id))return res.status(400).json({message:'Invalid overtime request'});
 const decision=String(req.body.decision||'');
 if(!['Approved','Rejected'].includes(decision))return res.status(400).json({message:'Decision must be Approved or Rejected'});
 const requested=await OvertimeRequest.findById(req.params.id); if(!requested)return res.status(404).json({message:'Overtime request not found'});
 const approved=decision==='Approved'?Number(req.body.approved_minutes ?? requested.requested_minutes):0;
 if(!Number.isInteger(approved)||approved<0||approved>requested.requested_minutes)return res.status(400).json({message:'Approved overtime must be between zero and requested hours'});
 const row=await OvertimeRequest.findOneAndUpdate({_id:requested._id,status:'Pending'},{$set:{status:decision,approved_minutes:approved,approver_id:req.user.id,approver_name:req.user.name,approved_at:new Date().toISOString()}},{new:true});
 if(!row)return res.status(409).json({message:'This overtime request has already been reviewed'});
 if(row.status==='Approved'&&row.work_status==='Complete'&&row.project_name&&row.model_no){
  const module=await ProjectModule.findOne({project_name:row.project_name,model_no:row.model_no}).select('module_estimated_time').lean();
  if(module){
   const tracked=await ModuleWork.findOne({user_id:row.user_id,project_name:row.project_name,model_no:row.model_no});
   if(tracked){
    if(!Number(tracked.ot_minutes_included||0))tracked.ot_minutes_included=0;
    await tracked.save();
   }else{
    await ModuleWork.create({user_id:row.user_id,emp_id:row.emp_id,name:row.employee_name,project_name:row.project_name,model_no:row.model_no,estimated_time:module.module_estimated_time||'00:00',actual_minutes:0,ot_minutes_included:0,status:'Complete',completed_at:row.date});
   }
  }
 }
 res.json(row);
});
r.delete('/overtime-requests/:id',allow('Admin','Project Leader'),async(req,res)=>{
 if(!isValidId(req.params.id))return res.status(400).json({message:'Invalid overtime request'});
 const deleted=await OvertimeRequest.findByIdAndDelete(req.params.id);
 if(!deleted)return res.status(404).json({message:'Overtime request not found'});
 res.json({message:'Overtime request deleted'});
});
r.get('/overtime-summary',allow('Employee','Project Leader','Admin'),async(req,res)=>{
 const year=Number(req.query.year||new Date().getFullYear()),month=Number(req.query.month||new Date().getMonth()+1);
 const filter={status:'Approved',date:{$gte:`${year}-${String(month).padStart(2,'0')}-01`,$lte:`${year}-${String(month).padStart(2,'0')}-31`}};
 if(!['Admin','Project Leader'].includes(req.user.role))filter.user_id=req.user.id;
 const rows=await OvertimeRequest.find(filter).sort({date:1}); const total=rows.reduce((s,r)=>s+Number(r.approved_minutes||0),0);
 res.json({rows,total_minutes:total,total_hours:Math.floor(total/60),day_equivalents:Math.floor(total/510),remaining_minutes:total%510});
});

// Normal-work attendance is calculated independently from OT. Multiple normal
// entries on a date are summed, while a date can contribute at most one day.
r.get('/attendance-summary',allow('Employee','Project Leader','Admin','Accounts'),async(req,res)=>{
 const year=Number(req.query.year||new Date().getFullYear()),month=Number(req.query.month||new Date().getMonth()+1);
 if(!Number.isInteger(year)||month<1||month>12)return res.status(400).json({message:'Choose a valid attendance month'});
 if(req.user.role==='Admin'&&!isValidId(req.query.user_id))return res.status(400).json({message:'Admin must select an employee for attendance'});
 const owner=req.user.role==='Admin'?req.query.user_id:req.user.id;
 const start=`${year}-${String(month).padStart(2,'0')}-01`,lastDay=new Date(Date.UTC(year,month,0)).getUTCDate(),end=`${year}-${String(month).padStart(2,'0')}-${String(lastDay).padStart(2,'0')}`;
 const rows=await OperatorEntry.find({user_id:owner,date:{$gte:start,$lte:end},category:{$ne:'OT'},status:{$ne:'DELETED'},deleted_time_log:'00:00'}).select('date shift production_hours').lean();
 const byDate=new Map();
 for(const row of rows){const shift=row.shift||'GENERAL';const key=`${row.date}|${shift}`;byDate.set(key,(byDate.get(key)||0)+Math.round(timeToFloat(row.production_hours)*60));}
 const dates=new Map();
 for(const [key,total] of byDate){const [date,shift]=key.split('|');if(dates.has(date))continue;const saturday=shift==='SATURDAY';const threshold=normalThresholdMinutes(date,shift);if(total>=threshold)dates.set(date,{date,shift,minutes:total,saturday});}
 const completed=[...dates.values()].sort((a,b)=>a.date.localeCompare(b.date));
 res.json({year,month,completed_days:completed.length,working_days:completed.length,remaining_working_days:Math.max(0,lastDay-completed.length),saturday_attendance:completed.filter(x=>x.saturday).length,dates:completed});
});

const approvedOtHistory = (rows) => rows.map((row) => ({
 _id:`ot-${row._id}`,is_ot:true,emp_id:row.emp_id,name:row.employee_name,department:row.department||row.user_id?.department||'—',date:row.date,
 category:'OT',shift:'OT',project_name:row.project_name,model_no:row.model_no||'',
 estimated_time:'00:00',time_taken:floatToTime(Number(row.approved_minutes||0)/60),
 production_hours:'00:00',extra_hours:floatToTime(Number(row.approved_minutes||0)/60),
 status:row.work_status||'In hand',remarks:`Approved overtime · ${row.status}`
}));

r.get('/operator-entries',async(req,res)=>{
 const q=req.user.role==='Employee'?{emp_id:req.user.emp_id}:{};
 q.status={$ne:'DELETED'};
 q.deleted_time_log='00:00';
 const [entries,otRows]=await Promise.all([
  OperatorEntry.find(q).lean(),
  OvertimeRequest.find({...(q.emp_id?{emp_id:q.emp_id}:{}),status:'Approved'}).populate('user_id','department').lean()
 ]);
 res.json([...entries,...approvedOtHistory(otRows)].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))));
});

r.put('/operator-entries/:id',allow('Admin','Project Leader'),async(req,res)=>{
 if(String(req.params.id).startsWith('ot-')){
  const ot=await OvertimeRequest.findById(String(req.params.id).slice(3));
  if(!ot)return res.status(404).json({message:'Overtime request not found'});
  let minutes;
  try{minutes=parseHHMM(req.body.time_taken||req.body.requested_ot_hours||'00:00');}catch(err){return res.status(400).json({message:err.message});}
  if(minutes<=0)return res.status(400).json({message:'OT hours must be greater than 00:00'});
  ot.requested_minutes=minutes;
  if(ot.status==='Approved')ot.approved_minutes=minutes;
  if(req.body.status==='Complete'||req.body.status==='In hand')ot.work_status=req.body.status;
  await ot.save();
  return res.json(ot);
 }
 const entry=await OperatorEntry.findById(req.params.id);
 if(!entry)return res.status(404).json({message:'Entry not found'});
 const {time_taken,status,remarks,shift}=req.body;
 const selectedShift=shift||entry.shift||'GENERAL';
 if(!Object.prototype.hasOwnProperty.call(SHIFT_CAPACITY,selectedShift))return res.status(400).json({message:'Select a valid work shift.'});
 let tMinutes;

 try{
  tMinutes=parseHHMM(time_taken);
 }catch(err){
  return res.status(400).json({message:err.message});
 }

 if(tMinutes<=0)return res.status(400).json({message:'Time taken must be greater than 00:00'});

 const tracked=entry.project_name&&!SPECIAL_ACTIVITIES.includes(entry.project_name)
  ? await ModuleWork.findOne({user_id:entry.user_id,project_name:entry.project_name,model_no:entry.model_no})
  : null;
 if(req.user.role==='Employee'&&tracked?.status==='Complete')return res.status(409).json({message:'A completed module cannot receive additional work.'});

 const t=tMinutes/60;
 const previousMinutes=parseHHMM(entry.time_taken||'00:00');
 const otherEntries=await OperatorEntry.find({
  emp_id:entry.emp_id,
  date:entry.date,
  shift:selectedShift,
  _id:{$ne:entry._id},
  status:{$ne:'DELETED'},
  deleted_time_log:'00:00'
 }).select('production_hours');
 const otherConsumed=otherEntries.reduce((sum,row)=>sum+timeToFloat(row.production_hours),0);
 if(t > Math.max(0, SHIFT_CAPACITY[selectedShift]-otherConsumed) + 1e-9){
  return res.status(400).json({message:`${selectedShift} allows ${floatToTime(SHIFT_CAPACITY[selectedShift])} total per day. Only ${floatToTime(Math.max(0, SHIFT_CAPACITY[selectedShift]-otherConsumed))} remains for this shift.`});
 }

 entry.set({
  time_taken,
  shift:selectedShift,
  status:status==='Complete'?'Comp':status,
  remarks,
  production_hours:floatToTime(t),
  extra_hours:entry.extra_hours||'00:00'
 });

 await entry.save();
 if(tracked){
  const delta=tMinutes-previousMinutes;
  tracked.actual_minutes=Math.max(0,Number(tracked.actual_minutes||0)+delta);
  if(status==='Complete'){if(tracked.actual_minutes<=0)return res.status(400).json({message:'A module cannot be completed without recorded working hours.'});tracked.status='Complete';tracked.completed_at=entry.date;}
  await tracked.save();
 }
 res.json(entry);
});

r.delete('/operator-entries/:id',allow('Admin','Project Leader'),async(req,res)=>{
 if(String(req.params.id).startsWith('ot-')){
  const deletedOt=await OvertimeRequest.findByIdAndDelete(String(req.params.id).slice(3));
  if(!deletedOt)return res.status(404).json({message:'Overtime request not found'});
  return res.json({message:'Overtime request deleted'});
 }
 const e=await OperatorEntry.findById(req.params.id);
 if(!e)return res.status(404).json({message:'Entry not found'});

 const tracked=e.project_name&&!SPECIAL_ACTIVITIES.includes(e.project_name)
  ? await ModuleWork.findOne({user_id:e.user_id,project_name:e.project_name,model_no:e.model_no})
  : null;

 await OperatorEntry.create({
  emp_id:e.emp_id,
  name:e.name,
  department:e.department,
  date:e.date,
  production_hours:'00:00',
  extra_hours:'00:00',
  sl_no:0,
  project_name:'Time Restored (Admin Delete)',
  model_no:e.model_no,
  estimated_time:e.estimated_time,
  time_taken:e.time_taken,
  status:'DELETED',
  remarks:e.remarks,
  deleted_time_log:e.time_taken
 });

 await e.deleteOne();
 if(tracked){tracked.actual_minutes=Math.max(0,Number(tracked.actual_minutes||0)-parseHHMM(e.time_taken||'00:00'));if(tracked.actual_minutes===0) {tracked.status='In Progress';tracked.completed_at='';}await tracked.save();}
 res.json({message:'Entry deleted and time restoration logged'});
});

// Task 4 performance uses only valid completed ModuleWork records.
function performancePercent(estimated, actual) {
 if (!(estimated > 0) || !(actual > 0)) return null;
 return Number((((estimated - actual) / estimated) * 100).toFixed(2));
}
function isoWeek(dateString) {
 const date=new Date(`${dateString}T00:00:00Z`);
 const day=date.getUTCDay()||7;
 date.setUTCDate(date.getUTCDate()+4-day);
 const yearStart=new Date(Date.UTC(date.getUTCFullYear(),0,1));
 return `${date.getUTCFullYear()}-W${String(Math.ceil((((date-yearStart)/86400000)+1)/7)).padStart(2,'0')}`;
}
function aggregatePerformanceRows(items) {
 const estimated=items.reduce((sum,item)=>sum+Number(item.estimated_hours||0),0);
 const actual=items.reduce((sum,item)=>sum+Number(item.actual_hours||0),0);
 const performance=performancePercent(estimated,actual);
 return {completed_modules:items.length,estimated_hours:Number(estimated.toFixed(4)),actual_hours:Number(actual.toFixed(4)),performance,chart_performance:performance===null?null:Math.max(-100,Math.min(100,performance))};
}
async function loadPerformance(req) {
 const requestedDays=String(req.query.days||'30').toLowerCase();
 const days=requestedDays==='all'?null:Math.min(365,Math.max(1,Number.parseInt(requestedDays,10)||30));
 const to=String(req.query.to||new Date().toISOString().slice(0,10));
 const from=req.query.from?String(req.query.from):days===null?null:new Date(Date.parse(`${to}T00:00:00Z`)-((days-1)*86400000)).toISOString().slice(0,10);
 const filter={status:'Complete'};
 if(req.user.role==='Employee')filter.user_id=req.user.id;
  const modules=await ModuleWork.find(filter).sort({completed_at:-1,createdAt:-1,_id:-1});
 const otFilter={status:'Approved',approved_minutes:{$gt:0}};
 if(req.user.role==='Employee')otFilter.user_id=req.user.id;
 if(from||to)otFilter.date={...(from?{$gte:from}:{}),...(to?{$lte:to}:{})};
 const approvedOt=await OvertimeRequest.find(otFilter).select('user_id project_name model_no approved_minutes').lean();
 const otByModule=new Map();
 for(const ot of approvedOt){
  const key=`${String(ot.user_id)}|||${ot.project_name||''}|||${ot.model_no||''}`;
  otByModule.set(key,(otByModule.get(key)||0)+Number(ot.approved_minutes||0)/60);
 }
 const valid=modules.map(module=>({
  emp_id:module.emp_id||'',name:module.name||'',project_name:module.project_name,model_no:module.model_no,
  estimated_hours:timeToFloat(module.estimated_time),actual_hours:Number(module.actual_minutes||0)/60+Math.max(0,(otByModule.get(`${String(module.user_id)}|||${module.project_name||''}|||${module.model_no||''}`)||0)-Number(module.ot_minutes_included||0)/60),
  completed_at:module.completed_at||new Date(module.updatedAt||module.createdAt).toISOString().slice(0,10),entry_count:1
 })).filter(item=>item.estimated_hours>0&&item.actual_hours>0&&(!from||item.completed_at>=from)&&(!to||item.completed_at<=to));
 const records=valid.map(item=>{const performance=performancePercent(item.estimated_hours,item.actual_hours);return {...item,estimated:floatToTime(item.estimated_hours),taken:floatToTime(item.actual_hours),status:'Complete',performance,chart_performance:Math.max(-100,Math.min(100,performance))};});
 const dailyMap=new Map(),weeklyMap=new Map(),monthlyMap=new Map();
 for(const item of valid){for(const [map,key] of [[dailyMap,item.completed_at],[weeklyMap,isoWeek(item.completed_at)],[monthlyMap,item.completed_at.slice(0,7)]]){if(!map.has(key))map.set(key,[]);map.get(key).push(item);}}
 const toPeriods=(map)=>[...map.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([period,items])=>({period,...aggregatePerformanceRows(items)}));
 const daily=toPeriods(dailyMap),weekly=toPeriods(weeklyMap),monthly=toPeriods(monthlyMap);
 const dailyDetail=new Map();
 for(const item of valid){const key=`${item.completed_at}|||${item.emp_id}|||${item.project_name}`;if(!dailyDetail.has(key))dailyDetail.set(key,[]);dailyDetail.get(key).push(item);}
 const dailyTrend=[...dailyDetail.entries()].map(([key,items])=>{const [date,emp_id,project_name]=key.split('|||');return {date,emp_id,project_name,hours:Number(items.reduce((sum,item)=>sum+item.actual_hours,0).toFixed(2)),...aggregatePerformanceRows(items)};}).sort((a,b)=>a.date.localeCompare(b.date));
 return {from,to,days,records,daily,weekly,monthly,overall:aggregatePerformanceRows(valid),dailyTrend};
}
r.get('/performance/analytics',allow('Admin','Project Leader'),async(req,res)=>res.json(await loadPerformance(req)));
r.get('/performance',allow('Admin','Project Leader'),async(req,res)=>res.json((await loadPerformance(req)).records));

// Performance analytics endpoint used by the existing Performance dashboard.
// Keeps the existing /performance endpoint below unchanged.
r.get('/performance/analytics-legacy',allow('Admin','Project Leader'),async(req,res)=>{
 const parsedDays=Number.parseInt(req.query.days,10);
 const days=Number.isFinite(parsedDays)?Math.min(365,Math.max(1,parsedDays)):30;

 const to=new Date().toISOString().slice(0,10);
 const fromDate=new Date();

 fromDate.setUTCHours(0,0,0,0);
 fromDate.setUTCDate(fromDate.getUTCDate()-(days-1));

 const from=fromDate.toISOString().slice(0,10);

 const rows=await OperatorEntry.find({
  date:{$gte:from,$lte:to},
  status:{$ne:'DELETED'},
  deleted_time_log:'00:00'
 }).sort({date:1,createdAt:1});

 const groups=new Map();
 const trendMap=new Map();

 for(const entry of rows){
  const key=`${entry.emp_id||''}|||${entry.project_name||''}|||${entry.model_no||''}`;

  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(entry);

  const trendKey=`${entry.date}|||${entry.emp_id||''}|||${entry.project_name||''}`;

  trendMap.set(
   trendKey,
   (trendMap.get(trendKey)||0)+timeToFloat(entry.time_taken||'00:00')
  );
 }

 const records=[];

 for(const group of groups.values()){
  const first=group[0];
  const taken=group.reduce((sum,entry)=>sum+timeToFloat(entry.time_taken||'00:00'),0);

  let estimated=0;

  if(!SPECIAL_ACTIVITIES.includes(first.project_name)){
   const module=await ProjectModule.findOne({
    project_name:first.project_name,
    model_no:first.model_no
   }).sort({createdAt:-1});

   estimated=timeToFloat(module?.module_estimated_time);
  }else{
   const latest=[...group].sort((a,b)=>
    String(b.date||'').localeCompare(String(a.date||''))
   )[0];

   estimated=timeToFloat(latest?.estimated_time);
  }

  records.push({
   emp_id:first.emp_id||'—',
   name:first.name||'—',
   project_name:first.project_name||'—',
   model_no:first.model_no||'—',
   entry_count:group.length,
   estimated:floatToTime(estimated),
   taken:floatToTime(taken),
   status:performanceStatus(estimated,taken),
   first_date:group[0].date,
   last_date:group[group.length-1].date
  });
 }

 const dailyTrend=[...trendMap.entries()].map(([key,hours])=>{
  const [date,emp_id,project_name]=key.split('|||');
  return {date,emp_id,project_name,hours:Number(hours.toFixed(2))};
 }).sort((a,b)=>a.date.localeCompare(b.date));

 res.json({from,to,days,records,dailyTrend});
});

r.get('/performance-legacy',allow('Admin','Project Leader'),async(req,res)=>{
 const rows=await OperatorEntry.find({status:{$ne:'DELETED'},deleted_time_log:'00:00'});
 const keys=[...new Set(rows.map(e=>`${e.emp_id}|||${e.project_name}|||${e.model_no}`))];
 const out=[];

 for(const key of keys){
  const [emp_id,project_name,model_no]=key.split('|||');
  const group=rows.filter(e=>
   e.emp_id===emp_id&&e.project_name===project_name&&e.model_no===model_no
  );

  const taken=group.reduce((s,e)=>s+timeToFloat(e.time_taken),0);
  let est=0;

  if(!SPECIAL_ACTIVITIES.includes(project_name)){
   const m=await ProjectModule.findOne({project_name,model_no}).sort({createdAt:-1});
   est=timeToFloat(m?.module_estimated_time);
  }else{
   est=timeToFloat(group.sort((a,b)=>b.date.localeCompare(a.date))[0]?.estimated_time);
  }

  out.push({
   emp_id,
   project_name,
   model_no,
   entry_count:group.length,
   estimated:floatToTime(est),
   taken:floatToTime(taken),
   status:performanceStatus(est,taken)
  });
 }

 res.json(out);
});

r.get('/project-leader-entries',allow('Admin','Project Leader'),async(req,res)=>
 res.json(await ProjectLeaderEntry.find().sort({date:-1,createdAt:-1,_id:-1}))
);

r.post('/project-leader-entries',allow('Admin','Project Leader'),async(req,res)=>
 res.status(201).json(await ProjectLeaderEntry.create(req.body))
);

r.put('/project-leader-entries/:id',allow('Admin','Project Leader'),async(req,res)=>
 res.json(await ProjectLeaderEntry.findByIdAndUpdate(req.params.id,req.body,{new:true}))
);

r.delete('/project-leader-entries/:id',allow('Admin','Project Leader'),async(req,res)=>{
 await ProjectLeaderEntry.findByIdAndDelete(req.params.id);
 res.json({message:'Deleted'});
});

// -------------------- ACCOUNTS MODULE --------------------
// Original VMS flow:
// 1. Project dropdown excludes projects already marked YES for Dispatched.
// 2. Selecting a project auto-loads project dates and estimated hours.
// 3. Hours Taken is the sum of all valid operators' time_taken for that project.
// 4. Hours Difference = absolute difference between estimated and taken hours.
// 5. Only Dispatched, Invoice Date and Payment Date are editable after creation.
// 6. A project can have only one active YES-dispatched account record.

const isValidId=(id)=>mongoose.isValidObjectId(id);
const normalizeDispatched=(value)=>
 String(value??'NO').trim().toUpperCase()==='YES'?'YES':'NO';
const INVOICE_PREFIX='INVOICE-VEMSIO';
const INVOICE_DEFAULTS={company_name:'VEMSIO MAPPING SOLUTIONS PVT LTD',company_address_line1:'5th Floor Gamma block Alpha City',company_address_line2:'OMR Navalur Chennai',company_city:'Chennai',company_state:'Tamilnadu',company_country:'India',company_postal_code:'600130',bank_name:'HDFC BANK LTD',bank_ifsc:'HDFC0000111',bank_swift:'HDFCBINBBHE',bank_account_number:'99998754496785',bank_account_name:'VEMSIO MAPPING SOLUTIONS PVT LTD'};
const invoiceSettingFields=['company_name','company_address_line1','company_address_line2','company_city','company_state','company_country','company_postal_code','bank_name','bank_ifsc','bank_swift','bank_account_number','bank_account_name'];
const getInvoiceDefaults=async()=>{
 const saved=await InvoiceSettings.findOne({key:'default'}).lean();
 if(saved)return {...INVOICE_DEFAULTS,...saved};
 return {...INVOICE_DEFAULTS};
};
const nextInvoiceNumber=async()=>{
 const rows=await AccountsEntry.find({invoice_number:new RegExp(`^${INVOICE_PREFIX.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}-(\\d+)$`)}).select('invoice_number').lean();
 const max=rows.reduce((highest,row)=>{
  const match=String(row.invoice_number||'').match(/-(\d+)$/);
  return match?Math.max(highest,Number(match[1])||0):highest;
 },0);
 return `${INVOICE_PREFIX}-${String(max+1).padStart(2,'0')}`;
};
const invoiceTextFields=[
 'invoice_date','po_number','currency',
 'company_name','company_address_line1','company_address_line2','company_city','company_state','company_country','company_postal_code',
 'bill_to_client_name','bill_to_company_name','bill_to_address_line1','bill_to_address_line2','bill_to_city','bill_to_postal_code','bill_to_country',
 'for_recipient_name','for_company_name','for_address_line1','for_address_line2','for_city','for_postal_code','for_country',
 'item_description','item_project_name','bank_name','bank_ifsc','bank_swift','bank_account_number','bank_account_name','payment_date'
];
const invoiceNumber=async(value)=>{
 const requested=String(value||'').trim();
 if(requested){
  const duplicate=await AccountsEntry.exists({invoice_number:requested});
  if(duplicate)throw Object.assign(new Error('Invoice number already exists.'),{status:409});
  return requested;
 }
 return nextInvoiceNumber();
};
const applyInvoiceFields=(entry,body,details={})=>{
 invoiceTextFields.forEach((key)=>{if(body[key]!==undefined)entry[key]=String(body[key]??'').trim();});
 ['item_quantity','item_unit_price','item_amount','subtotal'].forEach((key)=>{
  if(body[key]!==undefined&&body[key]!=='')entry[key]=Number(body[key]);
 });
 entry.item_project_name=details.project_name||entry.project_name||entry.item_project_name||'';
 entry.item_description=entry.item_project_name;
 if(!Number.isFinite(Number(entry.item_quantity))||Number(entry.item_quantity)<=0)entry.item_quantity=1;
 if(!Number.isFinite(Number(entry.item_amount)))entry.item_amount=Number(entry.item_unit_price||entry.estimated_hours||0);
 if(!Number.isFinite(Number(entry.item_unit_price)))entry.item_unit_price=Number(entry.item_amount||entry.estimated_hours||0);
 if(!Number.isFinite(Number(entry.subtotal)))entry.subtotal=Number(entry.item_amount||0)*Number(entry.item_quantity||1);
 return entry;
};

const getAccountsProjectDetails=async(projectName)=>{
 const projectRows=await ProjectModule.find({project_name:projectName}).sort({createdAt:1,_id:1});
 if(!projectRows.length)return null;

 const first=projectRows[0];

 const operatorRows=await OperatorEntry.find({
  project_name:projectName,
  status:{$ne:'DELETED'},
  deleted_time_log:'00:00'
 }).select('time_taken');

 const hoursTaken=operatorRows.reduce(
  (sum,row)=>sum+timeToFloat(row.time_taken||'00:00'),
  0
 );

 const estimatedHours=Number(first.total_estimated_hours||0);

 return {
  project_name:projectName,
  start_date:first.start_date||'',
  estimated_hours:estimatedHours,
  delivery_schedule:first.delivery_date||'',
  hours_taken:Number(hoursTaken.toFixed(4)),
  hours_difference:Number(Math.abs(estimatedHours-hoursTaken).toFixed(4))
 };
};

r.get('/accounts-invoice-settings',allow('Accounts'),async(req,res)=>{
 res.json(await getInvoiceDefaults());
});

r.get('/accounts-next-invoice-number',allow('Accounts'),async(req,res)=>{
 res.json({invoice_number:await nextInvoiceNumber()});
});

r.put('/accounts-invoice-settings',allow('Accounts'),async(req,res)=>{
 const update={key:'default'};
 invoiceSettingFields.forEach((key)=>{if(req.body[key]!==undefined)update[key]=String(req.body[key]??'').trim();});
 const saved=await InvoiceSettings.findOneAndUpdate({key:'default'},{$set:update},{upsert:true,new:true,setDefaultsOnInsert:true}).lean();
 res.json({...INVOICE_DEFAULTS,...saved});
});

r.get('/accounts-entries',allow('Accounts'),async(req,res)=>{
 const entries=await AccountsEntry.find().sort({start_date:-1,createdAt:-1,_id:-1});
 res.json(entries);
});

r.post('/accounts-entries',allow('Accounts'),async(req,res)=>{
 const projectName=String(req.body.project_name||'').trim();

 if(!projectName)return res.status(400).json({message:'Please select a project'});

 const details=await getAccountsProjectDetails(projectName);

 if(!details)return res.status(404).json({
  message:'Selected project was not found in the imported project database'
 });

 const alreadyDispatched=await AccountsEntry.exists({
  project_name:projectName,
  dispatched:/^YES$/i
 });

 if(alreadyDispatched)return res.status(409).json({
  message:`Project '${projectName}' is already marked as Dispatched. Cannot create a new entry.`
 });

 const defaults=await getInvoiceDefaults();
 const entry=await AccountsEntry.create({
  ...details,
  dispatched:normalizeDispatched(req.body.dispatched),
  invoice_number:await invoiceNumber(req.body.invoice_number),
  delivery_schedule:String(req.body.delivery_schedule||details.delivery_schedule||''),
  ...Object.fromEntries(invoiceSettingFields.map((key)=>[key,String(req.body[key]??defaults[key]??'').trim()])),
  invoice_date:String(req.body.invoice_date||''),
  payment_date:String(req.body.payment_date||'')
 });
 applyInvoiceFields(entry,req.body,details);
 await entry.save();

 res.status(201).json(entry);
});

r.put('/accounts-entries/:id',allow('Accounts'),async(req,res)=>{
 if(!isValidId(req.params.id))return res.status(400).json({
  message:'Invalid or missing accounts-entry ID'
 });

 const current=await AccountsEntry.findById(req.params.id);

 if(!current)return res.status(404).json({message:'Accounts entry not found'});

 const dispatched=normalizeDispatched(req.body.dispatched??current.dispatched);

 if(dispatched==='YES'){
  const duplicate=await AccountsEntry.exists({
   _id:{$ne:current._id},
   project_name:current.project_name,
   dispatched:/^YES$/i
  });

  if(duplicate)return res.status(409).json({
   message:`Project '${current.project_name}' is already marked as Dispatched in another accounts entry.`
  });
 }

 // Preserve project-derived values; only the original editable fields change.
 current.dispatched=dispatched;
 current.delivery_schedule=String(req.body.delivery_schedule??current.delivery_schedule??'');
 const defaults=await getInvoiceDefaults();
 invoiceSettingFields.forEach((key)=>{if(!current[key])current[key]=defaults[key]||'';});
 applyInvoiceFields(current,req.body,{project_name:current.project_name});
 current.hours_difference=Math.abs(
  Number(current.estimated_hours||0)-Number(current.hours_taken||0)
 );

 await current.save();
 res.json(current);
});

r.delete('/accounts-entries/:id',allow('Accounts'),async(req,res)=>{
 if(!isValidId(req.params.id))return res.status(400).json({
  message:'Invalid or missing accounts-entry ID'
 });

 const deleted=await AccountsEntry.findByIdAndDelete(req.params.id);

 if(!deleted)return res.status(404).json({message:'Accounts entry not found'});

 res.json({message:'Accounts entry deleted'});
});

r.get('/accounts-entries/:id/invoice.pdf',allow('Accounts'),async(req,res)=>{
 if(!isValidId(req.params.id))return res.status(400).json({message:'Invalid accounts-entry ID'});
 const entry=await AccountsEntry.findById(req.params.id).lean();
 if(!entry)return res.status(404).json({message:'Accounts entry not found'});
 const pdf=await buildInvoicePdf(entry);
 const filename=`${String(entry.invoice_number||entry.project_name||'invoice').replace(/[^a-z0-9_-]+/gi,'-')}.pdf`;
 res.set({'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${filename}"`,'Content-Length':pdf.length});
 res.send(pdf);
});

// -------------------- LEAVE MANAGEMENT --------------------
const leaveReviewRoles=['Admin','Project Leader'];
const leaveTypes=['Annual leave','Sick leave','Personal leave','Unpaid leave','Parental leave','Bereavement leave','Compensatory leave'];
const notifyUsers=async(users,payload)=>{
 const unique=[...new Map(users.filter(Boolean).map(u=>[String(u._id),u])).values()];
 if(unique.length)await Notification.insertMany(unique.map(u=>({user_id:u._id,...payload})));
};
const workingDays=(start,end)=>{
 let count=0;const date=new Date(`${start}T12:00:00Z`),last=new Date(`${end}T12:00:00Z`);
 while(date<=last){const day=date.getUTCDay();if(day!==0&&day!==6)count++;date.setUTCDate(date.getUTCDate()+1);}
 return count;
};
const isRealCalendarDate=value=>{const date=new Date(`${value}T00:00:00Z`);return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;};
const leaveYearSplit=(rows,year)=>{
 const start=`${year}-01-01`,end=`${year}-12-31`;let paidUsed=0,lop=0;const splits={};
 const approved=rows.filter(x=>x.status==='Approved').sort((a,b)=>a.start_date.localeCompare(b.start_date)||String(a._id).localeCompare(String(b._id)));
 for(const row of approved){let paid=0,loss=0;const from=row.start_date<start?start:row.start_date,to=row.end_date>end?end:row.end_date;if(from>to)continue;
  const dates=[];if(Array.isArray(row.selected_dates)&&row.selected_dates.length){for(const date of row.selected_dates){if(date>=from&&date<=to)dates.push({date,days:row.duration&&row.duration!=='Full day'?0.5:1});}}else if(row.duration&&row.duration!=='Full day'){if(from===to)dates.push({date:from,days:0.5});}else{const d=new Date(`${from}T12:00:00Z`),last=new Date(`${to}T12:00:00Z`);while(d<=last){const day=d.getUTCDay();if(day!==0&&day!==6)dates.push({date:d.toISOString().slice(0,10),days:1});d.setUTCDate(d.getUTCDate()+1)}}
  for(const item of dates){const amount=row.leave_type==='Unpaid leave'?0:Math.min(item.days,Math.max(0,12-paidUsed));const itemLop=item.days-amount;paid+=amount;loss+=itemLop;if(row.leave_type!=='Unpaid leave')paidUsed+=amount;}
  if(row.leave_type==='Unpaid leave')loss=dates.reduce((s,x)=>s+x.days,0);
  splits[String(row._id)]={paid_days:paid,lop_days:loss};lop+=loss;
 }
 return {year,annual_entitlement:12,paid_used:Number(paidUsed.toFixed(1)),paid_remaining:Number(Math.max(0,12-paidUsed).toFixed(1)),approved_lop:Number(lop.toFixed(1)),splits};
};
r.get('/leave-requests',async(req,res)=>{
 const filter=leaveReviewRoles.includes(req.user.role)?{}:{user_id:req.user.id};
 const rows=await LeaveRequest.find(filter).sort({createdAt:-1}).limit(500);
 const plainRows=rows.map(row=>row.toObject());
 const splitCache=new Map();
 const requests=plainRows.map(row=>{
  const year=Number(String(row.start_date||'').slice(0,4))||new Date().getFullYear();
  const userId=String(row.user_id||'');
  const cacheKey=`${userId}:${year}`;
  if(!splitCache.has(cacheKey)){
   const employeeRows=plainRows.filter(item=>String(item.user_id||'')===userId);
   splitCache.set(cacheKey,leaveYearSplit(employeeRows,year).splits);
  }
  return {...row,...(splitCache.get(cacheKey)[String(row._id)]||{paid_days:0,lop_days:0})};
 });
 res.json(requests);
});
r.get('/leave-balance',async(req,res)=>{
 const year=Number(req.query.year||new Date().getFullYear());
 if(!Number.isInteger(year)||year<2000||year>2200)return res.status(400).json({message:'Choose a valid leave year'});
 let userId=req.user.id;
 if(req.query.user_id){if(!leaveReviewRoles.includes(req.user.role))return res.status(403).json({message:'You can only view your own leave balance'});if(!isValidId(req.query.user_id))return res.status(400).json({message:'Invalid employee'});userId=req.query.user_id;}
 const employee=await User.findById(userId).select('_id emp_id name role');if(!employee)return res.status(404).json({message:'Employee not found'});
 const start=`${year}-01-01`,end=`${year}-12-31`;
 const rows=await LeaveRequest.find({user_id:userId,start_date:{$lte:end},end_date:{$gte:start}}).sort({start_date:-1,createdAt:-1,_id:-1});
 const summary=leaveYearSplit(rows,year);
 res.json({...summary,user:{id:employee._id,emp_id:employee.emp_id,name:employee.name},pending_requests:rows.filter(x=>x.status==='Pending').length,requests:rows.map(x=>({...x.toObject(),...(leaveYearSplit(rows,year).splits[String(x._id)]||{paid_days:0,lop_days:0})}))});
});
r.post('/leave-requests',async(req,res)=>{
 const {leave_type,start_date,end_date,duration='Full day',reason}=req.body;
 const requestedDates=Array.isArray(req.body.selected_dates)?[...new Set(req.body.selected_dates.map(String))].sort():[];
 const start=String(start_date||requestedDates[0]||''),requestedEnd=String(end_date||requestedDates[requestedDates.length-1]||''),note=String(reason||'').trim();
 const end=duration!=='Full day'&&!requestedEnd?start:requestedEnd;
 if(!leaveTypes.includes(leave_type))return res.status(400).json({message:'Choose a valid leave type'});
 if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||start>end)return res.status(400).json({message:'Enter a valid date range'});
 if(!isRealCalendarDate(start)||!isRealCalendarDate(end))return res.status(400).json({message:'Enter real calendar dates'});
 if(!['Full day','First half','Second half'].includes(duration))return res.status(400).json({message:'Choose a valid leave duration'});
 if(duration!=='Full day'&&start!==end)return res.status(400).json({message:'Half-day leave must be for a single date'});
 if(note.length<5||note.length>1000)return res.status(400).json({message:'Reason must be between 5 and 1,000 characters'});
 const selectedDates= requestedDates.length ? requestedDates : (()=>{const list=[];const cursor=new Date(`${start}T12:00:00Z`),last=new Date(`${end}T12:00:00Z`);while(cursor<=last){if(cursor.getUTCDay()!==0)list.push(cursor.toISOString().slice(0,10));cursor.setUTCDate(cursor.getUTCDate()+1)}return list})();
 if(selectedDates.some(date=>!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)||!isRealCalendarDate(date)||date<start||date>end))return res.status(400).json({message:'Select only valid leave dates'});
 if(duration!=='Full day'&&selectedDates.length!==1)return res.status(400).json({message:'Half-day leave must be for a single date'});
 const days=duration==='Full day'?selectedDates.length:0.5;
 if(days<0.5)return res.status(400).json({message:'The selected date range contains no working days'});
 const existing=await LeaveRequest.find({user_id:req.user.id,status:{$in:['Pending','Approved']},start_date:{$lte:end},end_date:{$gte:start}}).select('start_date end_date selected_dates duration');
 const overlap=existing.some(row=>{const dates=Array.isArray(row.selected_dates)&&row.selected_dates.length?row.selected_dates:(()=>{const list=[];const cursor=new Date(`${row.start_date}T12:00:00Z`),last=new Date(`${row.end_date}T12:00:00Z`);while(cursor<=last){if(cursor.getUTCDay()!==0)list.push(cursor.toISOString().slice(0,10));cursor.setUTCDate(cursor.getUTCDate()+1)}return list})();return selectedDates.some(date=>dates.includes(date));});
 if(overlap)return res.status(409).json({message:'You already have a pending or approved leave request that overlaps these dates'});
 const user=await User.findById(req.user.id);
 if(!user)return res.status(401).json({message:'User account was not found'});
 const request=await LeaveRequest.create({user_id:user._id,emp_id:user.emp_id,employee_name:user.name,department:user.department,leave_type,start_date:start,end_date:end,selected_dates:selectedDates,duration,days,reason:note});
 const reviewers=await User.find({role:{$in:leaveReviewRoles},active:true}).select('_id');
 await notifyUsers(reviewers,{type:'leave_request',title:'Leave request submitted',message:`${user.name} requested ${days} day${days===1?'':'s'} of ${leave_type.toLowerCase()} (${start} to ${end}).`,leave_request_id:request._id});
 res.status(201).json(request);
});
r.patch('/leave-requests/:id/decision',allow(...leaveReviewRoles),async(req,res)=>{
 if(!isValidId(req.params.id))return res.status(400).json({message:'Invalid leave request'});
 const {decision,note=''}=req.body;
 if(!['Approved','Rejected'].includes(decision))return res.status(400).json({message:'Decision must be Approved or Rejected'});
 const request=await LeaveRequest.findById(req.params.id);
 if(!request)return res.status(404).json({message:'Leave request not found'});
 if(request.status!=='Pending')return res.status(409).json({message:'Only pending requests can be reviewed'});
 if(String(request.user_id)===String(req.user.id))return res.status(403).json({message:'You cannot approve or reject your own leave request'});
 const decisionNote=String(note).trim().slice(0,1000);
 const updated=await LeaveRequest.findOneAndUpdate({_id:request._id,status:'Pending'},{$set:{status:decision,reviewer_id:req.user.id,reviewer_name:req.user.name,decision_note:decisionNote,decided_at:new Date().toISOString()}},{new:true});
 if(!updated)return res.status(409).json({message:'This request has already been reviewed'});
 await notifyUsers([{_id:request.user_id}],{type:`leave_${decision.toLowerCase()}`,title:`Leave request ${decision.toLowerCase()}`,message:`Your ${request.leave_type.toLowerCase()} request for ${request.start_date} to ${request.end_date} was ${decision.toLowerCase()}${decisionNote?`: ${decisionNote}`:''}.`,leave_request_id:request._id});
 res.json(updated);
});
r.patch('/leave-requests/:id/cancel',async(req,res)=>{
 if(!isValidId(req.params.id))return res.status(400).json({message:'Invalid leave request'});
 const request=await LeaveRequest.findOne({_id:req.params.id,user_id:req.user.id});
 if(!request)return res.status(404).json({message:'Leave request not found'});
 if(request.status!=='Pending')return res.status(409).json({message:'Only pending leave requests can be cancelled'});
 const cancelled=await LeaveRequest.findOneAndUpdate({_id:request._id,status:'Pending'},{$set:{status:'Cancelled'}},{new:true});
 if(!cancelled)return res.status(409).json({message:'This request has already been reviewed'});
 const reviewers=await User.find({role:{$in:leaveReviewRoles},active:true}).select('_id');
 await notifyUsers(reviewers,{type:'leave_cancelled',title:'Leave request cancelled',message:`${request.employee_name} cancelled the ${request.leave_type.toLowerCase()} request for ${request.start_date} to ${request.end_date}.`,leave_request_id:request._id});
 res.json(request);
});
r.get('/notifications',async(req,res)=>{
 const rows=await Notification.find({user_id:req.user.id}).sort({createdAt:-1}).limit(50);
 res.json({items:rows,unread:rows.filter(row=>!row.read).length});
});
r.patch('/notifications/read-all',async(req,res)=>{
 await Notification.updateMany({user_id:req.user.id,read:false},{$set:{read:true}});res.json({message:'Notifications marked as read'});
});
r.patch('/notifications/:id/read',async(req,res)=>{
 if(!isValidId(req.params.id))return res.status(400).json({message:'Invalid notification'});
 const row=await Notification.findOneAndUpdate({_id:req.params.id,user_id:req.user.id},{$set:{read:true}},{new:true});
 if(!row)return res.status(404).json({message:'Notification not found'});res.json(row);
});

export default r;
