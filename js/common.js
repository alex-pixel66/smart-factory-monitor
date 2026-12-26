const DEFAULT_SETTINGS = {tempLimit:35, humidityLimit:75, target:2500, targetVersion:2, maintenanceIntervalDays:5, simulation:true};
const PRODUCTION_HOUR_LABELS=["08時","09時","10時","11時","12時 午休","13時","14時","15時","16時"];
const PRODUCTION_BREAK_INDEX=4;
const MACHINE_STABLE_TEMP=35;
const MACHINE_DEFAULTS_VERSION=2;
const DEFAULT_MACHINES = [
 {id:"M001",name:"CNC 加工機",status:"normal",temp:31.2,runtime:96},
 {id:"M002",name:"自動輸送帶",status:"normal",temp:28.5,runtime:98},
 {id:"M003",name:"機械手臂",status:"error",temp:42.8,runtime:82},
 {id:"M004",name:"雷射切割機",status:"normal",temp:33.1,runtime:94},
 {id:"M005",name:"自動包裝機",status:"normal",temp:27.4,runtime:90},
 {id:"M006",name:"品質檢測機",status:"normal",temp:29.8,runtime:97}
];
function load(key, fallback){try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback}catch(e){return fallback}}
function save(key,value){localStorage.setItem(key,JSON.stringify(value))}
let settings = load("sf_settings",DEFAULT_SETTINGS);
if(settings.targetVersion!==2){
 if(settings.target===500)settings.target=2500;
 settings.targetVersion=2;
}
settings.maintenanceIntervalDays=Math.max(1,Math.floor(Number(settings.maintenanceIntervalDays)||5));
let machines = load("sf_machines",DEFAULT_MACHINES);
if(load("sf_machine_defaults_version",1)<MACHINE_DEFAULTS_VERSION){
 const packagingMachine=machines.find(machine=>machine.id==="M005");
 if(packagingMachine&&packagingMachine.status==="stopped"){
  packagingMachine.status="normal";
  packagingMachine.recovering=false;
 }
 save("sf_machine_defaults_version",MACHINE_DEFAULTS_VERSION);
}
machines.forEach(machine=>{
 machine.maintenanceMinutes=Math.max(0,Math.floor(Number(machine.maintenanceMinutes)||0));
 machine.maintenanceHistory=Array.isArray(machine.maintenanceHistory)?machine.maintenanceHistory:[];
 machine.recovering=Boolean(machine.recovering);
});
let production = load("sf_production",{total:0,good:0,bad:0,history:Array(9).fill(0)});
function resetProductionShift(){
 production.total=0;production.good=0;production.bad=0;
 production.history=Array(9).fill(0);
 production.shiftMinute=0;production.runningMinutes=0;production.outputRemainder=0;production.shiftTarget=settings.target;
 production.virtualDay=Math.max(1,Number(production.virtualDay)||1);production.scheduleVersion=5;
}
function remainingProductionMinutes(minute){
 if(minute<240)return 480-minute;
 if(minute<300)return 240;
 return Math.max(0,540-minute);
}
if([3,4,5].includes(production.scheduleVersion)&&Array.isArray(production.history)&&production.history.length===9){
 const targetChanged=production.shiftTarget!==settings.target;
 production.history=production.history.map(value=>Math.max(0,Math.floor(Number(value)||0)));
 production.shiftMinute=Math.min(540,Math.max(0,Math.floor(Number(production.shiftMinute)||0)));
 production.runningMinutes=production.scheduleVersion===3
  ?Math.min(480,production.shiftMinute<=240?production.shiftMinute:production.shiftMinute<=300?240:production.shiftMinute-60)
  :Math.min(480,Math.max(0,Math.floor(Number(production.runningMinutes)||0)));
 const outputRemainder=Number(production.outputRemainder);
 production.outputRemainder=!targetChanged&&production.scheduleVersion===5&&Number.isFinite(outputRemainder)&&outputRemainder>=0&&outputRemainder<1?outputRemainder:0;
 production.virtualDay=Math.max(1,Math.floor(Number(production.virtualDay)||1));
 production.total=Math.max(0,Math.floor(Number(production.total)||0));
 production.good=Math.max(0,Math.floor(Number(production.good)||0));
 production.bad=Math.max(0,Math.floor(Number(production.bad)||0));
 production.shiftTarget=settings.target;
 production.scheduleVersion=5;
}else{
 resetProductionShift();
}
function syncProductionTarget(target){
 production.shiftTarget=target;
 production.outputRemainder=0;
}
function simulateProduction(){
 if(production.shiftTarget!==settings.target)syncProductionTarget(settings.target);
 if(production.shiftMinute>=540)return;
 const minute=production.shiftMinute;
 let hourIndex,activeMinute=null;
 if(minute<240){
  hourIndex=Math.floor(minute/60);activeMinute=minute;
 }else if(minute<300){
  hourIndex=PRODUCTION_BREAK_INDEX;
 }else{
  hourIndex=5+Math.floor((minute-300)/60);activeMinute=minute-60;
 }
 if(activeMinute!==null){
  const canProduce=machines.every(machine=>machine.status==="normal");
  machines.forEach(machine=>{
   if(machine.status==="normal"){
    machine.maintenanceMinutes=Math.min(settings.maintenanceIntervalDays*480,machine.maintenanceMinutes+1);
   }
  });
  if(canProduce&&production.total<settings.target){
   production.runningMinutes=Math.min(480,production.runningMinutes+1);
   const remainingMinutes=remainingProductionMinutes(minute);
   let add;
   if(remainingMinutes===1){
    add=settings.target-production.total;
    production.outputRemainder=0;
   }else{
    const plannedOutput=production.outputRemainder+(settings.target-production.total)/remainingMinutes;
    add=Math.floor(plannedOutput);
    production.outputRemainder=plannedOutput-add;
   }
   const bad=add>0&&Math.random()<.18?1:0;
   production.history[hourIndex]+=add;
   production.total+=add;
   production.good+=add-bad;
   production.bad+=bad;
  }
 }
 production.shiftMinute+=1;
}
function setVirtualMinute(value){
 const minute=Math.min(540,Math.max(0,Math.floor(Number(value)||0)));
 production.shiftMinute=minute;
 production.history=Array(9).fill(0);
 production.bad=0;
 production.outputRemainder=0;
 const productiveMinutes=Math.min(480,minute<=240?minute:minute<=300?240:minute-60);
 production.runningMinutes=productiveMinutes;
 for(let index=0;index<9;index++){
  if(index===PRODUCTION_BREAK_INDEX)continue;
  const startMinute=index<4?index*60:240+(index-5)*60;
  if(productiveMinutes>startMinute){
   const endMinute=Math.min(productiveMinutes,startMinute+60);
   const startOutput=Math.floor(settings.target*startMinute/480);
   const endOutput=Math.floor(settings.target*endMinute/480);
   production.history[index]=endOutput-startOutput;
  }
 }
 production.total=Math.floor(settings.target*productiveMinutes/480);
 production.good=production.total;
 persist();
 updateClock();
 if(typeof refreshPage==="function")refreshPage();
}
function setMachineTemperature(id,value){
 const machine=machines.find(item=>item.id===id);
 const temp=Number(value);
 if(!machine||!Number.isFinite(temp)||temp<0||temp>100)return false;
 machine.temp=temp;
 persist();
 if(typeof refreshPage==="function")refreshPage();
 return true;
}
function triggerMachineAlert(id){
 const machine=machines.find(item=>item.id===id);
 if(!machine)return;
 machine.status="error";machine.recovering=false;machine.temp=Math.max(46,machine.temp);
 addAlert(machine.id+" "+machine.name,"設備被手動標記為異常","高",OVERHEAT_RECOMMENDATION);
 persist();
 if(typeof refreshPage==="function")refreshPage();
}
function completeMachineMaintenance(id){
 const machine=machines.find(item=>item.id===id);
 if(!machine)return;
 machine.maintenanceMinutes=0;
 machine.maintenanceHistory.unshift({time:fmtTime()});
 machine.maintenanceHistory=machine.maintenanceHistory.slice(0,20);
 persist();
 if(typeof refreshPage==="function")refreshPage();
}
let alerts = load("sf_alerts",[
 {id:1,time:fmtTime(),source:"M003 機械手臂",message:"設備溫度偏高，請檢查散熱狀況",level:"高",status:"pending"}
]);
const OVERHEAT_RECOMMENDATION="立即停機並檢查散熱風扇與通風口；設備會加速降溫，降至 35°C 後自動重新啟動。若仍持續過熱，請聯絡維修人員。";
function normalizeAlertTime(time){
 if(typeof time==="string"){
  const match=time.match(/^(?:第 \d+ 天 )?(\d{2}:\d{2})$/);
  if(match)return match[1];
 }
 return fmtTime();
}
alerts=alerts.map(alert=>({
 ...alert,
 time:normalizeAlertTime(alert.time),
 recommendation:/溫度偏高|溫度過高/.test(alert.message)?OVERHEAT_RECOMMENDATION:alert.recommendation
}));
let environment = load("sf_environment",{temp:28.4,humidity:56});
function persist(){save("sf_settings",settings);save("sf_machines",machines);save("sf_production",production);save("sf_alerts",alerts);save("sf_environment",environment)}
function $(id){return document.getElementById(id)}
function fmtVirtualTime(){
 return formatVirtualMinute(production.shiftMinute);
}
function formatVirtualMinute(value){
 const virtualMinute=480+Math.min(540,Math.max(0,Math.floor(Number(value)||0)));
 const hour=String(Math.floor(virtualMinute/60)).padStart(2,"0"),minute=String(virtualMinute%60).padStart(2,"0");
 return `${hour}:${minute}`;
}
function fmtTime(){return fmtVirtualTime()}
function updateClock(){if($("clock"))$("clock").textContent=fmtVirtualTime()}
function statusText(s){return ({normal:"正常",stopped:"已停止",error:"異常"})[s]||s}
function statusBadge(s){return `<span class="badge ${s}">${statusText(s)}</span>`}
function showNotification(source,message,recommendation){
 const alert=alerts.find(item=>item.status==="pending"&&item.source===source&&item.message===message);
 if(!alert)return;
 let overlay=$("factoryNotification");
 if(!overlay){
  overlay=document.createElement("section");overlay.id="factoryNotification";overlay.className="factory-notification";
  overlay.setAttribute("role","presentation");document.body.appendChild(overlay);
 }
 overlay.replaceChildren();
 const dialog=document.createElement("div");dialog.className="notification-dialog";
 dialog.dataset.alertId=String(alert.id);
 dialog.setAttribute("role","alertdialog");dialog.setAttribute("aria-modal","true");dialog.setAttribute("aria-labelledby","notificationTitle");
 const heading=document.createElement("h2");heading.id="notificationTitle";heading.textContent="設備異常通知";
 const sourceText=document.createElement("p");sourceText.className="notification-source";sourceText.textContent=source;
 const messageText=document.createElement("p");messageText.textContent=message;
 const solutionTitle=document.createElement("strong");solutionTitle.textContent="建議處置";
 const solution=document.createElement("p");solution.textContent=recommendation||"立即停機並開始降溫；溫度降至 35°C 後設備會自動恢復運轉。如仍有異常，請聯絡維修人員。";
 const actions=document.createElement("div");actions.className="notification-actions";
 const stop=document.createElement("button");stop.type="button";stop.className="btn danger-btn";stop.textContent="停機降溫並自動重啟";
 stop.addEventListener("click",()=>resolveEquipmentAlert(alert.id));
 const later=document.createElement("button");later.type="button";later.className="btn secondary";later.textContent="稍後處理";
 later.addEventListener("click",dismissEquipmentNotification);
 actions.append(stop,later);dialog.append(heading,sourceText,messageText,solutionTitle,solution,actions);overlay.appendChild(dialog);
 stop.focus();
}
const dismissedEquipmentAlerts=new Set();
function isEquipmentAlert(alert){
 return alert.status==="pending"&&machines.some(machine=>alert.source.startsWith(machine.id))&&/異常|溫度過高|溫度偏高/.test(alert.message);
}
function showNextEquipmentAlert(){
 if($("factoryNotification"))return;
 const alert=alerts.find(item=>isEquipmentAlert(item)&&!dismissedEquipmentAlerts.has(String(item.id)));
 if(alert)showNotification(alert.source,alert.message,alert.recommendation);
}
function dismissEquipmentNotification(){
 const overlay=$("factoryNotification");
 const alertId=overlay&&overlay.querySelector(".notification-dialog").dataset.alertId;
 if(alertId)dismissedEquipmentAlerts.add(alertId);
 if(overlay)overlay.remove();
 showNextEquipmentAlert();
}
function resolveEquipmentAlert(id){
 const alert=alerts.find(item=>String(item.id)===String(id));
 if(!alert)return;
 const machine=machines.find(item=>alert.source.startsWith(item.id));
 if(machine){machine.status="stopped";machine.recovering=true}
 alert.status="resolved";
 persist();
 const overlay=$("factoryNotification");
 if(overlay)overlay.remove();
 if(typeof refreshPage==="function")refreshPage();
 showNextEquipmentAlert();
}
function addAlert(source,message,level="中",recommendation){
 if(alerts.some(a=>a.status==="pending"&&a.source===source&&a.message===message)){showNextEquipmentAlert();return}
 alerts.unshift({id:Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2),time:fmtTime(),source,message,level,status:"pending",recommendation});
 alerts=alerts.slice(0,100);persist();
 showNextEquipmentAlert();
}
function simulate(){if(!settings.simulation)return;
 environment.temp=Math.max(22,Math.min(42,environment.temp+(28-environment.temp)*.08+(Math.random()-.5)*.8));
 environment.humidity=Math.max(35,Math.min(90,environment.humidity+(56-environment.humidity)*.05+(Math.random()-.5)*3));
 machines.forEach(m=>{
  if(m.recovering){
   m.temp=Math.max(MACHINE_STABLE_TEMP,m.temp-1.5);
   if(m.temp<=MACHINE_STABLE_TEMP){m.status="normal";m.recovering=false}
   return;
  }
  m.temp=Math.max(23,Math.min(50,m.temp+(32-m.temp)*.08+(Math.random()-.5)*1.4));
  if(m.status==="normal"&&m.temp>45){m.status="error";addAlert(m.id+" "+m.name,"設備溫度過高","高",OVERHEAT_RECOMMENDATION)}
 });
 if(environment.temp>settings.tempLimit)addAlert("廠區環境","廠區溫度超過警戒值","高");
 if(environment.humidity>settings.humidityLimit)addAlert("廠區環境","廠區濕度超過警戒值","中");
 persist();
}
function getStatusCounts(){return {normal:machines.filter(m=>m.status==="normal").length,stopped:machines.filter(m=>m.status==="stopped").length,error:machines.filter(m=>m.status==="error").length}}
function chartDefaults(){if(!window.Chart)return;Chart.defaults.color="#91a5b7";Chart.defaults.borderColor="#2b3c4c";Chart.defaults.font.family='Arial, "Microsoft JhengHei", sans-serif'}
updateClock();setInterval(updateClock,15000);
setInterval(()=>{simulate();if(typeof refreshPage==="function")refreshPage()},3000);
setInterval(()=>{if(!settings.simulation)return;simulateProduction();persist();updateClock();if(typeof refreshPage==="function")refreshPage()},15000);
machines.filter(machine=>machine.status==="error"&&!alerts.some(alert=>isEquipmentAlert(alert)&&alert.source.startsWith(machine.id)))
 .forEach(machine=>addAlert(machine.id+" "+machine.name,"設備異常，請檢查設備狀態","高"));
showNextEquipmentAlert();
