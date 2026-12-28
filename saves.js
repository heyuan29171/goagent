"use strict";
// Keep a copy of the exact bytes we read. A suspended tab must never save over a newer game.
let lastSaveText=null,saveLocked="",saveNotice="",lastBackupTime=-Infinity;
let writeFailed=false,deviceStore=null,saveBusy=false,deviceOnly=false,backupFailed=false;
const packProgress=state=>({...state,cash:String(state.cash)});
function parseProgress(raw){
  if(typeof raw!=="string"||!raw||raw.length>65536)return null;
  try{return decodeProgress(JSON.parse(raw))}catch{return null}
}
function loadProgress(device){
  if(host){
    if(host.saved!==undefined){
      const data=decodeProgress(host.saved);
      if(!data||!data.savedAt)throw Error("Invalid save");
      g=data;
    }
    return;
  }
  deviceStore=device;
  const backupKey=saveKey+".backup";
  let readFailed=false,backup=null,primary=null;
  try{
    lastSaveText=localStorage.getItem(saveKey);
    primary=parseProgress(lastSaveText);
  }catch{readFailed=true}
  if(!primary)try{backup=localStorage.getItem(backupKey)}catch{readFailed=true}
  const fallback=primary||parseProgress(backup);
  const portable=device?.read(parseProgress);
  // A verified native file can still be used while the WebView denies all storage.
  deviceOnly=!!(readFailed&&portable&&device?.usable()&&!primary);
  if(readFailed&&!deviceOnly)saveLocked="未能读取本机存档，已暂停写入。请重新打开，或先导出本局进度。";
  if(!fallback&&!portable&&(lastSaveText!==null||backup!==null||device?.unreadable)){
    saveLocked="存档无法校验，原档已保留。自动保存已暂停，请导入备份或重新打开。";
  }
  if(!fallback&&!portable&&device?.uncertain)saveLocked="暂时无法检查设备副本。请重新打开再试，或导出当前存档码。";
  if(portable&&(!fallback||portable.savedAt>fallback.savedAt)){
    g=portable;
    saveNotice="已从设备副本找回进度";
  }else if(fallback){
    g=fallback;
    if(!primary)saveNotice="已从本机备份找回进度";
  }
  if(!primary&&lastSaveText!==null&&saveNotice&&!readFailed){
    // Keep unreadable data for recovery before repairing the primary slot.
    try{writeVerified(saveKey+".unreadable",lastSaveText)}
    catch{saveLocked="已读入备份，无法保留损坏的原档。请先导出存档码。"}
  }
}
function writeVerified(key,raw){
  localStorage.setItem(key,raw);
  if(localStorage.getItem(key)!==raw)throw Error("Save not persisted");
}
function checkCurrent(){
  if(saveLocked)throw Error("Save protected");
  if(localStorage.getItem(saveKey)!==lastSaveText){
    saveLocked="另一页面已更改存档。本页已停止写入，请先导出本局进度再重开。";
    throw Error("Save changed");
  }
}
function saveFeedback(text,failed=false){
  if(typeof window==="undefined")return;
  const reason=saveLocked||(failed?text:"");
  if(reason&&$("saveWarning").hidden&&typeof hideTimer!=="undefined")notify("保存异常，请到设置备份存档");
  setFlag($("saveWarning"),"hidden",!reason);
  setText($("saveWarning"),reason?reason+" ›":"");
  setText($("saved"),reason||text);
  setText($("saveStatus"),reason||text);
  setFlag($("saveNow"),"disabled",!!saveLocked||saveBusy);
  setFlag($("restart"),"disabled",!!saveLocked||saveBusy);
}
function refreshSaveStatus(){
  if(host||typeof window==="undefined")return;
  if(saveLocked||writeFailed){
    saveFeedback("保存未成功，请勿退出。请重试保存或导出存档码。",true);
    return;
  }
  let label=lastSaveText===null?"尚未开始，首次操作后自动保存":"✓ 已保存到本机";
  if(deviceOnly)label="网页存储不可用，使用设备副本";
  if(saveNotice)label=saveNotice;
  if(backupFailed)label+=" · 本机备份失败，请导出存档码";
  if(deviceStore)label+=deviceStore.status();
  if(deviceOnly&&!deviceStore.usable()){
    saveFeedback("设备副本保存失败，请勿退出。请先导出存档码。",true);
    return;
  }
  saveFeedback(label);
}
function hasProgress(s){
  return !!(s.clicks||s.worked||s.cash||s.level||s.ai||s.agent||s.epoch||s.reduced);
}
function save(force=false){
  g.savedAt=Date.now();
  if(host){
    if(!saveBusy)host.save(packProgress(g));
    return;
  }
  if(saveBusy||saveLocked||(!force&&lastSaveText===null&&!hasProgress(g))){
    refreshSaveStatus();
    return;
  }
  const raw=JSON.stringify(packProgress(g));
  if(deviceOnly){
    deviceStore.save(raw,force);
    refreshSaveStatus();
    return;
  }
  try{
    checkCurrent();
    writeVerified(saveKey,raw);
    lastSaveText=raw;
    writeFailed=false;
    if(force||g.savedAt-lastBackupTime>=15000){
      try{
        writeVerified(saveKey+".backup",raw);
        lastBackupTime=g.savedAt;
        backupFailed=false;
      }catch{backupFailed=true}
    }
    deviceStore?.save(raw,force);
  }catch{
    writeFailed=true;
    if(!saveLocked)deviceStore?.save(raw,force);
  }
  refreshSaveStatus();
}
// A backup code only carries game values. Do not read the clipboard or copy unrelated storage.
function portableFields(state){
  const values={};
  for(const key of Object.keys(initial)){
    const value=state[key];
    if(value!==undefined&&(value!==initial[key]||["version","cash","world","restored","savedAt"].includes(key)))
      values[key]=key==="cash"?String(value):value;
  }
  for(let n=1;n<=21;n++){
    const k="start"+n;
    if(Number.isSafeInteger(state[k])&&state[k]>=0)values[k]=state[k];
  }
  if("trial" in initial){
    for(const key of ["paydayStage","coffeeStage","trialStage"]){
      if(Number.isInteger(state[key])&&state[key]>=0&&state[key]<=21)values[key]=state[key];
    }
    if(typeof state.overtime==="string"&&/^\d{1,80}$/.test(state.overtime))values.overtime=state.overtime;
  }
  return values;
}
function makeSaveCode(){
  return "GA1."+btoa(JSON.stringify(portableFields(g)));
}
function readSaveCode(code){
  const text=code.replace(/\s/g,"");
  if(!/^GA1\.[A-Za-z0-9+/]+=*$/.test(text)||text.length>16384)return null;
  const decoded=atob(text.slice(4));
  const raw=JSON.parse(decoded);
  if(!raw||raw.version!==initial.version||typeof raw.cash!=="string"||!/^\d{1,80}$/.test(raw.cash)||
    !Number.isSafeInteger(raw.savedAt)||raw.savedAt<=0||!Number.isInteger(raw.world)||!Number.isSafeInteger(raw.restored))return null;
  const data={...initial,...portableFields(raw)};
  if(!validModel(data)||data.tokens>1e12||data.free>1e12||data.awayPart>=2000||
    data.worked>1e14||data.clicks>1e14||data.bonus>1e14||data.continues>1e14||
    data.trial>data.tokens||data.coffee>600||data.patches>4095||
    data.victory&&data.world!==worlds.length||data.world&&data.tier!==9||
    data.earlyRebirth&&!earlyRun(data))return null;
  for(let n=0;n<=9;n++)if(data["rank"+n]>40)return null;
  return decodeProgress(data);
}
async function commitProgress(nextState,kind){
  if(saveBusy)throw Error("Busy");
  saveBusy=true;
  try{
    const before=packProgress(g),after=packProgress(nextState);
    if(host)await host.commitRebirth(before,after,kind);
    else if(deviceOnly){
      if(!deviceStore.usable())throw Error("Native storage unavailable");
      deviceStore.save(JSON.stringify(before),true);
      await deviceStore.flush();
      if(!deviceStore.usable())throw Error("Backup failed");
      deviceStore.save(JSON.stringify(after),true);
      await deviceStore.flush();
      if(!deviceStore.usable())throw Error("Save failed");
      saveNotice="";
    }else{
      const repair=kind==="Import"&&saveLocked&&lastSaveText!==null&&!parseProgress(lastSaveText);
      if(!repair)checkCurrent();
      else if(localStorage.getItem(saveKey)!==lastSaveText)throw Error("Changed save");
      const original=repair?lastSaveText:JSON.stringify(before);
      writeVerified(saveKey+".before"+kind,original);
      const raw=JSON.stringify(after);
      if(localStorage.getItem(saveKey)!==lastSaveText)throw Error("Changed save");
      writeVerified(saveKey,raw);
      lastSaveText=raw;
      saveLocked="";
      writeFailed=false;
      saveNotice="";
      lastBackupTime=-Infinity;
      try{writeVerified(saveKey+".backup",raw);lastBackupTime=nextState.savedAt;backupFailed=false}
      catch{backupFailed=true}
      deviceStore?.save(raw,true);
      if(deviceStore)await deviceStore.flush();
    }
    g=nextState;
  }finally{
    saveBusy=false;
    refreshSaveStatus();
  }
}
function openSaveCode(importing){
  tick();
  const field=$("saveCode");
  field.readOnly=!importing;
  field.value=importing?"":makeSaveCode();
  $("saveCodeTitle").textContent=importing?"导入存档":"导出存档";
  $("saveCodeHint").textContent=importing?"粘贴完整存档码，核对进度后再确认。":"把存档码保存在备忘录里。清理缓存或换设备后，可用它恢复到此刻。";
  $("restoreSave").hidden=!importing;
  $("copySaveCode").hidden=importing;
  $("saveDialog").showModal();
}
function bindSaves(){
  if(typeof window==="undefined")return;
  $("saveWarning").onclick=()=>$("settings").click();
  $("saveNow").onclick=async()=>{
    if(saveBusy||saveLocked)return;
    tick();
    if(host){
      $("saveNow").disabled=true;
      try{
        if(!await host.save(packProgress({...g,savedAt:Date.now()}),true))throw Error();
        saveFeedback("✓ 已手动保存并回读验证");
      }catch{saveFeedback("未能确认保存，请勿退出。请导出存档码。",true)}
      finally{$("saveNow").disabled=false}
      return;
    }
    save(true);
    if(!writeFailed&&!saveLocked){
      if(deviceStore)await deviceStore.flush();
      if(!writeFailed&&!saveLocked){
        saveNotice="✓ 已手动保存到本机，校验通过";
        refreshSaveStatus();
      }
    }
  };
  $("exportSave").onclick=()=>openSaveCode(false);
  $("importSave").onclick=()=>openSaveCode(true);
  $("closeSaveCode").onclick=()=>$("saveDialog").close();
  $("copySaveCode").onclick=async()=>{
    const field=$("saveCode");
    field.focus();
    field.select();
    field.setSelectionRange(0,field.value.length);
    try{
      if(host)await host.copyText(field.value);
      else await navigator.clipboard.writeText(field.value);
      setText($("saveCodeHint"),"已复制，请粘贴到备忘录妥善保存。");
    }catch{setText($("saveCodeHint"),"请长按框内文字，选中全部并复制到备忘录。")}
  };
  $("restoreSave").onclick=async()=>{
    if(saveBusy)return;
    let data;
    try{data=readSaveCode($("saveCode").value)}catch{}
    if(!data){
      setText($("saveCodeHint"),"存档码无效或不完整，当前进度未改动。");
      return;
    }
    const stage=data.victory?"已通关":data.world?"星际第 "+data.world+" 站":data.tier?"小镇项目 "+data.tier:"小镇起步";
    const info="第 "+(data.epoch+1)+" 宇宙 · "+stage+" · "+fmt(data.cash)+" 元。确认后会替换本机进度，恢复到导出时刻。";
    if(!await askDecision("import","恢复这份存档？",info,"确认导入"))return;
    data.savedAt=Date.now();
    try{await commitProgress(data,"Import")}
    catch{
      setText($("saveCodeHint"),"导入失败。请检查存储权限，并关闭其他游戏页面再重试。");
      return;
    }
    $("saveDialog").close();
    restartGame(true);
    notify("已恢复存档");
    window.scrollTo(0,0);
  };
}
