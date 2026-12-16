export type ScoreRow = { student: string; scores: number[] };
export function itemAnalysis(rows: ScoreRow[]) {
  if (!rows.length) return [];
  const n = rows.length, qCount = Math.max(...rows.map(r=>r.scores.length));
  const totals = rows.map(r=>r.scores.reduce((a,b)=>a+(Number.isFinite(b)?b:0),0));
  const mean = totals.reduce((a,b)=>a+b,0)/n;
  const sd = n > 1 ? Math.sqrt(totals.reduce((a,b)=>a+(b-mean)**2,0)/(n-1)) : 0;
  return Array.from({length:qCount},(_,i)=>{
    const values=rows.map(r=>r.scores[i] ?? 0), max=Math.max(1,...values);
    const p=values.reduce((a,b)=>a+b,0)/(n*max);
    const sorted=rows.map((r,j)=>({score:r.scores[i]??0,total:totals[j]})).sort((a,b)=>b.total-a.total);
    const split=Math.max(1,Math.floor(n*.27));
    const top=sorted.slice(0,split).reduce((a,x)=>a+x.score,0)/split;
    const bottom=sorted.slice(-split).reduce((a,x)=>a+x.score,0)/split;
    const rjx=(top-bottom)/max;
    return { question:i+1, mean:values.reduce((a,b)=>a+b,0)/n, difficulty:p, discrimination:rjx, overallMean:mean, overallSd:sd };
  });
}
