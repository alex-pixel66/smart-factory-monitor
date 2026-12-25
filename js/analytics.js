chartDefaults();
let statusChart,machineChart,productionChart;
if(window.Chart){
 statusChart=new Chart($("statusChart"),{type:"doughnut",data:{labels:["正常","停止","異常"],datasets:[{data:[0,0,0],backgroundColor:["#16c784","#718597","#ff5c67"]}]},options:{responsive:true}});
 machineChart=new Chart($("machineTempChart"),{type:"bar",data:{labels:machines.map(m=>m.id),datasets:[{label:"溫度 °C",data:machines.map(m=>m.temp),backgroundColor:"#20b9e8"}]},options:{responsive:true,plugins:{legend:{display:false}}}});
 productionChart=new Chart($("analyticsProductionChart"),{type:"bar",data:{labels:PRODUCTION_HOUR_LABELS,datasets:[{label:"生產量",data:production.history,backgroundColor:"#20b9e8",borderRadius:5}]},options:{responsive:true,animation:{duration:700},plugins:{legend:{display:false}}}});
}
function refreshPage(){
 const c=getStatusCounts(),uptime=machines.reduce((s,m)=>s+m.runtime,0)/machines.length,quality=production.total?production.good/production.total*100:100;
 $("uptimeRate").textContent=uptime.toFixed(1)+"%";$("analyticsOutput").textContent=production.total.toLocaleString();$("analyticsQuality").textContent=quality.toFixed(1)+"%";
 if(statusChart){statusChart.data.datasets[0].data=[c.normal,c.stopped,c.error];statusChart.update("none");machineChart.data.datasets[0].data=machines.map(m=>m.temp);machineChart.update("none");productionChart.data.datasets[0].data=production.history;productionChart.data.labels=PRODUCTION_HOUR_LABELS;productionChart.update("none")}
}
function csvCell(value){
 return `"${String(value==null?"":value).replace(/"/g,'""')}"`;
}
function exportReport(){
 const rows=[["類別","時間","設備／來源","內容","數值","狀態","等級"]];
 rows.push(["每日生產",fmtTime(),"全廠","每日目標",settings.target,"",""]);
 rows.push(["每日生產",fmtTime(),"全廠","實際產量",production.total,"",""]);
 rows.push(["每日生產",fmtTime(),"全廠","良品數量",production.good,"",""]);
 rows.push(["每日生產",fmtTime(),"全廠","不良品數量",production.bad,"",""]);
 production.history.forEach((value,index)=>rows.push(["每小時產量",PRODUCTION_HOUR_LABELS[index],"全廠","生產數量",value,"",""]));
 machines.forEach(machine=>{
  rows.push(["設備狀態",fmtTime(),machine.id+" "+machine.name,`${machine.temp.toFixed(1)}°C`,machine.runtime+"% 稼動率",statusText(machine.status),""]);
  machine.maintenanceHistory.forEach(record=>rows.push(["保養紀錄",record.time,machine.id+" "+machine.name,"完成預防保養","","",""]));
 });
 alerts.forEach(alert=>rows.push(["警報紀錄",alert.time,alert.source,alert.message,"",alert.status==="pending"?"待處理":"已解除",alert.level]));
 const content="\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n");
 const url=URL.createObjectURL(new Blob([content],{type:"text/csv;charset=utf-8"}));
 const link=document.createElement("a");link.href=url;link.download="智慧工廠每日報表.csv";
 document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
if($("exportReport"))$("exportReport").addEventListener("click",exportReport);
refreshPage();
