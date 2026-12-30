import mongoose from 'mongoose';
const {Schema,model}=mongoose;
export const User=model('User',new Schema({
 emp_id:{type:String,required:true,unique:true,trim:true},name:{type:String,required:true},department:String,
 role:{type:String,enum:['Admin','Project Leader','Employee','Accounts'],required:true},
 shift:{type:String,enum:['GENERAL','FIRST','SECOND','SATURDAY']},
 date_of_birth:String,date_of_joining:String,blood_group:String,designation:String,
 monthly_salary:{type:Number,min:0},basic_salary:{type:Number,min:0},
 pan:String,bank_name:String,account_holder_name:String,account_number:String,ifsc_code:String,branch_name:String,
 payroll_enabled:{type:Boolean,default:true},
 password:{type:String,required:true},active:{type:Boolean,default:true}
},{timestamps:true}));
export const ProjectModule=model('ProjectModule',new Schema({project_name:{type:String,required:true},total_estimated_hours:{type:Number,default:0},delivery_date:String,start_date:String,model_no:{type:String,required:true},module_estimated_time:{type:String,default:'00:00'},activities:{type:[String],default:[]}},{timestamps:true}));
export const OperatorEntry=model('OperatorEntry',new Schema({user_id:{type:Schema.Types.ObjectId,ref:'User'},emp_id:String,name:String,department:String,date:String,shift:{type:String,enum:['GENERAL','FIRST','SECOND','SATURDAY']},category:{type:String,enum:['Normal','OT','Sharing'],default:'Normal'},sharing_owner_user_id:{type:Schema.Types.ObjectId,ref:'User'},sharing_owner_emp_id:String,sharing_owner_name:String,requested_ot_hours:{type:String,default:'00:00'},production_hours:String,extra_hours:String,sl_no:Number,project_name:String,model_no:String,activity:String,estimated_time:String,time_taken:String,status:String,remarks:String,deleted_time_log:{type:String,default:'00:00'}},{timestamps:true}));
export const ModuleWork=model('ModuleWork',new Schema({user_id:{type:Schema.Types.ObjectId,ref:'User',required:true},emp_id:{type:String,required:true},name:String,project_name:{type:String,required:true},model_no:{type:String,required:true},estimated_time:{type:String,required:true},actual_minutes:{type:Number,default:0,min:0},ot_minutes_included:{type:Number,default:0,min:0},status:{type:String,enum:['In Progress','Complete'],default:'In Progress'},completed_at:String},{timestamps:true}).index({user_id:1,project_name:1,model_no:1},{unique:true}));
export const ProjectLeaderEntry=model('ProjectLeaderEntry',new Schema({project_name:String,operator_name:String,date:String,total_hours:Number,comments:String},{timestamps:true}));
export const AccountsEntry=model('AccountsEntry',new Schema({
 project_name:String,start_date:String,estimated_hours:Number,delivery_schedule:String,dispatched:String,hours_taken:Number,hours_difference:Number,
 invoice_number:String,invoice_date:String,po_number:String,currency:{type:String,default:'INR'},
 company_name:String,company_address_line1:String,company_address_line2:String,company_city:String,company_state:String,company_country:String,company_postal_code:String,
 bill_to_client_name:String,bill_to_company_name:String,bill_to_address_line1:String,bill_to_address_line2:String,bill_to_city:String,bill_to_postal_code:String,bill_to_country:String,
 for_recipient_name:String,for_company_name:String,for_address_line1:String,for_address_line2:String,for_city:String,for_postal_code:String,for_country:String,
 item_description:String,item_project_name:String,item_quantity:{type:Number,default:1},item_unit_price:Number,item_amount:Number,subtotal:Number,
 bank_name:String,bank_ifsc:String,bank_swift:String,bank_account_number:String,bank_account_name:String,
 payment_date:String
},{timestamps:true}));
export const InvoiceSettings=model('InvoiceSettings',new Schema({
 key:{type:String,default:'default',unique:true},
 company_name:String,company_address_line1:String,company_address_line2:String,company_city:String,company_state:String,company_country:String,company_postal_code:String,
 bank_name:String,bank_ifsc:String,bank_swift:String,bank_account_number:String,bank_account_name:String
},{timestamps:true}));
export const Project=model('Project',new Schema({name:String,model_no:String,client:String,start_date:String,end_date:String,status:String},{timestamps:true}));
export const LeaveRequest=model('LeaveRequest',new Schema({
 user_id:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true},
 emp_id:{type:String,required:true},employee_name:{type:String,required:true},department:String,
 leave_type:{type:String,required:true,enum:['Annual leave','Sick leave','Personal leave','Unpaid leave','Parental leave','Bereavement leave','Compensatory leave']},
 start_date:{type:String,required:true},end_date:{type:String,required:true},selected_dates:{type:[String],default:[]},days:{type:Number,required:true,min:0.5},
 duration:{type:String,enum:['Full day','First half','Second half'],default:'Full day'},reason:{type:String,required:true,maxlength:1000},
 status:{type:String,enum:['Pending','Approved','Rejected','Cancelled'],default:'Pending',index:true},
 reviewer_id:{type:Schema.Types.ObjectId,ref:'User'},reviewer_name:String,decision_note:{type:String,default:''},decided_at:String
},{timestamps:true}));
export const Notification=model('Notification',new Schema({
 user_id:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true},type:{type:String,required:true},
 title:{type:String,required:true},message:{type:String,required:true},link:{type:String,default:'leave'},
 read:{type:Boolean,default:false,index:true},leave_request_id:{type:Schema.Types.ObjectId,ref:'LeaveRequest'}
},{timestamps:true}));

export const OvertimeRequest=model('OvertimeRequest',new Schema({
 user_id:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true},emp_id:String,employee_name:String,department:String,
 date:{type:String,required:true},project_name:String,model_no:String,work_status:{type:String,enum:['In hand','Complete'],default:'In hand'},requested_minutes:{type:Number,required:true,min:1},
 approved_minutes:{type:Number,min:0,default:null},status:{type:String,enum:['Pending','Approved','Rejected'],default:'Pending',index:true},
 approver_id:{type:Schema.Types.ObjectId,ref:'User'},approver_name:String,approved_at:String
},{timestamps:true}));
