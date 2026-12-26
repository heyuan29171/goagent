"use strict";
const modelDefaults={epoch:0,distill:0,quant:0,inference:0,training:0,studied:0,lastModel:0};
const branches=[
  ["distill","\ud83d\udc23 \u84b8\u998f","\u6bcf\u7ea7\u70b9\u51fb\u57fa\u7840\u6536\u5165 +1\uff0cAgent \u6536\u5165 +25%\u3002","\u6a21\u578b\u5b66\u4f1a\u4e86\u6211\u7684\u5de5\u4f5c\u3002\u6211\u5b66\u4f1a\u4e86\u7ed9\u6a21\u578b\u5f00\u5de5\u8d44\u3002"],
  ["quant","\ud83e\uddca \u91cf\u5316","\u6bcf\u7ea7\u5e38\u9a7b\u4ea7\u7ebf\u989d\u5916\u4ea7\u51fa 25%\uff08\u5411\u4e0a\u53d6\u6574\uff09\uff0c\u4e91\u7b97\u529b\u6bcf\u6b21\u6ee1\u989d\u591a\u8dd1 1 \u79d2\u3002","\u663e\u5b58\u7701\u4e0b\u6765\u4e86\u3002\u8001\u677f\u95ee\uff0c\u5de5\u4f4d\u80fd\u4e0d\u80fd\u4e5f\u538b\u4e00\u538b\uff1f"],
  ["inference","\ud83d\ude80 \u63a8\u6d4b\u89e3\u7801","\u6bcf\u7ea7\u5168\u961f\u57fa\u7840 DPS +15%\uff0c\u4e0d\u589e\u52a0 Token \u6d88\u8017\u3002","\u5b83\u731c\u4e2d\u4e86\u6211\u7684\u4e0b\u4e00\u53e5\u8bdd\u3002\u662f\u300c\u7ee7\u7eed\u300d\u3002"]
];
const modelLevel=s=>s.distill+s.quant+s.inference;
// Past runs completed every milestone. Reserve the current sample until deployment.
const samples=s=>s.epoch?(s.epoch-1)*3+1+Number(s.tier>=4)+Number(s.world>0)-modelLevel(s):0;
const studyCost=s=>[0,120,1200][modelLevel(s)%3];
const studyTime=s=>[60,180,600][modelLevel(s)%3];
function validModel(s){
  return Object.keys(modelDefaults).every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)
    &&s.epoch<=6&&s.lastModel<=3&&s.training<=3&&branches.every(([k])=>s[k]<=6)
    &&(s.epoch||!modelLevel(s))&&samples(s)>=0&&s.studied<=studyTime(s)
    &&(s.training?samples(s)>0&&s[branches[s.training-1][0]]<6:!s.studied);
}
function study(seconds){
  if(g.training)g.studied=Math.min(studyTime(g),g.studied+seconds);
}
function trainModel(id){
  if(!g.epoch||!branches[id-1])return false;
  const key=branches[id-1][0];
  if(g.training){
    if(g.training!==id||g.studied<studyTime(g))return false;
    g[key]++;
    g.lastModel=id;
    g.training=g.studied=0;
  }else{
    if(!samples(g)||g[key]>=6||g.free<studyCost(g))return false;
    g.free-=studyCost(g);
    g.training=id;
  }
  return true;
}
function rebirth(){
  if(!finished()||g.epoch>=6||g.training)return;
  const old=g;
  if(!confirm("\u91cd\u542f\u5b87\u5b99\uff1f\u672c\u8f6e\u7684\u94b1\u3001Token\u3001\u56e2\u961f\u3001\u9879\u76ee\u548c\u4ee3\u7801\u5c06\u91cd\u7f6e\u3002\u4fdd\u7559\u81ea\u7814\u7b49\u7ea7\u3001\u672a\u7528\u6837\u672c\u548c\u51cf\u5c11\u52a8\u753b\u8bbe\u7f6e\u3002"))return;
  if(g!==old||!finished()||g.training)return;
  const fresh={...initial,epoch:g.epoch+1,reduced:g.reduced,lastModel:g.lastModel};
  for(const [key] of branches)fresh[key]=g[key];
  try{
    const encode=s=>JSON.stringify({...s,cash:String(s.cash)});
    localStorage.setItem(saveKey+".beforeRebirth",encode(g));
    localStorage.setItem(saveKey,encode(fresh));
  }catch{
    alert("\u65e0\u6cd5\u4fdd\u5b58\u65b0\u8fdb\u5ea6\uff0c\u8bf7\u68c0\u67e5\u6d4f\u89c8\u5668\u5b58\u50a8\u7a7a\u95f4\u3002\u672c\u8f6e\u672a\u91cd\u7f6e\u3002");
    return;
  }
  g=fresh;
  $("models").close();
  restartGame(true);
  window.scrollTo(0,0);
  $("models").showModal();
  $("models").scrollTop=0;
  renderResearch();
}
function bindResearch(){
  if(typeof window==="undefined"||host)return;
  $("modelLink").onclick=$("nextUniverse").onclick=()=>{
    $("models").showModal();
    $("models").scrollTop=0;
    renderResearch();
  };
  $("leaveLab").onclick=()=>$("models").close();
  $("rebirth").onclick=rebirth;
  for(const [i,[key,title,desc]] of branches.entries()){
    const row=document.createElement("article");
    row.innerHTML='<div><h3></h3><p></p></div><button></button>';
    row.querySelector("p").textContent=desc;
    row.id="branch-"+key;
    row.lastElementChild.onclick=()=>{
      tick();
      if(trainModel(i+1))draw();
    };
    $("branches").append(row);
  }
}
function renderResearch(){
  if(typeof window==="undefined"||host)return;
  const won=finished(),link=$("modelLink");
  setFlag(link,"hidden",!won&&!g.epoch);
  setFlag($("nextUniverse"),"hidden",!won);
  if(!won&&!g.epoch)return;
  const count=samples(g),total=studyTime(g),cost=studyCost(g);
  const readyModel=g.training&&g.studied===total;
  const action=won&&g.epoch<6&&!g.training;
  const label=readyModel?"\u90e8\u7f72\u65b0\u6a21\u578b":g.training?"\u8bad\u7ec3 "+Math.floor(100*g.studied/total)+"%":
    action?"\u91cd\u542f\u5b87\u5b99":count?"\u6837\u672c \u00d7"+count:modelLevel(g)===18?"\u7814\u53d1\u5b8c\u6210":"\u6536\u96c6\u6837\u672c";
  setText(link,"\ud83e\uddec \u81ea\u7814\u5b9e\u9a8c\u5ba4 \u00b7 \u7b2c "+(g.epoch+1)+" \u5b87\u5b99  \u203a  "+label);
  link.classList.toggle("available",!!(readyModel||action||(!g.training&&count&&g.free>=cost)));
  if(!$("models").open)return;
  setText($("edition"),"\u5c0f\u5c4b\u6a21\u578b v"+g.epoch+"."+modelLevel(g)+"\u3000\u00b7\u3000\u8f6c\u751f "+g.epoch+"/6");
  setText($("samples"),g.epoch?"\u5269\u4f59\u6837\u672c "+count+"\u3000\u00b7\u3000\u7814\u53d1 Token "+fmt(g.free)+"\u3000\u00b7\u3000\u5df2\u90e8\u7f72 "+modelLevel(g)+"/18":
    "\u5b87\u5b99\u8dd1\u901a\u4e86\uff01\u4e0b\u4e00\u8f6e\uff0c\u628a\u4f60\u5199\u8fc7\u7684\u4ee3\u7801\u53d8\u6210\u8bad\u7ec3\u6837\u672c\uff0c\u57f9\u517b\u81ea\u5df1\u7684\u6a21\u578b\u3002");
  setFlag($("trainingBar"),"max",g.training?total:18);
  setFlag($("trainingBar"),"value",g.training?g.studied:modelLevel(g));
  const nextSample=g.tier<4?"\u89e3\u9501\u5343\u95fb":!g.world?"\u8fdb\u5165\u661f\u9645\u9636\u6bb5":"\u4e0b\u6b21\u8f6c\u751f";
  setText($("trainingNote"),g.training?branches[g.training-1][1]+(readyModel?" \u00b7 \u8bad\u7ec3\u5b8c\u6210\uff0c\u70b9\u90e8\u7f72\u751f\u6548":" \u00b7 \u8fd8\u9700 "+(total-g.studied)+" \u5de5\u4f5c\u79d2\u3002Agent \u5f00\u5de5\u65f6\u8ba1\u65f6\uff0c\u79bb\u7ebf\u534a\u901f\u3002"):
    modelLevel(g)===18?"\u5168\u90e8\u8bad\u7ec3\u5b8c\u6210\uff01\u4f60\u7684\u5de5\u4f5c\u4ea4\u7ed9\u4e86 AI\uff0c\u5b83\u628a\u4f11\u5047\u7533\u8bf7\u4ea4\u7ed9\u4e86\u4f60\u3002":
    !g.epoch?"\u6bcf\u8f6e\u5728\u8f6c\u751f\u3001\u89e3\u9501\u5343\u95fb\u548c\u8fdb\u5165\u661f\u9645\u65f6\u5404\u83b7\u5f97 1 \u4efd\u6837\u672c\u3002":
    (count?"\u8bad\u7ec3\u6d88\u8017 1 \u4efd\u6837\u672c\u3001"+fmt(cost)+" \u7814\u53d1 Token\uff0c\u9700 "+total+" \u5de5\u4f5c\u79d2\u3002":"\u4e0b\u4e00\u4efd\u6837\u672c\u6765\u81ea"+nextSample+"\u3002"));
  for(const [i,[key,title]] of branches.entries()){
    const row=$("branch-"+key),btn=row.lastElementChild,active=g.training===i+1;
    setText(row.querySelector("h3"),title+" \u00b7 Lv."+g[key]+"/6");
    setFlag(btn,"disabled",!!(g.training?!active||!readyModel:!count||g[key]>=6||g.free<cost));
    setText(btn,g[key]>=6?"\u6ee1\u7ea7":active?readyModel?"\u90e8\u7f72":"\u8bad\u7ec3\u4e2d":g.training?"\u5fd9\u788c\u4e2d":!g.epoch?"\u8f6c\u751f\u540e":!count?"\u7f3a\u6837\u672c":g.free<cost?"\u7f3a Token":"\u8bad\u7ec3");
  }
  setText($("modelLog"),g.lastModel?branches[g.lastModel-1][3]:"\u5c0f\u52a9\u624b\uff1a\u5982\u679c\u6211\u63a5\u66ff\u4e86\u4f60\uff0c\u8c01\u6765\u70b9\u300c\u7ee7\u7eed\u300d\uff1f");
  setText($("legacy"),"\u7d2f\u8ba1\u57fa\u7840 DPS +"+(20*g.epoch+15*g.inference)+"%\uff08\u9010\u9879\u53d6\u6574\uff09\u3002"+(g.epoch>=6?"\u5df2\u5230\u6700\u7ec8\u5b87\u5b99\u3002":
    "\u6bcf\u6b21\u91cd\u542f\u6c38\u4e45\u589e\u52a0 20% \u57fa\u7840 DPS\u3002\u4fdd\u7559\u6a21\u578b\u548c\u6837\u672c\uff0c\u6e05\u7a7a\u672c\u8f6e\u8d44\u6e90\u3001\u56e2\u961f\u548c\u9879\u76ee\u3002"));
  setFlag($("rebirth"),"hidden",g.epoch>=6);
  setFlag($("rebirth"),"disabled",!action);
  setText($("rebirth"),!won?"\u5f81\u670d\u5b87\u5b99\u540e\u53ef\u8f6c\u751f":g.training?"\u8bf7\u5148\u5b8c\u6210\u8bad\u7ec3\u5e76\u90e8\u7f72":"\u8f6c\u751f \u00b7 \u542f\u52a8\u7b2c "+(g.epoch+2)+" \u5b87\u5b99");
}
