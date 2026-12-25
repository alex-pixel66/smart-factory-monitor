function renderAlerts(){
 const pending=alerts.filter(a=>a.status==="pending").length,resolved=alerts.length-pending;
 $("alertTotal").textContent=alerts.length;$("alertPending").textContent=pending;$("alertResolved").textContent=resolved;
 $("alertLevel").textContent=alerts.some(a=>a.status==="pending"&&a.level==="高")?"高":pending?"中":"正常";
 const f=$("alertFilter").value;
 const level=$("alertLevelFilter").value,search=$("alertSearch").value.trim().toLowerCase();
 const timeFrom=$("alertTimeFrom").value,timeTo=$("alertTimeTo").value;
 const list=alerts.filter(a=>{
  const timeMatch=typeof a.time==="string"?a.time.match(/\d{2}:\d{2}/):null,time=timeMatch?timeMatch[0]:"";
  return (f==="all"||a.status===f)&&(level==="all"||a.level===level)&&
   (!search||`${a.source} ${a.message}`.toLowerCase().includes(search))&&
   (!timeFrom||time>=timeFrom)&&(!timeTo||time<=timeTo);
 });
 $("alertTable").innerHTML=list.map(a=>`<tr><td>${a.time}</td><td>${a.source}</td><td>${a.message}</td><td>${a.recommendation||"—"}</td><td><span class="badge ${a.level==="高"?"danger":"warning"}">${a.level}</span></td><td>${a.status==="pending"?'<span class="badge danger">待處理</span>':'<span class="badge resolved">已解除</span>'}</td><td>${a.status==="pending"?`<button class="btn success-btn" onclick="resolveAlert('${a.id}')">解除</button>`:"—"}</td></tr>`).join("")||'<tr><td colspan="7" class="empty">目前沒有警報紀錄</td></tr>';
}
function resolveAlert(id){const a=alerts.find(x=>String(x.id)===String(id));if(a){a.status="resolved";persist();renderAlerts()}}
$("alertFilter").addEventListener("change",renderAlerts);
$("alertLevelFilter").addEventListener("change",renderAlerts);
$("alertSearch").addEventListener("input",renderAlerts);
$("alertTimeFrom").addEventListener("input",renderAlerts);
$("alertTimeTo").addEventListener("input",renderAlerts);
$("clearResolved").addEventListener("click",()=>{alerts=alerts.filter(a=>a.status!=="resolved");persist();renderAlerts()});
function refreshPage(){renderAlerts()}
renderAlerts();
