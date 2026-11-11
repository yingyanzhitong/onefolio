import {useState} from "react";
import {Button, Text, View} from "@tarojs/components";
import PageState from "../../components/PageState";
import {scheduleList, useScheduleData} from "./api";
import {money, yearSummary} from "./model";
import "./statistics.scss";

export default function ScheduleStatistics(){
  const {value,error,reload}=useScheduleData(scheduleList),[year,setYear]=useState(new Date().getFullYear()),[income,setIncome]=useState(false);
  if(!value)return <PageState error={error} retry={()=>void reload()}/>;
  const months=yearSummary(value.items,year),total=months.reduce((sum,item)=>sum+(income?Math.round(item.amount*100):item.count),0)/(income?100:1),max=Math.max(1,...months.map(item=>income?item.amount:item.count));
  return <View className="schedule-statistics">
    <View className="statistics-year"><Button aria-label="上一年" onClick={()=>setYear(v=>v-1)}>上一年</Button><Text>{year}年</Text><Button aria-label="下一年" onClick={()=>setYear(v=>v+1)}>下一年</Button></View>
    <View className="statistics-tabs"><Button className={!income?"selected":""} onClick={()=>setIncome(false)}>单量</Button><Button className={income?"selected":""} onClick={()=>setIncome(true)}>收入</Button></View>
    <View className="statistics-total"><View>全年{income?"订单总额":"已定单量"}</View><View className="statistics-number">{income?money(total):total}<Text className="statistics-unit">{income?"元":"单"}</Text></View></View>
    <View className="statistics-chart">{months.map(item=><View className="statistics-row" key={item.month}><Text className="statistics-month">{item.month}月</Text><View className="statistics-track"><View className="statistics-bar" style={{width:`${(income?item.amount:item.count)/max*100}%`}}/></View><Text className="statistics-value">{income?money(item.amount):item.count}</Text></View>)}</View>
    <View className="statistics-note">仅统计已定且日期明确的档期；预留、不接单和日期待定不计入。收入按订单总价统计，包含未收尾款。</View>
  </View>;
}
