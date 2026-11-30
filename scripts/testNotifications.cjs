const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,imports){const mod={exports:{}};const out=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React}});assert.equal(out.diagnostics.length,0);vm.runInNewContext('(function(require,module,exports){'+out.outputText+'})',{})(name=>{assert.ok(name in imports,name);return imports[name]},mod,mod.exports);return mod.exports;}
let request;
const api=load('services/rootApi/notificationApi.ts',{'../authApi/axiosInstance':{axiosInstance:{post:async(...args)=>{request=args;return {data:{message:'done'}}}}}});
const navigationHelpers=load('utils/notificationNavigation.ts',{});
let navigations=[], reads=0, failRead=false, allow=true;
const cells=[];let cursor=0, cache, posts=0, reject=false, release, alerts=[], invalidations=0;
const React={createElement:(type,props,...children)=>({type,props:{...props,children}}),useState:initial=>{const i=cursor++;if(!(i in cells))cells[i]=initial;return [cells[i],value=>cells[i]=typeof value==='function'?value(cells[i]):value]},useRef:initial=>{const i=cursor++;return cells[i]||={current:initial}}};
const client={setQueryData:(key,fn)=>{assert.equal(key[1],'account');cache=fn(cache)},invalidateQueries:()=>{invalidations++;return Promise.resolve()}};
const native=Object.fromEntries(['FlatList','Text','View','TouchableOpacity','RefreshControl','ActivityIndicator','Pressable'].map(x=>[x,x]));native.StyleSheet={create:x=>x};native.Alert={alert:(...args)=>alerts.push(args)};
const imports={react:{__esModule:true,default:React,...React},moment:{__esModule:true,default:require('moment')},'react-native':native,
 '@tanstack/react-query':{useQueryClient:()=>client},'../../services/rootApi/notificationApi':{markAllNotificationsRead:()=>{posts++;return new Promise((resolve,rejectFn)=>release=()=>reject?rejectFn(Error('offline')):resolve({}))}},
 '@react-navigation/native':{useNavigation:()=>({push:(...args)=>navigations.push(args)})},'react-redux':{useSelector:()=>({user:{_id:'account',role:'agent'}})},
 '../../redux/userSlice':{selectUser:()=>{}},'@expo/vector-icons':{MaterialIcons:'Icon'},
 '../../services/rootApi/userApi':{getNotificationSeenById:async()=>{reads++;if(failRead)throw Error('offline')}},
 '../../hooks/useGetQuerryHRM':{useGetNotificationInCRM:()=>({data:cache.pages.flatMap(p=>p.data),unreadCount:cache.pages[0].unreadCount,isLoading:false,isError:false,isFetching:false,refetch:async()=>{},hasNextPage:false})},
 '../../utils/notificationNavigation':navigationHelpers,'../../services/rootApi/permissionApi':{useGetUserPermission:()=>({data:{}})},'../../utils/commonFunctions':{checkPermission:()=>allow},'../../const/color':{color:{}},'../../const/globalStyle':{shadowPrimaryColor:{}}};
for(const [name,type] of Object.entries({'../../components/Header':'Header','../../myComponentsHRM/LoadingCompo/LoadingCompo':'Loading','../../myComponents/NoDataFound/NoDataFound':'NoData','../../myComponents/CustomText/CustomText':'CustomText'}))imports[name]={__esModule:true,default:type};
const Screen=load('screens/Auth/Notification.tsx',imports).default;
const all=(node,type)=>Array.isArray(node)?node.flatMap(n=>all(n,type)):!node||typeof node!=='object'?[]:[...(node.type===type?[node]:[]),...all(node.props?.children,type)];
const render=()=>{cursor=0;return Screen()};const button=tree=>all(tree,'Pressable').find(n=>n.props.accessibilityLabel==='Mark all as read');
const fixture=()=>({pages:[{unreadCount:25,data:[{_id:'one',type:'Meeting',time:'2026-11-28',seen:false}]},{data:[{_id:'two',type:'Lead',time:'2026-11-27',seen:false}]}]});
(async()=>{
 await api.markAllNotificationsRead('account');assert.equal(request[0],'/api/user/notifications/read-all/account');
 cache=fixture();let tree=render();assert.equal(button(tree).props.disabled,false);
 const first=button(tree).props.onPress();const second=button(tree).props.onPress();assert.equal(posts,1);tree=render();assert.equal(button(tree).props.disabled,true);
 release();await Promise.all([first,second]);tree=render();assert.equal(cache.pages[0].unreadCount,0);assert.ok(cache.pages.every(p=>p.data.every(n=>n.seen)));assert.equal(button(tree).props.disabled,true);assert.equal(invalidations,1);
 cache=fixture();reject=true;tree=render();const failed=button(tree).props.onPress();release();await failed;assert.equal(cache.pages[0].unreadCount,25);assert.ok(cache.pages.every(p=>p.data.every(n=>!n.seen)));assert.equal(alerts.length,1);assert.equal(button(render()).props.disabled,false);
 reject=false;
 const id='66221dc54466e501b1aac626';
 async function click(note){cache={pages:[{unreadCount:1,data:[note]}]};const tree=render();const list=all(tree,'FlatList')[0];const group=list.props.renderItem({item:['Today',[note]]});const component=(function find(n){if(!n||typeof n!=='object')return null;if(typeof n.type==='function')return n;for(const c of n.props?.children?.flat(Infinity)||[]){const match=find(c);if(match)return match}return null})(group);assert.ok(component);return all(component.type(component.props),'TouchableOpacity')[0].props.onPress();}
 await click({_id:'note',type:'Meeting',dataId:id,seen:false});assert.equal(reads,1);assert.equal(navigations.at(-1)[0],'NotificationMeetings');assert.equal(navigations.at(-1)[1].params.item._id,id);
 const before=navigations.length;failRead=true;await click({_id:'failed',type:'Booking',dataId:id,seen:false});assert.equal(navigations.length,before);failRead=false;
 allow=false;await click({_id:'denied',type:'Meeting',dataId:id,seen:true});assert.equal(navigations.length,before);allow=true;
 await click({_id:'read',type:'Lead',dataId:id,seen:true});assert.equal(navigations.at(-1)[1].screen,'LeadsDetails');
 await click({_id:'missing',type:'Booking',seen:true});assert.equal(navigations.at(-1)[1].screen,'allBookings');
 await click({_id:'unknown',type:'Unknown',seen:true});assert.equal(navigations.length,before+2);
 console.log('PASS: notification read-before-navigation, read failure, permissions, detail/list fallback, unknown type.');
 console.log('PASS: mobile mark-all API, duplicate prevention, loading state, all cached pages updated after success, account scope and failed-request rollback.');
})().catch(error=>{console.error(error);process.exitCode=1});
