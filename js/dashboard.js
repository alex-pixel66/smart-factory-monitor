function refreshPage(){
 const c=getStatusCounts();
 if($("totalMachines"))$("totalMachines").textContent=machines.length;
 if($("normalMachines"))$("normalMachines").textContent=c.normal;
 if($("errorMachines"))$("errorMachines").textContent=c.error;
 if($("productionCount"))$("productionCount").textContent=production.total.toLocaleString();
 if($("dashTemp"))$("dashTemp").textContent=environment.temp.toFixed(1)+"°C";
 if($("dashHumidity"))$("dashHumidity").textContent=Math.round(environment.humidity)+"%";
 if($("environmentNotice"))$("environmentNotice").textContent=environment.temp>settings.tempLimit||environment.humidity>settings.humidityLimit?"環境數值超過警戒值，請留意！":"環境數據正常，持續監控中。";
 if($("dashboardMachines"))$("dashboardMachines").innerHTML=machines.map(m=>`<tr><td>${m.id}</td><td>${m.name}</td><td>${statusBadge(m.status)}</td><td>${m.temp.toFixed(1)}°C</td></tr>`).join("");
 if($("recentEvents"))$("recentEvents").innerHTML=alerts.slice(0,5).map(a=>`<tr><td>${a.time}</td><td>${a.message}</td><td>${a.level}</td><td>${a.status==="pending"?'<span class="badge danger">待處理</span>':'<span class="badge resolved">已解除</span>'}</td></tr>`).join("")||'<tr><td colspan="4" class="empty">目前沒有事件紀錄</td></tr>';
}
refreshPage();
