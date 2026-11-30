const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,imports={}){const mod={exports:{}};const result=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React}});assert.equal(result.diagnostics.length,0);vm.runInNewContext('(function(require,module,exports){'+result.outputText+'})',{})(name=>{assert.ok(name in imports,name);return imports[name]},mod,mod.exports);return mod.exports;}
const fuzzy=load('utils/fuzzySearch.ts');
const statuses=[['contacted','Contacted'],['not_interested_buy_later','Not Interested Buy Later'],['not_interested','Not Interested'],['followUp_required','Follow Up Required'],['deal_booked','Deal Booked'],['meeting_scheduled','Meeting Scheduled'],['claimed','Claimed']].map(([_id,name])=>({_id,name}));
const search=fuzzy.createFuzzySearch(statuses,item=>[item.name,item._id]);
for(const [query,id] of [['conatcted','contacted'],['contcted','contacted'],['not intrested','not_interested'],['followup','followUp_required'],['folowup','followUp_required'],['notintrested','not_interested'],['folow up','followUp_required'],['deal_booked','deal_booked'],['meting scheduld','meeting_scheduled']])assert.equal(search(query)[0]?._id,id,query);
assert.equal(search('not interested')[0]._id,'not_interested');
assert.deepEqual(Array.from(search('   ')),statuses);assert.deepEqual(Array.from(search('---')),statuses);assert.equal(search('zzzzzzzz').length,0);assert.equal(search('x'.repeat(101)).length,0);
assert.ok(search('c').every(item=>fuzzy.normalizeSearch(item.name).includes('c')||fuzzy.normalizeSearch(item._id).includes('c')));
const locations=[{_id:'1',name:'Business Bay Sales Centre',developerName:'Damac',lat:25.1,lng:55.2,radiusMeters:150},{_id:'2',name:'Business Bay Sales Centre',developerName:'Emaar'},{_id:'3',name:'Café Gardens',developerName:'Other'},{_id:'4',name:'पुणे कार्यालय',developerName:'Local'}];
const centers=fuzzy.createFuzzySearch(locations,item=>[item.name,item.developerName]);
assert.equal(centers('damc buisness')[0],locations[0]);assert.equal(centers('bay damac')[0],locations[0]);assert.equal(centers('CAFE')[0],locations[2]);assert.equal(centers('पुणे')[0],locations[3]);
assert.deepEqual(Array.from(centers('business bay')).map(x=>x._id),['1','2']);assert.equal(centers('unrelatedzzzz').length,0);
const literalBeforeTypo=fuzzy.createFuzzySearch([{name:'Conatcted'},{name:'Contacted'}],item=>[item.name]);assert.equal(literalBeforeTypo('contacted')[0].name,'Contacted');
const cells=[],deps=[],cleanups=[],effects=[];let cursor=0;
const React={createElement:(type,props,...children)=>({type,props:{...props,children}}),useState:initial=>{const i=cursor++;if(!(i in cells))cells[i]=initial;return [cells[i],value=>cells[i]=typeof value==='function'?value(cells[i]):value]},useRef:initial=>{const i=cursor++;return cells[i]||={current:initial}},useMemo:fn=>fn(),useEffect:(fn,next)=>{const i=cursor++;if(!deps[i]||next.some((x,j)=>x!==deps[i][j])){deps[i]=next;effects.push(()=>{cleanups[i]?.();cleanups[i]=fn()})}}};
const native=Object.fromEntries(['View','Text','Pressable','TextInput','FlatList'].map(x=>[x,x]));
native.StyleSheet={create:x=>x};native.Platform={OS:'ios'};native.Animated={Value:class{},View:'AnimatedView',timing:()=>({start(){},stop(){}})};native.useWindowDimensions=()=>({height:844});native.Keyboard={dismiss(){},addListener:()=>({remove(){}})};
const imports={react:{__esModule:true,default:React,...React},'react-native':native,'@expo/vector-icons':{Feather:'Feather'},'../../utils/fuzzySearch':fuzzy};
const Shared=load('components/common/FuzzySearchDropdown.tsx',imports).default;
const all=(node,type)=>Array.isArray(node)?node.flatMap(n=>all(n,type)):!node||typeof node!=='object'?[]:[...(node.type===type?[node]:[]),...all(node.props?.children,type)];
let selected;const appearance=()=>({icon:'icon',color:'red'});
const props={data:statuses,value:'contacted',getValue:x=>x._id,getLabel:x=>x.name,getSearchTerms:x=>[x._id],onChange:item=>selected=item,disabledValues:['claimed'],placeholder:'Select Status',searchPlaceholder:'Search statuses',getOptionAppearance:appearance,label:'Lead Status',error:'Required'};
let overrides={};const render=()=>{cursor=0;const tree=Shared({...props,...overrides});effects.splice(0).forEach(fn=>fn());return tree;};
let tree=render();const trigger=()=>all(tree,'Pressable').find(n=>n.props.accessibilityLabel==='Select Status');const list=()=>all(tree,'FlatList')[0];const input=()=>all(tree,'TextInput')[0];
assert.equal(all(tree,'Modal').length,0);assert.equal(all(tree,'DropdownRNE').length,0);assert.equal(trigger().props.accessibilityState.expanded,false);
assert.ok(all(tree,'Text').some(n=>n.props.children.includes('Lead Status')));assert.ok(all(tree,'Text').some(n=>n.props.accessibilityRole==='alert'));
trigger().props.onPress();tree=render();assert.equal(trigger().props.accessibilityState.expanded,true);
input().props.onChangeText('conatcted');tree=render();assert.equal(list().props.data[0]._id,'contacted');
list().props.renderItem({item:list().props.data[0]}).props.onPress();tree=render();assert.equal(selected,statuses[0]);assert.equal(trigger().props.accessibilityState.expanded,false);
trigger().props.onPress();tree=render();assert.equal(input().props.value,'');
const claimed=list().props.data.find(x=>x._id==='claimed');const disabledRow=list().props.renderItem({item:claimed});assert.equal(disabledRow.props.disabled,true);const before=selected;disabledRow.props.onPress();assert.equal(selected,before);
input().props.onChangeText('zzzzzz');tree=render();assert.equal(list().props.data.length,0);
trigger().props.onPress();tree=render();trigger().props.onPress();tree=render();assert.equal(input().props.value,'');assert.equal(list().props.data.length,statuses.length);
overrides={disabled:true};tree=render();assert.equal(trigger().props.disabled,true);trigger().props.onPress();assert.equal(selected,before);list().props.renderItem({item:list().props.data[1]}).props.onPress();assert.equal(selected,before);
// The exact same renderer handles duplicate location labels and fresh coordinates.
overrides={data:locations,getSearchTerms:x=>[x.developerName],disabledValues:[],open:true};tree=render();input().props.onChangeText('emaar business');tree=render();list().props.renderItem({item:list().props.data[0]}).props.onPress();assert.equal(selected,locations[1]);
const updated={...locations[0],lat:26,radiusMeters:250};overrides={...overrides,data:[updated]};tree=render();list().props.renderItem({item:list().props.data[0]}).props.onPress();assert.equal(selected,updated);assert.equal(selected.radiusMeters,250);
const wrapper=load('screens/Leads/component/LeadStatusDropdown.tsx',{'react':imports.react,'react-native':native,'@expo/vector-icons':{Feather:'Feather'},'../../../components/common/FuzzySearchDropdown':{__esModule:true,default:Shared},'../../../utils/data':{statusColorObj:{}}}).default;
const statusWrapper=wrapper({arrOfObj:statuses,initialValue:'contacted',onChange:()=>{}});assert.equal(statusWrapper.type,Shared);assert.equal(statusWrapper.props.value,'contacted');
const locationWrapper=load('myComponentsHRM/SearchBox/AttendanceLocationSelect.tsx',{react:imports.react,'../../components/common/FuzzySearchDropdown':{__esModule:true,default:Shared}}).default;
assert.equal(locationWrapper({data:locations,open:true,onChange(){},onOpenChange(){}}).type,Shared);
const source=fs.readFileSync('components/common/FuzzySearchDropdown.tsx','utf8');assert.doesNotMatch(source,/DropdownRNE|react-native-element-dropdown|layout ===/);assert.equal((source.match(/<FlatList /g)||[]).length,1);assert.equal((source.match(/<TextInput /g)||[]).length,1);
assert.doesNotMatch(fs.readFileSync('myComponents/DropdownRNE/DropdownRNE.tsx','utf8'),/filterOptions|searchSession|acceptFilteredOption/);
cleanups.forEach(fn=>fn?.());
console.log('PASS: one identical dropdown renderer for lead statuses and locations; controlled/uncontrolled opening, fuzzy matches, icons/errors, disabled guards, close/reopen reset, duplicate IDs and current coordinates.');
const large=Array.from({length:1000},(_,i)=>({_id:String(i),name:`Business Bay Sales Center ${i}`,developerName:i%2?'Damac':'Emaar'}));
const largeSearch=fuzzy.createFuzzySearch(large,item=>[item.name,item.developerName]);
const started=performance.now();const largeMatches=largeSearch('damc buisness');
assert.equal(largeMatches.length,500);assert.ok(largeMatches.every(item=>item.developerName==='Damac'));
console.log(`PASS: 1,000-option search returns the 500 matching developer options (${Math.round(performance.now()-started)} ms on this host).`);

for (const file of ['screens/Leads/LeadsDetails.tsx','screens/Leads/CallListing.tsx','screens/Leads/component/QuickStatusSheet.tsx']) {
  assert.match(fs.readFileSync(file,'utf8'), /<LeadStatusDropdown[\s\S]*?arrOfObj=\{filteredLeadStatus\}/);
}
console.log('PASS: lead details, call-list outcome and listing quick-status flows all use the shared fuzzy status dropdown.');
