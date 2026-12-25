chartDefaults();
const pChart=window.Chart?new Chart($("productionChart"),{
 type:"bar",
 data:{labels:PRODUCTION_HOUR_LABELS,datasets:[{
  label:"每小時產量",
  data:production.history,
  borderRadius:5,
  backgroundColor:"#20b9e8"
 }]},
 options:{responsive:true,animation:{duration:500},plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,suggestedMax:Math.max(20,Math.ceil(Math.max(...production.history)*1.25))}}}
}):null;

function refreshPage(){
 const target=settings.target,rate=Math.min(100,production.total/target*100),quality=production.total?production.good/production.total*100:100;
 $("todayOutput").textContent=production.total.toLocaleString();$("todayTarget").textContent=target.toLocaleString();$("goodCount").textContent=production.good.toLocaleString();$("badCount").textContent=production.bad.toLocaleString();
 $("achievement").textContent=rate.toFixed(1)+"%";$("achievementBar").style.width=rate+"%";$("remainingTarget").textContent=production.total>=target?"已達成今日生產目標！":`距離今日目標尚差 ${target-production.total} 件`;
 $("qualityRate").textContent=quality.toFixed(1)+"%";
 const workedMinutes=Math.min(480,production.shiftMinute<=240?production.shiftMinute:production.shiftMinute<=300?240:production.shiftMinute-60);
 const expected=Math.floor(target*workedMinutes/480),difference=production.total-expected;
 const paceThreshold=Math.max(1,target*.02);
 $("productionPace").textContent=production.total>=target?"已達成目標":difference>paceThreshold?"進度超前":difference< -paceThreshold?"進度落後":"進度正常";
 $("productionPace").className="metric "+(production.total>=target||difference>=-paceThreshold?"green":"yellow");
 $("productionExpected").textContent=`目前應達 ${expected.toLocaleString()} 件`;
 const remainingMinutes=remainingProductionMinutes(production.shiftMinute);
 const remainingHourlyTarget=remainingMinutes?Math.max(0,target-production.total)*60/remainingMinutes:0;
 $("hourlyTarget").textContent=`${remainingHourlyTarget.toLocaleString(undefined,{maximumFractionDigits:1})} 件／時`;
 const unavailableMachines=machines.filter(machine=>machine.status!=="normal");
 $("productionState").textContent=unavailableMachines.length
  ?`生產暫停：${unavailableMachines.map(machine=>machine.name).join("、")} 尚未恢復正常`
  :"生產中，設備均正常運作";
 $("productionState").className=unavailableMachines.length?"red":"green";
 if(production.total>=target)$("productionForecast").textContent="已完成今日目標";
 else if(!remainingMinutes)$("productionForecast").textContent="本班次已結束，今日目標未達成";
 else if(unavailableMachines.length)$("productionForecast").textContent="設備恢復後，缺口將依剩餘工時自動分配";
 else $("productionForecast").textContent=`設備維持正常，預計 ${formatVirtualMinute(540)} 達標`;
 if(pChart){
  pChart.data.labels=PRODUCTION_HOUR_LABELS;
  pChart.data.datasets[0].data=production.history;
  pChart.options.scales.y.suggestedMax=Math.max(20,Math.ceil(Math.max(...pChart.data.datasets[0].data)*1.25));
  pChart.update();
 }
}
refreshPage();
