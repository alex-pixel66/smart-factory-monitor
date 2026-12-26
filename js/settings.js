$("settingTemp").value=settings.tempLimit;$("settingHumidity").value=settings.humidityLimit;$("settingTarget").value=settings.target;$("settingMaintenanceDays").value=settings.maintenanceIntervalDays;$("simulationToggle").checked=settings.simulation;
function renderSimulationControls(){
 $("controlMachine").innerHTML=machines.map(machine=>`<option value="${machine.id}">${machine.id} ${machine.name}</option>`).join("");
 updateSelectedMachineTemperature();
 $("virtualMinute").value=production.shiftMinute;
 $("virtualTimePreview").textContent=formatVirtualMinute($("virtualMinute").value);
}
function updateSelectedMachineTemperature(){
 const selected=machines.find(machine=>machine.id===$("controlMachine").value)||machines[0];
 if(selected)$("controlTemperature").value=selected.temp.toFixed(1);
}
renderSimulationControls();
$("saveSettings").addEventListener("click",()=>{
 const t=Number($("settingTemp").value),h=Number($("settingHumidity").value),target=Number($("settingTarget").value),maintenanceDays=Number($("settingMaintenanceDays").value);
 if(!Number.isFinite(t)||t<10||t>80||!Number.isFinite(h)||h<20||h>100||!Number.isInteger(target)||target<1||!Number.isInteger(maintenanceDays)||maintenanceDays<1||maintenanceDays>365){$("saveMessage").textContent="請輸入有效範圍的數值";$("saveMessage").className="red";return}
 const targetChanged=settings.target!==target;
 settings.tempLimit=t;settings.humidityLimit=h;settings.target=target;settings.maintenanceIntervalDays=maintenanceDays;settings.simulation=$("simulationToggle").checked;
 if(targetChanged)syncProductionTarget(target);
 persist();refreshPage();
 $("saveMessage").textContent=targetChanged?"設定已儲存，已生產數量保留，後續產量依新目標調整。":"設定已儲存！";$("saveMessage").className="green";
});
$("simulationToggle").addEventListener("change",e=>{settings.simulation=e.target.checked;persist()});
$("virtualMinute").addEventListener("input",e=>{$("virtualTimePreview").textContent=formatVirtualMinute(e.target.value)});
$("applyVirtualTime").addEventListener("click",()=>{setVirtualMinute($("virtualMinute").value);$("simulationMessage").textContent="虛擬時間與生產進度已更新。"});
$("controlMachine").addEventListener("change",updateSelectedMachineTemperature);
$("setMachineTemperature").addEventListener("click",()=>{
 if(!setMachineTemperature($("controlMachine").value,$("controlTemperature").value)){$("simulationMessage").textContent="請選擇設備並輸入 0–100°C 的有效溫度。";return}
 $("simulationMessage").textContent="設備溫度已更新。";
});
$("triggerMachineError").addEventListener("click",()=>{triggerMachineAlert($("controlMachine").value);$("simulationMessage").textContent="已觸發設備異常通知。"});
$("resetData").addEventListener("click",()=>{
 if(!confirm("確定要重設所有模擬資料嗎？"))return;
 localStorage.removeItem("sf_settings");localStorage.removeItem("sf_machines");localStorage.removeItem("sf_machine_defaults_version");localStorage.removeItem("sf_production");localStorage.removeItem("sf_alerts");localStorage.removeItem("sf_environment");location.reload();
});
function refreshPage(){}
