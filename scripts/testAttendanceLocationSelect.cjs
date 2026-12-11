const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const cells=[], deps=[], cleanups=[], effects=[], animations=[], listeners=new Map();
let cursor=0, open=false, value, disabled=false, selected, dismissals=0, scrolls=0;
const React={useMemo:fn=>fn(),createElement:(type,props,...children)=>({type,props:{...props,children}}),
  useState(initial){const i=cursor++;if(!(i in cells))cells[i]=initial;return [cells[i],next=>cells[i]=typeof next==='function'?next(cells[i]):next]},
  useRef(initial){const i=cursor++;return cells[i]||=( {current:initial})},
  useEffect(fn,nextDeps){const i=cursor++;if(!deps[i]||nextDeps.some((v,j)=>v!==deps[i][j])){deps[i]=nextDeps;effects.push(()=>{cleanups[i]?.();cleanups[i]=fn()})}}
};
const native=Object.fromEntries(['FlatList','Pressable','Text','TextInput','View'].map(v=>[v,v]));
native.StyleSheet={create:v=>v};native.Platform={OS:'ios'};native.useWindowDimensions=()=>({height:844});
native.Keyboard={dismiss:()=>dismissals++,addListener:(event,fn)=>{listeners.set(event,fn);return {remove:()=>listeners.delete(event)}}};
native.Animated={View:'AnimatedView',Value:class{constructor(value){this.value=value}},timing:(value,config)=>({start(){animations.push(config);value.value=config.toValue},stop(){}})};
const data=[{_id:'office',name:'Head Office',displayName:'Head Office · Office'},...Array.from({length:20},(_,i)=>({_id:'center'+i,name:'Center '+i,developerName:i===3?'Acme Homes':'Developer',displayName:'Developer - Center '+i}))];
const imports={react:{__esModule:true,default:React,...React},'react-native':native,'@expo/vector-icons':{Feather:'Feather'}};
function load(file, extras={}) {
  const mod={exports:{}};
  const result=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020}});
  assert.equal(result.diagnostics.length,0);
  const available={...imports,...extras};
  vm.runInNewContext('(function(require,module,exports){'+result.outputText+'})',{})(name=>{assert.ok(name in available,name);return available[name]},mod,mod.exports);
  return mod.exports;
}
const fuzzy=load('utils/fuzzySearch.ts');
const Shared=load('components/common/FuzzySearchDropdown.tsx',{'../../utils/fuzzySearch':fuzzy,'../../myComponents/DropdownRNE/DropdownRNE':{__esModule:true,default:'DropdownRNE'}}).default;
const Component=load('myComponentsHRM/SearchBox/AttendanceLocationSelect.tsx',{'../../components/common/FuzzySearchDropdown':{__esModule:true,default:Shared}}).default;
const all=(node,type)=>Array.isArray(node)?node.flatMap(n=>all(n,type)):!node||typeof node!=='object'?[]:[...(node.type===type?[node]:[]),...all(node.props?.children,type)];
const text=node=>Array.isArray(node)?node.map(text).join(' '):node&&typeof node==='object'?text(node.props.children):typeof node==='string'?node:'';
const render=()=>{cursor=0;const wrapper=Component({data,value,open,disabled,onOpenChange:next=>open=next,onChange:next=>{value=next._id;selected=next}});const tree=wrapper.type(wrapper.props);effects.splice(0).forEach(fn=>fn());return tree};
let tree=render();assert.equal(all(tree,'Modal').length,0);assert.equal(animations.at(-1).toValue,0);
const trigger=()=>all(tree,'Pressable').find(n=>n.props.accessibilityLabel==='Select attendance location');
trigger().props.onPress();tree=render();assert.equal(open,true);assert.equal(trigger().props.accessibilityState.expanded,true);
assert.ok(animations.at(-1).toValue>0);assert.equal(animations.at(-1).duration,220);assert.equal(animations.at(-1).useNativeDriver,false);
const fullHeight=animations.at(-1).toValue;
listeners.get('keyboardWillShow')({endCoordinates:{height:350}});tree=render();assert.ok(animations.at(-1).toValue<fullHeight);
const list=()=>all(tree,'FlatList')[0];list().props.ref.current={scrollToOffset:()=>scrolls++};
all(tree,'TextInput')[0].props.onChangeText('  ACME  ');tree=render();assert.equal(list().props.data.length,1);assert.equal(list().props.data[0]._id,'center3');assert.equal(scrolls,1);
all(tree,'TextInput')[0].props.onChangeText('acne');tree=render();assert.equal(list().props.data[0]._id,'center3');
list().props.renderItem({item:list().props.data[0]}).props.onPress();tree=render();assert.equal(selected._id,'center3');assert.equal(selected,data[4]);assert.equal(open,false);assert.equal(animations.at(-1).toValue,0);assert.ok(text(trigger()).includes('Center 3'));assert.ok(dismissals>0);
trigger().props.onPress();tree=render();assert.equal(all(tree,'TextInput')[0].props.value,'');assert.equal(list().props.data.length,21);
assert.equal(list().props.keyboardShouldPersistTaps,'handled');assert.equal(list().props.nestedScrollEnabled,true);
all(tree,'TextInput')[0].props.onChangeText('not found');tree=render();assert.equal(list().props.data.length,0);assert.match(text(list().props.ListEmptyComponent),/No matching/);
all(tree,'Pressable').find(n=>n.props.accessibilityLabel==='Clear location search').props.onPress();tree=render();assert.equal(list().props.data.length,21);
disabled=true;tree=render();assert.equal(trigger().props.disabled,true);trigger().props.onPress();assert.equal(open,true);
const previous=selected;list().props.renderItem({item:data[0]}).props.onPress();assert.equal(selected,previous);
cleanups.forEach(fn=>fn?.());assert.equal(listeners.size,0);
console.log('PASS: shared fuzzy search, exact object selection, same-sheet dropdown, name/developer search, clear/empty states, selection, reopen reset, disabled state, keyboard resizing, animated expansion and cleanup.');
