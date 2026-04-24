/* ============================================================
   Hirschberg's Algorithm – Interactive DP Matrix Stepper
   ============================================================ */

// ===== GLOBAL STATE =====
let globalA = '', globalB = '';
let fullDP = [];          // full (m+1)×(n+1) DP matrix
let allSteps = [];        // pre-recorded steps
let currentStep = -1;     // current step index
let showGlobalDP = false; // toggle for showing global vs local values
// cellState[i][j] = { revealed, fwd, onPath, val }
let cellState = [];

// ===== CORE NW SCORE ROW =====
function nwRow(a, b) {
  let prev = Array.from({length: b.length+1}, (_,j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j-1]+(a[i-1]===b[j-1]?0:1), prev[j]+1, cur[j-1]+1);
    prev = cur;
  }
  return prev;
}

// ===== FULL DP =====
function buildFullDP(a, b) {
  const m=a.length, n=b.length;
  const dp=Array.from({length:m+1},(_,i)=>Array.from({length:n+1},(_,j)=>i===0?j:j===0?i:0));
  for(let i=1;i<=m;i++) for(let j=1;j<=n;j++)
    dp[i][j]=Math.min(dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1),dp[i-1][j]+1,dp[i][j-1]+1);
  return dp;
}

function opsToCoords(ops, r0, c0) {
  const coords = [];
  let r = r0, c = c0;
  coords.push({r, c});
  for (let op of ops) {
    if (op === 'M' || op === 'S') { r++; c++; }
    else if (op === 'D') { r++; }
    else if (op === 'I') { c++; }
    coords.push({r, c});
  }
  return coords;
}

// ===== STEP RECORDING =====
function recordSteps(a, b) {
  const steps = [];
  steps.push({ type:'init', cells:[], active:null, splitCol:null, depth:-1 });
  _record(a, b, 0, 0, 0, steps);
  steps.push({ type:'done', cells:[], active:null, splitCol:null, depth:-1 });
  return steps;
}

function _record(a, b, aOff, bOff, depth, steps) {
  const m=a.length, n=b.length, aEnd=aOff+m, bEnd=bOff+n;

  if(m===0){
    const localDP = buildFullDP("", b);
    const cells=[];
    for(let j=bOff;j<=bEnd;j++) cells.push({r:aOff,c:j,fwd:true,val:localDP[0][j-bOff]});
    steps.push({type:'base',cells,active:{r1:aOff,r2:aEnd,c1:bOff,c2:bEnd},splitCol:null,newPathCells:opsToCoords('I'.repeat(n),aOff,bOff),depth});
    return;
  }
  if(n===0){
    const localDP = buildFullDP(a, "");
    const cells=[];
    for(let i=aOff;i<=aEnd;i++) cells.push({r:i,c:bOff,fwd:true,val:localDP[i-aOff][0]});
    steps.push({type:'base',cells,active:{r1:aOff,r2:aEnd,c1:bOff,c2:bEnd},splitCol:null,newPathCells:opsToCoords('D'.repeat(m),aOff,bOff),depth});
    return;
  }
  if(m===1||n===1){
    const localDP = buildFullDP(a, b);
    const cells=[];
    for(let i=aOff;i<=aEnd;i++) for(let j=bOff;j<=bEnd;j++) cells.push({r:i,c:j,fwd:true,val:localDP[i-aOff][j-bOff]});
    const ops = m===1 ? alignLen1(a,b).ops : alignLen1b(a,b).ops;
    steps.push({type:'base',cells,active:{r1:aOff,r2:aEnd,c1:bOff,c2:bEnd},splitCol:null,newPathCells:opsToCoords(ops,aOff,bOff),depth});
    return;
  }

  const mid=Math.floor(m/2);
  const aTop=a.slice(0,mid), aBot=a.slice(mid);
  const midRow=aOff+mid;

  const localDPFwd = buildFullDP(aTop, b);
  // ---- FORWARD PASS ----
  for(let i=aOff;i<=midRow;i++){
    const cells=[];
    const localI = i - aOff;
    for(let j=bOff;j<=bEnd;j++){
      cells.push({r:i,c:j,fwd:true,val:localDPFwd[localI][j-bOff]});
    }
    steps.push({type:'forward',cells,active:{r1:aOff,r2:midRow,c1:bOff,c2:bEnd},splitCol:null,depth});
  }

  const localDPBwd = buildFullDP(aBot.split('').reverse().join(''), b.split('').reverse().join(''));
  // ---- BACKWARD PASS ----
  for(let i=aEnd;i>=midRow;i--){
    const cells=[];
    const localI = aEnd - i;
    for(let j=bOff;j<=bEnd;j++){
      const localJ = bEnd - j;
      cells.push({r:i,c:j,fwd:false,val:localDPBwd[localI][localJ]});
    }
    steps.push({type:'backward',cells,active:{r1:midRow,r2:aEnd,c1:bOff,c2:bEnd},splitCol:null,depth});
  }

  // ---- SPLIT ----
  const scoreL=nwRow(aTop,b);
  const scoreR=nwRow(aBot.split('').reverse().join(''), b.split('').reverse().join(''));
  const combined=scoreL.map((v,j)=>v+scoreR[n-j]);
  const splitJ=combined.indexOf(Math.min(...combined));

  steps.push({
    type:'split',
    cells:[],active:{r1:aOff,r2:aEnd,c1:bOff,c2:bEnd},
    splitCol:bOff+splitJ, depth,
    newPathCells: [{r:midRow, c:bOff+splitJ}],
    // Map backwards score array to standard left-to-right representation
    scoreRows:{ fwd:scoreL, bwd:scoreL.map((_,j)=>scoreR[n-j]), combined, splitJ }
  });

  // ---- RECURSE ----
  // We insert a "clear" step to vividly simulate dumping linear memory before computing the subproblems
  steps.push({type:'clear', depth: depth+1, active: {r1:aOff, r2:midRow, c1:bOff, c2:bOff+splitJ}});
  _record(aTop, b.slice(0,splitJ), aOff, bOff, depth+1, steps);
  
  // Clear memory again before the second recursive subproblem
  steps.push({type:'clear', depth: depth+1, active: {r1:midRow, r2:aEnd, c1:bOff+splitJ, c2:bEnd}});
  _record(aBot, b.slice(splitJ), midRow, bOff+splitJ, depth+1, steps);
}

// ===== ALIGNMENT =====
function align(a, b) {
  if(!a.length) return {a:'-'.repeat(b.length),ops:'I'.repeat(b.length),b};
  if(!b.length) return {a,ops:'D'.repeat(a.length),b:'-'.repeat(a.length)};
  if(a.length===1) return alignLen1(a,b);
  if(b.length===1) return alignLen1b(a,b);
  const mid=Math.floor(a.length/2);
  const aTop=a.slice(0,mid), aBot=a.slice(mid);
  const n=b.length;
  const sL=nwRow(aTop,b);
  const sR=nwRow(aBot.split('').reverse().join(''),b.split('').reverse().join(''));
  const comb=sL.map((v,j)=>v+sR[n-j]);
  const sj=comb.indexOf(Math.min(...comb));
  const L=align(aTop,b.slice(0,sj)), R=align(aBot,b.slice(sj));
  return {a:L.a+R.a,ops:L.ops+R.ops,b:L.b+R.b};
}
function alignLen1(a,b){
  let best=Infinity,bj=-1;
  for(let j=0;j<b.length;j++){const c=j+(a[0]===b[j]?0:1)+(b.length-1-j);if(c<best){best=c;bj=j;}}
  if(b.length+1<best) return {a:a+'-'.repeat(b.length),ops:'D'+'I'.repeat(b.length),b:'-'+b};
  return {a:'-'.repeat(bj)+a[0]+'-'.repeat(b.length-bj-1),ops:'I'.repeat(bj)+(a[0]===b[bj]?'M':'S')+'I'.repeat(b.length-bj-1),b};
}
function alignLen1b(a,b){
  let best=Infinity,bi=-1;
  for(let i=0;i<a.length;i++){const c=i+(a[i]===b[0]?0:1)+(a.length-1-i);if(c<best){best=c;bi=i;}}
  if(a.length+1<best) return {a,ops:'D'.repeat(a.length)+'I',b:'-'.repeat(a.length)+b};
  return {a,ops:'D'.repeat(bi)+(a[bi]===b[0]?'M':'S')+'D'.repeat(a.length-bi-1),b:'-'.repeat(bi)+b[0]+'-'.repeat(a.length-bi-1)};
}
function editDist(ops){return ops.split('').reduce((s,c)=>s+(c==='M'?0:1),0);}

// ===== ENTRY POINT =====
function runAlgorithm() {
  const a=document.getElementById('str1').value.trim().toUpperCase();
  const b=document.getElementById('str2').value.trim().toUpperCase();
  if(!a||!b){alert('Please enter both strings.');return;}
  if(a.length>18||b.length>18){alert('Please keep strings ≤ 18 chars for clear visualization.');return;}

  globalA=a; globalB=b;
  fullDP=buildFullDP(a,b);

  // Default clean state
  cellState=Array.from({length:a.length+1},()=>Array.from({length:b.length+1},()=>({revealed:false,onPath:false,fwd:true,val:0})));

  // Record steps
  allSteps=recordSteps(a,b);
  currentStep=-1;
  showGlobalDP=false;

  // Show result section
  document.getElementById('result-section').classList.remove('hidden');
  document.getElementById('edit-distance').textContent=fullDP[a.length][b.length];
  document.getElementById('space-used').textContent=`O(${Math.min(a.length,b.length)+1})`;
  document.getElementById('time-complexity').textContent=`O(${2*((a.length+1) * (b.length+1))})`;

  // Render alignment
  const al=align(a,b);
  renderAlignment(al);

  // Build matrix HTML
  buildMatrixHTML(a,b);

  // Jump to step 0
  goToStep(0);
  document.getElementById('result-section').scrollIntoView({behavior:'smooth'});
}

// ===== MATRIX HTML =====
function buildMatrixHTML(a,b){
  const m=a.length, n=b.length;
  let html='<table class="dp-table"><tr><th></th><th>ε</th>';
  for(let j=0;j<n;j++) html+=`<th>${esc(b[j])}</th>`;
  html+='</tr>';
  for(let i=0;i<=m;i++){
    const rowLabel=i===0?'ε':esc(a[i-1]);
    html+=`<tr><th>${rowLabel}</th>`;
    for(let j=0;j<=n;j++){
      html+=`<td id="c${i}_${j}"></td>`;
    }
    html+='</tr>';
  }
  html+='</table>';
  document.getElementById('matrix-container').innerHTML=html;
}

// ===== STEP NAVIGATION =====
function goToStep(idx){
  if(!allSteps.length) return;
  idx=Math.max(0,Math.min(idx,allSteps.length-1));

  // We completely reconstruct state from step 0 to idx for robust backward/forward timeline dragging
  cellState=Array.from({length:globalA.length+1},()=>Array.from({length:globalB.length+1},()=>({revealed:false,onPath:false,fwd:true,val:0})));
  let traceNodes = []; // Array to build up discovered trace coordinates string dynamically
  
  for(let s=0;s<=idx;s++) {
    const step = allSteps[s];
    
    if(step.type === 'clear'){
      // Linear Space visualization: wipe all calculated subproblem matrices, keeping ONLY finalized path trace
      for(let r=0;r<=globalA.length;r++){
        for(let c=0;c<=globalB.length;c++){
          cellState[r][c].revealed = false;
        }
      }
    }
    
    if(step.cells){
      step.cells.forEach(({r,c,fwd,val})=>{
        cellState[r][c].revealed=true;
        cellState[r][c].fwd=fwd;
        cellState[r][c].val=val;
      });
    }
    
    if(step.newPathCells){
      step.newPathCells.forEach(({r,c})=>{
        cellState[r][c].onPath=true;
        const key = `${r},${c}`;
        if(!traceNodes.some(n => n.key === key)) {
          traceNodes.push({key, r, c, val: fullDP[r][c]});
        }
      });
    }
  }

  currentStep=idx;
  
  // Re-render completely the DOM
  for(let r=0;r<=globalA.length;r++) for(let c=0;c<=globalB.length;c++) renderCell(r,c);

  // Sort trace nodes so they logically build the path left-to-right visually
  traceNodes.sort((a,b) => a.r !== b.r ? a.r - b.r : a.c - b.c);

  // Update trace nodes UI
  const tc = document.getElementById('trace-container');
  if(traceNodes.length > 0 || idx > 0) {
    tc.classList.remove('hidden');
    document.getElementById('trace-nodes').innerHTML = traceNodes.map(n => 
      `<div class="trace-node"><span class="tn-coord">(${n.r},${n.c})</span><span class="tn-val">${n.val}</span></div>`
    ).join('');
  } else {
    tc.classList.add('hidden');
  }

  updateUI(allSteps[idx], idx);
}

function renderCell(r,c){
  const el=document.getElementById(`c${r}_${c}`); if(!el) return;
  const st=cellState[r][c];
  
  el.textContent = st.revealed ? st.val : '';
  
  let cn = '';
  if(st.revealed){
    cn += 'revealed ';
    cn += (st.fwd ? 'fwd ' : 'bwd ');
  }
  if(st.onPath) cn += 'on-path ';
  el.className = cn.trim();
}

// ===== UPDATE UI PANEL =====
function updateUI(step, idx){
  document.getElementById('step-counter').textContent=`Step ${idx+1} / ${allSteps.length}`;
  document.getElementById('progress-bar').style.width=`${((idx+1)/allSteps.length)*100}%`;

  document.getElementById('btn-first').disabled=idx===0;
  document.getElementById('btn-prev').disabled=idx===0;
  document.getElementById('btn-next').disabled=idx===allSteps.length-1;
  document.getElementById('btn-last').disabled=idx===allSteps.length-1;

  document.querySelectorAll('.split-col').forEach(el=>el.classList.remove('split-col'));
  document.querySelectorAll('.in-region').forEach(el=>el.classList.remove('in-region'));
  
  if(step.active){
    const {r1,r2,c1,c2}=step.active;
    for(let r=r1;r<=r2;r++) for(let c=c1;c<=c2;c++){
      const el=document.getElementById(`c${r}_${c}`); if(el) el.classList.add('in-region');
    }
  }

  if(step.splitCol!=null){
    for(let r=0;r<=globalA.length;r++){
      const el=document.getElementById(`c${r}_${step.splitCol}`); if(el) el.classList.add('split-col');
    }
    const th=document.querySelector(`.dp-table th:nth-child(${step.splitCol+2})`);
    if(th) th.classList.add('split-col');
  }

  const scorePanel=document.getElementById('score-panel');
  if(step.type==='split'&&step.scoreRows){
    scorePanel.classList.remove('hidden');
    const {fwd,bwd,combined,splitJ}=step.scoreRows;
    let html='';
    html+='<div class="score-row-label">Forward score:</div><div class="score-cells">';
    fwd.forEach(v=>{html+=`<div class="sc">${v}</div>`;});
    html+='</div>';
    html+='<div class="score-row-label">Backward score:</div><div class="score-cells">';
    (Array.isArray(bwd)?bwd:Array.from(bwd)).forEach(v=>{html+=`<div class="sc">${v}</div>`;});
    html+='</div>';
    html+='<div class="score-row-label">Combined:</div><div class="score-cells">';
    combined.forEach((v,j)=>{html+=`<div class="sc ${j===splitJ?'best':''}">${v}</div>`;});
    html+='</div>';
    document.getElementById('score-rows-content').innerHTML=html;
  } else { scorePanel.classList.add('hidden'); }

  const spanel=document.getElementById('subproblem-info');
  spanel.classList.remove('hidden');

  if(step.type === 'init' || step.type === 'done') {
    document.getElementById('sp-a').textContent=`"${globalA}"`;
    document.getElementById('sp-b').textContent=`"${globalB}"`;
    document.getElementById('sp-depth').textContent='-';
    document.getElementById('sp-phase').textContent=step.type==='init'?'Initialization':'Complete';
  } else if(step.active) {
    const {r1,r2,c1,c2}=step.active;
    document.getElementById('sp-a').textContent=`"${globalA.slice(r1,r2)}" [${r1}..${r2}]`;
    document.getElementById('sp-b').textContent=`"${globalB.slice(c1,c2)}" [${c1}..${c2}]`;
    document.getElementById('sp-depth').textContent=step.depth;
    let phaseName = step.type;
    if (step.type === 'forward') phaseName = 'Forward NW Phase';
    if (step.type === 'backward') phaseName = 'Backward NW Phase';
    if (step.type === 'split') phaseName = 'Split Computation';
    if (step.type === 'base') phaseName = 'Base Case';
    if (step.type === 'clear') phaseName = 'Memory Freed (Linear Space)';
    document.getElementById('sp-phase').textContent=phaseName;
  }
}

// ===== ALIGNMENT RENDER =====
function renderAlignment(al){
  const c=document.getElementById('alignment-display'); c.innerHTML='';
  const mkRow=(str,label,isOp)=>{
    const row=document.createElement('div'); row.className='align-row';
    const lbl=document.createElement('span'); lbl.className='align-label'; lbl.textContent=label;
    row.appendChild(lbl);
    const wrap=document.createElement('div'); wrap.className='align-chars';
    str.split('').forEach((ch,i)=>{
      const el=document.createElement('div');
      if(isOp){ el.className='align-op'; el.textContent=ch==='M'?'·':ch; }
      else { const op=al.ops[i]; el.className='align-char '+(ch==='-'?'gap':op==='M'?'match':op==='S'?'sub':'gap'); el.textContent=ch; }
      wrap.appendChild(el);
    });
    row.appendChild(wrap); return row;
  };
  c.appendChild(mkRow(al.a,'A:',false));
  c.appendChild(mkRow(al.ops,'',true));
  c.appendChild(mkRow(al.b,'B:',false));
}

function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
