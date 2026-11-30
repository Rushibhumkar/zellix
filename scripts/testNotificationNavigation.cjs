const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const {StackRouter,StackActions,CommonActions}=require('@react-navigation/routers');
const mod={exports:{}};
vm.runInNewContext('(function(module,exports){'+ts.transpileModule(fs.readFileSync('utils/notificationNavigation.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText+'})',{})(mod,mod.exports);
const {notificationTarget,openNotificationTarget}=mod.exports;
const ast=ts.createSourceFile('nav.tsx',fs.readFileSync('navigation/StackNavigation.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const registrations={};
function visit(n){if(ts.isJsxSelfClosingElement(n)&&n.tagName.getText(ast)==='Stack.Screen'){const a=n.attributes.properties;const name=a.find(p=>p.name?.getText(ast)==='name');const component=a.find(p=>p.name?.getText(ast)==='component');if(name&&ts.isStringLiteral(name.initializer))registrations[name.initializer.text]=component?.initializer?.expression?.getText(ast)}ts.forEachChild(n,visit)}visit(ast);
const id='66221dc54466e501b1aac626';
const cases=[['Lead','NotificationLeads','LeadsDetails','allLead','LeadsNavigator'],['Meeting','NotificationMeetings','MeetingDetails','AllMeetings','MeetingsNavigator'],['Booking','NotificationBookings','BookingDetail','allBookings','BookingNavigator'],['leave','NotificationLeave','LeaveDetail','AllLeave','AllLeaveStack'],['user','NotificationUsers','UserDetailHRM','AllUSersHRM','AllUsersHRMStack'],['attendance','NotificationAttendance','AttendanceDetail','AllAttendance','AttendanceStack']];
for(const [type,entry,detail,list,component] of cases){
 assert.equal(registrations[entry],component);
 for(const dataId of [id,undefined,'invalid']){
  const target=notificationTarget({type,dataId});assert.equal(target.screen,dataId===id?detail:list);
  let pushed;openNotificationTarget({push:(name,params)=>pushed={name,params}},target);assert.equal(pushed.name,entry);assert.notEqual(pushed.params.initial,false);
  if(dataId===id)assert.equal(target.params.item._id,id);
  const options={routeNames:['Dashboard','Notification',entry],routeParamList:{},routeGetIdList:{}};
  const router=StackRouter({initialRouteName:'Dashboard'});
  let state=router.getInitialState(options);state.routes[0].state={key:'existing-tab-state',history:[{key:'dashboard'},{key:'lead-tab'}]};
  state=router.getStateForAction(state,StackActions.push('Notification'),options);const notification=state.routes[1];const dashboard=state.routes[0];
  state=router.getStateForAction(state,StackActions.push(pushed.name,pushed.params),options);
  // React Navigation initializes a nested navigator at the requested screen unless initial:false.
  const nestedOptions={routeNames:[list,detail,'AnotherScreen'],routeParamList:{},routeGetIdList:{}};
  const nested=StackRouter({initialRouteName:pushed.params.screen});let child=nested.getInitialState(nestedOptions);
  assert.equal(child.routes.length,1);assert.equal(child.routes[0].name,target.screen);
  child=nested.getStateForAction(child,StackActions.push('AnotherScreen'),nestedOptions);child=nested.getStateForAction(child,CommonActions.goBack(),nestedOptions);
  assert.equal(nested.getStateForAction(child,CommonActions.goBack(),nestedOptions),null);
  state=router.getStateForAction(state,CommonActions.goBack(),options);
  assert.equal(state.routes[state.index],notification);assert.equal(state.routes[0],dashboard);assert.equal(state.routes[0].state.key,'existing-tab-state');
 }
}
assert.equal(notificationTarget({type:'LongCallReview',dataId:'pending'}).params.tab,'long');assert.equal(notificationTarget({type:'Unknown'}),null);
for(const file of ['screens/Leads/LeadsDetails.tsx','screens/Leads/CallListing.tsx'])assert.match(fs.readFileSync(file,'utf8'),/from === "notifications"/);
for(const file of ['screens/Leads/AllLeads.tsx','screens/Meetings/AllMeetings.tsx'])assert.doesNotMatch(fs.readFileSync(file,'utf8'),/showBackIcon=\{false\}/);
console.log('PASS: 18 CRM/HRMS detail/list scenarios, actual StackRouter Back and nested history, unchanged tab state, registered root targets, long-call and unknown targets.');
