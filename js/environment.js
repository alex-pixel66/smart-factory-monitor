chartDefaults();
const labels=Array.from({length:10},(_,i)=>`T-${9-i}`);
const tempData=Array(10).fill(environment.temp),humData=Array(10).fill(environment.humidity);
let tempChart,humidityChart;
if(window.Chart){
 tempChart=new Chart($("temperatureChart"),{type:"line",data:{labels,datasets:[{label:"溫度",data:tempData,borderColor:"#20b9e8",backgroundColor:"rgba(32,185,232,.12)",fill:true,tension:.35}]},options:{responsive:true,plugins:{legend:{display:false}}}});
 humidityChart=new Chart($("humidityChart"),{type:"line",data:{labels,datasets:[{label:"濕度",data:humData,borderColor:"#16c784",backgroundColor:"rgba(22,199,132,.12)",fill:true,tension:.35}]},options:{responsive:true,plugins:{legend:{display:false}}}});
}
function refreshPage(){
 $("currentTemp").textContent=environment.temp.toFixed(1)+"°C";$("currentHumidity").textContent=Math.round(environment.humidity)+"%";
 $("tempLimit").textContent=settings.tempLimit+"°C";$("humidityLimit").textContent=settings.humidityLimit+"%";
 const bad=environment.temp>settings.tempLimit||environment.humidity>settings.humidityLimit;
 $("envState").textContent=bad?"WARNING":"NORMAL";$("envState").className=bad?"red":"green";
 $("envNotice").textContent=bad?"警告：環境數值超過設定警戒值，請確認廠區狀況。":"環境狀態正常，溫度與濕度皆在設定範圍內。";
 if(tempChart){
  const time=fmtVirtualTime(),lastIndex=tempChart.data.labels.length-1;
  if(tempChart.data.labels[lastIndex]===time){
   tempChart.data.datasets[0].data[lastIndex]=environment.temp;
   humidityChart.data.datasets[0].data[lastIndex]=environment.humidity;
  }else{
   tempChart.data.labels.push(time);tempChart.data.labels.shift();
   tempChart.data.datasets[0].data.push(environment.temp);tempChart.data.datasets[0].data.shift();
   humidityChart.data.labels=[...tempChart.data.labels];
   humidityChart.data.datasets[0].data.push(environment.humidity);humidityChart.data.datasets[0].data.shift();
  }
  tempChart.update("none");humidityChart.update("none");
 }
}
refreshPage();
