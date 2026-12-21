/* Estado en memoria: datos del usuario (S) y estado de la interfaz (U). */

const DEF_SET={club:'SOTOSOLIS F.C',kit1:'#10B981',kit2:'#0f2a3a',kitN:'#ffffff',league:12,mode:'auto'};
const S={players:[],matches:[],analyses:[],set:{...DEF_SET}};
const U={tab:'plantel',cat:'all',fam:'',q:'',sort:'aff',posMode:'auto',posCat:'all',wm:72,rivalPos:'',tier:'',ctKind:'att',ctSel:1,xiCat:'sen',xiForm:'4-3-3',xiStyle:'pc',pidOpen:false,hEdit:null,hPrefill:null,ana:null,open:{},pid:null,pMode:null,imp:null,newAna:null,anaModo:'partido',hjSort:'prom',fil:{comp:'',tier:'',rival:'',tac:'',desde:'',hasta:''},sel:[],hOpen:{}};

export {DEF_SET,S,U};
