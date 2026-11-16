import {useState} from "react";
import {Button, PickerView, PickerViewColumn, View} from "@tarojs/components";
import {timeSlots} from "./model";
import type {TimeSlot} from "./api";

type Props = {
  day: string;
  timeSlot: TimeSlot;
  onCancel: () => void;
  onConfirm: (day: string, timeSlot: TimeSlot) => void;
  onPending?: () => void;
};

export default function DateSlotSheet({day, timeSlot, onCancel, onConfirm, onPending}: Props) {
  const [initialYear, initialMonth, initialDay] = day.split("-").map(Number);
  const firstYear = Math.min(1900, initialYear);
  const years = Array.from({length: Math.max(2100, initialYear) - firstYear + 1}, (_, index) => firstYear + index);
  const [selection, setSelection] = useState([
    initialYear - firstYear,
    initialMonth - 1,
    initialDay - 1,
    Math.max(0, timeSlots.findIndex(slot => slot.value === timeSlot)),
  ]);
  const days = new Date(years[selection[0]], selection[1] + 1, 0).getDate();

  function change(next: number[]) {
    const lastDay = new Date(years[next[0]], next[1] + 1, 0).getDate() - 1;
    setSelection([next[0], next[1], Math.min(next[2], lastDay), next[3]]);
  }

  function confirm() {
    const selectedDay = [years[selection[0]], String(selection[1] + 1).padStart(2, "0"), String(selection[2] + 1).padStart(2, "0")].join("-");
    onConfirm(selectedDay, timeSlots[selection[3]].value);
  }

  return <View className="manage-overlay" catchMove onClick={onCancel}>
    <View className="manage-sheet manage-date-sheet" onClick={event => event.stopPropagation()}>
      <View className="manage-sheet-header">
        <Button className="manage-sheet-cancel" onClick={onCancel}>取消</Button>
        <View className="manage-sheet-title">选择日期与时段</View>
        <Button className="manage-date-confirm" onClick={confirm}>确定</Button>
      </View>
      <PickerView className="manage-date-wheel" value={selection} immediateChange indicatorStyle="height: 48px;" onChange={event => change(event.detail.value)}>
        <PickerViewColumn>{years.map(year => <View className="manage-wheel-item" key={year}>{year}年</View>)}</PickerViewColumn>
        <PickerViewColumn>{Array.from({length: 12}, (_, index) => <View className="manage-wheel-item" key={index}>{index + 1}月</View>)}</PickerViewColumn>
        <PickerViewColumn>{Array.from({length: days}, (_, index) => <View className="manage-wheel-item" key={index}>{index + 1}日</View>)}</PickerViewColumn>
        <PickerViewColumn>{timeSlots.map(slot => <View className="manage-wheel-item" key={slot.value}>{slot.label}</View>)}</PickerViewColumn>
      </PickerView>
      {onPending && <Button className="manage-date-pending" onClick={onPending}>日期待定</Button>}
    </View>
  </View>;
}
