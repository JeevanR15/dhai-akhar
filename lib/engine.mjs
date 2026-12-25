// One swap engine for nine Indian scripts. They share one letter grid in Unicode,
// so a letter is (script base + offset) and the offset means the same sound everywhere.
const BASE={deva:0x900,beng:0x980,guru:0xa00,gujr:0xa80,orya:0xb00,taml:0xb80,telu:0xc00,knda:0xc80,mlym:0xd00};
const CONS={0x15:'k',0x16:'kh',0x17:'g',0x18:'gh',0x19:'n',0x1a:'ch',0x1b:'chh',0x1c:'j',0x1d:'jh',0x1e:'n',0x1f:'t',0x20:'th',0x21:'d',0x22:'dh',0x23:'n',0x24:'t',0x25:'th',0x26:'d',0x27:'dh',0x28:'n',0x29:'n',0x2a:'p',0x2b:'ph',0x2c:'b',0x2d:'bh',0x2e:'m',0x2f:'y',0x30:'r',0x31:'r',0x32:'l',0x33:'l',0x34:'zh',0x35:'v',0x36:'sh',0x37:'sh',0x38:'s',0x39:'h'};
const VOW={0x05:'a',0x06:'aa',0x07:'i',0x08:'ee',0x09:'u',0x0a:'oo',0x0b:'ru',0x0d:'e',0x0e:'e',0x0f:'e',0x10:'ai',0x11:'o',0x12:'o',0x13:'o',0x14:'au'};
const SIGN={0x3e:'aa',0x3f:'i',0x40:'ee',0x41:'u',0x42:'oo',0x43:'ru',0x45:'e',0x46:'e',0x47:'e',0x48:'ai',0x49:'o',0x4a:'o',0x4b:'o',0x4c:'au'};
const VIR=0x4d,NUK=0x3c;
const SOUTH=['taml','telu','knda','mlym'];
const LANG={hi:{s:'deva',drop:1},mr:{s:'deva',drop:1},bn:{s:'beng',drop:1,inh:'o'},gu:{s:'gujr',drop:1},pa:{s:'guru',drop:1},or:{s:'orya'},ta:{s:'taml'},te:{s:'telu'},kn:{s:'knda'},ml:{s:'mlym'}};
const PRE={'\u09dc':'\u09a1\u09bc','\u09dd':'\u09a2\u09bc','\u09df':'\u09af\u09bc','\u0b5c':'\u0b21\u0b3c','\u0b5d':'\u0b22\u0b3c','\u095c':'\u0921\u093c','\u095d':'\u0922\u093c','\u0a5c':'\u0a21\u0a3c'};
const CHIL={'\u0d7a':0x23,'\u0d7b':0x28,'\u0d7c':0x30,'\u0d7d':0x32,'\u0d7e':0x33};

// text -> words -> syllables. Each syllable knows its letters (parts) and its sound.
function parse(text,lang){
  const L=LANG[lang],b=BASE[L.s];
  text=text.normalize('NFC').replace(/[\u200c\u200d]/g,'').replace(/./gsu,c=>PRE[c]||c);
  const out=[];let word=null;
  const end=()=>{if(word){sound(word,L);out.push({w:word});word=null}};
  const cs=[...text];
  for(let i=0;i<cs.length;i++){
    const o=cs[i].codePointAt(0)-b;
    if(CHIL[cs[i]]!==undefined&&L.s==='mlym'){(word||=[]).push({t:cs[i],c:[CHIL[cs[i]]],v:'',parts:[cs[i]]});continue}
    if(o<0||o>0x7f||(o>=0x64&&o<=0x6f)){end();out.push({p:cs[i]});continue}
    word||=[];const last=word[word.length-1];
    if(CONS[o]){
      if(last&&last.open){last.c.push(o);last.t+=cs[i];last.parts.push('^'+cs[i]);last.open=0}
      else word.push({t:cs[i],c:[o],v:null,parts:[cs[i]]});
    }else if(VOW[o])word.push({t:cs[i],c:[],v:VOW[o],parts:[cs[i]]});
    else if(last){
      last.t+=cs[i];
      if(o===VIR){last.open=1}
      else if(o===NUK){last.nuk=1;last.parts[last.parts.length-1]+=cs[i]}
      else if(SIGN[o]){last.v=SIGN[o];last.parts.push(cs[i])}
      else if(o===1||o===2||o===0x70){last.n=o;last.parts.push(cs[i])}
      else if(o===0x71){last.add=1;last.parts.push(cs[i])}
      else if(o===3){last.h=1;last.parts.push(cs[i])}
      else last.parts.push(cs[i]);
    }
  }
  end();return out;
}
function sound(w,L){
  const s=L.s,inh=L.inh||'a',south=SOUTH.includes(s);
  w.forEach(y=>{if(y.open){y.v='';y.halt=1;y.parts.push(String.fromCodePoint(BASE[s]+VIR));y.open=0}});
  if(L.drop){ // silent "a": end of word, and between two voiced syllables
    const sil=y=>y&&y.v===null&&!y.n;
    const z=w.length-1;
    if(z>0&&sil(w[z])&&w[z].c.length<2){w[z].v='';w[z].quiet=1}
    for(let i=z-1;i>0;i--)if(sil(w[i])&&w[i].c.length<2&&w[i-1].v!==''&&w[i+1].v!==''&&w[i+1].c.length===1&&!w[i].nuk){w[i].v='';w[i].quiet=1}
  }
  w.forEach((y,i)=>{
    const prev=w[i-1],afterV=prev&&!prev.n&&prev.v!=='',afterN=prev&&prev.n;
    let c=y.c.map((o,k)=>{
      let r=CONS[o];
      if(s==='taml'){
        const geminate=y.c.length>1||(prev&&prev.halt&&prev.c[prev.c.length-1]===o)||y.halt&&w[i+1]&&w[i+1].c[0]===o;
        const nas=(prev&&prev.halt&&[0x19,0x1e,0x23,0x28,0x2e].includes(prev.c[0]))||(k>0&&[0x19,0x1e,0x23,0x28,0x2e].includes(y.c[k-1]));
        const soft=!geminate&&i>0||nas;
        if(o===0x15)r=soft?'g':'k';if(o===0x1f)r=soft?'d':'t';if(o===0x24)r=soft?'dh':'th';if(o===0x2a)r=soft?'b':'p';if(o===0x1a)r=nas?'j':geminate?'ch':'s';
      }else if(south){
        if(o===0x24)r='th';
        if(s==='mlym'&&o===0x1f&&y.c.length===1&&afterV)r='d';
      }
      if(s==='beng'&&o===0x2f)r=y.nuk?'y':'j';
      if((s==='beng'||s==='orya'||s==='deva'||s==='guru')&&y.nuk&&(o===0x21||o===0x22))r='r';
      return r;
    });
    for(let k=1;k<c.length;k++)if(c[k]===c[k-1]&&c[k].length>1)c[k-1]=c[k][0];
    if(y.halt&&w[i+1]&&s==='taml'&&w[i+1].c[0]===y.c[0]&&c[0].length>1)c[0]=c[0][0];
    let v=y.v===null?inh:y.v;
    if(y.halt&&s==='mlym'&&i===w.length-1)v='u';
    let n='';
    if(y.n===1)n=w[i+1]?'n':'';
    else if(y.n){const nx=w[i+1]&&w[i+1].c[0];n=nx>=0x2a&&nx<=0x2e||(!w[i+1]&&south)?'m':'n'}
    if(y.add&&w[i+1]&&w[i+1].c.length)n+=CONS[w[i+1].c[0]][0];
    y.r=c.join('')+v+n+(y.h?'h':'');
  });
}
// Same text written in another Indian script: move every letter across the grid.
const FALL={0x16:0x15,0x17:0x15,0x18:0x17,0x1b:0x1a,0x1c:0x1a,0x1d:0x1c,0x20:0x1f,0x21:0x1f,0x22:0x21,0x25:0x24,0x26:0x24,0x27:0x26,0x2b:0x2a,0x2c:0x2a,0x2d:0x2c,0x31:0x30,0x33:0x32,0x34:0x33,0x36:0x38,0x37:0x36,0x29:0x28,0x35:0x2c,0x0e:0x0f,0x12:0x13,0x46:0x47,0x4a:0x4b,0x0d:0x0f,0x11:0x13,0x45:0x47,0x49:0x4b,0x01:0x02,0x70:0x02,0x0b:0x30,0x43:0x41,0x03:0x39};
const real=c=>/\p{L}|\p{M}/u.test(c)&&/\p{Assigned}/u.test(c);
function carry(y,from,to){
  const a=BASE[from],b=BASE[to];
  return [...y.t].map(ch=>{
    if(CHIL[ch]!==undefined)return String.fromCodePoint(b+CHIL[ch],b+VIR);
    let o=ch.codePointAt(0)-a;if(o===0x71)return '';
    if(o===NUK&&!real(String.fromCodePoint(b+o))||(o===NUK&&(to==='mlym'||to==='telu')))return '';
    for(let k=0;k<5;k++){const c=String.fromCodePoint(b+o);if(real(c))return c;if(FALL[o]===undefined)return '';o=FALL[o]}
    return '';
  }).join('');
}
// Teaching order: always the smallest set of new letters that turns the most text native.
// Pass the letters the person already knows as `start`, so a new page continues from there.
function order(doc,start=[]){
  const need=new Map();doc.forEach(d=>d.w&&d.w.forEach(y=>{const p=[...new Set(y.parts)],k=p.sort().join(' ');const e=need.get(k)||{p,n:0};e.n++;need.set(k,e)}));
  const known=new Set(start),steps=[],all=[...need.values()];
  for(;;){let best=null;
    for(const e of all){const m=e.p.filter(x=>!known.has(x));if(!m.length)continue;
      const K=new Set([...known,...m]);let g=0;for(const f of all)if(f.p.some(x=>!known.has(x))&&f.p.every(x=>K.has(x)))g+=f.n;
      const sc=g/m.length;if(!best||sc>best.sc)best={sc,m}}
    if(!best)return steps;best.m.forEach(x=>known.add(x));steps.push(best.m)}
}
// Can this syllable be shown in the real script yet?
const canRead=(y,known)=>y.parts.every(p=>known.has(p));
export {parse,order,carry,canRead,LANG,BASE};
