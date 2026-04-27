/* ============================================================
   Hirschberg's Algorithm - Step-by-step Visualization
   ============================================================ */

let globalA = '', globalB = '';
let allSteps = [];
let currentStep = -1;
let currentFragments = [];
let fragmentIdCounter = 0;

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

function nwScoreRev(a, b) {
  const n = a.length;
  const m = b.length;
  let prev = Array.from({length: m+1}, (_,j) => j);
  for (let i = 1; i <= n; i++) {
    const cur = [i];
    for (let j = 1; j <= m; j++) {
      const cost = (a[n - i] === b[m - j]) ? 0 : 1;
      cur[j] = Math.min(prev[j-1]+cost, prev[j]+1, cur[j-1]+1);
    }
    prev = cur;
  }
  return prev;
}

function standardDPAlign(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({length: m + 1}, (_, i) => Array.from({length: n + 1}, (_, j) => i === 0 ? j : j === 0 ? i : 0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1
      );
    }
  }
  
  let alignedA = "", alignedB = "", ops = "";
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) {
      alignedA = a[i - 1] + alignedA;
      alignedB = b[j - 1] + alignedB;
      ops = (a[i - 1] === b[j - 1] ? 'M' : 'S') + ops;
      i--; j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      alignedA = a[i - 1] + alignedA;
      alignedB = '-' + alignedB;
      ops = 'D' + ops;
      i--;
    } else {
      alignedA = '-' + alignedA;
      alignedB = b[j - 1] + alignedB;
      ops = 'I' + ops;
      j--;
    }
  }
  return {a: alignedA, ops: ops, b: alignedB, dist: editDist(ops)};
}

function editDist(ops){return ops.split('').reduce((s,c)=>s+(c==='M'?0:1),0);}

function cloneFragments(frags) {
  return frags.map(f => ({...f}));
}

function recordSteps(a, b, pivot=false) {
  const steps = [];
  fragmentIdCounter = 0;
  currentFragments = [{ id: ++fragmentIdCounter, status: 'unsolved', a, b }];
  steps.push(cloneFragments(currentFragments));
  
  solveFragment(1, steps, pivot);
  
  return steps;
}

function solveFragment(id, steps, pivot) {
  let idx = currentFragments.findIndex(f => f.id === id);
  if (idx === -1) return;
  let frag = currentFragments[idx];
  
  frag.status = 'solving';
  steps.push(cloneFragments(currentFragments));

  const a = frag.a, b = frag.b;
  const m = a.length, n = b.length;

  if (m === 0) {
    frag.status = 'solved';
    frag.alignedA = '-'.repeat(n);
    frag.alignedB = b;
    frag.distance = n;
    steps.push(cloneFragments(currentFragments));
    return;
  }
  if (n === 0) {
    frag.status = 'solved';
    frag.alignedA = a;
    frag.alignedB = '-'.repeat(m);
    frag.distance = m;
    steps.push(cloneFragments(currentFragments));
    return;
  }
  if (m === 1 || n === 1) {
    const res = standardDPAlign(a, b);
    frag.status = 'solved';
    frag.alignedA = res.a;
    frag.alignedB = res.b;
    frag.distance = res.dist;
    steps.push(cloneFragments(currentFragments));
    return;
  }

  let mid = Math.floor(m / 2);
  if (pivot) mid = Math.floor(Math.random() * m);
  if (mid === 0) mid = 1;
  
  const aTop = a.slice(0, mid);
  const aBot = a.slice(mid);
  
  const sL = nwRow(aTop, b);
  const sR = nwScoreRev(aBot, b);
  
  let splitJ = 0;
  let minScore = Infinity;
  for (let j = 0; j <= n; ++j) {
      if (sL[j] + sR[n - j] < minScore) {
          minScore = sL[j] + sR[n - j];
          splitJ = j;
      }
  }

  frag.splitI = mid;
  frag.splitJ = splitJ;
  frag.splitScore = minScore;
  steps.push(cloneFragments(currentFragments));

  let id1 = ++fragmentIdCounter;
  let id2 = ++fragmentIdCounter;
  let f1 = { id: id1, status: 'unsolved', a: aTop, b: b.slice(0, splitJ) };
  let f2 = { id: id2, status: 'unsolved', a: aBot, b: b.slice(splitJ) };
  
  idx = currentFragments.findIndex(f => f.id === id); // Re-find index to be safe
  currentFragments.splice(idx, 1, f1, f2);
  steps.push(cloneFragments(currentFragments));

  solveFragment(id1, steps, pivot);
  solveFragment(id2, steps, pivot);
}

function align(a, b) {
  const lastStep = allSteps[allSteps.length - 1];
  let finalA = "", finalB = "", finalOps = "";
  lastStep.forEach(f => {
      finalA += f.alignedA;
      finalB += f.alignedB;
      for(let i=0; i<f.alignedA.length; i++){
          if(f.alignedA[i] === '-' || f.alignedB[i] === '-') finalOps += (f.alignedA[i]==='-' ? 'I' : 'D');
          else if(f.alignedA[i] === f.alignedB[i]) finalOps += 'M';
          else finalOps += 'S';
      }
  });
  return {a: finalA, b: finalB, ops: finalOps};
}

function runAlgorithm() {
  const a=document.getElementById('str1').value.trim().toUpperCase();
  const b=document.getElementById('str2').value.trim().toUpperCase();
  if(!a||!b){alert('Please enter both strings.');return;}

  globalA=a; globalB=b;
  
  allSteps=recordSteps(a,b,false);
  currentStep=-1;

  const al = align(a,b);

  document.getElementById('result-section').classList.remove('hidden');
  document.getElementById('edit-distance').textContent=editDist(al.ops);

  renderAlignment(al);

  goToStep(0);
  document.getElementById('result-section').scrollIntoView({behavior:'smooth'});
}

function goToStep(idx) {
  if(!allSteps.length) return;
  idx=Math.max(0,Math.min(idx,allSteps.length-1));
  currentStep=idx;
  
  const frags = allSteps[idx];
  const container = document.getElementById('fragments-container');
  
  let html = '';
  frags.forEach(f => {
    let cls = `status-${f.status}`;
    html += `<div class="fragment-block ${cls}">`;
    
    if (f.status === 'solved') {
       html += `<div class="frag-str">${f.alignedA}</div>`;
       html += `<div class="frag-str">${f.alignedB}</div>`;
       html += `<div class="frag-dist">Dist: ${f.distance}</div>`;
    } else {
       html += `<div class="frag-str">${f.a || 'ε'}</div>`;
       html += `<div class="frag-str">${f.b || 'ε'}</div>`;
       
       if (f.status === 'solving') {
           if (f.splitJ !== undefined) {
               html += `<div class="frag-status" style="color:var(--accent)">Split at i=${f.splitI}, j=${f.splitJ}</div>`;
           } else {
               html += `<div class="frag-status" style="color:var(--accent)">Solving...</div>`;
           }
       } else {
           html += `<div class="frag-status">Unsolved</div>`;
       }
    }
    
    html += `</div>`;
  });
  
  container.innerHTML = html;
  
  document.getElementById('step-counter').textContent=`Step ${idx+1} / ${allSteps.length}`;
  document.getElementById('progress-bar').style.width=`${((idx+1)/allSteps.length)*100}%`;

  document.getElementById('btn-first').disabled=idx===0;
  document.getElementById('btn-prev').disabled=idx===0;
  document.getElementById('btn-next').disabled=idx===allSteps.length-1;
  document.getElementById('btn-last').disabled=idx===allSteps.length-1;
}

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
