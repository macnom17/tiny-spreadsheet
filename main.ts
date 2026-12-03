// Tiny spreadsheet: an evaluator for make.fun's formula subset (kit SPEC.md).
import{mkdirSync,readdirSync,readFileSync,writeFileSync}from'node:fs';
// A value is a number, a string, a boolean, null (blank) or an error {e: code}; a reference still to read is [c1, r1, c2, r2].
const e=c=>({e:c}),EV=e('#VALUE!'),EA=e('#N/A'),EN=e('#NUM!'),X=v=>v!==null&&typeof v=='object'&&typeof v.e=='string',F=x=>Number.isFinite(x)?x:EN;
const TR=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![A-Za-z0-9_.(])|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
const tk=s=>{const o=[];let a=0;while(a<s.length){TR.lastIndex=a;const m=TR.exec(s);if(!m)break;a=TR.lastIndex;o.push(m[1]?[1,+m[1]]:m[2]?[2,m[2].slice(1,-1).replaceAll('""','"')]:m[3]?[3,m[3].replaceAll('$','')]:m[4]?[4,m[4].toUpperCase()]:[5,m[5]])}return o};
const co=s=>[s.charCodeAt(0)-64,+s.slice(1)],PR={'=':1,'<>':1,'<':1,'>':1,'<=':1,'>=':1,'&':2,'+':3,'-':3,'*':4,'/':4,'^':5};
const NR=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
const N=v=>{if(typeof v=='number')return v;if(v===null)return 0;if(X(v))return v;if(typeof v=='boolean')return v?1:0;const m=NR.exec(v);return m?m[2]=='%'?+m[1]/100:+m[1]:EV};
const T=v=>typeof v=='string'?v:v===null?'':X(v)?v:typeof v=='boolean'?v?'TRUE':'FALSE':v===0?'0':String(Number(v.toPrecision(15)));
const B=v=>{if(typeof v=='boolean')return v;if(X(v))return v;if(v===null)return false;if(typeof v=='number')return v!==0;const u=v.toUpperCase();return u=='TRUE'?true:u=='FALSE'?false:EV};
const R=v=>typeof v=='number'?0:typeof v=='string'?1:2;
const O=(a,b)=>{if(a===null||b===null){if(a===b)return 0;const w=[0,'',false][R(a===null?b:a)];if(a===null)a=w;else b=w}const x=R(a),y=R(b);if(x!==y)return x<y?-1:1;if(x==1){const p=a.toLowerCase(),q=b.toLowerCase();return p<q?-1:p>q?1:0}const p=Number(a),q=Number(b);return p<q?-1:p>q?1:0};
const cn=s=>s[0]=="'"?s.slice(1):s=='TRUE'?true:s=='FALSE'?false:/^-?\d+(\.\d+)?$/.test(s)?+s:s;
const fv=v=>X(v)?v.e:typeof v=='boolean'?v?'TRUE':'FALSE':typeof v=='string'?JSON.stringify(v):String(v===0?0:v);
const evl=cells=>{
const at=new Map;for(const l of cells){const f=l[2][0]=='=';at.set(l[1]*32+l[0],{f,s:f?l[2].slice(1):null,v:f?void 0:cn(l[2]),c:0,q:0})}
let DRY=1,COL=null;
const V=v=>Array.isArray(v)?v[0]==v[2]&&v[1]==v[3]?cv(v[0],v[1]):EV:v;
const cv=(c,r)=>{const x=at.get(r*32+c);if(!x)return null;if(!x.f)return x.v;if(x.c)return e('#CIRC!');if(DRY)return 0;return x.v===void 0?x.v=V(ps(x.s))??0:x.v};
const CO=q=>{const o=[];for(let r=q[1];r<=q[3];r++)for(let c=q[0];c<=q[2];c++)o.push(cv(c,r));return o};
const NM=a=>{const o=[];for(const g of a){if(Array.isArray(g))for(const v of CO(g)){if(X(v))return v;if(typeof v=='number')o.push(v)}else{const v=N(g);if(X(v))return v;o.push(v)}}return o};
const SM=x=>x.reduce((s,v)=>s+v,0),AG=f=>a=>{const x=NM(a);return X(x)?x:f(x)};
const LK=(v,l,t)=>{let f=-1;for(let k=0;k<l.length;k++){const x=l[k];if(x===null||X(x)||R(x)!=R(v))continue;const o=O(x,v);if(t===0){if(o===0)return k}else if(t===1?o<=0:o>=0)f=k;else break}return f};
const W=v=>X(v)?v:Math.trunc(v),CN=(a,l,h)=>a.length>=l&&a.length<=h,G=(f,l,h)=>a=>CN(a,l,h)?f(a):EV;
const SD=(a,l)=>{if(!CN(a,1,2))return EV;const t=T(V(a[0]));if(X(t))return t;const n=a.length==2?W(N(V(a[1]))):1;if(X(n))return n;if(n<0)return EV;return l?t.slice(0,n):n===0?'':t.slice(-n)};
const PT=(a,k)=>{if(!CN(a,1,1))return EV;let n=N(V(a[0]));if(X(n))return n;n=Math.floor(n);if(n<61||n>2958465)return EN;const t=new Date((n-25569)*864e5);return[t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate()][k]};
const FN={
SUM:AG(x=>F(SM(x))),
AVERAGE:AG(x=>x.length?F(SM(x)/x.length):e('#DIV/0!')),
MIN:AG(x=>x.length?Math.min(...x):0),
MAX:AG(x=>x.length?Math.max(...x):0),
COUNT:a=>{let n=0;for(const g of a){if(Array.isArray(g))for(const v of CO(g))n+=typeof v=='number';else n+=typeof g=='number'||typeof g=='boolean'||typeof g=='string'&&!X(N(g))}return n},
IF:G(a=>{const c=B(V(a[0]));return X(c)?c:c?V(a[1]):a.length==3?V(a[2]):false},2,3),
VLOOKUP:G(a=>{const v=V(a[0]);if(X(v))return v;if(v===null)return EA;const q=Array.isArray(a[1])?a[1]:null;if(!q)return EV;const c=W(N(V(a[2])));if(X(c))return c;const p=a.length==4?B(V(a[3])):true;if(X(p))return p;if(c<1)return EV;if(c>q[2]-q[0]+1)return e('#REF!');const k=LK(v,CO([q[0],q[1],q[0],q[3]]),p?1:0);return k<0?EA:cv(q[0]+c-1,q[1]+k)},3,4),
INDEX:G(a=>{const q=Array.isArray(a[0])?a[0]:null;if(!q)return EV;let r=W(N(V(a[1]))),c=1;if(X(r))return r;if(a.length==3){c=W(N(V(a[2])));if(X(c))return c}else if(q[1]==q[3]&&q[2]>q[0]){c=r;r=1}if(r<1||c<1)return EV;if(r>q[3]-q[1]+1||c>q[2]-q[0]+1)return e('#REF!');return cv(q[0]+c-1,q[1]+r-1)},2,3),
MATCH:G(a=>{const v=V(a[0]);if(X(v))return v;if(v===null)return EA;const q=Array.isArray(a[1])?a[1]:null;if(!q)return EV;let t=1;if(a.length==3){t=W(N(V(a[2])));if(X(t))return t;t=Math.sign(t)}if(q[1]!==q[3]&&q[0]!==q[2])return EA;const k=LK(v,CO(q),t);return k<0?EA:k+1},2,3),
CONCAT:a=>{let s='';for(const g of a)for(const v of Array.isArray(g)?CO(g):[g]){const t=T(v);if(X(t))return t;s+=t}return s},
LEFT:a=>SD(a,1),RIGHT:a=>SD(a,0),
LEN:G(a=>{const t=T(V(a[0]));return X(t)?t:t.length},1,1),
DATE:G(a=>{const p=[];for(const g of a){const w=W(N(V(g)));if(X(w))return w;p.push(w)}const[y,m,d]=p;if(y<1900||y>9999)return EN;const v=Date.UTC(y,m-1,d)/864e5+25569;return v<61||v>2958465?EN:v},3,3),
YEAR:a=>PT(a,0),MONTH:a=>PT(a,1),DAY:a=>PT(a,2)};
function bn(o,a,b){if(o=='&'){const s=T(a);if(X(s))return s;const t=T(b);return X(t)?t:s+t}if('=<>'.includes(o)||o[1]=='='){if(X(a))return a;if(X(b))return b;const x=O(a,b);return o=='='?x===0:o=='<>'?x!==0:o=='<'?x<0:o=='>'?x>0:o=='<='?x<=0:x>=0}const x=N(a);if(X(x))return x;const y=N(b);if(X(y))return y;if(o=='/')return y===0?e('#DIV/0!'):F(x/y);if(o!='^')return F(o=='+'?x+y:o=='-'?x-y:x*y);if(x===0&&y===0)return EN;if(x===0&&y<0)return e('#DIV/0!');const p=Math.pow(x,y);return Number.isNaN(p)?EN:F(p)}
const ps=s=>{const t=tk(s);let i=0;const o=v=>t[i]&&t[i][0]==5&&t[i][1]==v,pr=()=>{const x=t[i++];if(x[0]<3)return x[1];if(x[0]==3){const[p,q]=x[1].split(':'),a=co(p);let r;if(q===undefined)r=[a[0],a[1],a[0],a[1]];else{const d=co(q);r=[Math.min(a[0],d[0]),Math.min(a[1],d[1]),Math.max(a[0],d[0]),Math.max(a[1],d[1])]}if(COL)COL.push(r);return r}if(x[0]==4){if(o('(')){i++;const g=[];if(!o(')')){g.push(ex(1));while(o(',')){i++;g.push(ex(1))}}i++;if(DRY)return 0;const f=FN[x[1]];return f?f(g):e('#NAME?')}return x[1]=='TRUE'?true:x[1]=='FALSE'?false:e('#NAME?')}const r=ex(1);i++;return r},un=()=>{if(o('-')||o('+')){const p=t[i++][1];if(p=='+')return V(un());const x=N(V(un()));return X(x)?x:x===0?0:-x}return pr()},ex=p=>{let a=un();while(o('%')){i++;const x=N(V(a));a=X(x)?x:x/100}let q;while((q=t[i]&&t[i][0]==5?PR[t[i][1]]:0)&&q>=p)a=bn(t[i++][1],V(a),V(ex(q+1)));return a};return ex(1)};
for(const x of at.values())if(x.f){COL=[];ps(x.s);x.q=COL}
COL=null;DRY=0;
const fm=[...at.keys()].filter(k=>at.get(k).f),dp=new Map;
for(const k of fm){const s=new Set;for(const q of at.get(k).q)for(const k2 of fm){const c=k2%32,r=(k2-c)/32;if(c>=q[0]&&c<=q[2]&&r>=q[1]&&r<=q[3])s.add(k2)}dp.set(k,[...s])}
for(const k of fm){const s=new Set,st=[...dp.get(k)];while(st.length){const n=st.pop();if(n===k){at.get(k).c=1;break}if(s.has(n))continue;s.add(n);st.push(...dp.get(n))}}
return cv};
for(const id of readdirSync('/input').sort()){const cs=[];for(const l of readFileSync('/input/'+id+'/workbook.txt','utf8').split('\n')){if(!l)continue;const t=l.indexOf('\t'),r=l.slice(0,t);cs.push([r.charCodeAt(0)-64,+r.slice(1),l.slice(t+1),r])}const cv=evl(cs);let o='';for(const l of cs)if(l[2][0]=='=')o+=l[3]+'\t'+fv(cv(l[0],l[1]))+'\n';mkdirSync('/output/'+id,{recursive:true});writeFileSync('/output/'+id+'/values.txt',o)}
