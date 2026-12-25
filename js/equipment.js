function renderEquipment(){
 const c=getStatusCounts();
 $("eqTotal").textContent=machines.length;$("eqRunning").textContent=c.normal;$("eqStopped").textContent=c.stopped;$("eqError").textContent=c.error;
 const q=$("equipmentSearch").value.toLowerCase(),f=$("equipmentFilter").value;
 const list=machines.filter(m=>(m.id.toLowerCase().includes(q)||m.name.toLowerCase().includes(q))&&(f==="all"||m.status===f));
 $("machineGrid").innerHTML=list.map(m=>{
  const interval=settings.maintenanceIntervalDays*480,percent=Math.min(100,m.maintenanceMinutes/interval*100),remaining=Math.ceil(Math.max(0,interval-m.maintenanceMinutes)/480);
  const lastService=m.maintenanceHistory.length?m.maintenanceHistory[0].time:"尚無紀錄";
  return `<article class="machine-card"><h3>${m.name}</h3><div class="machine-id">${m.id}</div>${statusBadge(m.status)}${m.recovering?'<p class="recovery-status">降溫中，達到 35°C 後自動啟動</p>':''}<div class="machine-reading"><span>設備溫度</span><strong>${m.temp.toFixed(1)}°C</strong></div><div class="machine-reading"><span>稼動率</span><strong>${m.runtime}%</strong></div><div class="maintenance-block"><div class="machine-reading"><span>預防保養</span><strong class="${percent>=100?"red":""}">${percent>=100?"已到期":`約 ${remaining} 班次後`}</strong></div><div class="progress"><span style="width:${percent}%"></span></div><p class="muted">上次保養：${lastService}</p><button class="btn secondary" onclick="completeMachineMaintenance('${m.id}')">完成保養並重設週期</button></div><div class="machine-actions"><button class="btn success-btn" onclick="changeMachine('${m.id}','normal')">啟動</button><button class="btn secondary" onclick="changeMachine('${m.id}','stopped')">停止</button><button class="btn danger-btn" onclick="changeMachine('${m.id}','error')">設為異常</button></div></article>`;
 }).join("")||'<div class="empty">找不到符合條件的設備</div>';
}
function changeMachine(id,status){const m=machines.find(x=>x.id===id);if(!m)return;m.status=status;m.recovering=false;if(status==="error")addAlert(m.id+" "+m.name,"設備被手動標記為異常","高");persist();renderEquipment()}
function refreshPage(){renderEquipment()}
$("equipmentSearch").addEventListener("input",renderEquipment);$("equipmentFilter").addEventListener("change",renderEquipment);renderEquipment();
